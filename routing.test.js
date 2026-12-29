import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decisions } from './decision/routing.js'
import { receipts } from './receipt/routing.js'
import { history } from './history/routing.js'

function fixture(overrides = {}, answer = 'YES') {
  const log = []
  const source = { id: 'app', dispatch: {}, writable: true }
  const chat = { key: 'lark:app|oc_test', ref: {type: 'group'} }
  const message = { key: 'lark:app|om_1', seq: 3, via: 'platform', text: 'help', chat, sender: {}, addressed: false, mentions: {users: []} }
  const bot = { platform: 'feishu', async createReaction(ref, emoji) { log.push([ref.id, emoji]) } }
  const event = { message, bot, source, async deliver() { log.push('deliver') } }
  const handlers=[], listeners=[]
  const ctx = {
    logger: { warn() { log.push('warn') } }, effect(f) { this.dispose = f() }, on(n,handler){ (n==='im/message'?handlers:listeners).push(handler) },
    parallel(n,event){return Promise.all(listeners.map(f=>f(event)))},
    skills: { register(s) { ctx.skill = s } }, systemPrompt: { section(s) { ctx.section = s } },
    im: { source: () => source, sessions: {of: () => ({ owner: 'dispatcher', chat: chat.key })},
      history: {before(key, seq, n) { log.push([key,seq,n]); return [] }},
      dispatchers: { async handle(e) { if (!e.message.addressed) return {kind:'ignored'}; await e.deliver(); return {kind:'handled'} } } },
    credentials:{async resolve(){return {value:'test'}}}
  }
  async function send(url,opts){
    const body=JSON.parse(opts.body)
    log.push(['jev',body.model])
    assert.match(body.questions.reply.instructions,/rule/)
    return Response.json({answers:{reply:{type:'noul',noul:answer==='YES'?.95:answer==='NO'?.1:answer}}})
  }
  const settings={acknowledge:true,emoji:'OnIt',historySkill:true,service:'jev',jevUrl:'https://example.invalid/test',jevModel:'jev-latest',threshold:.8,prompt:'rule',...overrides}
  if(settings.historySkill) history(ctx)
  if(settings.decide && settings.reverse) decisions(ctx,()=>settings,send)
  if(settings.acknowledge) receipts(ctx,()=>settings)
  if(settings.decide && !settings.reverse) decisions(ctx,()=>settings,send)
  const run = (next = () => ctx.im.dispatchers.handle(event)) => handlers.reduceRight((n,h)=>()=>h(event,n),next)()
  return {ctx, run, message, source, bot, log, event}
}
test('default ignores background chatter and provides scoped guidance',async()=>{
  const f=fixture(); await f.run(); assert.deepEqual(f.log,[])
  assert.match(f.ctx.skill.content,/im_history/); assert.match(f.ctx.section.text({agent:{session:{}}}),/lark-cli/)
  f.message.chat.key='qq:x|y'; assert.equal(f.ctx.section.text({agent:{session:{}}}),'')
})
for (const platform of ['lark','feishu']) test(platform+' acknowledges before delivery, once',async()=>{
  const f=fixture({decide:true}); f.message.addressed=true; f.bot.platform=platform
  const original=f.event.deliver; await f.run(); await f.run()
  assert.deepEqual(f.log,[['om_1','OnIt'],'deliver','deliver']); assert.equal(f.event.deliver,original)
})
test('YES dispatches without changing stored message',async()=>{
  const f=fixture({decide:true,historyCount:2}); await f.run()
  assert.deepEqual(f.log,[['lark:app|oc_test',3,2],['jev','jev-latest'],['om_1','OnIt'],'deliver']); assert.equal(f.message.addressed,false)
})
for(const answer of ['NO','YES indeed','']) test('reject '+answer,async()=>{
  const f=fixture({decide:true},answer); await f.run(); assert.deepEqual(f.log,[['jev','jev-latest']])
})
for(const answer of ['YES','NO']) for(const all of [true,false]) test('not addressed to bot, all='+all+' answer='+answer,async()=>{
  const f=fixture({decide:true},answer)
  f.message.mentions={self:false,all,users:all?[]:[{id:'other'}]}
  const stored=structuredClone(f.message)
  const outcome=await f.run()
  assert.deepEqual(f.log,answer==='YES'? [['jev','jev-latest'],['om_1','OnIt'],'deliver']:[['jev','jev-latest']])
  assert.equal(outcome.kind,answer==='YES'?'handled':'ignored')
  assert.deepEqual(f.message,stored)
})
test('other routes, bots, read-only and self mentions excluded',async()=>{
  for(const alter of [f=>f.bot.platform='qq',f=>f.message.sender.self=true,f=>f.source.writable=false,f=>f.message.mentions.self=true,f=>f.message.sender.isBot=true]){
    const f=fixture({decide:true}); alter(f); await f.run(); assert.deepEqual(f.log,[])
  }
  const f=fixture({decide:true}); await f.run(async()=>({kind:'handled'})); assert.deepEqual(f.log,[])
})
test('switches independent',async()=>{
  const f=fixture({historySkill:false,acknowledge:false}); f.message.addressed=true; await f.run()
  assert.equal(f.ctx.skill,undefined); assert.deepEqual(f.log,['deliver'])
})
test('failed reaction leaves delivery intact',async()=>{
  const f=fixture(); f.bot.createReaction=async()=>{throw Error()}; f.message.addressed=true; await f.run()
  assert.deepEqual(f.log,['warn','deliver'])
})
test('model failure stays silent',async()=>{
  const f=fixture({decide:true}); f.ctx.credentials.resolve=async()=>{throw Error()}; await f.run(); assert.deepEqual(f.log,['warn'])
})
test('stalled model is bounded',async t=>{
  t.mock.method(AbortSignal,'timeout',()=>AbortSignal.abort()); const f=fixture({decide:true}); await f.run(); assert.deepEqual(f.log,['warn'])
})
for (const reverse of [true,false]) for(let mask=0;mask<8;mask++) {
  test('component combination '+mask+' reverse='+reverse, async()=>{
    const f=fixture({historySkill:!!(mask&1),acknowledge:!!(mask&2),decide:!!(mask&4),reverse})
    assert.equal(!!f.ctx.skill,!!(mask&1));await f.run()
    const delivery=mask&2? [['om_1','OnIt'],'deliver']:['deliver']
    assert.deepEqual(f.log,mask&4 ? [['jev','jev-latest'],...delivery]:[])
    f.log.length=0;f.message.key='lark:app|om_2';f.message.addressed=true;await f.run()
    assert.deepEqual(f.log,mask&2?[['om_2','OnIt'],'deliver']:['deliver'])
  })
}