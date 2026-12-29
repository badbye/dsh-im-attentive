import {test} from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import {act,create} from 'react-test-renderer'
globalThis.IS_REACT_ACT_ENVIRONMENT=true
for (const kind of ['decision','receipt']) test(kind+' settings mount, save and reopen',async()=>{
  let plugin, Page, dict, node
  globalThis.window={__ModuleLoader__:{load(m){plugin=m.factory(()=>React)}}}
  const {Config}=await import('./'+kind+'/index.js')
  await import('./'+kind+'/client.js')
  const ns=kind==='decision'?'im-attentive-decision':'im-attentive'
  const view={ns,revision:0,value:Object.fromEntries(Object.entries(Config({})).map(([k,v])=>[k,v.get()]))}
  assert.ok(plugin.inject.includes('remote'))
  const settings={async describe(){return {ok:true,value:{namespaces:[view],writable:true}}},
    async update(key,patch,revision){assert.equal(key,ns);assert.equal(revision,view.revision);view.value={...view.value,...patch};view.revision++;return {ok:true,value:view}}}
  const keys=new Map()
  const credentials={
    async describe([ref]){return {ok:true,value:{[ref]:{configured:keys.has(ref),writable:true}}}},
    async set(ref,val){keys.set(ref,val);return {ok:true}},async unset(ref){keys.delete(ref);return {ok:true}}
  }
  const input=type=>node.root.findByProps({type})
  const ready=async()=>{for(let i=0;i<100;i++){await act(async()=>new Promise(r=>setTimeout(r,3)));if(!input('password').props.disabled)return}assert.fail('credentials unavailable')}
  const button=text=>node.root.findAllByType('button').find(el=>el.children[0]===text)
  let route,requests=0
  const {registerTest}=await import('./decision/probe.js')
  registerTest({connection:{fetch:{register(r){route=r}}},credentials:{resolve:ref=>({value:keys.get(ref)})}},async(url,opts)=>{
    requests++
    assert.equal(url,'http://192.168.1.10:8080/v1/decisions');assert.equal(opts.headers.Authorization,'Bearer dummy-lan')
    const body=JSON.parse(opts.body);assert.equal(body.model,'openai/gpt-6-luna');assert.deepEqual(JSON.parse(body.input).history,[])
    assert.ok(body.questions[0].instructions.includes('custom'))
    return Response.json({answers:[{name:'reply',type:'predicate',probability:.42}]})
  })
  const connection={rpc:{async call(channel,method,payload){
    assert.equal(channel+'/'+method,route.path)
    const res=await route.fetch(new Request('http://localhost'+route.path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({type:'client-request',rpcId:'test',method,payload})}))
    return (await res.json()).result
  }}}
  plugin.apply({connection,effect:f=>f(),locale:{register:(_,langs)=>{dict=langs.zh},bind:()=>k=>dict[k]},
    slots:{inject:(n,f)=>f(),register:(o,c)=>{assert.equal(o.name,'plugins.bundle.settings');assert.equal(o.id,ns);Page=c}},
    remote:{settings,credentials}})

  const open=()=>act(async()=>{node=create(React.createElement(Page,{subject:{kind:'bundle',pkg:{name:'dsh-im-attentive'}}}))})
  const change=async (el,value)=>act(async()=>el.props.onChange({target:{value}}))
  const save=()=>act(async()=>{await node.root.findByProps({className:'ia-primary'}).props.onClick()})
  await open()
  assert.equal(node.root.findAllByProps({role:'switch'}).length,0)
  if(kind==='receipt'){
    assert.equal(node.root.findAllByType('textarea').length,0)
    await change(node.root.findByType('select'),'OK');await save();assert.equal(view.value.emoji,'OK')
    await change(node.root.findByType('input'),'LGTM');await save()
  }else{
    assert.ok(plugin.inject.includes('remote:credentials'))
    const {defaults,reference}=await import('./decision/providers.js')
    const select=()=>node.root.findByType('select')
    const model=()=>node.root.findByProps({'aria-label':dict.model})
    for(const [id,[url,name]] of Object.entries(defaults)){
      await change(select(),id);await ready()
      assert.equal(input('url').props.value,url);assert.equal(model().props.value,name)
      assert.equal(input('password').props.value,'');assert.equal(input('password').props.placeholder,dict.missing)
      await change(input('password'),'discard');await change(input('url'),'https://test.invalid/'+id);await ready()
      assert.equal(input('password').props.value,'')
      await change(model(),'custom-'+id);await change(input('password'),'dummy-'+id)
      await change(node.root.findByType('textarea'),'custom');await save();await ready()
      assert.equal(keys.get(await reference(id,'https://test.invalid/'+id)),'dummy-'+id)
      assert.equal(view.value[id+'Model'],'custom-'+id);assert.ok(!JSON.stringify(view).includes('dummy-'))
    }
    const root='http://192.168.1.10:8080/v1'
    await change(select(),'openai');await change(model(),'openai/gpt-6-luna');await change(input('url'),root);await ready()
    assert.ok(JSON.stringify(node.toJSON()).includes(dict.unsafe))
    assert.ok(JSON.stringify(node.toJSON()).includes(root+'/decisions'))
    assert.equal(button(dict.test).props.disabled,true)
    await change(input('password'),'dummy-lan');assert.equal(node.root.findByProps({className:'ia-primary'}).props.disabled,false)
    const rev=view.revision;assert.equal(button(dict.test).props.disabled,false)
    await act(async()=>button(dict.test).props.onClick())
    assert.ok(JSON.stringify(node.toJSON()).includes('42.0% · '+dict.below))
    assert.equal(requests,1);assert.equal(view.revision,rev);assert.equal(keys.size,3)
    const update=settings.update;settings.update=async()=>({ok:false})
    await save();await ready();settings.update=update
    assert.equal(node.root.findByProps({role:'alert'}).children[0],dict.partial)
    await act(async()=>button(dict.test).props.onClick());assert.equal(node.root.findByProps({role:'alert'}).children[0],dict.partial)
    await save();await ready();assert.equal(view.value.openaiUrl,root+'/decisions')
    assert.equal(node.root.findAllByProps({role:'alert'}).length,0)
    assert.equal(view.value.openaiModel,'openai/gpt-6-luna')
    assert.equal(keys.get(await reference('openai',root+'/decisions')),'dummy-lan')
    assert.ok(!JSON.stringify(view).includes('dummy-lan'))
    assert.equal(input('password').props.value,'');await act(async()=>button(dict.test).props.onClick())
    assert.ok(JSON.stringify(node.toJSON()).includes('42.0% · '+dict.below));assert.equal(requests,3)
    await change(select(),'gemini');await ready();await save();await ready()
    await change(input('url'),'http://example.org');await change(select(),'jev');assert.equal(select().props.value,'gemini')
    await act(async()=>button(dict.official).props.onClick());await ready();assert.equal(input('password').props.placeholder,dict.missing)
    await act(async()=>button(dict.resetModel).props.onClick());assert.equal(model().props.value,defaults.gemini[1])
  }
  await act(async()=>node.unmount());await open()
  if(kind==='receipt')assert.equal(node.root.findByType('input').props.value,'LGTM')
  else{
    await ready();assert.equal(view.value.service,'gemini');assert.equal(node.root.findByType('textarea').props.value,'custom')
    assert.equal(input('password').props.placeholder,dict.stored);assert.equal(input('password').props.value,'')
    await act(async()=>button(dict.remove).props.onClick());await save();await ready();assert.equal(keys.size,3)
    assert.equal(input('password').props.placeholder,dict.missing)
  }
  await act(async()=>node.unmount())
})
