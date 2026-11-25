import { deals } from '../../api/deals'
import { listQuery } from '../../api/resource'
import { useListState } from '../../lib/listParams'
import { ListScreen } from '../records/ListScreen'
import { useDeleteRecord } from '../records/useDeleteRecord'
import { dealColumns, dealRightAligned, dealSortable } from './columns'
import { useNewDeal } from './NewDealContext'
import { StageFilter } from './StageFilter'

export function DealsPage() {
  const { state, update } = useListState(['stage', 'late'])
  const result = deals.useList(listQuery(state))
  const { openNewDeal, openEditDeal } = useNewDeal()
  const { requestDelete, dialog } = useDeleteRecord('deal', deals)

  return (
    <>
      <ListScreen
        title="Deals"
        noun="deal"
        nounPlural="deals"
        newLabel="New deal"
        basePath="/deals"
        state={state}
        update={update}
        result={result}
        columns={dealColumns}
        sortable={dealSortable}
        rightAligned={dealRightAligned}
        filters={
          <StageFilter
            stage={state.filters.stage[0] ?? ''}
            late={state.filters.late[0] === 'true'}
            onStage={(stage) => update({ filters: { stage: stage ? [stage] : [] } })}
            onLate={(late) => update({ filters: { late: late ? ['true'] : [] } })}
          />
        }
        onNew={() => openNewDeal()}
        onEdit={openEditDeal}
        onDelete={requestDelete}
      />
      {dialog}
    </>
  )
}
