import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { contacts } from '../../api/contacts'
import { StatusPill } from '../../components/Pill'
import { Timeline } from '../../components/Timeline'
import { ActivityForm } from '../activities/ActivityForm'
import { DealsPanel } from '../records/LinkedPanels'
import { Fact, Facts, RecordHeader } from '../records/RecordHeader'
import { RecordLayout, RecordStatus } from '../records/RecordLayout'
import { useDeleteRecord } from '../records/useDeleteRecord'
import { ContactForm } from './ContactForm'

export function ContactPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { data: contact, isPending, isError } = contacts.useDetail(id)
  const [editing, setEditing] = useState(false)
  const { requestDelete, dialog } = useDeleteRecord('contact', contacts, () =>
    navigate('/contacts'),
  )

  return (
    <>
      <RecordLayout
        back={{ to: '/contacts', label: 'Contacts' }}
        header={
          contact ? (
            <RecordHeader
              title={contact.name}
              badge={<StatusPill status={contact.status} />}
              deleteLabel="Delete contact"
              onEdit={() => setEditing(true)}
              onDelete={() => requestDelete(contact)}
            >
              <Facts>
                <Fact label="Job title">{contact.job_title ?? '-'}</Fact>
                <Fact label="Organization">
                  {contact.organization ? (
                    <Link to={`/organizations/${contact.organization.id}`}>
                      {contact.organization.name}
                    </Link>
                  ) : (
                    '-'
                  )}
                </Fact>
                <Fact label="Email">
                  {contact.email ? <a href={`mailto:${contact.email}`}>{contact.email}</a> : '-'}
                </Fact>
                <Fact label="Phone">
                  <span className="num">{contact.phone ?? '-'}</span>
                </Fact>
              </Facts>
            </RecordHeader>
          ) : (
            <RecordStatus loading={isPending} error={isError} label="Contact" />
          )
        }
        main={contact && <Timeline items={contact.timeline} showDealLinks />}
        side={
          contact && (
            <>
              <ActivityForm target={{ contact_id: contact.id }} />
              <DealsPanel deals={contact.deals} />
            </>
          )
        }
      />
      {editing && contact && <ContactForm contact={contact} onClose={() => setEditing(false)} />}
      {dialog}
    </>
  )
}
