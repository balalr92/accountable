/** Stage names, usual probabilities and colours. Mirrors backend rules/stages.py. */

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
  { name: 'New', probability: 10, open: true, color: '#118AB2', text: '#FFFFFF', tint: '#D3ECF4' },
  {
    name: 'Qualified',
    probability: 20,
    open: true,
    color: '#FFC145',
    text: '#073B4C',
    tint: '#FFEFC9',
  },
  {
    name: 'Proposal',
    probability: 40,
    open: true,
    color: '#F78C6B',
    text: '#073B4C',
    tint: '#FDE3DA',
  },
  {
    name: 'Negotiation',
    probability: 60,
    open: true,
    color: '#073B4C',
    text: '#FFFFFF',
    tint: '#CFDDE2',
  },
  {
    name: 'Won',
    probability: 100,
    open: false,
    color: '#06D6A0',
    text: '#073B4C',
    tint: '#CDF5EA',
  },
  { name: 'Lost', probability: 0, open: false, color: '#CDD8DB', text: '#073B4C', tint: '#E8EEF0' },
]

export const STAGE_NAMES = STAGES.map((s) => s.name)
export const OPEN_STAGES = STAGES.filter((s) => s.open)
export const CLOSED_STAGES = STAGES.filter((s) => !s.open)

export function stageInfo(name: string): StageInfo {
  return STAGES.find((s) => s.name === name) ?? STAGES[0]
}

export const usualProbability = (stage: string) => stageInfo(stage).probability
export const isOpenStage = (stage: string) => stageInfo(stage).open
