import { readdirSync, readFileSync } from 'node:fs'
import { extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const repositoryRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))
const ignoredDirectories = new Set([
  '.git',
  '.next',
  '.turbo',
  'build',
  'coverage',
  'dist',
  'node_modules',
  'out',
])
const supportedExtensions = new Set(['.ts', '.tsx', '.mts', '.cts'])
const violations = []

function collectTypeScriptFiles(directory) {
  const entries = readdirSync(directory, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const fullPath = join(directory, entry.name)

    if (entry.isDirectory()) {
      if (!ignoredDirectories.has(entry.name)) {
        files.push(...collectTypeScriptFiles(fullPath))
      }
      continue
    }

    if (entry.isFile() && supportedExtensions.has(extname(entry.name))) {
      files.push(fullPath)
    }
  }

  return files
}

function inspectFile(filePath) {
  const sourceText = readFileSync(filePath, 'utf8')
  const extension = extname(filePath)
  const scriptKind = extension === '.tsx' ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const sourceFile = ts.createSourceFile(
    filePath,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    scriptKind,
  )
  const relativePath = relative(repositoryRoot, filePath)

  function visit(node) {
    if (node.kind === ts.SyntaxKind.AnyKeyword) {
      const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
      violations.push(relativePath + ':' + (line + 1) + ': explicit any type')
    }
    ts.forEachChild(node, visit)
  }

  visit(sourceFile)

  const lines = sourceText.split(/\r?\n/)
  lines.forEach((line, index) => {
    if (/eslint-disable(?:-next-line|-line)?\b.*\bno-explicit-any\b/.test(line)) {
      violations.push(
        relativePath + ':' + (index + 1) + ': ESLint suppression for any-type rule',
      )
    }
  })
}

for (const filePath of collectTypeScriptFiles(repositoryRoot)) {
  inspectFile(filePath)
}

if (violations.length > 0) {
  process.stderr.write(
    'Type policy failed: found ' + violations.length + ' forbidden any usage(s).\n',
  )
  for (const violation of violations) {
    process.stderr.write(' - ' + violation + '\n')
  }
  process.exitCode = 1
} else {
  process.stdout.write(
    'Type policy passed: no explicit any types or any-rule suppressions found.\n',
  )
}
