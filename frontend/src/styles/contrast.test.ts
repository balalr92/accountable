import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// WCAG contrast of the token pairs in both modes (spec 4.1, 4.11).

const css = readFileSync(join(__dirname, 'tokens.css'), 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')
const [lightBlock, darkBlock] = css.split(/:root\[data-theme='dark'\]/)

function parse(block: string): Record<string, string> {
  return Object.fromEntries(
    [...block.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
  )
}

const MODES: Record<'light' | 'dark', Record<string, string>> = {
  light: parse(lightBlock),
  dark: { ...parse(lightBlock), ...parse(darkBlock) },
}

function resolve(tokens: Record<string, string>, name: string): string {
  const value = tokens[name]
  const ref = /^var\((--[a-z0-9-]+)\)$/.exec(value)
  return ref ? resolve(tokens, ref[1]) : value
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

function ratio(mode: 'light' | 'dark', foreground: string, background: string): number {
  const [a, b] = [foreground, background].map((name) => luminance(resolve(MODES[mode], name)))
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

type Pair = [foreground: string, background: string]

const SURFACES = ['--page', '--panel', '--field', '--control']
const STAGES = ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']
const INKS = ['--sea-green-ink', '--marigold-ink', '--coral-ink', '--raspberry-ink']

const TEXT_PAIRS: Pair[] = [
  ...['--ink', '--ink-2', '--ink-3'].flatMap((ink): Pair[] => SURFACES.map((s) => [ink, s])),
  ...INKS.flatMap((ink): Pair[] => ['--page', '--panel'].map((s) => [ink, s])),
  ['--raspberry-ink', '--raspberry-tint'],
  ['--on-selected', '--selected'],
  ['--ink', '--warn-tint'],
  ...STAGES.map((s): Pair => [`--stage-${s}-ink`, `--stage-${s}`]),
  ...STAGES.map((s): Pair => ['--ink', `--stage-${s}-tint`]),
  ...['lead', 'qualified', 'customer'].map((s): Pair => [`--status-${s}-ink`, `--status-${s}`]),
]

const GRAPHIC_PAIRS: Record<'light' | 'dark', Pair[]> = {
  light: [
    ['--stage-negotiation', '--panel'],
    ['--cerulean', '--panel'],
  ],
  // Light mode keeps its Sea Mist lost bars exactly as they were (R-32).
  dark: [
    ['--stage-negotiation', '--panel'],
    ['--lost-bar', '--panel'],
    ['--cerulean', '--panel'],
  ],
}

/** Known failures that dark mode inherits from the brand colours (spec 4.11). Listed so nothing new joins them. */
const EXCEPTIONS: Record<'light' | 'dark', string[]> = {
  light: [
    '--ink-3 on --page',
    '--ink-3 on --control',
    '--ink-3 on --panel',
    '--ink-3 on --field',
    '--stage-new-ink on --stage-new',
    '--status-lead-ink on --status-lead',
  ],
  dark: ['--stage-new-ink on --stage-new', '--status-lead-ink on --status-lead'],
}

const label = ([f, b]: Pair) => `${f} on ${b}`

describe.each(['light', 'dark'] as const)('%s mode contrast', (mode) => {
  const failing = (pairs: Pair[], minimum: number) =>
    pairs.filter((pair) => ratio(mode, ...pair) < minimum).map(label)

  it('text pairs reach 4.5:1 apart from the named exceptions', () => {
    expect(failing(TEXT_PAIRS, 4.5).filter((p) => !EXCEPTIONS[mode].includes(p))).toEqual([])
  })

  it('the named exceptions still fail, so the list stays honest', () => {
    const failed = failing(TEXT_PAIRS, 4.5)
    expect(EXCEPTIONS[mode].filter((p) => !failed.includes(p))).toEqual([])
  })

  it('graphics reach 3:1 on the panel', () => {
    expect(failing(GRAPHIC_PAIRS[mode], 3)).toEqual([])
  })
})

describe('the Raspberry and Cerulean fills with white text', () => {
  it('are the known exceptions (3.62:1 and 3.96:1)', () => {
    expect(ratio('light', '--on-fill', '--raspberry')).toBeCloseTo(3.62, 1)
    expect(ratio('light', '--on-fill', '--cerulean')).toBeCloseTo(3.96, 1)
  })
})
