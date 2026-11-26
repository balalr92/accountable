import { tableFeatures, useTable, type ColumnDef } from '@tanstack/react-table'
import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { noResults } from '../lib/messages'
import { Button } from './Button'
import styles from './DataTable.module.css'
import { EmptyState } from './EmptyState'
import { SkeletonRows } from './SkeletonRows'

/** The server sorts and pages (R-20), so the table only needs the core row model. */
export const features = tableFeatures({})
export type AppFeatures = typeof features

interface Props<T extends { id: number }> {
  columns: ColumnDef<AppFeatures, T>[]
  rows: T[] | undefined
  loading: boolean
  pageSize: number
  noun: string
  nounPlural: string
  search: string
  sort: string | null
  order: 'asc' | 'desc'
  sortable: string[]
  rightAligned?: string[]
  onSort: (columnId: string) => void
  onClearSearch: () => void
  onOpen: (row: T) => void
  onEdit: (row: T) => void
  onDelete: (row: T) => void
  rowClassName?: (row: T) => string | undefined
  emptyAction?: ReactNode
}

export function DataTable<T extends { id: number }>(props: Props<T>) {
  const {
    columns,
    rows,
    loading,
    pageSize,
    sort,
    order,
    sortable,
    rightAligned = [],
    search,
  } = props
  const table = useTable({ features, columns, data: rows ?? EMPTY })
  const right = new Set(rightAligned)
  const columnCount = columns.length + 1

  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const id = header.column.id
                const active = sort === id
                const canSort = sortable.includes(id)
                return (
                  <th
                    key={header.id}
                    className={right.has(id) ? styles.right : undefined}
                    aria-sort={active ? (order === 'asc' ? 'ascending' : 'descending') : undefined}
                  >
                    {canSort ? (
                      <button
                        type="button"
                        className={styles.sortButton}
                        onClick={() => props.onSort(id)}
                      >
                        <table.FlexRender header={header} />
                        {active &&
                          (order === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />)}
                      </button>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </th>
                )
              })}
              <th className={styles.actionsHead}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          ))}
        </thead>
        <tbody>
          {loading && !rows ? (
            <SkeletonRows rows={pageSize} columns={columnCount} />
          ) : (
            table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={`${styles.row} ${props.rowClassName?.(row.original) ?? ''}`}
                onClick={() => props.onOpen(row.original)}
              >
                {row.getAllCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={right.has(cell.column.id) ? styles.right : undefined}
                  >
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
                <td className={styles.actionsCell} onClick={(event) => event.stopPropagation()}>
                  <span className={styles.actions}>
                    <Button
                      variant="ghost"
                      aria-label={`Edit ${props.noun}`}
                      onClick={() => props.onEdit(row.original)}
                    >
                      <Pencil size={15} />
                    </Button>
                    <Button
                      variant="ghost"
                      aria-label={`Delete ${props.noun}`}
                      onClick={() => props.onDelete(row.original)}
                    >
                      <Trash2 size={15} />
                    </Button>
                  </span>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      {rows && rows.length === 0 && (
        <EmptyState
          message={noResults(search, props.nounPlural)}
          action={
            search ? <Button onClick={props.onClearSearch}>Clear search</Button> : props.emptyAction
          }
        />
      )}
    </div>
  )
}

const EMPTY: never[] = []
