import styles from './SkeletonRows.module.css'

export function SkeletonRows({ rows, columns }: { rows: number; columns: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, row) => (
        <tr key={row} data-testid="skeleton-row" className={styles.row}>
          {Array.from({ length: columns }, (_, column) => (
            <td key={column}>
              <span className={styles.bar} />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}
