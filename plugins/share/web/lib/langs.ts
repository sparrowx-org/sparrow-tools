"use client";

export interface LangOption {
  value: string
  label: string
}

export const LANG_OPTIONS: LangOption[] = [
  { value: 'auto', label: '自动识别' },
  { value: 'text', label: '纯文本' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'tsx', label: 'TSX / JSX' },
  { value: 'java', label: 'Java' },
  { value: 'kotlin', label: 'Kotlin' },
  { value: 'swift', label: 'Swift' },
  { value: 'c', label: 'C' },
  { value: 'cpp', label: 'C++' },
  { value: 'csharp', label: 'C#' },
  { value: 'php', label: 'PHP' },
  { value: 'ruby', label: 'Ruby' },
  { value: 'bash', label: 'Bash / Shell' },
  { value: 'sql', label: 'SQL' },
  { value: 'json', label: 'JSON' },
  { value: 'yaml', label: 'YAML' },
  { value: 'toml', label: 'TOML' },
  { value: 'xml', label: 'XML' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'scss', label: 'SCSS' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'diff', label: 'Diff' },
  { value: 'dockerfile', label: 'Dockerfile' },
  { value: 'graphql', label: 'GraphQL' },
  { value: 'protobuf', label: 'Protobuf' },
  { value: 'lua', label: 'Lua' },
]

const SAMPLE_LIMIT = 8000
const JSON_PARSE_LIMIT = 200_000

type MarkdownSignals = {
  strong: boolean
  score: number
}

function markdownSignals(text: string): MarkdownSignals {
  const lines = text.split('\n')
  const nonEmpty = lines.map((line) => line.trim()).filter(Boolean)
  const headings = nonEmpty.filter((line) => /^#{1,6}\s+\S/.test(line)).length
  const listLines = nonEmpty.filter((line) => /^(?:[-*+]|\d+[.)])\s+\S/.test(line)).length
  const blockquotes = nonEmpty.filter((line) => /^>\s?\S/.test(line)).length
  const links = (text.match(/!?\[[^\]\n]+\]\([^)\n]+\)/g) ?? []).length
  const hasFence =
    /(^|\n)\s*(?:```|~~~)[^\n]*\n[\s\S]*?\n\s*(?:```|~~~)\s*(?=\n|$)/.test(text)
  const hasTable = nonEmpty.some(
    (line, index) =>
      index > 0 &&
      line.includes('|') &&
      nonEmpty[index - 1].includes('|') &&
      /^\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?$/.test(line),
  )
  const hasTaskList = nonEmpty.some((line) => /^[-*+]\s+\[[ xX]\]\s+\S/.test(line))
  const hasFrontMatter = /^---\n(?:[\w-]+:.*\n)+---\n[\s\S]+/.test(text)
  const hasInlineFormatting = /\*\*[^*\n]+\*\*|__[^_\n]+__|`[^`\n]+`/.test(text)
  const hasRule = nonEmpty.some((line) => /^(?:---+|\*\*\*+|___+)$/.test(line))
  const proseLines = nonEmpty.filter(
    (line) => !/^(?:#{1,6}\s|[-*+]\s|\d+[.)]\s|>\s?|```|~~~|\|)/.test(line),
  ).length

  const score =
    (hasFence ? 4 : 0) +
    (hasTable ? 4 : 0) +
    (hasTaskList ? 3 : 0) +
    Math.min(links, 2) +
    Math.min(headings, 2) +
    (listLines >= 2 ? 1 : 0) +
    (blockquotes ? 1 : 0) +
    (hasInlineFormatting ? 1 : 0) +
    (hasRule ? 1 : 0) +
    (headings > 0 && proseLines > 0 ? 1 : 0)

  return {
    strong: hasFence || hasTable || hasTaskList || hasFrontMatter,
    score,
  }
}

function looksLikeHtml(text: string): boolean {
  return (
    /^<!doctype html\b/i.test(text) ||
    /^<html[\s>]/i.test(text) ||
    /^<(?:html|body|head|div|section|article|main|header|footer|nav|table|form|script|style|p|h[1-6]|span|ul|ol|li|img|input|button|label|strong|em|code|pre|blockquote|a)[\s>]/i.test(
      text,
    )
  )
}

function looksLikeXml(text: string): boolean {
  return (
    /^<\?xml/i.test(text) ||
    /^<(?:svg|rss|feed|project|plist|soap:Envelope)\b/i.test(text)
  )
}

