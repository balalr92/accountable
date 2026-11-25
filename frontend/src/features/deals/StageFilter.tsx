import { STAGE_NAMES } from '../../lib/stages'
import form from '../../components/form.module.css'

interface Props {
  stage: string
  late: boolean
  onStage: (stage: string) => void
  onLate: (late: boolean) => void
}

export function StageFilter({ stage, late, onStage, onLate }: Props) {
  return (
    <>
      <select
        className={form.control}
        style={{ width: 160 }}
        aria-label="Stage"
        value={stage}
        onChange={(event) => onStage(event.target.value)}
      >
        <option value="">All stages</option>
        {STAGE_NAMES.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
      <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <input type="checkbox" checked={late} onChange={(event) => onLate(event.target.checked)} />
        Late only
      </label>
    </>
  )
}
