export type StagePrivateDetail = {
  company: string
  role: string
  status: string
  nextStep: string
  timeKind: string
  deadline: string | null
  startsAt: string | null
  recordDate: string
  sourceUpdatedAt: string
}
export type StagePrivateRow = { id: number; alias: string; result: string; detail: StagePrivateDetail | null }
