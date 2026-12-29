const MEMBER_TTL = 14 * 24 * 60 * 60 * 1000
// Cache only inside one plugin instance. Concurrent messages share the same lookup.
export function memberDirectory(im) {
  const cache = new Map()
  return function names(chat) {
    const hit = cache.get(chat)
    if (hit && hit.expires > Date.now()) return hit.pending
    cache.delete(chat)
    if (cache.size >= 64) cache.delete(cache.keys().next().value)
    const entry = { expires: Date.now() + MEMBER_TTL }
    entry.pending = (async () => {
      const byId = new Map()
      const signal = AbortSignal.timeout(1200)
      let cursor
      try {
        for (let page = 0; page < 5; page++) {
          signal.throwIfAborted()
          const {data, next} = await im.members(chat, cursor, 100, signal)
          for (const user of data) if (user.id && user.name) byId.set(user.id, user.name)
          if (!next || next === cursor) break
          cursor = next
        }
      } catch { entry.expires = Date.now() + 30000 }
      return byId
    })()
    cache.set(chat, entry)
    return entry.pending
  }
}

export async function decisionInput(im, names, config, message, selfId) {
  const chat = message.chat.key
  const recent = config.historyCount ? im.history.before(chat, message.seq, config.historyCount) : []
  const rows = [...recent, message]
  const display = new Map(), refs = new Map()
  const assistantId = selfId || rows.find(m=>m.sender?.self && m.sender.id)?.sender.id || ''
  const isSelf = user => !!user?.self || (!!assistantId && user?.id===assistantId)
  function identify(user) {
    const id = user?.id || (user?.self ? assistantId : '')
    if (config.includeNames && id && !isSelf(user)) {
      const name = typeof user.name==='string' ? user.name.trim() : ''
      if (!display.has(id)) display.set(id,'')
      if (name && name!==id) display.set(id,name.slice(0,64))
    }
    return id
  }
  function encode(m, i) {
    const sender = identify(m.sender)
    const mentions = new Set(m.mentions?.self && assistantId ? [assistantId] : [])
    for (const user of m.mentions?.users ?? []) {
      const id = identify(user)
      if (id) mentions.add(id)
    }
    const row = { id:'M'+(i+1), sender, self:isSelf(m.sender) || m.via==='self',
      text:m.text.slice(0, i===recent.length ? 4000 : 500),
      mentions:[...mentions], mentionsSelf:!!m.mentions?.self || mentions.has(assistantId), mentionsAll:!!m.mentions?.all }
    const delta = m.time - rows[i-1]?.time
    if (Number.isFinite(delta) && delta >= 0) row.gapSeconds = Math.round(delta/1000)
    if (m.quote) {
      const stored = refs.has(m.quote.key) ? undefined : im.history.get?.(m.quote.key)
      const sameChat = stored?.chat?.key === chat ? stored : undefined
      const author = sameChat?.sender ?? m.quote.sender
      row.replyTo = refs.get(m.quote.key) ?? refs.get(sameChat?.key) ?? {
        outsideHistory:true, sender:identify(author),
        self:sameChat?.via==='self' || isSelf(author) ? true : author?.id && assistantId ? false : null,
      }
    }
    if (m.key) refs.set(m.key, {id:row.id,sender,self:row.self})
    return row
  }
  const history = rows.map(encode)
  const current = history.pop()
  const input = {assistantId, history, current, mentionsOthers:current.mentions.some(id=>id!==assistantId), mentionsAll:current.mentionsAll}
  if (display.size) {
    if ([...display.values()].includes('')) {
      const roster = await names(chat)
      for (const [id,known] of display) {
        const name = roster.get(id)
        if (!known && typeof name==='string' && name.trim()!==id) display.set(id,name.trim().slice(0,64))
      }
    }
    input.names = Object.fromEntries(display)
  }
  return JSON.stringify(input)
}
