import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Deal } from '../../api/types'
import type { Stage } from '../../lib/stages'
import { DealForm } from './DealForm'

interface Open {
  deal: Deal | null
  stage?: Stage
}

interface Api {
  /** Opens the deal form for a new deal, optionally at a stage (board column). */
  openNewDeal: (options?: { stage?: Stage }) => void
  openEditDeal: (deal: Deal) => void
}

const NewDealContext = createContext<Api | null>(null)

/** Lets the top bar, the Deals page and the board columns open the deal form. */
export function NewDealProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<Open | null>(null)
  const api = useMemo<Api>(
    () => ({
      openNewDeal: (options) => setOpen({ deal: null, stage: options?.stage }),
      openEditDeal: (deal) => setOpen({ deal }),
    }),
    [],
  )
  return (
    <NewDealContext.Provider value={api}>
      {children}
      {open && (
        <DealForm
          key={open.deal?.id ?? 'new'}
          deal={open.deal}
          stage={open.stage}
          onClose={() => setOpen(null)}
        />
      )}
    </NewDealContext.Provider>
  )
}

export function useNewDeal(): Api {
  const api = useContext(NewDealContext)
  if (!api) throw new Error('useNewDeal needs a NewDealProvider')
  return api
}
