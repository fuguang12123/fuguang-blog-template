import { readFile, writeFile } from 'node:fs/promises'
import { parseEnv } from 'node:util'
const args = process.argv.slice(2)
const option = (key) => args[args.indexOf(key) + 1]
for (const key of ['--base-url', '--input', '--env-file', '--audit']) if (!args.includes(key) || !option(key)) throw new Error(`Missing ${key}`)
const origin = new URL(option('--base-url'))
if (origin.username || origin.password || origin.search || origin.hash || origin.pathname !== '/') throw new Error('Expected an origin without credentials or path')
if (origin.protocol !== 'https:' && !(origin.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname))) throw new Error('Private writes require HTTPS or a local SSH tunnel')
const input = JSON.parse(await readFile(option('--input'), 'utf8'))
if (!Array.isArray(input) || new Set(input.map((r) => r.applicationId)).size !== input.length) throw new Error('Expected unique application IDs')
const fields = ['company', 'role', 'status', 'nextStep', 'timeKind', 'deadline', 'startsAt', 'recordDate', 'sourceUpdatedAt']
for (const row of input) {
  if (!Number.isSafeInteger(row.applicationId) || row.applicationId < 1 || !row.detail || Object.keys(row.detail).sort().join() !== fields.sort().join()) throw new Error('Unexpected private input fields')
  if (/https?:\/\/|@|\b1[3-9]\d{9}\b|授权码|邀请码/i.test(JSON.stringify(row.detail))) throw new Error('Private links, contacts and access codes must be removed before import')
}
if (!args.includes('--apply')) { console.log(JSON.stringify({ dryRun: true, records: input.length, secretsPrinted: false })); process.exit(0) }
const config = parseEnv(await readFile(option('--env-file'), 'utf8'))
let cookie = ''
async function request(path, method = 'GET', body) {
  const response = await fetch(origin.origin + path, { method, headers: { ...(cookie ? { cookie } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined, redirect: 'error', signal: AbortSignal.timeout(20000) })
  if (path === '/api/auth/login') cookie = response.headers.getSetCookie().map((v) => v.split(';')[0]).join('; ')
  if (!response.ok) throw new Error(`${method} ${path}: HTTP ${response.status}; read back before retrying uncertain writes`)
  return response.json()
}
const audit = { started: new Date().toISOString(), verified: false, records: [] }
const save = () => writeFile(option('--audit'), JSON.stringify(audit, null, 2))
await save()
try {
  await request('/api/auth/login', 'POST', { username: config.NUXT_ADMIN_USERNAME, password: config.NUXT_ADMIN_PASSWORD })
  for (const row of input) {
    const saved = await request(`/api/admin/application-private/${row.applicationId}`, 'PUT', row.detail)
    const readback = await request(`/api/admin/application-private/${row.applicationId}`)
    if (!fields.every((k) => readback.detail[k] === row.detail[k])) throw new Error(`Verification failed for application ${row.applicationId}`)
    audit.records.push({ applicationId: row.applicationId, changed: saved.changed, verified: true }); await save()
  }
  audit.verified = true; audit.finished = new Date().toISOString(); await save()
  console.log(JSON.stringify({ verified: true, records: audit.records.length, changed: audit.records.filter((r) => r.changed).length, privateValuesPrinted: false }))
} catch (error) {
  audit.error = error.message; await save(); console.error(error.message); process.exitCode = 1
}
