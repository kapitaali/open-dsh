/**
 * Host half of the System prompt editor.
 *
 * The Plugins page hides the built-in bundles, so the `system-prompt` row is
 * not listed there. The prompt text a session actually receives comes from its
 * agent preset's `persona` row; this plugin serves the Plugins page's System
 * prompt item, listing addressable presets and saving persona edits into those
 * preset rows through the profile's config editor.
 */

const PRESET_PLUGIN = '@deepseek-ai/dsh-agent-preset'
const PERSONA_PLUGIN = '@deepseek-ai/dsh-persona'
const STATE_PATH = '/api/system-prompt-editor/state'
const SAVE_PATH = '/api/system-prompt-editor/save'
const MAX_BODY_BYTES = 1024 * 1024
const MAX_TEXT_CHARS = 200_000
const VARIABLE_NAME = /^[a-z][a-z0-9_]*$/
const VARIABLE_REFERENCE = /^\{\{([^{}]*)\}\}/

/** Without a Web surface the plugin stays inactive instead of failing to load. */
const inject = ['configEditor', 'agentPresets', 'systemPrompt']

/**
 * Mount the Host routes that read presets and save persona edits.
 * @param ctx - the plugin context.
 */
function apply(ctx) {
  ctx.inject(['webServer'], (child) => {
    child.effect(() => child.webServer.register({
      kind: 'exact',
      auth: 'required',
      path: STATE_PATH,
      handler: stateHandler(ctx),
    }), 'system-prompt-editor: state route')
    child.effect(() => child.webServer.register({
      kind: 'exact',
      auth: 'required',
      path: SAVE_PATH,
      handler: saveHandler(ctx),
    }), 'system-prompt-editor: save route')
  })
}

/**
 * Read every addressable agent-preset row and its persona values.
 * @param ctx - the plugin context.
 * @returns the preset rows and the default preset id.
 */
function readState(ctx) {
  const presets = []
  for (const entry of ctx.configEditor.entries()) {
    if (entry.options.name !== PRESET_PLUGIN) continue
    const config = isPlainObject(entry.options.config) ? entry.options.config : {}
    if (typeof config.id !== 'string') continue
    const persona = findPersona(config.plugins)
    presets.push({
      id: config.id,
      rowId: entry.options.id,
      ...(typeof config.name === 'string' ? { name: config.name } : {}),
      ...(typeof config.description === 'string' ? { description: config.description } : {}),
      ...(typeof config.order === 'number' ? { order: config.order } : {}),
      persona: persona === undefined ? null : personaPayload(persona),
    })
  }
  presets.sort((a, b) => (a.order ?? Number.POSITIVE_INFINITY) - (b.order ?? Number.POSITIVE_INFINITY)
    || a.id.localeCompare(b.id))
  return { defaultPresetId: ctx.agentPresets.defaultId ?? null, presets }
}

/**
 * Find the first persona row in a preset's plugin list, descending into group rows.
 * @param rows - the preset's declared plugin rows.
 * @returns the persona row's raw config, or undefined when the preset has none.
 */
function findPersona(rows) {
  if (!Array.isArray(rows)) return undefined
  for (const row of rows) {
    if (!isPlainObject(row)) continue
    if (row.name === PERSONA_PLUGIN) return isPlainObject(row.config) ? row.config : {}
    if (isGroupRow(row)) {
      const found = findPersona(row.config)
      if (found !== undefined) return found
    }
  }
  return undefined
}

/**
 * A group row carries a child plugin list; ordinary rows never do, even when
 * their own config happens to contain an array field.
 * @param row - one plugin row.
 * @returns whether the row is a group.
 */
function isGroupRow(row) {
  return isPlainObject(row) && Array.isArray(row.config) && (row.group === true || row.name === 'cordis:group')
}

/**
 * Project a persona config into the fields the page edits.
 * @param config - the raw persona row config.
 * @returns the persona fields.
 */
function personaPayload(config) {
  return {
    prefix: typeof config.prefix === 'string' ? config.prefix : '',
    suffix: typeof config.suffix === 'string' ? config.suffix : '',
    complete: config.complete === true,
  }
}

