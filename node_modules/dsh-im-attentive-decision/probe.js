import { defaults, endpoint, reference, requestScore } from './providers.js'

// The connection service restricts exact Fetch routes to authenticated owner peers.
export function registerTest(ctx,send=fetch){
  ctx.connection.fetch.register({
    path:'/api/im-attentive/test',methods:['POST'],requestBody:'buffered',
    async fetch(req){
      if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return new Response(null,{status:415})
      const msg=await req.json().catch(()=>null)
      if(msg?.type!=='client-request'||msg.method!=='im-attentive/test'||typeof msg.rpcId!=='string')return new Response(null,{status:400})
      const value=msg.payload?.action==='reference'
        ? await credentialReference(msg.payload)
        : await testDecision(ctx.credentials,msg.payload,req.signal,send)
      return Response.json({type:'server-response',rpcId:msg.rpcId,result:{ok:true,value}})
    },
  })
}

// Clients without Web Crypto use the same URL binding as live requests.
async function credentialReference({service,url}){
  if(typeof service!=='string'||!Object.hasOwn(defaults,service)||typeof url!=='string')return {code:'invalid'}
  try{return {ref:await reference(service,url)}}catch{return {code:'address'}}
}

export async function testDecision(credentials,draft,caller,send=fetch){
  const {service,url,model,key='',prompt}=draft??{}
  if(typeof service!=='string'||!Object.hasOwn(defaults,service)||typeof key!=='string'||
    ![url,model,prompt].every(s=>typeof s==='string'&&s.trim()))return {code:'invalid'}
  try{endpoint(url,service)}catch{return {code:'address'}}
  const config={service,prompt,[service+'Url']:url,[service+'Model']:model}
  const input=JSON.stringify({assistantId:'ou_example_bot',history:[],current:{id:'M1',sender:'ou_example_member',self:false,text:'助手，请帮忙把 45 分钟换算成秒。',mentions:[],mentionsSelf:false,mentionsAll:false},mentionsOthers:false,mentionsAll:false})
  const signal=AbortSignal.any([caller,AbortSignal.timeout(12000)])
  try{
    const source=key.trim()?{resolve:()=>({value:key.trim()})}:credentials
    const score=await requestScore(source,config,input,signal,send)
    return score===false?{code:'noKey'}:Number.isFinite(score)?{code:'success',score}:{code:'format'}
  }catch(e){
    if(signal.aborted)return {code:'timeout'}
    if(e.status)return {code:[401,403].includes(e.status)?'auth':e.status===404?'path':e.status===429?'limit':'http',status:e.status}
    return {code:e instanceof SyntaxError?'format':'network'}
  }
}
