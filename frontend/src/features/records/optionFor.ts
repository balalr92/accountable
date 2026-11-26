import type { Option } from '../../components/Combobox'

/** The picker's selected option for a linked record, or null when nothing is linked. */
export function optionFor(
  id: number | null | undefined,
  label: string | null | undefined,
): Option | null {
  return id ? { id, label: label ?? '' } : null
}
