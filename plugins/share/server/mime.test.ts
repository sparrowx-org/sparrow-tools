import test from 'node:test'
import assert from 'node:assert/strict'
import { inferKind, langFromFilename } from './mime.ts'

test('infers share kind from filename and MIME', () => {
  assert.equal(inferKind('auto', 'README.md', 'text/markdown'), 'markdown')
  assert.equal(inferKind('auto', 'index.html', 'text/html'), 'html')
  assert.equal(inferKind('auto', 'main.ts', 'text/plain; charset=utf-8'), 'code')
  assert.equal(inferKind('auto', 'notes.txt', 'text/plain; charset=utf-8'), 'text')
  assert.equal(inferKind('auto', 'image.png', 'image/png'), 'file')
})

test('maps common source extensions to highlight languages', () => {
  assert.equal(langFromFilename('main.ts'), 'typescript')
  assert.equal(langFromFilename('Dockerfile'), 'dockerfile')
  assert.equal(langFromFilename('schema.graphql'), 'graphql')
})
