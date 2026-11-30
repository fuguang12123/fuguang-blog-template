export const APPLICATION_STAGES = ['投递', '测评 / 笔试', '一面', '二面', 'HR 面', 'Offer'] as const
export const APPLICATION_COLUMNS = [
  { key: 'applied', label: '已投递' }, { key: 'interview', label: '面试中' },
  { key: 'waiting', label: '等结果' }, { key: 'offer', label: 'Offer' },
] as const
export const APPLICATION_RESULTS = { active: '进行中', ended: '已结束', withdrawn: '主动撤回' } as const
export const APPLICATION_VISIBILITY = { anonymous: '匿名', public: '公开', hidden: '隐藏' } as const
export const APPLICATION_EVENT_KINDS = { assessment: '测评 / 笔试', interview: '面试', other: '其他安排' } as const
export type ApplicationColumn = typeof APPLICATION_COLUMNS[number]['key']
export type ApplicationResult = keyof typeof APPLICATION_RESULTS
export type ApplicationVisibility = keyof typeof APPLICATION_VISIBILITY

export function shanghaiToday() { return new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10) }
export function shanghaiDateTime(value: string | Date) {
  return new Date(new Date(value).getTime() + 8 * 3600_000).toISOString().slice(0, 16).replace('T', ' ')
}
