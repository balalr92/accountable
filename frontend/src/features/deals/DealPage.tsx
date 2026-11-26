import { Link, useNavigate, useParams } from 'react-router-dom'
import { deals } from '../../api/deals'
import { LateTag } from '../../components/LateTag'
import { StagePill } from '../../components/Pill'
import { Timeline } from '../../components/Timeline'
import { formatDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { ActivityForm } from '../activities/ActivityForm'
import { Fact, Facts, RecordHeader } from '../records/RecordHeader'
import { RecordLayout, RecordStatus } from '../records/RecordLayout'
import { useDeleteRecord } from '../records/useDeleteRecord'
import { useNewDeal } from './NewDealContext'

export function DealPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { data: deal, isPending, isError } = deals.useDetail(id)
  const { openEditDeal } = useNewDeal()
  const { requestDelete, dialog } = useDeleteRecord('deal', deals, () => navigate('/deals'))

  return (
    <>
      <RecordLayout
        back={{ to: '/deals', label: 'Deals' }}
        header={
          deal ? (
            <RecordHeader
              title={deal.name}
              badge={<StagePill stage={deal.stage} />}
              deleteLabel="Delete deal"
              onEdit={() => openEditDeal(deal)}
              onDelete={() => requestDelete(deal)}
            >
              <Facts>
                <Fact label="Value">
                  <span className="num">{formatMoney(deal.value)}</span>
                </Fact>
                <Fact label="Probability">
                  <span className="num">{deal.probability}%</span>
                </Fact>
                <Fact label="Expected revenue">
                  <span className="num">{formatMoney(deal.expected_revenue)}</span>
                </Fact>
                <Fact label="Close date">
                  <span
                    className="num"
                    style={{ color: deal.is_late ? 'var(--raspberry-ink)' : undefined }}
                  >
                    {deal.is_late && <LateTag />} {formatDate(deal.close_date)}
                  </span>
                </Fact>
                <Fact label="Organization">
                  {deal.organization ? (
                    <Link to={`/organizations/${deal.organization.id}`}>
                      {deal.organization.name}
                    </Link>
                  ) : (
                    'No organization'
                  )}
                </Fact>
                <Fact label="Main contact">
                  {deal.contact ? (
                    <Link to={`/contacts/${deal.contact.id}`}>{deal.contact.name}</Link>
                  ) : (
                    '-'
                  )}
                </Fact>
              </Facts>
            </RecordHeader>
          ) : (
            <RecordStatus loading={isPending} error={isError} label="Deal" />
          )
        }
        main={deal && <Timeline items={deal.timeline} />}
        side={deal && <ActivityForm target={{ deal_id: deal.id }} />}
      />
      {dialog}
    </>
  )
}
