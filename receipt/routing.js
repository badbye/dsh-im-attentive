async function bounded(parent, ms, task) {
  const signal = AbortSignal.any([parent, AbortSignal.timeout(ms)])
  signal.throwIfAborted()
  let abort
  const expired = new Promise((_, reject) => {
    abort = () => reject(signal.reason)
    signal.addEventListener('abort', abort, { once: true })
  })
  try { return await Promise.race([task(signal), expired]) }
  finally { signal.removeEventListener('abort', abort) }
}

function eligible({message,bot,source}) {
  return ['feishu','lark'].includes(bot.platform) && source.writable && source.dispatch &&
    message.via === 'platform' && !message.sender.self && !message.sender.isBot
}

export function receipts(ctx, current) {
  const lifetime = new AbortController(), seen = new Set()
  ctx.effect(() => () => lifetime.abort())
  ctx.on('im-attentive/receipt', async event => {
    if (!eligible(event) || lifetime.signal.aborted) return
    const {message, bot} = event
    if (seen.has(message.key)) return
    const config = current()
    seen.add(message.key)
    if (seen.size > 4096) seen.delete(seen.values().next().value)
    try {
      const id = message.key.slice(message.key.indexOf('|') + 1)
      const emoji = config.emoji.trim() || 'OnIt'
      await bounded(lifetime.signal, 2500, async () => bot.createReaction({ id, chat: message.chat.ref }, emoji))
    } catch { ctx.logger.warn('添加飞书回执失败或超时，继续投递。请检查表情代码和机器人权限。') }
  })
  ctx.on('im/message', async (event, next) => {
    if (!event.message.addressed || !eligible(event)) return next()
    const {deliver} = event
    event.deliver = async (...args) => {
      await ctx.parallel('im-attentive/receipt', event)
      return deliver(...args)
    }
    try { return await next() } finally { event.deliver = deliver }
  })
}
