import { evaluate } from './providers.js'
import { decisionInput, memberDirectory } from './context.js'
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

export function decisions(ctx, current, send) {
  const lifetime = new AbortController()
  const names = memberDirectory(ctx.im)
  ctx.effect(() => () => lifetime.abort())
  ctx.on('im/message', async (event, next) => {
    const {message,source,deliver} = event
    if (message.addressed || message.mentions.self || !eligible(event)) return next()
    const config = current()
    // Give commands and other routing strategies priority. Keep stored admission facts intact.
    const result = await next()
    if (result.kind !== 'ignored' || result.reason ||
        !['group', 'topic', 'thread'].includes(message.chat.ref.type) || !message.text.trim()) return result
    try {
      if (!await bounded(lifetime.signal, 12000, async signal => {
        const text = await decisionInput(ctx.im, names, config, message, event.bot.selfId)
        signal.throwIfAborted()
        if (config.includeNames && !current().includeNames) return false
        return evaluate(ctx.credentials,config,text,signal,send)
      })) return result
    } catch {
      ctx.logger.warn('群消息决策失败或超时，跳过本条消息。请检查决策模型配置。')
      return result
    }
    if (JSON.stringify(config) !== JSON.stringify(current())) return result
    if (lifetime.signal.aborted || ctx.im.source(source.id) !== source) return result
    return ctx.im.dispatchers.handle({
      ...event, message: { ...message, addressed: true },

      async deliver(...args) {
        await ctx.parallel('im-attentive/receipt', event)
        return deliver(...args)
      },
    })
  })
}
