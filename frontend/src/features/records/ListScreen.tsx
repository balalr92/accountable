import { Plus } from 'lucide-react'
import type { ColumnDef } from '@tanstack/react-table'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Page } from '../../api/types'
import { Button } from '../../components/Button'
import { DataTable, type AppFeatures } from '../../components/DataTable'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { SearchBox } from '../../components/SearchBox'
import { TablePager, rangeText } from '../../components/TablePager'
import { nextSort, type ListState, type ListPatch } from '../../lib/listParams'
import styles from './ListScreen.module.css'

interface ListResult<T> {
  data: Page<T> | undefined
  isPending: boolean
  isError: boolean
}

interface Props<T extends { id: number; name: string }> {
  title: string
  noun: string
  nounPlural: string
  newLabel: string
  basePath: string
  state: ListState
  update: (patch: ListPatch) => void
  result: ListResult<T>
  columns: ColumnDef<AppFeatures, T>[]
  sortable: string[]
  rightAligned?: string[]
  filters?: ReactNode
  rowClassName?: (row: T) => string | undefined
  onNew: () => void
  onEdit: (row: T) => void
  onDelete: (row: T) => void
}

/** The page every table shares: header, search, filters, table, pager. */
export function ListScreen<T extends { id: number; name: string }>(props: Props<T>) {
  const { state, update, result } = props
  const navigate = useNavigate()
  const total = result.data?.total ?? 0
  return (
    <>
      <PageHeader
        title={props.title}
        aside={
          <>
            <SearchBox
              value={state.q}
              placeholder={`Search ${props.nounPlural}`}
              onSearch={(q) => update({ q })}
            />
            <Button variant="primary" icon={<Plus size={16} />} onClick={props.onNew}>
              {props.newLabel}
            </Button>
          </>
        }
      />
      <Panel>
        <div className={styles.toolbar}>
          <div className={styles.filters}>{props.filters}</div>
          <span className="num sub">
            {result.data ? rangeText(state.page, state.pageSize, total) : ''}
          </span>
        </div>
        {result.isError && (
          <p className={styles.error}>Couldn&apos;t load {props.nounPlural}. Try again.</p>
        )}
        <DataTable
          columns={props.columns}
          rows={result.data?.items}
          loading={result.isPending}
          pageSize={state.pageSize}
          noun={props.noun}
          nounPlural={props.nounPlural}
          search={state.q}
          sort={state.sort}
          order={state.order}
          sortable={props.sortable}
          rightAligned={props.rightAligned}
          onSort={(column) => update(nextSort(state, column))}
          onClearSearch={() => update({ q: '' })}
          onOpen={(row) => navigate(`${props.basePath}/${row.id}`)}
          onEdit={props.onEdit}
          onDelete={props.onDelete}
          rowClassName={props.rowClassName}
          emptyAction={
            <Button variant="primary" onClick={props.onNew}>
              {props.newLabel}
            </Button>
          }
        />
        <TablePager
          page={state.page}
          pageSize={state.pageSize}
          total={total}
          onPage={(page) => update({ page })}
          onPageSize={(pageSize) => update({ pageSize })}
        />
      </Panel>
    </>
  )
}
