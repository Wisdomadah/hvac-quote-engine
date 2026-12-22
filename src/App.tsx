import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, CalendarCheck, ClipboardList, Fan, House, Phone, ShieldCheck, Sun, Wind, Wrench, Zap } from 'lucide-react'
import { AdminDashboard } from './components/AdminDashboard'
import { QuoteCalculator } from './components/QuoteCalculator'
import * as hvac from './data/services'
import * as roofing from './data/services.roofing'
import * as solar from './data/services.solar'
import type { LeadStatus, QuoteLead } from './types/quote'

type PresetId = 'hvac' | 'roofing' | 'solar'
const presets = {
  hvac: { label: 'HVAC', config: hvac, icon: Fan, headline: 'Comfort on your schedule.', description: 'Get an instant HVAC estimate and request your preferred appointment in just a few steps.', servicesTitle: 'HVAC care for every season', scopeLabel: 'HVAC zones', scopeUnit: 'zones' },
  roofing: { label: 'Roofing', config: roofing, icon: House, headline: 'A better roof starts here.', description: 'Explore preliminary roofing costs and request a site visit in a few simple steps.', servicesTitle: 'Roofing services', scopeLabel: 'Roof sections', scopeUnit: 'roof sections' },
  solar: { label: 'Solar', config: solar, icon: Sun, headline: 'Your solar estimate starts here.', description: 'Explore solar system options and request a consultation with a preliminary estimate.', servicesTitle: 'Solar services', scopeLabel: 'Array sections', scopeUnit: 'array sections' },
}
const presetIds: PresetId[] = ['hvac', 'roofing', 'solar']
const leadsKey = (preset: PresetId) => preset === 'hvac' ? 'hvac-quote-engine:leads' : 'hvac-quote-engine:leads:' + preset
const presetKey = 'hvac-quote-engine:preset'
const serviceIcons = { repair: Wrench, replacement: Zap, maintenance: ShieldCheck }

function readPreset(): PresetId {
  const queryPreset = new URLSearchParams(window.location.search).get('preset')?.toLowerCase()
  const routedPreset = presetIds.find(id => id === queryPreset)
  if (routedPreset) return routedPreset

  try {
    const value = localStorage.getItem(presetKey)
    return presetIds.find(id => id === value) ?? 'hvac'
  } catch {
    return 'hvac'
  }
}

function updatePresetUrl(preset: PresetId) {
  const url = new URL(window.location.href)
  url.searchParams.set('preset', preset)
  window.history.replaceState({}, '', url.pathname + url.search + url.hash)
}

function readLeads(preset: PresetId): QuoteLead[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(leadsKey(preset)) ?? '[]')
    if (!Array.isArray(stored)) return []
    return stored.filter((item): item is QuoteLead => Boolean(item && typeof item.id === 'string' &&
      typeof item.customerName === 'string' && typeof item.estimatedMin === 'number' &&
      typeof item.estimatedMax === 'number' && ['New Lead', 'Estimate Sent', 'Booked'].includes(item.status)))
  } catch {
    return []
  }
}

