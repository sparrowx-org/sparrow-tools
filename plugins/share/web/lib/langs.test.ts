import test from 'node:test'
import assert from 'node:assert/strict'
import { guessLanguage, resolveContent } from './langs.ts'

test('auto-detects Markdown documents', () => {
  assert.equal(
    guessLanguage(
      '# Release notes\n\nThis release adds **Markdown** support.\n\n- one\n- two\n',
    ),
    'markdown',
  )
  assert.equal(
    guessLanguage(
      '| Name | Value |\n| --- | --- |\n| answer | 42 |',
    ),
    'markdown',
  )
  assert.equal(
    guessLanguage('```ts\nconst value = 1\n```'),
    'markdown',
  )
  assert.equal(
    guessLanguage('---\ntitle: Demo\ntags: [a, b]\n---\n\n# Demo\n\nBody text'),
    'markdown',
  )
})

test('does not mistake code, config, or shell comments for Markdown', () => {
  assert.equal(guessLanguage('#!/usr/bin/env bash\necho hello'), 'bash')
  assert.equal(guessLanguage('def main():\n    print("hello")\n\n# entry\n'), 'python')
  assert.equal(guessLanguage('const value: string = "hello"'), 'typescript')
  assert.equal(guessLanguage('body {\n  color: red;\n}'), 'css')
  assert.equal(guessLanguage('title: demo\nowner: team'), 'yaml')
  assert.equal(guessLanguage('{\n  "answer": 42\n}'), 'json')
})

test('detects common languages and structured formats', () => {
  assert.equal(guessLanguage('<div>hello</div>'), 'html')
  assert.equal(guessLanguage('<p>Hello <strong>world</strong></p>'), 'html')
  assert.equal(guessLanguage('<input type="text" placeholder="name">'), 'html')
  assert.equal(guessLanguage('<svg viewBox="0 0 10 10"></svg>'), 'xml')
  assert.equal(guessLanguage('diff --git a/a b/a\n@@ -1 +1 @@'), 'diff')
  assert.equal(guessLanguage('FROM node:24\nWORKDIR /app\nRUN pnpm build'), 'dockerfile')
  assert.equal(guessLanguage('package main\n\nfunc main() {}'), 'go')
  assert.equal(guessLanguage('fn main() {\n    let mut x = 1;\n}'), 'rust')
  assert.equal(guessLanguage('#include <iostream>\nint main() { std::cout << "hi"; }'), 'cpp')
  assert.equal(guessLanguage('SELECT id, name FROM users WHERE id = 1;'), 'sql')
  assert.equal(guessLanguage('[demo]\nname = "Sparrow"'), 'toml')
  assert.equal(guessLanguage('query User { user { id } }'), 'graphql')
  assert.equal(guessLanguage('syntax = "proto3";\nmessage User { string id = 1; }'), 'protobuf')
  assert.equal(guessLanguage('local function greet()\n  print("hi")\nend'), 'lua')
  assert.equal(
    guessLanguage("import React from 'react'\nexport const App = () => <div>Hi</div>"),
    'tsx',
  )
  assert.equal(guessLanguage('const user = "https://example.com?a=1&b=2"'), 'javascript')
  assert.equal(guessLanguage('https://example.com?a=1&b=2'), '')
})

test('resolveContent keeps explicit choices and classifies auto content', () => {
  assert.deepEqual(resolveContent('# Title\n\nSome text'), {
    kind: 'markdown',
    lang: '',
  })
  assert.deepEqual(resolveContent('const value = 1'), {
    kind: 'code',
    lang: 'javascript',
  })
  assert.deepEqual(resolveContent('a: 1\nb: 2'), {
    kind: 'code',
    lang: 'yaml',
  })
  assert.deepEqual(resolveContent('plain text only'), {
    kind: 'text',
    lang: '',
  })
  assert.deepEqual(resolveContent('const value = 1', 'code', 'python'), {
    kind: 'code',
    lang: 'python',
  })
  assert.deepEqual(resolveContent('# Heading', 'text', 'auto'), {
    kind: 'text',
    lang: '',
  })
  assert.deepEqual(resolveContent('<p>Hello</p>', 'auto', 'auto'), {
    kind: 'html',
    lang: '',
  })
  assert.deepEqual(resolveContent('{"title":"# not markdown"}', 'auto', 'auto'), {
    kind: 'code',
    lang: 'json',
  })
})
