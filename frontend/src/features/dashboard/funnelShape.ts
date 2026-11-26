/** Pure trapezoid maths for the pipeline funnel (spec 4.9). Widths are fractions of New's value. */

export interface FunnelRow {
  stage: string
  value: number
  deals: number
}

export interface FunnelSlice extends FunnelRow {
  /** Width of the top edge, 0 to 1. */
  top: number
  /** Width of the bottom edge: the next stage's top; the last piece is a rectangle. */
  bottom: number
  /** Share of the stage above that reaches this one, whole percent; null for the first. */
  kept: number | null
}

const share = (value: number, widest: number) => (widest > 0 ? value / widest : 0)

export function funnelShape(rows: FunnelRow[]): FunnelSlice[] {
  const widest = rows[0]?.value ?? 0
  return rows.map((row, index) => {
    const top = share(row.value, widest)
    const next = rows[index + 1]
    const above = rows[index - 1]
    return {
      ...row,
      top,
      bottom: next ? share(next.value, widest) : top,
      kept: above ? (above.value > 0 ? Math.round((row.value * 100) / above.value) : 0) : null,
    }
  })
}

/** SVG path of one piece, centred on `cx`, with its top edge at `y`. */
export function slicePath(
  slice: Pick<FunnelSlice, 'top' | 'bottom'>,
  maxWidth: number,
  cx: number,
  y: number,
  height: number,
): string {
  const top = slice.top * maxWidth
  const bottom = slice.bottom * maxWidth
  return `M${cx - top / 2} ${y} L${cx + top / 2} ${y} L${cx + bottom / 2} ${y + height} L${cx - bottom / 2} ${y + height} Z`
}
