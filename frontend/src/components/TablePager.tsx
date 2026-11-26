import { PAGE_SIZES, type PageSize } from '../lib/listParams'
import { Button } from './Button'
import styles from './TablePager.module.css'

interface Props {
  page: number
  pageSize: PageSize
  total: number
  onPage: (page: number) => void
  onPageSize: (size: PageSize) => void
}

export function TablePager({ page, pageSize, total, onPage, onPageSize }: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  return (
    <div className={styles.pager}>
      <label className={styles.size}>
        Rows per page
        <select
          value={pageSize}
          onChange={(event) => onPageSize(Number(event.target.value) as PageSize)}
        >
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </label>
      <div className={styles.nav}>
        <Button variant="ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Prev
        </Button>
        <span className="num">
          Page {page} of {pages}
        </span>
        <Button variant="ghost" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </Button>
      </div>
    </div>
  )
}

/** "1-25 of 312" for the line above the table. */
export function rangeText(page: number, pageSize: number, total: number): string {
  if (total === 0) return '0 results'
  const start = (page - 1) * pageSize + 1
  return `${start}-${Math.min(page * pageSize, total)} of ${total}`
}
