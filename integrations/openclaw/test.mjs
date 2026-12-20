import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import plugin from './index.mjs'

const root = fs.mkdtempSync(path.resolve('.presence-test-'))
const state = path.join(root, 'state')
Object.assign(process.env, { HOME: root, USERPROFILE: root, LOCALAPPDATA: root, APPDATA: root,
  CROSSPET_DATA_DIR: root, CROSSPET_STATE_DIR: state })
const cli = (...args) => execFileSync(process.env.PYTHON || 'python', ['-B', '-X', 'utf8', 'tools/integrate.py', ...args], { encoding: 'utf8' })
const installed = () => JSON.parse(cli('installed')).includes('openclaw')
const hooks = new Map()
const ctx = { agentId: 'demo' }
const file = path.join(state, 'current-state.json')
const read = () => JSON.parse(fs.readFileSync(file, 'utf8'))
try {
  plugin.register({ pluginConfig: ctx, on: (name, fn) => hooks.set(name, fn) })
  const tool = hooks.get('before_tool_call'), end = hooks.get('agent_end')
  assert(!installed())
  tool({ toolName: 'read' }, ctx)
  assert(!fs.existsSync(file))
  cli('install', 'openclaw')
  cli('install', 'openclaw')
  assert(installed())
  tool({ toolName: 'exec' }, { agentId: 'other' })
  assert(!fs.existsSync(file))
  tool({ toolName: 'read', params: { prompt: 'private' } }, ctx)
  const event = read()
  assert.deepEqual(event, { pose: 'reading', event: 'PreToolUse', tool: 'Read', ts: event.ts })
  assert(event.ts > 0 && Number(fs.readFileSync(path.join(state, 'seen-openclaw'))) === event.ts)
  tool({ toolName: 'private' }, ctx)
  assert.equal(read().tool, '')
  end({ success: true }, ctx)
  assert.equal(read().pose, 'happy')
  end({ success: false }, ctx)
  assert.equal(read().pose, 'oops')
  const prev = read()
  cli('uninstall', 'openclaw')
  assert(!installed())
  end({ success: true }, ctx)
  assert.deepEqual(read(), prev)
  console.log('PASS: opt-in, idempotence, agent isolation, metadata, seen, success/failure, revoke')
} finally { fs.rmSync(root, { recursive: true, force: true }) }
