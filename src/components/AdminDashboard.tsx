import { CalendarDays, Mail, Phone, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { AdminUser, LeadStatus, QuoteLead } from '../types/quote'
import { createDefaults, pricingStorageKey, readPricingOverrides, type PresetPricingName, type PricingConfig } from '../pricingOverrides'

const statuses: LeadStatus[] = ['New Lead', 'Estimate Sent', 'Booked']
const money = (value: number) => '$' + value.toLocaleString('en-US')
const adminsStorageKey = 'quote_engine_admins'
const defaultOwner: AdminUser = {
  id: 'owner-default',
  name: 'Demo Owner',
  email: 'admin@quoteengine.local',
  passcode: 'admin123',
  role: 'owner',
  addedAt: new Date().toISOString(),
}

function readAdmins(): AdminUser[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(adminsStorageKey) ?? '[]') as unknown
    if (Array.isArray(parsed)) {
      const admins = parsed.filter((item): item is AdminUser => {
        if (!item || typeof item !== 'object') return false
        const value = item as Partial<AdminUser>
        return typeof value.id === 'string' && typeof value.name === 'string' && typeof value.email === 'string'
          && typeof value.passcode === 'string' && (value.role === 'owner' || value.role === 'admin') && typeof value.addedAt === 'string'
      })
      if (admins.length > 0) {
        const ownerExists = admins.some(admin => admin.role === 'owner')
        if (ownerExists) return admins
        return [defaultOwner, ...admins]
      }
    }
  } catch {
    // Fall through to the seeded owner.
  }
  try {
    localStorage.setItem(adminsStorageKey, JSON.stringify([defaultOwner]))
  } catch {
    // The owner remains available in memory even if browser storage is unavailable.
  }
  return [defaultOwner]
}

