import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const source = fileURLToPath(new URL('../src/', import.meta.url))
const baseline = JSON.parse(readFileSync(new URL('./fixtures/ui-colors.json', import.meta.url), 'utf8'))

// Scene art is exempt. Selection frames, handles and other controls are UI.
const sceneArt = {
  'styles.css': new Set([
    '.salon-stage:background', '.stage-backdrop:background',
    '.stage-shadow:background', '.stage-character:filter', '.swatch:background-color',
  ]),
  'home/home.css': new Set(['.room-scene:background', '.room-object .home-avatar:filter']),
}

function* uiColors(css, file) {
  // Mask comments, strings and asset URLs while preserving line positions.
  const code = css.replace(/\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\burl\([^)]*\)/gi,
    match => match.replace(/[^\n]/g, ' '))

  for (const rule of code.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
    const [, selector, body] = rule
    const bodyStart = rule.index + selector.length + 1
    for (const declaration of body.matchAll(/(?:^|;)\s*([\w-]+)\s*:\s*([^;]+)/g)) {
      const [, property, value] = declaration
      if (sceneArt[file]?.has(`${selector.trim()}:${property}`)) continue

      const colorLiterals = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})(?![\w-])|\b(?:rgba?|hsla?|hwb|(?:ok)?(?:lab|lch)|color|device-cmyk)\(/gi
      for (const color of value.matchAll(colorLiterals)) {
        const index = bodyStart + declaration.index + declaration[0].length - value.length + color.index
        yield { value: color[0].toLowerCase(), line: code.slice(0, index).split('\n').length }
      }
    }
  }
}

test('UI styles use existing tokens instead of new color literals', () => {
  const violations = []
  const files = readdirSync(source, { recursive: true, withFileTypes: true })
  for (const entry of files) {
    if (!entry.isFile() || !entry.name.endsWith('.css')) continue
    const path = join(entry.parentPath, entry.name)
    const file = relative(source, path).replaceAll('\\', '/')
    const seen = new Map()

    for (const color of uiColors(readFileSync(path, 'utf8'), file)) {
      const count = (seen.get(color.value) ?? 0) + 1
      seen.set(color.value, count)
      if (count > (baseline[file]?.[color.value] ?? 0)) {
        violations.push(`src/${file}:${color.line} ${color.value}`)
      }
    }
  }

  assert.deepEqual(violations, [], 'Use a token from styles.css or panelTokens.css. See DESIGN_SYSTEM.md.')
})
