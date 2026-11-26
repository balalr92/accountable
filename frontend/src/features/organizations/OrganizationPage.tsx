import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { organizations } from '../../api/organizations'
import { formatMoney } from '../../lib/money'
import { ContactsPanel, DealsPanel } from '../records/LinkedPanels'
import { Fact, Facts, RecordHeader } from '../records/RecordHeader'
import { RecordLayout, RecordStatus } from '../records/RecordLayout'
import { useDeleteRecord } from '../records/useDeleteRecord'
import { OrganizationForm } from './OrganizationForm'

export function OrganizationPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { data: organization, isPending, isError } = organizations.useDetail(id)
  const [editing, setEditing] = useState(false)
  const { requestDelete, dialog } = useDeleteRecord('organization', organizations, () =>
    navigate('/organizations'),
  )

  return (
    <>
      <RecordLayout
        back={{ to: '/organizations', label: 'Organizations' }}
        header={
          organization ? (
            <RecordHeader
              title={organization.name}
              deleteLabel="Delete organization"
              onEdit={() => setEditing(true)}
              onDelete={() => requestDelete(organization)}
            >
              <Facts>
                <Fact label="Industry">{organization.industry ?? '-'}</Fact>
                <Fact label="Website">
                  {organization.website ? (
                    <a href={organization.website} target="_blank" rel="noreferrer">
                      {organization.website.replace(/^https?:\/\//, '')}
                    </a>
                  ) : (
                    '-'
                  )}
                </Fact>
                <Fact label="Open deals value">
                  <span className="num">{formatMoney(organization.open_value)}</span>
                </Fact>
                <Fact label="Expected revenue">
                  <span className="num">{formatMoney(organization.expected_revenue)}</span>
                </Fact>
              </Facts>
              {organization.notes && <p>{organization.notes}</p>}
            </RecordHeader>
          ) : (
            <RecordStatus loading={isPending} error={isError} label="Organization" />
          )
        }
        main={organization && <DealsPanel deals={organization.deals} />}
        side={organization && <ContactsPanel contacts={organization.contacts} />}
      />
      {editing && organization && (
        <OrganizationForm organization={organization} onClose={() => setEditing(false)} />
      )}
      {dialog}
    </>
  )
}
