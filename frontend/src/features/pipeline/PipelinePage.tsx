import { usePipeline } from '../../api/dashboard'
import { PageHeader } from '../../components/PageHeader'
import { messages } from '../../lib/messages'
import { Board } from './Board'
import { BoardStats } from './BoardStats'

export function PipelinePage() {
  const { data, isPending, isError } = usePipeline()
  return (
    <>
      <PageHeader
        title="Pipeline"
        centered
        subtitle="Drag a card to change its stage or its place in a column"
        aside={data && <BoardStats totals={data.board} />}
      />
      {isPending && <p className="sub">Loading...</p>}
      {isError && <p role="alert">{messages.loadFailed}</p>}
      {data && <Board board={data} />}
    </>
  )
}