/**
 * Replace the first persona row's edited fields while preserving its other
 * fields. This is the same row {@link findPersona} returns for the page.
 * @param rows - plugin rows to copy and patch.
 * @param patch - the edited persona fields.
 * @returns the copied rows, or undefined when no persona row exists.
 */
function patchFirstPersonaRow(rows, patch) {
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index]
    if (!isPlainObject(row)) continue
    if (row.name === PERSONA_PLUGIN) {
      const current = isPlainObject(row.config) ? row.config : {}
      const next = rows.slice()
      next[index] = { ...row, config: { ...current, ...patch } }
      return next
    }
    if (isGroupRow(row)) {
      const inner = patchFirstPersonaRow(row.config, patch)
      if (inner !== undefined) {
        const next = rows.slice()
        next[index] = { ...row, config: inner }
        return next
      }
    }
  }
  return undefined
}

/**
 * Pick a row id for a persona row the preset does not carry yet.
 * @param rows - the preset's top-level plugin rows.
 * @returns a row id not used by any top-level row.
 */
function nextPersonaId(rows) {
  const used = new Set(rows.map(row => isPlainObject(row) && typeof row.id === 'string' ? row.id : ''))
  if (!used.has('persona')) return 'persona'
  let index = 1
  while (used.has(`persona-${index}`)) index += 1
  return `persona-${index}`
}

/** @param ctx - the plugin context. */
function stateHandler(ctx) {
  return (req, res, peer) => {
    if (!requireOwner(res, peer)) return
    if (req.method !== 'GET') { methodNotAllowed(res, 'GET'); return }
    sendJson(res, 200, readState(ctx))
  }
}

/** @param ctx - the plugin context. */
function saveHandler(ctx) {
  return async (req, res, peer) => {
    if (!requireOwner(res, peer)) return
    if (req.method !== 'POST') { methodNotAllowed(res, 'POST'); return }
    const essence = String(req.headers['content-type'] ?? '').split(';', 1)[0]?.trim().toLowerCase()
    if (essence !== 'application/json') {
      sendJson(res, 415, { error: 'unsupported-media-type', message: 'content-type must be application/json' })
      return
    }
    let body
    try {
      body = JSON.parse(await readBody(req))
    } catch (error) {
      if (error instanceof Error && error.code === 'PAYLOAD_TOO_LARGE') {
        sendJson(res, 413, { error: 'payload-too-large', message: 'request body is too large' })
      } else {
        sendJson(res, 400, { error: 'bad-request', message: 'request body must be JSON' })
      }
      return
    }
    if (!isPlainObject(body)
      || typeof body.presetId !== 'string' || body.presetId.length === 0
      || typeof body.prefix !== 'string' || typeof body.suffix !== 'string'
      || typeof body.complete !== 'boolean') {
      sendJson(res, 400, { error: 'bad-request', message: 'presetId must be a string, prefix and suffix strings, and complete a boolean' })
      return
    }
    if (body.prefix.length > MAX_TEXT_CHARS || body.suffix.length > MAX_TEXT_CHARS) {
      sendJson(res, 400, { error: 'bad-request', message: 'persona text is too long' })
      return
    }
    let target
    for (const entry of ctx.configEditor.entries()) {
      if (entry.options.name !== PRESET_PLUGIN) continue
      if (isPlainObject(entry.options.config) && entry.options.config.id === body.presetId) {
        target = entry
        break
      }
    }
    if (target === undefined) {
      sendJson(res, 404, { error: 'not-found', message: `No addressable agent preset named "${body.presetId}"` })
      return
    }
    let registered
    try {
      registered = await presetVariables(ctx, body.presetId)
    } catch (error) {
      const fallback = layerVariables(ctx, undefined)
      if (fallback === undefined) {
        sendJson(res, 503, { error: 'validation-unavailable', message: `Could not read the prompt variables: ${messageOf(error)}` })
        return
      }
      registered = fallback
    }
    for (const [field, text] of [['prefix', body.prefix], ['suffix', body.suffix]]) {
      const problem = templateProblem(text, registered)
      if (problem !== undefined) {
        sendJson(res, 400, { error: 'invalid-template', message: `${field}: ${problem}` })
        return
      }
    }
    const patch = { prefix: body.prefix, suffix: body.suffix, complete: body.complete }
    try {
      await ctx.configEditor.editRow(target, (current) => {
        const plugins = Array.isArray(current.plugins) ? current.plugins : []
        const patched = patchFirstPersonaRow(plugins, patch)
        const nextPlugins = patched ?? [...plugins, { id: nextPersonaId(plugins), name: PERSONA_PLUGIN, config: { ...patch } }]
        return { ...current, plugins: nextPlugins }
      })
    } catch (error) {
      sendJson(res, 409, { error: 'save-failed', message: messageOf(error) })
      return
    }
    sendJson(res, 200, { ok: true, presetId: target.options.config.id, appliesTo: 'new-sessions' })
  }
}

