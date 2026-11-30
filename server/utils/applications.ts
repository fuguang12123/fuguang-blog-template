import { z } from 'zod'
import type { H3Event } from 'h3'

export const ApplicationInput = z.object({
  company: z.string().trim().min(1, '先填写公司名吧').max(100),
  anonymousName: z.string().trim().min(1).max(30).default('某公司'),
  role: z.string().trim().min(1, '先填写岗位吧').max(80),
  channel: z.string().trim().max(100).default(''),
  stage: z.number().int().min(0).max(5).default(0),
  boardColumn: z.enum(['applied', 'interview', 'waiting', 'offer']).default('applied'),
  result: z.enum(['active', 'ended', 'withdrawn']).default('active'),
  visibility: z.enum(['anonymous', 'public', 'hidden']).default('anonymous'),
  appliedAt: z.iso.date().default(shanghaiToday),
  notes: z.string().max(10_000).default(''),
}).superRefine((input, ctx) => {
  if (input.boardColumn === 'offer' && input.stage !== 5) ctx.addIssue({ code: 'custom', path: ['boardColumn'], message: '拿到 Offer 后才放进 Offer 列哦' })
})
export const ApplicationEventInput = z.object({
  applicationId: z.number().int().positive(),
  kind: z.enum(['assessment', 'interview', 'other']).default('interview'),
  title: z.string().trim().max(120).default(''),
  startsAt: z.iso.datetime({ offset: true }),
  status: z.enum(['scheduled', 'done', 'cancelled']).default('scheduled'),
  notes: z.string().max(5000).default(''),
})
export function applicationIdParam(event: H3Event) {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isSafeInteger(id) || id <= 0) throw createError({ statusCode: 400, statusMessage: '记录编号不正确' })
  return id
}
export function applicationValues(input: z.infer<typeof ApplicationInput>, history: { stage: number; at: string }[] = [], previousStage?: number) {
  return {
    ...input, boardColumn: input.stage === 5 ? 'offer' as const : input.boardColumn,
    stageHistory: previousStage === input.stage ? history : [...history, { stage: input.stage, at: new Date().toISOString() }],
    updatedAt: new Date(),
  }
}
