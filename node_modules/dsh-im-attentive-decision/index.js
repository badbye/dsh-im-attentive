import z from '@deepseek-ai/schemastery'
import { decisions } from './routing.js'
import { defaults } from './providers.js'
import { registerTest } from './probe.js'
export const inject = ['im','credentials']
const fields = {}
for (const [service,[url,model]] of Object.entries(defaults)) {
  fields[service+'Url'] = z.string().default(url).volatile()
  fields[service+'Model'] = z.string().default(model).volatile()
}
export const Config = z.object({
  service: z.union(['jev','openai','gemini']).default('jev').volatile(),
  ...fields,
  threshold: z.number().min(0).max(1).default(0.8).volatile(),
  prompt: z.string().default('仅在有人明确向助手提问或接续助手刚才的答复时回复。闲聊、转发和不确定的情况保持沉默。').volatile(),
  historyCount: z.natural().min(0).max(10).default(0).volatile(),
  includeNames: z.boolean().default(false).volatile(),
})
export function apply(ctx, config) {
  ctx.inject(['connection'], child=>{registerTest(child)})
  decisions(ctx, () => Object.fromEntries(Object.entries(config).map(([k,v])=>[k,v.get()])))
}
