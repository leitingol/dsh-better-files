import assert from 'node:assert/strict'
import test from 'node:test'
import { queryTool, registerTools, scanTool } from '../src/tools.js'

test('tools declare registry-compatible definitions', async () => {
  // Validate against DSH's own schema checker when a source tree is provided.
  let assertSupportedJsonSchema
  try {
    const root = process.env.DSH_SOURCE_ROOT
    if (root) ({ assertSupportedJsonSchema } = await import(`${root}/packages/core/tools/lib/index.js`))
  } catch { /* standalone install: structural checks below still apply */ }
  for (const tool of [scanTool, queryTool]) {
    if (assertSupportedJsonSchema) {
      assert.doesNotThrow(() => assertSupportedJsonSchema(tool.output.schema), `${tool.name} output schema`)
      assert.doesNotThrow(() => assertSupportedJsonSchema(tool.parameters), `${tool.name} parameters`)
    }
    assert.notEqual(tool.name, 'run_code')
    assert.equal(typeof tool.description, 'string')
    assert.ok(tool.description.length > 20)
    assert.equal(tool.parameters.type, 'object')
    assert.equal(typeof tool.output.render, 'function')
    assert.deepEqual(tool.output.schema, { type: 'string' })
    assert.equal(typeof tool.execute, 'function')
  }
})

test('registerTools is safe with and without a tools registry', () => {
  let disposed = false
  const noRegistry = registerTools({})
  assert.equal(typeof noRegistry, 'function')
  noRegistry() // no-op must not throw
  const ctx = {
    tools: {
      register(definition) {
        assert.ok(definition === scanTool || definition === queryTool)
        return () => { disposed = true }
      },
    },
  }
  const dispose = registerTools(ctx)
  assert.equal(typeof dispose, 'function')
  dispose()
  assert.equal(disposed, true)
})

test('query tool schema constrains advice and limit', () => {
  const props = queryTool.parameters.properties
  assert.deepEqual(props.advice.enum, ['empty', 'duplicate', 'unique', 'unknown', 'all'])
  assert.equal(props.limit.maximum, 200)
  assert.equal(props.limit.minimum, 1)
  assert.equal(queryTool.parameters.additionalProperties, false)
})

test('diagnostics reflect registration success and failure', async () => {
  const { toolDiagnostics } = await import('../src/tools.js')
  // Successful registration records names and status.
  registerTools({ tools: { register: () => () => {} } })
  assert.equal(toolDiagnostics.registered, true)
  assert.deepEqual(toolDiagnostics.names, [
    'dev_better_files_scan', 'dev_better_files_query', 'dev_better_files_boundaries',
    'dev_better_files_verify', 'dev_better_files_marks', 'dev_better_files_mark',
  ])
  assert.equal(toolDiagnostics.error, '')
  // Missing registry leaves a machine-readable reason.
  registerTools({})
  assert.equal(toolDiagnostics.registered, false)
  assert.equal(toolDiagnostics.hasRegistry, false)
  assert.match(toolDiagnostics.error, /tools/)
})

test('tool names pass the chat-mode plugin group whitelist', async () => {
  // chat-mode/agent-tools.ts restricts tool names by regex in light/auto mode.
  // plugin group: /^(dev_.+|oil_ui_.+|plugin_manager|ui|cg|inspect_.+)$/
  const pluginGroup = /^(dev_.+|oil_ui_.+|plugin_manager|ui|cg|inspect_.+)$/u
  for (const tool of [scanTool, queryTool]) {
    assert.equal(pluginGroup.test(tool.name), true, `${tool.name} must be admitted by auto mode`)
  }
})
