import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {defaults,reference,endpoint,evaluate} from './decision/providers.js'
import {Config} from './decision/index.js'
const base=Object.fromEntries(Object.entries(Config({})).map(([k,x])=>[k,x.get()]))
test('official defaults and endpoint restrictions',()=>{
  assert.deepEqual(defaults,{jev:['https://api.typesafe.ai/v1/systemone','jev-latest'],openai:['https://api.openai.com/v1/decisions','gpt-6-luna'],gemini:['https://generativelanguage.googleapis.com/v1beta/decisions','gemini-decision-2']})
  for(const url of ['http://example.com','https://x:p@host/','https://host/?key=test','file:///tmp/test','https://host/#frag'])assert.throws(()=>endpoint(url))
})
test('LAN address and OpenAI base URL',async()=>{
  for(const ip of ['10.0.0.1','172.16.0.1','172.31.255.254','192.168.1.10']){
    const root='http://'+ip+':24000/v1'
    for(const suffix of ['','/','/decisions'])assert.equal(endpoint(root+suffix,'openai'),root+'/decisions')
    assert.equal(endpoint(root,'jev'),root)
  }
  for(const host of ['172.15.0.1','172.32.0.1','192.169.1.1','192.168.1.1.example.com','10.example.com','169.254.169.254'])assert.throws(()=>endpoint('http://'+host))
  const url='http://192.168.1.10:8080/v1'
  const ref=await reference('openai',url+'/decisions')
  assert.equal(await evaluate({resolve:r=>r===ref?{value:'fake'}:null},{...base,service:'openai',openaiUrl:url},'test',AbortSignal.timeout(1000),async dest=>{
    assert.equal(dest,url+'/decisions');return Response.json({answers:[{type:'predicate',name:'reply',probability:.99}]})
  }),true)
})
for(const service of Object.keys(defaults))test(service+' local HTTP protocol and isolated keys',async t=>{
  const requests=[];let score=.8,mode=200
  const server=createServer(async(req,res)=>{
    let text='';for await(const chunk of req)text+=chunk
    requests.push({method:req.method,path:req.url,headers:req.headers,body:JSON.parse(text)})
    res.writeHead(mode,mode===307?{location:'/changed'}:{})
    res.end(JSON.stringify({answers:service==='openai'?[{name:'reply',type:'predicate',probability:score}]:{reply:{type:'noul',noul:score,confidence:1}}}))
  })
  server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close())
  const url='http://127.0.0.1:'+server.address().port+'/decision'
  const ref=await reference(service,url)
  const creds={resolve:id=>id===ref?{value:'dummy'}:undefined}
  const config={...base,service,[service+'Url']:url,[service+'Model']:'private-model'}
  const run=(c=config)=>evaluate(creds,c,'sample',AbortSignal.timeout(2000))
  assert.equal(await run({...config,[service+'Url']:url+'/other'}),false);assert.equal(requests.length,0)
  assert.equal(await run(),true)
  const {method,path,headers,body}=requests[0]
  assert.equal(method,'POST');assert.equal(path,'/decision');assert.equal(body.model,'private-model')
  assert.equal(headers.authorization,service==='gemini'?undefined:'Bearer dummy')
  assert.equal(headers['x-goog-api-key'],service==='gemini'?'dummy':undefined)
  assert.equal(body[service==='jev'?'state':'input'],'sample')
  if(service==='openai'){assert.equal(body.questions[0].name,'reply');assert.equal(body.questions[0].type,'predicate')}else assert.equal(body.questions.reply.type,'noul')
  for(score of [0,.79,1.1,'1',null,undefined])assert.equal(await run(),false)
  for(mode of [403,307])await assert.rejects(run())
  assert.ok(requests.every(r=>r.path==='/decision'))
})