export function AdminDashboard({ leads, onStatusChange, onDeleteLead, scopeUnit = 'zones', presetName = 'hvac', config }: {
  leads: QuoteLead[]
  onStatusChange: (id: string, status: LeadStatus) => void
  onDeleteLead: (id: string) => void
  scopeUnit?: string
  presetName?: PresetPricingName
  config: PricingConfig
}) {
  const [filter, setFilter] = useState<'All' | LeadStatus>('All')
  const [adminTab, setAdminTab] = useState<'leads' | 'pricing' | 'admins'>('leads')
  const [pricing, setPricing] = useState(() => readPricingOverrides(presetName, config))
  const [pricingMessage, setPricingMessage] = useState('')
  const [admins, setAdmins] = useState<AdminUser[]>(readAdmins)
  const [adminName, setAdminName] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPasscode, setAdminPasscode] = useState('')
  const [adminMessage, setAdminMessage] = useState('')
  const [authenticatedAdminId, setAuthenticatedAdminId] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('quote_engine_admin_session')
    } catch {
      return null
    }
  })
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPasscode, setLoginPasscode] = useState('')
  const [loginError, setLoginError] = useState('')
  const visible = leads.filter(lead => filter === 'All' || lead.status === filter)
  const totalMin = leads.reduce((sum, lead) => sum + lead.estimatedMin, 0)
  const totalMax = leads.reduce((sum, lead) => sum + lead.estimatedMax, 0)

  function savePricing() {
    try {
      localStorage.setItem(pricingStorageKey(presetName), JSON.stringify(pricing))
      setPricingMessage('Pricing saved. New calculator estimates use these rules.')
    } catch {
      setPricingMessage('Pricing could not be saved in browser storage.')
    }
  }

  function resetPricing() {
    try {
      localStorage.removeItem(pricingStorageKey(presetName))
    } catch {
      // Reset the in-memory draft even if storage is unavailable.
    }
    setPricing(createDefaults(config))
    setPricingMessage('Pricing reset to the preset defaults.')
  }

  function persistAdmins(nextAdmins: AdminUser[]) {
    setAdmins(nextAdmins)
    try {
      localStorage.setItem(adminsStorageKey, JSON.stringify(nextAdmins))
    } catch {
      setAdminMessage('Admin changes could not be saved in browser storage.')
    }
  }

  function enrollAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = adminName.trim()
    const email = adminEmail.trim().toLowerCase()
    const passcode = adminPasscode.trim()
    if (!name || !email || !passcode) {
      setAdminMessage('Name, email, and passcode are required.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAdminMessage('Enter a valid email address.')
      return
    }
    if (admins.some(admin => admin.email.toLowerCase() === email)) {
      setAdminMessage('An admin with that email already exists.')
      return
    }
    persistAdmins([...admins, { id: crypto.randomUUID(), name, email, passcode, role: 'admin', addedAt: new Date().toISOString() }])
    setAdminName('')
    setAdminEmail('')
    setAdminPasscode('')
    setAdminMessage('Admin enrolled.')
  }

  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = loginEmail.trim().toLowerCase()
    const passcode = loginPasscode
    const admin = admins.find(item => item.email.toLowerCase() === email && item.passcode === passcode)
    if (!admin) {
      setLoginError('Invalid email or passcode.')
      return
    }
    try {
      sessionStorage.setItem('quote_engine_admin_session', admin.id)
      setAuthenticatedAdminId(admin.id)
      setLoginError('')
    } catch {
      setLoginError('Session storage is unavailable in this browser.')
    }
  }

  function signOut() {
    try {
      sessionStorage.removeItem('quote_engine_admin_session')
    } catch {
      // Authentication state is still cleared in memory.
    }
    setAuthenticatedAdminId(null)
    setLoginEmail('')
    setLoginPasscode('')
  }

  function removeAdmin(admin: AdminUser) {
    if (admin.role === 'owner') {
      setAdminMessage('The owner account cannot be removed.')
      return
    }
    if (admins.filter(item => item.role === 'admin').length <= 1) {
      setAdminMessage('At least one admin must remain.')
      return
    }
    persistAdmins(admins.filter(item => item.id !== admin.id))
    setAdminMessage('Admin removed.')
  }

  const numberInput = (value: number, onChange: (value: number) => void, label: string) => (
    <label className="field"><span>{label}</span><input type="number" step="any" value={value} onChange={event => onChange(Number(event.target.value))} /></label>
  )

  const authenticatedAdmin = admins.find(admin => admin.id === authenticatedAdminId)
  if (!authenticatedAdmin) {
    return (
      <main className="admin-login-wrapper">
        <section className="admin-login-card" aria-labelledby="admin-login-title">
          <span className="eyebrow">Admin Portal</span>
          <h1 id="admin-login-title">Sign in</h1>
          <p>Use an enrolled admin account to continue.</p>
          <form className="admin-login-form" onSubmit={signIn}>
            <label className="field"><span>Email</span><input type="email" autoComplete="username" value={loginEmail} onChange={event => setLoginEmail(event.target.value)} required /></label>
            <label className="field"><span>Passcode</span><input type="password" autoComplete="current-password" value={loginPasscode} onChange={event => setLoginPasscode(event.target.value)} required /></label>
            {loginError && <p className="login-error" role="alert">{loginError}</p>}
            <button type="submit" className="btn btn-primary">Sign In</button>
          </form>
          <p className="demo-storage-note">Demo-only local-browser authentication. Use backend authentication such as Supabase for production.</p>
        </section>
      </main>
    )
  }

  return (
    <main className="admin-wrapper page-container">
      <header className="admin-header">
        <span className="eyebrow">Operations</span>
        <h1>{presetName.toUpperCase()} Administration</h1>
        <p>Manage leads and pricing rules for the active preset.</p>
        <button type="button" className="btn btn-secondary sign-out-button" onClick={signOut}>Sign Out</button>
      </header>
      <div className="filter-tabs admin-tabs" aria-label="Administration sections">
        <button type="button" className={'tab-btn ' + (adminTab === 'leads' ? 'active' : '')} onClick={() => setAdminTab('leads')}>Lead Pipeline</button>
        <button type="button" className={'tab-btn ' + (adminTab === 'pricing' ? 'active' : '')} onClick={() => setAdminTab('pricing')}>Pricing Settings</button>
        <button type="button" className={'tab-btn ' + (adminTab === 'admins' ? 'active' : '')} onClick={() => setAdminTab('admins')}>Team / Admins</button>
      </div>
      {adminTab === 'admins' ? (
        <section className="pricing-settings team-settings">
          <h2>Team / Admins</h2>
          <p className="demo-storage-note">Demo note: admin access and this team list are stored locally in this browser only; this is not server-side authentication.</p>
          <form className="admin-enroll-form" onSubmit={enrollAdmin}>
            <label className="field"><span>Name</span><input value={adminName} onChange={event => setAdminName(event.target.value)} /></label>
            <label className="field"><span>Email</span><input type="email" value={adminEmail} onChange={event => setAdminEmail(event.target.value)} /></label>
            <label className="field"><span>Passcode</span><input type="password" value={adminPasscode} onChange={event => setAdminPasscode(event.target.value)} /></label>
            <button type="submit" className="btn btn-primary">Enroll Admin</button>
          </form>
          {adminMessage && <p className="pricing-message" role="status">{adminMessage}</p>}
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Added</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>{admins.map(admin => (
                <tr key={admin.id}>
                  <td>{admin.name}</td><td>{admin.email}</td>
                  <td><span className={'role-badge ' + admin.role}>{admin.role === 'owner' ? 'Owner' : 'Admin'}</span></td>
                  <td>{new Date(admin.addedAt).toLocaleDateString()}</td>
                  <td>{admin.role === 'admin' ? <button type="button" className="btn btn-secondary remove-admin" onClick={() => removeAdmin(admin)}>Remove</button> : <span className="owner-lock">Protected</span>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      ) : adminTab === 'pricing' ? (
        <section className="pricing-settings">
          <h2>Pricing Settings</h2>
          <p>Adjust the active {presetName.toUpperCase()} preset’s estimate rules. Labels and descriptions remain defined in the preset.</p>
          <h3>Services</h3>
          <div className="pricing-grid">
            {config.SERVICES.map(service => (
              <fieldset className="pricing-group" key={service.id}>
                <legend>{service.title}</legend>
                {numberInput(pricing.services[service.id].baseMin, value => setPricing(current => ({ ...current, services: { ...current.services, [service.id]: { ...current.services[service.id], baseMin: value } } })), 'Base minimum')}
                {numberInput(pricing.services[service.id].baseMax, value => setPricing(current => ({ ...current, services: { ...current.services, [service.id]: { ...current.services[service.id], baseMax: value } } })), 'Base maximum')}
              </fieldset>
            ))}
          </div>
          <h3>Property multipliers</h3>
          <div className="pricing-grid">
            {(['small', 'medium', 'large'] as const).map(size => (
              <fieldset className="pricing-group" key={size}>
                <legend>{config.SIZE_MULTIPLIERS[size].label}</legend>
                {numberInput(pricing.sizes[size].multiplier, value => setPricing(current => ({ ...current, sizes: { ...current.sizes, [size]: { multiplier: value } } })), 'Multiplier')}
              </fieldset>
            ))}
          </div>
          <h3>Urgency fees</h3>
          <div className="pricing-grid">
            {(['standard', 'priority', 'emergency'] as const).map(urgency => (
              <fieldset className="pricing-group" key={urgency}>
                <legend>{config.URGENCY_FEES[urgency].label}</legend>
                {numberInput(pricing.urgencies[urgency].fee, value => setPricing(current => ({ ...current, urgencies: { ...current.urgencies, [urgency]: { fee: value } } })), 'Fee')}
              </fieldset>
            ))}
          </div>
          <h3>Add-ons</h3>
          <div className="pricing-grid">
            {config.ADD_ONS.map(addOn => (
              <fieldset className="pricing-group" key={addOn.id}>
                <legend>{addOn.label}</legend>
                {numberInput(pricing.addOns[addOn.id]?.minPrice ?? 0, value => setPricing(current => ({ ...current, addOns: { ...current.addOns, [addOn.id]: { minPrice: value, maxPrice: current.addOns[addOn.id]?.maxPrice ?? 0 } } })), 'Minimum')}
                {numberInput(pricing.addOns[addOn.id]?.maxPrice ?? 0, value => setPricing(current => ({ ...current, addOns: { ...current.addOns, [addOn.id]: { minPrice: current.addOns[addOn.id]?.minPrice ?? 0, maxPrice: value } } })), 'Maximum')}
              </fieldset>
            ))}
          </div>
          <h3>Calculation rules</h3>
          <div className="pricing-grid">
            <fieldset className="pricing-group">
              <legend>Scope unit</legend>
              {numberInput(pricing.zoneIncrement, value => setPricing(current => ({ ...current, zoneIncrement: value })), 'Multiplier added per unit')}
            </fieldset>
            <fieldset className="pricing-group">
              <legend>Estimate rounding</legend>
              {numberInput(pricing.roundingIncrement, value => setPricing(current => ({ ...current, roundingIncrement: value })), 'Round to nearest')}
            </fieldset>
          </div>
          <div className="step-actions">
            <button type="button" className="btn btn-secondary" onClick={resetPricing}>Reset to Defaults</button>
            <button type="button" className="btn btn-primary" onClick={savePricing}>Save Pricing</button>
          </div>
          {pricingMessage && <p className="pricing-message" role="status">{pricingMessage}</p>}
        </section>
      ) : <>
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
      </>}
    </main>
  )
}
