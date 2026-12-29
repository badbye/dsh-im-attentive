import assert from 'node:assert/strict'
import {test} from 'node:test'
import {testDecision} from './decision/probe.js'
import {defaults} from './decision/providers.js'
for(const [service,[url,model]] of Object.entries(defaults))test('test request: '+service,async()=>{
  const draft={service,url,model,prompt:'help',key:'fake'}
  const run=(send,values=draft,signal=AbortSignal.timeout(2000))=>testDecision({resolve:()=>undefined},values,signal,send)
  assert.equal((await run(()=>{throw Error()},{...draft,key:''})).code,'noKey')
  for(const [status,code] of [[401,'auth'],[403,'auth'],[404,'path'],[429,'limit'],[500,'http']]){
    assert.deepEqual(await run(()=>new Response('private text',{status})),{code,status})
  }
  assert.deepEqual(await run(()=>Response.json({answers:{}})),{code:'format'})
  assert.deepEqual(await run(()=>new Response('invalid')),{code:'format'})
  assert.deepEqual(await run(()=>{throw Error('private text')}),{code:'network'})
  assert.deepEqual(await run(()=>null,draft,AbortSignal.abort()),{code:'timeout'})
  const answers=service==='openai'?[{name:'reply',type:'predicate',probability:0}]:{reply:{type:'noul',noul:0}}
  assert.deepEqual(await run(()=>Response.json({answers})),{code:'success',score:0})
})
