import { test } from 'node:test'
import assert from 'node:assert/strict'
import { connectorAuth, connectorFieldErrors, connectorID, connectorTemplates, connectionState } from '../src/mcp-ui.ts'

test('connector display names get stable safe identifiers', () => {
  assert.equal(connectorID('Company Knowledge & Docs'), 'company-knowledge-docs')
  assert.equal(connectorID('Café Docs'), 'cafe-docs')
  assert.equal(connectorID('x'.repeat(90)).length, 60)
  assert.equal(connectorID('   '), '')
})

test('connector form gives specific linked field errors before submitting credentials', () => {
  const valid = { displayName: 'Docs', name: 'docs', mode: 'remote', url: 'https://example.com/mcp', authentication: 'bearer', apiKey: 'fixture-token', keepCredential: false, scope: 'project', projectID: 'p', executable: '' }
  assert.deepEqual(connectorFieldErrors(valid), {})
  const errors = connectorFieldErrors({ ...valid, displayName: ' ', name: 'constructor', url: 'http://example.com?token=secret', apiKey: '', projectID: '' })
  for (const field of ['mcp-display-name', 'mcp-connector-id', 'mcp-server-url', 'mcp-api-key', 'mcp-project']) assert.ok(errors[field])
  assert.equal(connectorFieldErrors({ ...valid, apiKey: '', keepCredential: true })['mcp-api-key'], undefined)
  assert.ok(connectorFieldErrors({ ...valid, mode: 'local' })['mcp-executable'])
})

test('connector templates are explicit HTTPS choices, not enabled integrations', () => {
  assert.equal(connectorTemplates.length, 3)
  assert.equal(new Set(connectorTemplates.map(item => item.name)).size, 3)
  for (const template of connectorTemplates) {
    assert.equal(new URL(template.url).protocol, 'https:')
    assert.equal(new URL(template.docs).protocol, 'https:')
    assert.ok(['none', 'bearer', 'oauth'].includes(template.authentication))
    assert.equal('enabled' in template, false)
  }
})

test('auth and connection labels handle old configs and failures without claiming success', () => {
  assert.equal(connectorAuth({ config: { type: 'remote', oauth: false } }), 'none')
  assert.equal(connectorAuth({ config: { type: 'remote' } }), 'oauth')
  assert.equal(connectorAuth({ config: { type: 'local' } }), 'none')
  assert.equal(connectorAuth({ authentication: 'bearer', config: { type: 'remote' } }), 'bearer')
  assert.equal(connectionState('connected').kind, 'good')
  for (const state of ['needs_auth', 'failed', 'error', 'needs_client_registration']) assert.equal(connectionState(state).kind, 'warning')
  assert.equal(connectionState('out_of_scope').label, 'Another project')
  assert.equal(connectionState('unrecognized').kind, 'quiet')
})
