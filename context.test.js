import {test} from 'node:test'
import assert from 'node:assert/strict'
import {decisionInput,memberDirectory} from './decision/context.js'

const chat={key:'group-private'}
function msg(seq,id,extra={}) {
  return {chat,seq,key:'om_'+seq,time:seq*15000,text:'hello',sender:{id,self:id==='assistant'},...extra}
}
function fixture(history,current,members) {
  const im={history:{before:(key,seq,count)=>{
    assert.equal(key,chat.key);assert.equal(seq,current.seq);return history.slice(-count)
  },get:key=>history.find(m=>m.key===key)},members}
  const names=memberDirectory(im)
  return async (includeNames=false,historyCount=10)=>JSON.parse(await decisionInput(im,names,{historyCount,includeNames},current,'assistant'))
}
test('ten rows plus current use Open IDs and explicit assistant flags even with names disabled',async()=>{
  const history=Array.from({length:10},(_,i)=>msg(i+1,i%2?'ou_b':'ou_a'))
  history[0].mentions={self:true,users:[{id:'assistant'}]}
  history[1]=msg(2,'assistant',{quote:{key:'om_1'}})
  history[2].text='x'.repeat(600)
  const current=msg(11,'ou_a',{text:'@ou_b 看看',mentions:{users:[{id:'ou_b',name:'小王'}],all:true},quote:{key:'om_2'}})
  let calls=0
  const run=fixture(history,current,async()=>{calls++;return {data:[]}})
  const result=await run()
  assert.equal(calls,0);assert.equal(result.history.length,10)
  assert.equal(result.assistantId,'assistant')
  assert.deepEqual(result.history[0].mentions,['assistant'])
  assert.equal(result.history[0].mentionsSelf,true)
  assert.equal(result.history[0].self,false)
  assert.equal(result.history[1].self,true)
  assert.equal(result.history[0].gapSeconds,undefined)
  assert.deepEqual(result.history[1].replyTo,{id:'M1',sender:'ou_a',self:false})
  assert.equal(result.history[2].text.length,500)
  assert.deepEqual(result.current,{id:'M11',sender:'ou_a',self:false,text:'@ou_b 看看',mentions:['ou_b'],mentionsSelf:false,mentionsAll:true,gapSeconds:15,replyTo:{id:'M2',sender:'assistant',self:true}})
  assert.doesNotMatch(JSON.stringify(result),/om_|小王|group-private/)
  assert.equal(current.text,'@ou_b 看看')
})
test('duplicate names keep separate identities, concurrent lookups share pages and unrelated people stay local',async()=>{
  const cursors=[]
  const run=fixture([msg(1,'ou_a')],msg(2,'ou_b'),async(key,cursor,limit,signal)=>{
    assert.equal(key,chat.key);assert.equal(limit,100);signal.throwIfAborted();cursors.push(cursor)
    return cursor?{data:[{id:'ou_b',name:'小王'}]}:{data:[{id:'ou_a',name:'小王'},{id:'ou_c',name:'无关成员'}],next:'p2'}
  })
  for(const result of await Promise.all([run(true),run(true)])){
    assert.deepEqual(result.names,{ou_a:'小王',ou_b:'小王'})
    assert.notEqual(result.current.sender,result.history[0].sender)
  }
  assert.equal((await run(false)).names,undefined);await run(true)
  assert.deepEqual(cursors,[undefined,'p2'])
})
test('zero history omits quoted text, missing directory permission leaves name blank',async()=>{
  const run=fixture([msg(1,'assistant',{text:'secret'})],msg(2,'ou_a',{quote:{key:'om_1',text:'secret'}}),async()=>{throw Error('denied')})
  const result=await run(true,0)
  assert.deepEqual(result.history,[]);assert.deepEqual(result.names,{ou_a:''})
  assert.deepEqual(result.current.replyTo,{outsideHistory:true,sender:'assistant',self:true})
  assert.doesNotMatch(JSON.stringify(result),/secret|om_1/)
})
test('unavailable IDs, cross-chat quotes and reversed times cannot create false associations',async()=>{
  const run=fixture([msg(1,'other',{chat:{key:'different'}}),msg(2,'')],msg(3,'',{quote:{key:'om_1'},time:1}))
  const result=await run(false,1)
  assert.equal(result.current.sender,'');assert.equal(result.current.replyTo.sender,'')
  assert.equal(result.current.replyTo.self,null)
  assert.equal(result.current.gapSeconds,undefined)
})
test('assistant ID identifies own messages, other bots and lookalike names do not',async()=>{
  const history=[msg(1,'assistant',{sender:{id:'assistant'}}),msg(2,'ou_other',{sender:{id:'ou_other',isBot:true,name:'助手'}})]
  const run=fixture(history,msg(3,'ou_member',{quote:{key:'om_old',sender:{id:'assistant'}}}),async()=>({data:[]}))
  const result=await run(true)
  assert.deepEqual(result.history.map(m=>m.self),[true,false])
  assert.equal(result.current.replyTo.self,true)
  assert.deepEqual(result.names,{ou_other:'助手',ou_member:''})
})
test('member cache expires at 14 days and retries failures after 30 seconds',async t=>{
  let now=0,calls=0
  t.mock.method(Date,'now',()=>now)
  const run=fixture([],msg(1,'ou_a'),async()=>{
    if (++calls===1) throw Error('unavailable')
    return {data:[{id:'ou_a',name:'成员'+calls}]}
  })
  assert.equal((await run(true)).names.ou_a,'')
  now=30000
  assert.equal((await run(true)).names.ou_a,'成员2')
  now+=14*86400000-1
  assert.equal((await run(true)).names.ou_a,'成员2')
  now++
  assert.equal((await run(true)).names.ou_a,'成员3')
})
