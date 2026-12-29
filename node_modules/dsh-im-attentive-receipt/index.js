import z from '@deepseek-ai/schemastery'
import { receipts } from './routing.js'
export const inject = ['im']
export const Config = z.object({
  emoji: z.string().default('OnIt').volatile().description('飞书表情代码，默认为 OnIt（处理中）。'),
})
export function apply(ctx, config) {
  receipts(ctx, () => Object.fromEntries(Object.entries(config).map(([k,v]) => [k,v.get()])))
}
