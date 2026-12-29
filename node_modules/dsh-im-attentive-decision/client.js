window.__ModuleLoader__.load({
  id:'dsh-im-attentive-decision',
  factory(require) {
    const {createElement:h,useState,useEffect}=require('react')
    const ns='im-attentive-decision'
    const defaults = {
      jev: ['https://api.typesafe.ai/v1/systemone','jev-latest'],
      openai: ['https://api.openai.com/v1/decisions','gpt-6-luna'],
      gemini: ['https://generativelanguage.googleapis.com/v1beta/decisions','gemini-decision-2'],
    }
    function endpoint(value,service) {
      const u = new URL(value)
      const local = ['localhost','127.0.0.1','[::1]'].includes(u.hostname)
      const lan = /^(?:10|192\.168|172\.(?:1[6-9]|2\d|3[01]))\./.test(u.hostname) && /^\d+(?:\.\d+){3}$/.test(u.hostname)
      if (u.username || u.password || u.search || u.hash || !(u.protocol==='https:' || (local || lan) && u.protocol==='http:')) throw Error('URL')
      if (service==='openai' && /\/v1\/?$/.test(u.pathname)) u.pathname=u.pathname.replace(/\/?$/,'/decisions')
      return u.href
    }
    async function reference(service,url,connection) {
      if(!globalThis.crypto?.subtle){
        const r=await connection.rpc.call('/api','im-attentive/test',{action:'reference',service,url},AbortSignal.timeout(5000))
        if(!r.ok||!r.value?.ref)throw Error('reference')
        return r.value.ref
      }
      const bytes = new TextEncoder().encode(endpoint(url,service))
      const hash = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes))
      return 'DSH_IM_'+service.toUpperCase()+'_'+Array.from(hash.slice(0,16),b=>b.toString(16).padStart(2,'0')).join('')
    }
    const labels={jev:'TypeSafe · Jev',openai:'OpenAI · GPT-6 Luna',gemini:'Google · Gemini Decisions'}
    const dictionaries={
      "zh": {
        "title": "群聊主动回复",
        "service": "决策服务",
        "model": "模型 ID",
        "url": "完整 API 地址",
        "resetModel": "恢复默认模型",
        "official": "恢复官方地址",
        "prompt": "判断规则",
        "threshold": "回复概率阈值",
        "historyCount": "附带历史消息数",
        "includeNames": "附带群成员显示名",
        "nameHint": "决策服务会收到消息涉及的真实 Open ID。开启后还会附带显示名，查不到时留空。群成员信息缓存 14 天。关闭后正文仍可能包含姓名。",
        "info": "只向当前选中的服务发送未 @ 机器人的群消息和所选历史，可能产生费用。低于阈值时只保留本地记录。",
        "stored": "已配置，留空保留原密钥",
        "missing": "请输入该地址的 API Key",
        "lookup": "检查凭据中…",
        "unknown": "暂时无法确认已存密钥。可直接填写新密钥测试或保存，留空测试会尝试使用已存密钥。",
        "keyError": "无法写入凭据库，请检查写入权限后重试。输入已保留。",
        "keyReadonly": "凭据库只读。新密钥仅可测试，清空输入后可保存其他设置。",
        "remove": "清除密钥",
        "undo": "撤销清除",
        "removing": "保存后清除此地址的密钥，停止调用当前服务。",
        "security": "密钥由 DSH 凭据库保存，按服务和地址隔离。请仅填写可信地址，切换地址或服务会清空未保存的密钥输入。",
        "noKey": "此地址尚未配置密钥。请填写 API Key 后测试。",
        "test": "测试调用",
        "testing": "测试中…",
        "hint": "测试仅发送固定示例，可能产生费用。不会保存设置、查询群成员或发送真实聊天记录和显示名。",
        "success": "调用成功，示例回复概率 ",
        "above": "达到阈值",
        "below": "低于阈值",
        "auth": "鉴权失败，请检查 API Key 和权限。",
        "path": "未找到接口，请确认网关支持该决策路径。",
        "limit": "请检查额度或稍后重试。",
        "http": "调用失败，请检查接口地址和模型 ID。",
        "network": "连接失败，请检查地址、网络或证书。",
        "format": "未返回有效概率，请检查网关是否支持该决策协议。",
        "timeout": "测试超时（12 秒）。",
        "transport": "无法连接插件，请重启 Desktop 后重试。",
        "load": "正在加载…",
        "save": "保存设置",
        "saving": "保存中…",
        "reload": "重新读取",
        "saved": "已保存",
        "error": "读取或保存失败，请重新读取并检查凭据状态。",
        "invalid": "检查模型、判断规则、阈值（0–1）和历史条数（0–10）。",
        "address": "请使用 HTTPS，或本机、内网私有 IPv4 的 HTTP 地址。不能包含账号、查询参数或片段。",
        "unsafe": "HTTP 会明文传输 API Key 和群消息，请仅在可信网络使用。",
        "target": "实际请求地址",
        "partial": "密钥已更新，但设置未保存。请重新读取后核对。",
        "readonly": "当前配置只读。"
      },
      "en": {
        "title": "Proactive group replies",
        "service": "Decision service",
        "model": "Model ID",
        "url": "Full API URL",
        "resetModel": "Restore default model",
        "official": "Restore official URL",
        "prompt": "Decision rules",
        "threshold": "Reply probability threshold",
        "historyCount": "Previous messages",
        "includeNames": "Include member display names",
        "nameHint": "The decision service receives real Open IDs. Enable this to include display names when available. Missing names stay blank. Member data is cached for 14 days. Message text may still contain names when disabled.",
        "info": "Only the selected service receives group messages that do not mention the bot and the chosen history. Charges may apply. Below the threshold, messages stay in local history.",
        "stored": "Configured • leave blank to keep",
        "missing": "Enter an API key for this URL",
        "lookup": "Checking credentials…",
        "unknown": "Could not check stored keys. Enter a new key to test or save, or leave blank to test the stored key.",
        "keyError": "Could not write the key. Check credential permissions and retry. Your input is preserved.",
        "keyReadonly": "Credentials are read-only. You can test a new key. Clear the input to save other settings.",
        "remove": "Clear key",
        "undo": "Undo removal",
        "removing": "Saving will clear the key for this URL and stop requests.",
        "security": "DSH stores keys separately for each service and URL. Only enter trusted URLs. Switching services or URLs clears unsaved key input.",
        "noKey": "Enter a key for this address to test.",
        "test": "Test request",
        "testing": "Testing…",
        "hint": "Testing sends a fixed example and may incur charges. It does not save settings, look up members, or send chat history or display names.",
        "success": "Success. Sample probability ",
        "above": "at or above threshold",
        "below": "below threshold",
        "auth": "Check the API key and permissions.",
        "path": "Check whether the gateway supports this decision path.",
        "limit": "Check quota or retry later.",
        "http": "Check the endpoint and model ID.",
        "network": "Check the network, URL or certificate.",
        "format": "No valid probability. Check the decision protocol.",
        "timeout": "Request timed out (12 s).",
        "transport": "Could not contact the plugin. Restart Desktop and retry.",
        "load": "Loading…",
        "save": "Save settings",
        "saving": "Saving…",
        "reload": "Reload",
        "saved": "Saved",
        "error": "Could not load or save. Reload and check the credential status.",
        "invalid": "Check model, rules, threshold (0–1) and history count (0–10).",
        "address": "Use HTTPS or HTTP on localhost or a private IPv4 address. Omit credentials, query and fragment.",
        "unsafe": "HTTP sends your API key and messages in clear text. Use only on trusted networks.",
        "target": "Request URL",
        "partial": "Key updated but settings were not saved. Reload to review.",
        "readonly": "Settings are read-only."
      }
    }
    const css = `
      .ia-decisions {color:var(--dsw-alias-label-primary);font-size:14px;line-height:22px;padding:16px 0;container-type:inline-size}
      .ia-decisions header,.ia-decisions footer,.ia-decisions .ia-line {display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .ia-decisions strong {font-size:16px;font-weight:600}.ia-decisions .ia-line {padding:12px 0}
      .ia-decisions small,.ia-decisions a {color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
      .ia-decisions small {display:block;margin:4px 0}.ia-decisions a{text-decoration:underline;text-underline-offset:3px}
      .ia-decisions :is(button,input,select,textarea) {box-sizing:border-box;font:inherit;color:inherit;min-width:0;max-width:100%;height:34px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md,8px);padding:5px 10px;background:var(--dsw-alias-bg-layer-1)}
      .ia-decisions :is(input,select,textarea):focus {outline:1px solid var(--dsw-alias-state-business-primary)}
      .ia-decisions button,.ia-decisions select {cursor:pointer}.ia-decisions button:hover {background:var(--dsw-alias-interactive-bg-hover)}
      .ia-decisions .ia-primary,.ia-decisions .ia-primary:hover {color:var(--dsw-alias-label-primary-foreground);background:var(--dsw-alias-button-primary-fill);border:none;padding:5px 16px}
      .ia-decisions button:disabled {opacity:.5;cursor:default}.ia-decisions .ia-controls {display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:100%}
      .ia-decisions input {width:160px}.ia-decisions select {max-width:100%;width:210px}.ia-decisions input[type=number] {width:80px}
      .ia-decisions textarea {display:block;resize:vertical;width:100%;height:76px;margin-top:6px}.ia-decisions footer {margin-top:8px;border-top:0.5px solid var(--dsw-alias-border-l2);padding-top:12px}
      .ia-decisions .ia-model {width:min(340px,100%)}.ia-decisions label {font-weight:500}.ia-decisions :is(input,textarea,select) {font-weight:400}
      @container(max-width:470px){.ia-decisions .ia-controls {width:100%}.ia-decisions .ia-controls :is(select,input){flex:1;width:130px}.ia-decisions .ia-model {width:100%}}
      .ia-decisions .ia-wide {width:100%}
      .ia-decisions .ia-line {padding:7px 0}
      .ia-decisions .ia-key {flex:1;min-width:min(220px,100%)}
    `
    return {
      inject:['slots','connection','locale','remote','remote:settings','remote:credentials'],
      apply(ctx) {
        ctx.effect(()=>ctx.locale.register(ns,dictionaries),'decision locale')
        const t=ctx.locale.bind(ns)
        const {settings,credentials}=ctx.remote
        function Settings() {
          const [base,accept]=useState(null), [v,set]=useState(null)
          const [busy,wait]=useState(false), [note,say]=useState('')
          const [partial,setPartial]=useState(false)
          const [secret,key]=useState(''), [removed,remove]=useState(false)
          const [status,show]=useState(null)
          const service=v?.service, url=v?.[service+'Url'], modelKey=service+'Model'
          let target
          try{target=endpoint(url,service)}catch{}
          const scope=service+'|'+target
          const info=status?.scope===scope?status:null
          function clear(){key('');remove(false);say('')}
          function edit(k,value){
            if(k==='service'){
              try{endpoint(url)}catch{return say('address')}
              if(!v[modelKey].trim())return say('invalid')
            }
            if(k==='service')clear()
            if(k===service+'Url'){
              let nextTarget
              try{nextTarget=endpoint(value,service)}catch{}
              if(!nextTarget||nextTarget!==target)clear()
            }
            say('');set(prev=>({...prev,[k]:value}))
          }
          async function load(){
            wait(true);say('load')
            try {
              const result=await settings.describe()
              if(!result.ok)throw Error()
              if(!result.value.writable){set(null);say('readonly');return}
              const view=result.value.namespaces.find(x=>x.ns===ns)
              if(!view?.value)throw Error()
              clear();accept({...view});set(view.value);setPartial(false)
            } catch {say('error')} finally {wait(false)}
          }
          useEffect(()=>{load()},[])
          useEffect(()=>{
            if(!base||!target)return
            let live=true
            show(null)
            const timer=setTimeout(()=>{if(live)show({scope,error:'unknown'})},5000)
            async function check(){
              try{
                const ref=await reference(service,target,ctx.connection)
                if(!live)return
                const r=await credentials.describe([ref])
                if(!r.ok || !r.value[ref])throw Error()
                if(live)show({scope,configured:r.value[ref].configured,writable:r.value[ref].writable})
              }catch{if(live)show({scope,error:'unknown'})}finally{clearTimeout(timer)}
            }
            check();return ()=>{live=false;clearTimeout(timer)}
          },[scope,base])
          async function testCall(){
            if(busy||removed)return
            if(!target)return say('address')
            if(!v[modelKey].trim()||!v.prompt.trim()||v.threshold===''||!(v.threshold>=0&&v.threshold<=1))return say('invalid')
            wait(true);say('testing')
            try{
              const draft={service,url,model:v[modelKey],key:secret.trim(),prompt:v.prompt}
              const r=await ctx.connection.rpc.call('/api','im-attentive/test',draft,AbortSignal.timeout(15000))
              if(!r.ok||!r.value)return say('transport')
              const {code,score,status}=r.value
              if(code==='success')say({text:t('success')+(score*100).toFixed(1)+'% · '+t(score>=Number(v.threshold)?'above':'below')})
              else say({text:(status?'HTTP '+status+' · ':'')+t(code)})
            }catch{say('transport')}finally{wait(false)}
          }
          async function save(){
            if(busy)return
            if(!target)return say('address')
            const next={...v,[modelKey]:v[modelKey].trim(),[service+'Url']:endpoint(url,service),threshold:Number(v.threshold),historyCount:Number(v.historyCount)}
            if(!next[modelKey]||!v.prompt.trim()||v.threshold===''||!(next.threshold>=0&&next.threshold<=1)||v.historyCount===''||!Number.isInteger(next.historyCount)||next.historyCount<0||next.historyCount>10)return say('invalid')
            for(const id of Object.keys(defaults)){
              if(id!==service && next[id+'Model']===base.value[id+'Model'] && next[id+'Url']===base.value[id+'Url'])continue
              if(!next[id+'Model'].trim())return say('invalid')
              try{next[id+'Url']=endpoint(next[id+'Url'])}catch{return say('address')}
              next[id+'Model']=next[id+'Model'].trim()
            }
            wait(true);say('saving');let committed=false
            try{
              if(removed||secret.trim()){
                const ref=await reference(service,target,ctx.connection)
                const r=removed?await credentials.unset(ref):await credentials.set(ref,secret.trim())
                if(!r.ok)throw Error()
                committed=true;key('');remove(false)
              }
              const patch=Object.fromEntries(Object.entries(next).filter(([k,x])=>base.value[k]!==x))
              const r=Object.keys(patch).length?await settings.update(ns,patch,base.revision):{ok:true,value:{...base}}
              if(!r.ok||Object.keys(patch).some(k=>r.value.value[k]!==next[k]))throw Error()
              accept(r.value);set(r.value.value);clear();say('saved');setPartial(false)
            }catch{
              if(committed){accept({...base});setPartial(true);say('')}else say(removed||secret.trim()?'keyError':'error')
            }finally{wait(false)}
          }
          const button=(id,fn,off=false)=>h('button',{type:'button',disabled:busy||off,onClick:fn},t(id))
          if(!v)return h('div',null,t(note||'load'),note&&button('reload',load))
          const field=(k,props={})=>h('input',{'aria-label':props['aria-label']||t(k),value:v[k],disabled:busy,onChange:e=>edit(k,e.target.value),...props})
          const line=(k,x)=>h('div',{className:'ia-line'},h('span',null,t(k)),x)
          const dirty=removed||!!secret.trim()||Object.keys(v).some(k=>v[k]!==base.value[k])
          return h('section',{className:'ia-decisions'},h('style',null,css),
            h('strong',null,t('title')),h('small',null,t('info')),
            line('service',h('select',{'aria-label':t('service'),className:'ia-model',value:service,disabled:busy,onChange:e=>edit('service',e.target.value)},
              Object.entries(labels).map(([id,name])=>h('option',{key:id,value:id},name)))),
            line('model',button('resetModel',()=>edit(modelKey,defaults[service][1]),v[modelKey]===defaults[service][1])),
            field(modelKey,{'aria-label':t('model'),className:'ia-wide',spellCheck:false}),
            line('url',button('official',()=>edit(service+'Url',defaults[service][0]),url===defaults[service][0])),
            field(service+'Url',{'aria-label':t('url'),type:'url',spellCheck:false,className:'ia-wide'}),
            target && target!==url && h('small',{style:{overflowWrap:'anywhere'}},t('target')+' · '+target),
            target?.startsWith('http:') && h('small',{role:'status'},t('unsafe')),
            info?.writable===false && h('small',{role:'status'},t('keyReadonly')),
            h('div',{className:'ia-line'},h('span',null,'API Key'),h('input',{type:'password',autoComplete:'new-password',spellCheck:false,
              'aria-label':'API Key',className:'ia-key',value:secret,disabled:busy||removed,placeholder:t(info?.configured?'stored':'missing'),
              onChange:e=>{key(e.target.value);say('')}}),
              info?.configured && info.writable && button(removed?'undo':'remove',()=>{key('');remove(!removed);say('')})),
            h('small',null,t('security')),
            (!target||!info||info.error||removed||!info.configured&&!secret.trim()) && h('small',{role:'status'},t(!target?'address':!info?'lookup':info.error||(removed?'removing':'noKey'))),
            h('label',null,t('prompt'),h('textarea',{value:v.prompt,disabled:busy,onChange:e=>edit('prompt',e.target.value)})),
            line('threshold',field('threshold',{type:'number',min:0,max:1,step:0.01})),
            line('historyCount',field('historyCount',{type:'number',min:0,max:10,step:1})),
            h('label',{className:'ia-line'},t('includeNames'),h('input',{type:'checkbox',checked:!!v.includeNames,disabled:busy,style:{width:18,height:18,padding:0,cursor:'pointer'},onChange:e=>edit('includeNames',e.target.checked)})),
            h('small',null,t('nameHint')),
            h('small',null,t('hint')),
            partial && h('small',{role:'alert'},t('partial')),
            h('footer',null,h('small',{role:'status'},note?.text||(note?t(note):'')),h('div',{className:'ia-controls'},button('reload',load),
              button(note==='testing'?'testing':'test',testCall,removed||!target||(!secret.trim()&&info?.configured===false)),
              h('button',{type:'button',className:'ia-primary',disabled:busy||!dirty||!target||(info?.writable===false&&!!secret.trim()),onClick:save},t('save')))))
        }
        ctx.slots.inject('plugins.bundle.settings',()=>ctx.slots.register({name:'plugins.bundle.settings',id:ns,order:20,locale:ns,inject:()=>({})},
          ({subject})=>subject?.kind==='bundle'&&subject.pkg.name==='dsh-im-attentive'?h(Settings):null))
      }
    }
  }
})
