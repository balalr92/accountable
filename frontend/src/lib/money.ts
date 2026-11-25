/** Money is whole US dollars (R-05). */

const trim = (n: number, digits: number) => n.toFixed(digits).replace(/\.?0+$/, '')

export function formatMoney(value: number): string {
  return `$${Math.max(0, Math.round(value)).toLocaleString('en-US')}`
}

/** `$48k`, `$62.5k`, `$1.2M` for places where space is tight. */
export function formatMoneyShort(value: number): string {
  const dollars = Math.max(0, Math.round(value))
  const thousands = Number(trim(dollars / 1000, 1))
  if (dollars < 1000) return `$${dollars}`
  if (thousands < 1000) return `$${trim(dollars / 1000, 1)}k`
  return `$${trim(dollars / 1_000_000, 2)}M`
}
