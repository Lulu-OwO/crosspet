import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { randomUUID } from 'node:crypto'

const tools = new Map([
  ['read', ['reading', 'Read']], ['ls', ['reading', 'List']],
  ['edit', ['writing', 'Edit']], ['write', ['writing', 'Write']],
  ['exec', ['running', 'Exec']], ['web_search', ['searching', 'Search']],
  ['sessions_spawn', ['delegating', 'Delegate']]
])

function atomic(file, value) {
  const tmp = file + '.' + randomUUID() + '.tmp'
  try {
    fs.writeFileSync(tmp, value, { flag: 'wx', mode: 0o600 })
    fs.renameSync(tmp, file)
  } finally { fs.rmSync(tmp, { force: true }) }
}

export default {
  id: 'crosspet-presence',
  name: 'CrossPet Presence',
  register(api) {
    const agent = api.pluginConfig?.agentId
    if (!agent) return
    const win = process.platform === 'win32'
    const home = os.homedir()
    const data = process.env.CROSSPET_DATA_DIR || (win
      ? path.join(process.env.LOCALAPPDATA || path.join(home, 'AppData/Local'), 'CrossPet')
      : process.platform === 'darwin' ? path.join(home, 'Library/Application Support/CrossPet')
      : path.join(process.env.XDG_DATA_HOME || path.join(home, '.local/share'), 'crosspet'))
    const state = process.env.CROSSPET_STATE_DIR || (win ? path.join(data, 'state') : '/tmp/crosspet')
    const flag = path.join(data, 'openclaw-presence-v1.enabled')
    function emit(ctx, pose, event, tool = '') {
      if (ctx?.agentId !== agent) return
      try {
        if (!fs.lstatSync(flag).isFile() || fs.readFileSync(flag, 'utf8') !== 'crosspet-openclaw-v1') return
        fs.mkdirSync(state, { recursive: true, mode: 0o700 })
        const info = fs.lstatSync(state)
        if (!info.isDirectory() || (!win && info.uid !== process.getuid())) return
        const ts = Date.now() / 1000
        atomic(path.join(state, 'current-state.json'), JSON.stringify({ pose, event, tool, ts }))
        atomic(path.join(state, 'seen-openclaw'), String(ts))
      } catch { /* Optional observer: never block an agent on a missing or read-only pet. */ }
    }
    api.on('before_tool_call', (e, ctx) => {
      const [pose, tool] = tools.get(e.toolName) || ['thinking', '']
      emit(ctx, pose, 'PreToolUse', tool)
    })
    api.on('agent_end', (e, ctx) => {
      if (e.success === true) emit(ctx, 'happy', 'Stop')
      else if (e.success === false) emit(ctx, 'oops', 'StopFailure')
    })
  }
}
