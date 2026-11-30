/** Stage names, usual probabilities and colours (CSS variables from tokens.css). Mirrors backend rules/stages.py. */

export type Stage = 'New' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Won' | 'Lost'

export interface StageInfo {
  name: Stage
  probability: number
  open: boolean
  color: string
  text: string
  tint: string
}

export const STAGES: StageInfo[] = [
  {
    name: 'New',
    probability: 10,
    open: true,
    color: 'var(--stage-new)',
    text: 'var(--stage-new-ink)',
    tint: 'var(--stage-new-tint)',
  },
  {
    name: 'Qualified',
    probability: 20,
    open: true,
    color: 'var(--stage-qualified)',
    text: 'var(--stage-qualified-ink)',
    tint: 'var(--stage-qualified-tint)',
  },
  {
    name: 'Proposal',
    probability: 40,
    open: true,
    color: 'var(--stage-proposal)',
    text: 'var(--stage-proposal-ink)',
    tint: 'var(--stage-proposal-tint)',
  },
  {
    name: 'Negotiation',
    probability: 60,
    open: true,
    color: 'var(--stage-negotiation)',
    text: 'var(--stage-negotiation-ink)',
    tint: 'var(--stage-negotiation-tint)',
  },
  {
    name: 'Won',
    probability: 100,
    open: false,
    color: 'var(--stage-won)',
    text: 'var(--stage-won-ink)',
    tint: 'var(--stage-won-tint)',
  },
  {
    name: 'Lost',
    probability: 0,
    open: false,
    color: 'var(--stage-lost)',
    text: 'var(--stage-lost-ink)',
    tint: 'var(--stage-lost-tint)',
  },
]

export const STAGE_NAMES = STAGES.map((s) => s.name)
export const OPEN_STAGES = STAGES.filter((s) => s.open)
export const CLOSED_STAGES = STAGES.filter((s) => !s.open)

export function stageInfo(name: string): StageInfo {
  return STAGES.find((s) => s.name === name) ?? STAGES[0]
}

export const usualProbability = (stage: string) => stageInfo(stage).probability
export const isOpenStage = (stage: string) => stageInfo(stage).open
