import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { STAGES } from '../lib/stages'

const SRC = join(__dirname, '..')
const TOKENS = join(__dirname, 'tokens.css')

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sourceFiles(path)
    return /\.(css|ts|tsx)$/.test(name) ? [path] : []
  })
}

const stripComments = (text: string) =>
  text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
const isTest = (path: string) => /\.test\.(ts|tsx)$/.test(path) || path.includes(join(SRC, 'test'))
const files = sourceFiles(SRC).filter((path) => !isTest(path))

const COLOUR =
  /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(|:\s*(?:white|black|gray|grey|red|green|blue|yellow|orange)\b/

const tokensText = stripComments(readFileSync(TOKENS, 'utf-8'))
const [lightBlock, darkBlock = ''] = tokensText.split(/:root\[data-theme='dark'\]/)
const names = (block: string) => [...block.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1])
const defined = new Set(names(tokensText))

describe('colour rules', () => {
  it('has no colour literals outside tokens.css', () => {
    const offenders = files
      .filter((path) => path !== TOKENS)
      .filter((path) => COLOUR.test(stripComments(readFileSync(path, 'utf-8'))))
      .map((path) => relative(SRC, path))
    expect(offenders).toEqual([])
  })

  it('defines every variable that is used', () => {
    const missing: string[] = []
    for (const path of files) {
      for (const match of stripComments(readFileSync(path, 'utf-8')).matchAll(
        /var\((--[a-z0-9-]+)/g,
      )) {
        if (!defined.has(match[1])) missing.push(`${relative(SRC, path)}: ${match[1]}`)
      }
    }
    expect(missing).toEqual([])
  })

  it('has every dark token in the light block too', () => {
    const light = new Set(names(lightBlock))
    expect(names(darkBlock).filter((name) => !light.has(name))).toEqual([])
  })

  it('gives every stage defined colour, text and tint variables', () => {
    for (const stage of STAGES) {
      for (const value of [stage.color, stage.text, stage.tint]) {
        const match = /^var\((--stage-[a-z-]+)\)$/.exec(value)
        expect(match, `${stage.name}: ${value}`).not.toBeNull()
        expect(defined.has(match![1]), match![1]).toBe(true)
      }
    }
  })
})
