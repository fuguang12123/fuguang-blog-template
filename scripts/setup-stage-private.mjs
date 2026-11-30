import { randomBytes, scryptSync } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
// Writes a new fragment, never changes an existing production/QA .env or prints credentials.
const folder = resolve(process.argv[2] ?? 'output/stage-private')
const password = randomBytes(24).toString('base64url'), salt = randomBytes(16).toString('hex')
const hash = `scrypt-v1:${salt}:${scryptSync(password, salt, 32).toString('hex')}`
await mkdir(folder, { recursive: true })
const path = resolve(folder, '.env.private')
await writeFile(path, [
  `NUXT_STAGE_PRIVATE_PASSWORD_HASH=${hash}`, `NUXT_STAGE_PRIVATE_ENCRYPTION_KEY=${randomBytes(32).toString('base64')}`,
  `NUXT_STAGE_PRIVATE_GATEWAY_TOKEN=${randomBytes(32).toString('hex')}`, 'NUXT_STAGE_PRIVATE_ALLOW_LOOPBACK=false', '',
].join('\n'), { flag: 'wx', mode: 0o600 })
await writeFile(resolve(dirname(path), '查看口令.txt'), `博客私密查看口令：${password}\n仅查看投递，不是后台管理员密码。请勿发送给他人。\n`, { flag: 'wx', mode: 0o600 })
console.log(JSON.stringify({ created: path, credentialFile: resolve(folder, '查看口令.txt'), secretsPrinted: false }))
