window.__ModuleLoader__.load({
  id: 'dsh-im-attentive-receipt',
  factory(require) {
    const {createElement: h, useEffect, useState} = require('react')
    const isReceipt = 'receipt' === 'receipt'
    const ns = isReceipt ? 'im-attentive' : 'im-attentive-decision'
    const zh = {
      receipt:'回复表情', route:'决策模型', manual:'手动填写模型 ID',
      readonly:'当前配置只读。', conflict:'设置已在其他位置更新。重新读取会丢弃当前草稿。', dirty:'有未保存的更改', historyHint2:'大于 0 时会把对应条数的同一聊天记录一并发给决策模型。',
      historySkill:'优先使用本地聊天记录', historyHint:'启用 im-chat-context 技能。本地记录不足时，可用飞书插件查询当前群。',
      acknowledge:'回复前添加表情', receiptHint:'消息交给回复会话前添加一次表情，需要机器人有添加表情权限。',
      emoji:'回执表情代码', emojiHint:'选择常用表情，或手动输入飞书支持的代码。区分大小写，不支持直接输入 👀。',
      decide:'群聊主动回复', decisionHint:'未 @ 机器人时，模型判断是否交给助手回复。消息始终保留在本地。当前消息和所选历史将发送给模型，可能产生费用。',
      provider:'服务商 ID', model:'决策模型 ID', prompt:'决策提示词', historyCount:'附带历史消息数（0–10）',
      choose:'选择已配置的模型或手动填写下方 ID', load:'正在读取设置…', saved:'已保存，新消息将使用此设置。', save:'保存设置', saving:'正在保存…', reset:'重新读取',
      invalid:'请填写服务商、模型和提示词，历史条数须为 0 到 10 的整数。', badEmoji:'请填写飞书表情代码，例如 OnIt，不能直接输入 emoji。',
      error:'未能读取或保存设置，请重新读取后重试。', codes:'查看飞书表情代码表', custom:'常用表情',
      OnIt:'处理中', Typing:'输入中', OK:'好的', THUMBSUP:'赞', DONE:'完成', THANKS:'感谢', THINKING:'思考',
    }
    const en = {
      receipt:'Reply reaction', route:'Decision model', manual:'Enter model IDs',
      readonly:'Read-only settings.', conflict:'Settings changed elsewhere. Reloading will discard this draft.', dirty:'Unsaved changes', historyHint2:'A positive number sends previous messages from this chat to the decision model.',
      historySkill:'Use local chat history first', historyHint:'Enable im-chat-context. Use the Feishu plugin for missing messages in this chat.',
      acknowledge:'React before replying', receiptHint:'React once before handing off to the session. Requires reaction permission.',
      emoji:'Reaction code', emojiHint:'Pick a suggestion or type a case-sensitive Feishu code. Raw emoji such as 👀 are unsupported.',
      decide:'Evaluate group messages without mentions', decisionHint:'Sends group messages that do not mention the bot to the selected model. Charges may apply. Direct messages and mentions are unaffected.',
      provider:'Provider ID', model:'Decision model ID', prompt:'Decision prompt', historyCount:'Previous messages (0–10)',
      choose:'Select a configured model or enter IDs below', load:'Loading…', saved:'Saved for new messages.', save:'Save settings', saving:'Saving…', reset:'Reload',
      badEmoji:'Enter a Feishu reaction code such as OnIt.', invalid:'Check the reaction code, decision model, prompt and history count (integer from 0 to 10).', error:'Could not load or save settings. Reload and retry.', codes:'Feishu reaction codes', custom:'Suggestions',
      OnIt:'On it', Typing:'Typing', OK:'OK', THUMBSUP:'Like', DONE:'Done', THANKS:'Thanks', THINKING:'Thinking',
    }
    const css = `
      .ia-panel {color:var(--dsw-alias-label-primary);font-size:14px;line-height:22px;padding:16px 0;container-type:inline-size}
      .ia-panel header,.ia-panel footer,.ia-panel .ia-line {display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .ia-panel strong {font-size:16px;font-weight:600}.ia-panel .ia-line {padding:12px 0}
      .ia-panel small,.ia-panel a {color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
      .ia-panel small {display:block;margin:4px 0}.ia-panel a{text-decoration:underline;text-underline-offset:3px}
      .ia-panel :is(button,input,select,textarea) {box-sizing:border-box;font:inherit;color:inherit;min-width:0;max-width:100%;height:34px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md,8px);padding:5px 10px;background:var(--dsw-alias-bg-layer-1)}
      .ia-panel :is(input,select,textarea):focus {outline:1px solid var(--dsw-alias-state-business-primary)}
      .ia-panel button,.ia-panel select {cursor:pointer}.ia-panel button:hover {background:var(--dsw-alias-interactive-bg-hover)}
      .ia-panel .ia-primary,.ia-panel .ia-primary:hover {color:var(--dsw-alias-label-primary-foreground);background:var(--dsw-alias-button-primary-fill);border:none;padding:5px 16px}
      .ia-panel button:disabled {opacity:.5;cursor:default}.ia-panel .ia-controls {display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:100%}
      .ia-panel input {width:160px}.ia-panel select {max-width:100%;width:210px}.ia-panel input[type=number] {width:80px}
      .ia-panel textarea {display:block;resize:vertical;width:100%;height:76px;margin-top:6px}.ia-panel footer {margin-top:8px;border-top:0.5px solid var(--dsw-alias-border-l2);padding-top:12px}
      .ia-panel .ia-model {width:min(340px,100%)}.ia-panel label {font-weight:500}.ia-panel :is(input,textarea,select) {font-weight:400}
      @container(max-width:470px){.ia-panel .ia-controls {width:100%}.ia-panel .ia-controls :is(select,input){flex:1;width:130px}.ia-panel .ia-model {width:100%}}
    `
    return {
      inject: ['slots','locale','remote','remote:settings','remote:models'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(ns, {zh,en}), 'im-attentive locale')
        const t = ctx.locale.bind(ns)
        const settings = ctx.remote.settings
        function Settings() {
          const [base, setBase] = useState(null), [v,set] = useState(null)
          const [busy,wait] = useState(false), [note,say] = useState('')
          const [custom,setCustom] = useState(false)
          const [models,catalog] = useState([])
          function accept(view) {
            if (!view || !view.value) throw Error(ns)
            setBase(view); set(view.value)
          }
          async function load() {
            wait(true); say('')
            try {
              const r = await settings.describe()
              if (!r.ok) throw Error()
              if (!r.value.writable) { say('readonly'); set(null); return }
              accept(r.value.namespaces.find(x => x.ns === ns))
            } catch { say('error') } finally { wait(false) }
          }
          useEffect(() => {
            load()
            if (!isReceipt) ctx.remote.models.catalog().then(r => {
              if (r.ok) catalog(r.value.groups.flatMap(g => g.models.map(m => ({provider:g.id,model:m.id,label:g.name+" / "+m.name}))))
            }).catch(() => {})
          },[])
          const edit = patch => { set(prev => ({...prev,...patch})); say('') }
          async function save() {
            const next = isReceipt ? {emoji:v.emoji.trim()} : {...v,model:v.model.trim(),provider:v.provider.trim(),historyCount:Number(v.historyCount)}
            if (isReceipt && !/^[A-Za-z0-9_]+$/.test(next.emoji)) return say('badEmoji')
            if (!isReceipt && (v.historyCount==='' || !Number.isInteger(next.historyCount) || next.historyCount<0 || next.historyCount>10 || !next.provider || !next.model || !next.prompt.trim())) return say('invalid')
            wait(true); say('')
            try {
              const patch = Object.fromEntries(Object.entries(next).filter(([k,val]) => val !== base.value[k]))
              const r = await settings.update(ns,patch,base.revision)
              if (!r.ok && r.error?.code === 'settings/conflict') return say('conflict')
              if (!r.ok || Object.keys(patch).some(k => r.value.value[k] !== next[k])) throw Error()
              accept(r.value); say('saved')
            } catch { say('error') } finally { wait(false) }
          }
          const button = (label,onClick,disabled=busy) => h('button',{type:'button',onClick,disabled},t(label))
          if (!v) return h('div',null,t(note || 'load'), note && button('reset',load))
          const manual = models.findIndex(m => m.provider===v.provider && m.model===v.model)
          const changed = JSON.stringify(v)!==JSON.stringify(base.value)
          const controls=(...nodes)=>h('div',{className:'ia-controls'},...nodes)
          const line=(label,control)=>h('div',{className:'ia-line'},h('label',null,t(label)),control)
          const input=(k,props={})=>h('input',{'aria-label':t(k),value:v[k],disabled:busy,placeholder:t(k),onChange:e=>edit({[k]:e.target.value}),...props})
          const codes=['OnIt','Typing','OK','THUMBSUP','DONE','THANKS','THINKING']
          return h('section',{className:'ia-panel'},h('style',null,css),
            h('header',null,h('strong',null,t(isReceipt?'receipt':'decide')),isReceipt&&h('a',{href:'https://open.feishu.cn/document/uAjLw4CM/ukTMukTMukTM/reference/im-v1/message-reaction/emojis-introduce',target:'_blank',rel:'noreferrer'},t('codes'))),
            isReceipt ? line('emoji',controls(h('select',{'aria-label':t('custom'),disabled:busy,value:codes.includes(v.emoji)?v.emoji:'',onChange:e=>edit({emoji:e.target.value})},
              h('option',{value:'',disabled:true},t('custom')),codes.map(c=>h('option',{key:c,value:c},t(c)+' · '+c))),input('emoji'))) : h('div',null,
              h('small',null,t('decisionHint')),line('route',h('select',{className:'ia-model','aria-label':t('route'),disabled:busy,value:custom?-1:manual,onChange:e=>{const m=models[e.target.value];setCustom(!m);if(m)edit({provider:m.provider,model:m.model})}},
                h('option',{value:-1},t('manual')),models.map((m,i)=>h('option',{key:i,value:i},m.label)))),
              (custom || manual<0) && controls(input('provider'),input('model')),
              h('label',null,t('prompt'),h('textarea',{value:v.prompt,disabled:busy,onChange:e=>edit({prompt:e.target.value})})),
              line('historyCount',input('historyCount',{type:'number',min:0,max:10,step:1}))),
            (changed || note || busy) && h('footer',null,h('small',{role:'status'},t(note || 'dirty')),controls(button('reset',load),
              h('button',{type:'button',className:'ia-primary',disabled:busy||!changed,onClick:save},t(busy?'saving':'save')))))
        }
        ctx.slots.inject('plugins.bundle.settings',()=>ctx.slots.register({
          name:'plugins.bundle.settings',id:ns,order:isReceipt?10:20,locale:ns,inject:()=>({})
        },({subject})=>subject?.kind==='bundle' && subject.pkg.name==='dsh-im-attentive' ? h(Settings) : null))
      }
    }
  }
})