/**
 * Read the prompt variable names visible in one preset's scope.
 * @param ctx - the plugin context.
 * @param presetId - the preset whose scope is read.
 * @returns the registered variable names.
 */
async function presetVariables(ctx, presetId) {
  let lease
  try {
    lease = await ctx.agentPresets.acquireScope(presetId)
    const names = layerVariables(ctx, lease.key)
    if (names === undefined) throw new Error('the prompt variable registry is not readable')
    return names
  } finally {
    if (lease !== undefined) await lease[Symbol.asyncDispose]().catch(() => {})
  }
}

/**
 * Read registered variable names from the prompt registry's scope layers
 * without assembling sections, tools, or providers.
 * @param ctx - the plugin context.
 * @param scope - the preset scope, or undefined for the global view.
 * @returns the variable names, or undefined when this runtime exposes no layers.
 */
function layerVariables(ctx, scope) {
  const layers = ctx.systemPrompt?.layers
  if (layers === undefined || typeof layers.merge !== 'function') return undefined
  return [...layers.merge(scope, layer => layer.variables).keys()]
}

/**
 * Mirror the prompt registry's strict template checks before a persona is
 * saved, so a literal `{{variable}}` cannot break every new session.
 * @param text - the persona prefix or suffix.
 * @param registered - registered prompt variable names.
 * @returns the first interpolation problem, or undefined when the text is valid.
 */
function templateProblem(text, registered) {
  let last = 0
  for (let open = text.indexOf('{{'); open >= 0; open = text.indexOf('{{', last)) {
    const group = VARIABLE_REFERENCE.exec(text.slice(open))
    if (group === null) {
      if (text.indexOf('}}', open + 2) >= 0) {
        return `malformed prompt variable reference at "${text.slice(open, open + 16)}…": references are complete simple {{name}} groups`
      }
      last = open + 2
      continue
    }
    const name = group[1]
    if (!VARIABLE_NAME.test(name)) {
      return `malformed prompt variable reference "{{${name}}}": variable names match ${String(VARIABLE_NAME)}`
    }
    if (!registered.includes(name)) {
      return `unknown prompt variable "{{${name}}}"; registered variables: ${registered.length > 0 ? registered.join(', ') : '(none)'}. Double-brace groups always interpolate and have no escape syntax; remove or rewrite the placeholder.`
    }
    last = open + group[0].length
  }
  return undefined
}

/**
 * Bound and read a JSON request body.
 * @param req - the incoming request.
 * @returns the decoded body text.
 */
async function readBody(req) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.length
    if (total > MAX_BODY_BYTES) {
      const error = new Error('request body is too large')
      error.code = 'PAYLOAD_TOO_LARGE'
      throw error
    }
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

/**
 * Serve JSON without browser caching.
 * @param res - the response.
 * @param status - the HTTP status.
 * @param body - the JSON-shaped body.
 */
function sendJson(res, status, body) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(body))
}

/** @param res - the response. @param allow - the method to advertise. */
function methodNotAllowed(res, allow) {
  res.setHeader('allow', allow)
  sendJson(res, 405, { error: 'method-not-allowed', message: `use ${allow}` })
}

/** @param res - the response. @param peer - the admitted connection peer. @returns whether this is the owner. */
function requireOwner(res, peer) {
  if (peer?.principal.kind === 'owner') return true
  sendJson(res, 403, { error: 'forbidden', message: 'owner access required' })
  return false
}

/** @param value - any value. @returns whether it is a plain object. */
function isPlainObject(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

/** @param error - any thrown value. @returns a human-readable message. */
function messageOf(error) {
  return error instanceof Error ? error.message : String(error)
}

module.exports = { inject, apply }
