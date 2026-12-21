import { CalendarDays, Mail, Phone, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { LeadStatus, QuoteLead } from '../types/quote'

const statuses: LeadStatus[] = ['New Lead', 'Estimate Sent', 'Booked']
const money = (value: number) => '$' + value.toLocaleString('en-US')

export function AdminDashboard({ leads, onStatusChange, onDeleteLead, scopeUnit = 'zones' }: {
  leads: QuoteLead[]
  onStatusChange: (id: string, status: LeadStatus) => void
  onDeleteLead: (id: string) => void
  scopeUnit?: string
}) {
  const [filter, setFilter] = useState<'All' | LeadStatus>('All')
  const visible = leads.filter(lead => filter === 'All' || lead.status === filter)
  const totalMin = leads.reduce((sum, lead) => sum + lead.estimatedMin, 0)
  const totalMax = leads.reduce((sum, lead) => sum + lead.estimatedMax, 0)
  return (
    <main className="admin-wrapper page-container">
      <header className="admin-header">
        <span className="eyebrow">Operations</span>
        <h1>Lead Pipeline Dashboard</h1>
        <p>Review requests and move opportunities through your pipeline.</p>
      </header>
      <div className="kpi-row">
        <div className="kpi-card"><span>Total leads</span><strong>{leads.length}</strong></div>
        <div className="kpi-card"><span>Booked jobs</span><strong>{leads.filter(lead => lead.status === 'Booked').length}</strong></div>
        <div className="kpi-card"><span>Estimated pipeline value</span><strong>{money(totalMin)} – {money(totalMax)}</strong></div>
      </div>
      <div className="filter-tabs" aria-label="Filter leads by status">
        {(['All', ...statuses] as const).map(status => <button type="button" key={status} className={'tab-btn ' + (filter === status ? 'active' : '')} aria-pressed={filter === status} onClick={() => setFilter(status)}>{status}</button>)}
      </div>
      {visible.length === 0 ? <div className="empty-state"><h2>No leads to show</h2><p>Requests submitted through the quote calculator will appear here.</p></div> :
        <div className="leads-grid">
          {visible.map(lead => <article className="lead-card" key={lead.id}>
            <div className="lead-top"><span className="lead-id">#{lead.id.slice(0, 8)}</span><span className="service-tag">{lead.serviceTitle}</span></div>
            <h2>{lead.customerName}</h2>
            <div className="lead-estimate">{money(lead.estimatedMin)} – {money(lead.estimatedMax)}</div>
            <div className="lead-meta">
              <span><Mail size={16} /> {lead.customerEmail}</span>
              <span><Phone size={16} /> {lead.customerPhone}</span>
              <span><CalendarDays size={16} /> {lead.preferredDate} · {lead.zipCode}</span>
              <span>{lead.propertySize} property · {lead.zones} {scopeUnit} · {lead.urgency}</span>
            </div>
            <div className="lead-actions">
              <select aria-label={'Status for ' + lead.customerName} value={lead.status} onChange={event => onStatusChange(lead.id, event.target.value as LeadStatus)}>
                {statuses.map(status => <option key={status}>{status}</option>)}
              </select>
              <button type="button" className="icon-btn" aria-label={'Delete lead for ' + lead.customerName} onClick={() => {
                if (window.confirm('Delete this lead? This cannot be undone.')) onDeleteLead(lead.id)
              }}><Trash2 size={18} /></button>
            </div>
          </article>)}
        </div>}
    </main>
  )
}