function App() {
  const [preset, setPreset] = useState<PresetId>(readPreset)
  const [leadsByPreset, setLeadsByPreset] = useState<Record<PresetId, QuoteLead[]>>(() => ({
    hvac: readLeads('hvac'), roofing: readLeads('roofing'), solar: readLeads('solar'),
  }))
  const [view, setView] = useState<'public' | 'admin'>('public')
  const [storageError, setStorageError] = useState(false)
  const current = presets[preset]
  const { BRAND_CONFIG, SERVICES } = current.config
  const leads = leadsByPreset[preset]
  const BrandIcon = current.icon
  const phoneHref = 'tel:' + BRAND_CONFIG.phone.replace(/[^+\d]/g, '')

  useEffect(() => {
    try {
      for (const id of presetIds) localStorage.setItem(leadsKey(id), JSON.stringify(leadsByPreset[id]))
      localStorage.setItem(presetKey, preset)
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }, [leadsByPreset, preset])

  function updateLeads(update: (current: QuoteLead[]) => QuoteLead[]) {
    setLeadsByPreset(currentLeads => ({ ...currentLeads, [preset]: update(currentLeads[preset]) }))
  }
  function changeView(next: 'public' | 'admin') {
    setView(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function changePreset(next: PresetId) {
    setPreset(next)
    updatePresetUrl(next)
  }
  function changeStatus(id: string, status: LeadStatus) {
    updateLeads(items => items.map(lead => lead.id === id ? { ...lead, status } : lead))
  }

  return (
    <>
      <header className="site-header">
        <nav className="navbar page-container" aria-label="Main navigation">
          <button type="button" className="brand" onClick={() => changeView('public')}>
            <span className="brand-mark"><BrandIcon size={25} /></span><span>{BRAND_CONFIG.companyName}</span>
          </button>
          <div className="nav-actions">
            <label className="preset-switch">Industry
              <select value={preset} onChange={event => changePreset(event.target.value as PresetId)}>
                {presetIds.map(id => <option value={id} key={id}>{presets[id].label}</option>)}
              </select>
            </label>
            <div className="view-toggle" aria-label="Select view">
              <button type="button" className={view === 'public' ? 'selected' : ''} aria-pressed={view === 'public'} onClick={() => changeView('public')}>Get a quote</button>
              <button type="button" className={view === 'admin' ? 'selected' : ''} aria-pressed={view === 'admin'} onClick={() => changeView('admin')}><ClipboardList size={16} /> Pipeline <span className="count">{leads.length}</span></button>
            </div>
            <a className="phone-link" href={phoneHref}><Phone size={17} /> <span>{BRAND_CONFIG.phone}</span></a>
          </div>
        </nav>
      </header>
      {storageError && <div className="storage-warning" role="alert">Browser storage is unavailable. Changes will only last for this session.</div>}
      {view === 'public' ? <main>
        <section className="hero">
          <div className="hero-layout page-container">
            <div className="hero-copy" key={preset}>
              <span className="hero-badge"><span className="badge-dot" /> {BRAND_CONFIG.badgeText}</span>
              <h1>{current.headline}</h1>
              <p className="hero-description">{current.description}</p>
              <a className="hero-link" href="#quote">Start your quote <ArrowDownRight size={19} /></a>
              <div className="trust-list">
                <div><Zap size={20} /><span>Instant estimates</span></div>
                <div><ShieldCheck size={20} /><span>Clear price ranges</span></div>
                <div><CalendarCheck size={20} /><span>Easy scheduling</span></div>
              </div>
              <div className="hero-art" aria-hidden="true">
                <div className="art-ring ring-one" /><div className="art-ring ring-two" /><div className="art-ring ring-three" />
                <div className="art-fan"><BrandIcon /></div><span className="art-caption">{current.label.toUpperCase()} / 01</span>
              </div>
            </div>
            <div id="quote" className="quote-anchor">
              <QuoteCalculator key={preset} presetName={preset} config={current.config} scopeLabel={current.scopeLabel} onLeadSubmit={lead => updateLeads(items => [lead, ...items])} />
            </div>
          </div>
        </section>
        <section className="services-section page-container">
          <span className="eyebrow">Our services</span><h2>{current.servicesTitle}</h2>
          <div className="services-grid">
            {SERVICES.map(service => {
              const Icon = serviceIcons[service.id] ?? Wind
              return <article className="service-card" key={service.id}>
                <span className="service-icon"><Icon size={23} /></span>
                <h3>{service.title}</h3><p>{service.description}</p>
                <span className="service-duration">{service.duration} <ArrowUpRight size={15} /></span>
              </article>
            })}
          </div>
        </section>
      </main> : <AdminDashboard key={preset} presetName={preset} config={current.config} leads={leads} scopeUnit={current.scopeUnit} onStatusChange={changeStatus} onDeleteLead={id => updateLeads(items => items.filter(lead => lead.id !== id))} />}
      <footer className="site-footer">
        <div className="page-container footer-inner"><span>{BRAND_CONFIG.companyName} · {BRAND_CONFIG.tagline}</span><span>© {new Date().getFullYear()} {BRAND_CONFIG.companyName}</span></div>
      </footer>
    </>
  )
}

export default App