function looksLikeGo(text: string): boolean {
  return /^package\s+[a-z_]\w*/m.test(text) && /\bfunc\s+\w*\s*\(/.test(text)
}

function looksLikeRust(text: string): boolean {
  return (
    /\bfn\s+\w+\s*\(/.test(text) &&
    /\blet\s+mut\b|\bimpl\b|\buse\s+[\w:]+|\b(?:println|format)!\s*\(/.test(text)
  )
}

function looksLikePython(text: string): boolean {
  return (
    /^\s*(?:def|class)\s+\w+.*:\s*$/m.test(text) ||
    /^\s*from\s+[\w.]+\s+import\b/m.test(text) ||
    /^\s*import\s+[\w.]+(?:\s+as\s+\w+)?\s*$/m.test(text) ||
    /if\s+__name__\s*==\s*['"]__main__['"]\s*:/.test(text)
  )
}

function looksLikeSwift(text: string): boolean {
  return (
    /^\s*import\s+(?:Foundation|SwiftUI|UIKit|AppKit)\b/m.test(text) ||
    /^\s*func\s+\w+\s*\([^)]*\)\s*(?:async\s+)?(?:throws\s+)?(?:->|\{)/m.test(text) ||
    /^\s*guard\s+let\b/m.test(text)
  )
}

function looksLikeKotlin(text: string): boolean {
  return (
    /^\s*fun\s+\w+\s*\(/m.test(text) ||
    /^\s*data\s+class\b/m.test(text) ||
    /^\s*override\s+fun\b/m.test(text)
  )
}

function looksLikeCsharp(text: string): boolean {
  return (
    /^\s*using\s+System(?:\.\w+)*\s*;/m.test(text) ||
    /^\s*namespace\s+\w+(?:\.\w+)*\s*;/m.test(text) ||
    /\bConsole\.WriteLine\s*\(/.test(text)
  )
}

function looksLikeJava(text: string): boolean {
  return (
    /^\s*(?:public|private|protected)\s+(?:static\s+)?(?:final\s+)?(?:class|interface|enum|void|int|String|boolean)\b/m.test(
      text,
    ) ||
    /^\s*package\s+[\w.]+\s*;/m.test(text) ||
    /\bSystem\.out\.print/.test(text)
  )
}

function looksLikeCpp(text: string): boolean {
  return /\b(?:std::|cout\s*<<|cin\s*>>|namespace\s+\w+|template\s*<|vector\s*<)/.test(
    text,
  )
}

function looksLikeC(text: string): boolean {
  return (
    /^\s*#include\s*[<"]/m.test(text) &&
    /\b(?:int|void)\s+main\s*\(|\bprintf\s*\(/.test(text)
  )
}

function looksLikeSql(text: string): boolean {
  return /^\s*(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM|CREATE\s+TABLE|ALTER\s+TABLE|DROP\s+TABLE|WITH)\b/im.test(
    text,
  )
}

function looksLikeCss(text: string): boolean {
  return /^\s*[.#]?[\w-]+[^{}]*\{[\s\S]*?:\s*[^;{}]+;/m.test(text)
}

function looksLikeScss(text: string): boolean {
  return /(?:\$[\w-]+\s*:|@mixin\b|@include\b|&:)/.test(text)
}

function looksLikeRuby(text: string): boolean {
  return (
    (/^\s*def\s+\w+[!?]?\s*(?:\([^)]*\))?\s*$/m.test(text) &&
      /^\s*end\s*$/m.test(text)) ||
    /^\s*require\s+['"]/m.test(text) ||
    /^\s*puts\s+/.test(text)
  )
}

function looksLikeBash(text: string): boolean {
  const structured =
    /^\s*(?:if\s+\[|for\s+\w+\s+in\s+|while\s+\[|case\s+\S+\s+in)\b/m.test(text) ||
    /^\s*(?:export\s+)?[A-Z_][A-Z0-9_]*=\S+/m.test(text)
  const commands = /^\s*(?:echo|printf|cd|set\s+-|source|\.)\b/m.test(text)
  return structured && (commands || /^\s*(?:fi|done|esac)\s*$/m.test(text))
}

function looksLikeToml(text: string): boolean {
  return (
    /^\s*\[[^\]]+\]\s*$/m.test(text) &&
    /^\s*[\w.-]+\s*=\s*.+$/m.test(text)
  )
}

function looksLikeYaml(text: string): boolean {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
  if (lines.length < 2) return false
  if (lines.some((line) => /[{};]/.test(line))) return false
  const keys = lines.filter((line) => /^[\w.-]+\s*:\s*(\S.*)?$/.test(line))
  const items = lines.filter((line) => /^-\s+\S/.test(line))
  return keys.length >= 2 || (keys.length >= 1 && items.length >= 1) || items.length >= 2
}

function looksLikeJsx(text: string): boolean {
  const hasTag =
    /<[A-Za-z][\w.-]*(?:\s[^<>]*)?>/.test(text) &&
    (/<\/[A-Za-z][\w.-]*>/.test(text) || /<[A-Za-z][\w.-]*[^<>]*\/>/.test(text))
  return (
    hasTag &&
    /\b(?:import|from|const|let|function|return)\b/.test(text)
  )
}

function looksLikeTypeScript(text: string): boolean {
  const declaration =
    /\binterface\s+\w+\s*\{/.test(text) ||
    /\btype\s+\w+\s*=/.test(text) ||
    /\benum\s+\w+/.test(text) ||
    /\bas\s+const\b/.test(text)
  const annotation =
    /\b(?:const|let|var|function|class|interface|type|return)\b/.test(text) &&
    /:\s*(?:string|number|boolean|unknown|any|never|void|Record<|Array<|Promise<)/.test(
      text,
    )
  return declaration || annotation
}

function looksLikeJavaScript(text: string): boolean {
  return (
    /\b(?:import|export)\s+.*\bfrom\s+['"]/.test(text) ||
    /\b(?:const|let|var|function)\s+\w+/.test(text) ||
    /\b(?:console\.log|document\.|window\.|require)\s*\(/.test(text) ||
    /=>/.test(text)
  )
}

function looksLikeGraphql(text: string): boolean {
  return (
    /^\s*(?:query|mutation|subscription)\s+\w*/m.test(text) ||
    /^\s*type\s+\w+\s*\{/m.test(text) ||
    /^\s*input\s+\w+\s*\{/m.test(text)
  )
}

function looksLikeProtobuf(text: string): boolean {
  return (
    /^\s*syntax\s*=\s*["']proto[23]["']\s*;/m.test(text) ||
    /^\s*message\s+\w+\s*\{/m.test(text)
  )
}

function looksLikeLua(text: string): boolean {
  return (
    /^\s*(?:local\s+)?function\s+[\w.:]+\s*\([^)]*\)/m.test(text) ||
    /^\s*local\s+\w+\s*=/m.test(text)
  ) && /^\s*end\s*$/m.test(text)
}

function isJson(text: string): boolean {
  if (text.length > JSON_PARSE_LIMIT) return false
  try {
    JSON.parse(text)
    return true
  } catch {
    return false
  }
}

/** 根据内容推断高亮语言；Markdown 采用强信号优先，避免误判代码/配置。 */
export function guessLanguage(source: string): string {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').slice(0, SAMPLE_LIMIT)
  const trimmed = text.trim()
  if (!trimmed) return ''
  const firstLine = trimmed.split('\n')[0].trim()

  if (firstLine.startsWith('#!')) {
    if (/python/.test(firstLine)) return 'python'
    if (/node|deno|bun/.test(firstLine)) return 'javascript'
    if (/ruby/.test(firstLine)) return 'ruby'
    return 'bash'
  }

  if (/^<\?(?:php|=)/i.test(trimmed)) return 'php'

  if (looksLikeHtml(trimmed)) return 'html'
  if (looksLikeXml(trimmed)) return 'xml'
  if ((trimmed.startsWith('{') || trimmed.startsWith('[')) && isJson(trimmed)) return 'json'
  if (/^(?:diff --git|@@ -\d)/m.test(text)) return 'diff'
  if (
    /^\s*FROM\s+\S+/im.test(text) &&
    /^\s*(?:RUN|CMD|COPY|ADD|WORKDIR|ENV|ENTRYPOINT|EXPOSE)\s+/im.test(text)
  ) {
    return 'dockerfile'
  }

  const md = markdownSignals(text)
  if (md.strong) return 'markdown'

  if (looksLikeGo(text)) return 'go'
  if (looksLikeRust(text)) return 'rust'
  if (looksLikePython(text)) return 'python'
  if (looksLikeSwift(text)) return 'swift'
  if (looksLikeKotlin(text)) return 'kotlin'
  if (looksLikeCsharp(text)) return 'csharp'
  if (looksLikeJava(text)) return 'java'
  if (looksLikeCpp(text)) return 'cpp'
  if (looksLikeC(text)) return 'c'
  if (looksLikeRuby(text)) return 'ruby'
  if (looksLikeSql(text)) return 'sql'
  if (looksLikeCss(text)) return looksLikeScss(text) ? 'scss' : 'css'
  if (looksLikeJsx(text)) return 'tsx'
  if (looksLikeTypeScript(text)) return 'typescript'
  if (looksLikeLua(text)) return 'lua'
  if (looksLikeJavaScript(text)) return 'javascript'
  if (looksLikeBash(text)) return 'bash'
  if (looksLikeToml(text)) return 'toml'
  if (looksLikeGraphql(text)) return 'graphql'
  if (looksLikeProtobuf(text)) return 'protobuf'
  if (md.score >= 2) return 'markdown'
  if (looksLikeYaml(text)) return 'yaml'
  return ''
}

export type ShareContentKind = 'text' | 'code' | 'html' | 'markdown'

export interface ResolvedContent {
  kind: ShareContentKind
  lang: string
}

/** 表单的「自动识别」与手动选择共用同一套 classification。 */
export function resolveContent(
  content: string,
  kindChoice = 'auto',
  langChoice = 'auto',
): ResolvedContent {
  const picked = langChoice === 'auto' ? '' : langChoice
  const guessed = picked || guessLanguage(content)

  if (kindChoice !== 'auto') {
    if (kindChoice === 'text') return { kind: 'text', lang: '' }
    if (kindChoice === 'markdown') return { kind: 'markdown', lang: '' }
    if (kindChoice === 'html') return { kind: 'html', lang: '' }
    return {
      kind: 'code',
      lang: picked || (guessed === 'html' || guessed === 'markdown' ? '' : guessed),
    }
  }

  if (guessed === 'html') return { kind: 'html', lang: '' }
  if (guessed === 'markdown') return { kind: 'markdown', lang: '' }
  if (guessed === 'text') return { kind: 'text', lang: '' }
  if (guessed) return { kind: 'code', lang: guessed }
  return { kind: 'text', lang: '' }
}
