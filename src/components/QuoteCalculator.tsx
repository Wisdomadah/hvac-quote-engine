import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck, Fan, Gauge, ShieldCheck, Wrench } from 'lucide-react'
import * as hvacConfig from '../data/services'
import { calculateEstimateWithOverrides } from '../pricingOverrides'
import type { PropertySize, QuoteLead, ServiceCategory, UrgencyLevel } from '../types/quote'

const serviceIcons = { repair: Wrench, replacement: Fan, maintenance: ClipboardCheck }
export type QuoteConfig = Pick<typeof hvacConfig, 'BRAND_CONFIG' | 'SERVICES' | 'SIZE_MULTIPLIERS' | 'URGENCY_FEES' | 'ADD_ONS' | 'calculateEstimate'>
const money = (value: number) => '$' + value.toLocaleString('en-US')
const localToday = () => {
  const date = new Date()
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

export function QuoteCalculator({ onLeadSubmit, config = hvacConfig, scopeLabel = 'HVAC zones', presetName = 'hvac' }: {
  onLeadSubmit: (lead: QuoteLead) => void
  config?: QuoteConfig
  scopeLabel?: string
  presetName?: 'hvac' | 'roofing' | 'solar'
}) {
  const { ADD_ONS, SERVICES, SIZE_MULTIPLIERS, URGENCY_FEES } = config
  const sizes: { id: PropertySize; label: string; hint: string }[] =
    (['small', 'medium', 'large'] as const).map(id => ({ id, label: SIZE_MULTIPLIERS[id].label, hint: SIZE_MULTIPLIERS[id].range }))
  const urgencies: { id: UrgencyLevel; label: string; hint: string }[] =
    (['standard', 'priority', 'emergency'] as const).map(id => ({ id, label: URGENCY_FEES[id].label, hint: URGENCY_FEES[id].fee ? 'Additional ' + money(URGENCY_FEES[id].fee) : 'No additional fee' }))
  const [step, setStep] = useState(0)
  const [service, setService] = useState<ServiceCategory>('repair')
  const [size, setSize] = useState<PropertySize>('medium')
  const [zones, setZones] = useState(1)
  const [urgency, setUrgency] = useState<UrgencyLevel>('standard')
  const [addOns, setAddOns] = useState<string[]>([])
  const [details, setDetails] = useState({ customerName: '', customerEmail: '', customerPhone: '', preferredDate: '', zipCode: '' })
  const [submitted, setSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [notificationStatus, setNotificationStatus] = useState<{ kind: 'sent' } | { kind: 'failed'; message: string } | null>(null)
  const estimate = calculateEstimateWithOverrides(presetName, config, service, size, zones, urgency, addOns)
  const titles = ['Choose your service', 'Tell us about your property', 'Set your service preferences', 'Request your appointment']

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (step < 3) {
      setStep(step + 1)
      return
    }
    const lead: QuoteLead = {
      id: crypto.randomUUID(), createdAt: new Date().toISOString(), service,
      serviceTitle: SERVICES.find(item => item.id === service)!.title,
      propertySize: size, zones, urgency, addOns, estimatedMin: estimate.min, estimatedMax: estimate.max,
      ...details, status: 'New Lead',
    }
    onLeadSubmit(lead)
    const accessKey = (import.meta.env.VITE_WEB3FORMS_ACCESS_KEY || 'c350cc70-fc81-431f-b074-bbf7ec2fb521').trim()
    if (!accessKey) {
      setNotificationStatus({ kind: 'failed', message: 'Web3Forms access key is not configured.' })
      setSubmitted(true)
      return
    }

    setIsSubmitting(true)
    setNotificationStatus(null)
    const presetLabel = presetName === 'hvac' ? 'HVAC' : presetName.charAt(0).toUpperCase() + presetName.slice(1)
    const addOnLabels = ADD_ONS.filter(item => addOns.includes(item.id)).map(item => item.label)
    const message = [
      `Preset: ${presetLabel}`,
      `Service: ${lead.serviceTitle}`,
      `Property size: ${SIZE_MULTIPLIERS[size].label}`,
      `Zones: ${zones}`,
      `Urgency: ${URGENCY_FEES[urgency].label}`,
      `Add-ons: ${addOnLabels.join(', ') || 'None'}`,
      `Estimate range: ${money(estimate.min)} - ${money(estimate.max)}`,
      `Customer name: ${details.customerName}`,
      `Email: ${details.customerEmail}`,
      `Phone: ${details.customerPhone}`,
      `ZIP code: ${details.zipCode}`,
      `Preferred date: ${details.preferredDate}`,
    ].join('\n')
    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: accessKey,
          subject: `New ${presetLabel} Quote Request: ${details.customerName}`,
          from_name: details.customerName,
          email: details.customerEmail,
          message,
          preset: presetLabel,
          service: lead.serviceTitle,
          property_size: SIZE_MULTIPLIERS[size].label,
          zones,
          urgency: URGENCY_FEES[urgency].label,
          add_ons: addOnLabels.join(', ') || 'None',
          estimate_range: `${money(estimate.min)} - ${money(estimate.max)}`,
          customer_name: details.customerName,
          customer_email: details.customerEmail,
          customer_phone: details.customerPhone,
          zip_code: details.zipCode,
          preferred_date: details.preferredDate,
        }),
      })
      let result: { success?: boolean; message?: string }
      try {
        result = await response.json() as { success?: boolean; message?: string }
      } catch (error) {
        const parseMessage = error instanceof Error ? error.message : String(error)
        console.error('Web3Forms response JSON parse error', { status: response.status, statusText: response.statusText, error: parseMessage })
        setNotificationStatus({ kind: 'failed', message: `HTTP ${response.status}: ${response.statusText || 'Unable to parse Web3Forms response'} (${parseMessage})` })
        setIsSubmitting(false)
        setSubmitted(true)
        return
      }
      console.log('Web3Forms response', { status: response.status, statusText: response.statusText, body: result })
      if (!response.ok || result.success !== true) {
        console.error('Web3Forms submission failed', { status: response.status, statusText: response.statusText, body: result })
        setNotificationStatus({
          kind: 'failed',
          message: result.message?.trim() || `Web3Forms HTTP ${response.status}${response.statusText ? ': ' + response.statusText : ''}`,
        })
      } else {
        setNotificationStatus({ kind: 'sent' })
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      console.error('Web3Forms network error', error)
      setNotificationStatus({ kind: 'failed', message: `Network error: ${message}` })
    } finally {
      setIsSubmitting(false)
      setSubmitted(true)
    }
  }

  function reset() {
    setStep(0)
    setService('repair')
    setSize('medium')
    setZones(1)
    setUrgency('standard')
    setAddOns([])
    setDetails({ customerName: '', customerEmail: '', customerPhone: '', preferredDate: '', zipCode: '' })
    setSubmitted(false)
    setNotificationStatus(null)
  }

  if (submitted) return (
    <section className="quote-card success-state" aria-live="polite">
      <CheckCircle2 size={42} />
      <h2>Request received</h2>
      <p>Thank you, {details.customerName}. Your appointment request has been added to the pipeline.</p>
      {notificationStatus?.kind === 'failed' && (
        <p className="storage-warning" role="status">
          Email notification could not be sent, but your quote was saved successfully.<br />
          {notificationStatus.message}
        </p>
      )}
      <button type="button" className="btn btn-primary" onClick={reset}>Start another quote</button>
    </section>
  )

  return (
    <section className="quote-card" aria-label="Instant quote calculator">
      <div className="quote-header">
        <span className="pill"><Gauge size={15} /> Instant quote</span>
        <span className="step-count">Step {step + 1} of 4</span>
      </div>
      <div className="live-estimate" aria-live="polite">
        <div className="estimate-label">Your preliminary estimate</div>
        <div className="estimate-value">{money(estimate.min)} – {money(estimate.max)}</div>
      </div>
      <div className="progress-bar" role="progressbar" aria-label="Quote progress" aria-valuenow={step + 1} aria-valuemin={0} aria-valuemax={4}>
        <div className="progress-fill" style={{ width: ((step + 1) * 25) + '%' }} />
      </div>
      <form onSubmit={submit}>
        <div className="step-content" key={step}>
          <h3 className="step-title">{titles[step]}</h3>
          {step === 0 && <div className="options-grid">
            {SERVICES.map(item => {
              const Icon = serviceIcons[item.id]
              return <button type="button" key={item.id} aria-pressed={service === item.id} className={'option-card ' + (service === item.id ? 'active' : '')} onClick={() => setService(item.id)}>
                <span className="option-top"><Icon size={21} /><strong>{item.title}</strong></span>
                <span>{item.description}</span>
                <span className="duration">{item.duration}</span>
                <span className="price-hint">From {money(item.baseMin)}</span>
              </button>
            })}
          </div>}
          {step === 1 && <>
            <div className="options-grid compact">
              {sizes.map(item => <button type="button" key={item.id} aria-pressed={size === item.id} className={'option-card ' + (size === item.id ? 'active' : '')} onClick={() => setSize(item.id)}>
                <strong>{item.label}</strong><span>{item.hint}</span>
              </button>)}
            </div>
            <div className="control-row"><label htmlFor="zones">{scopeLabel}</label><strong>{zones}</strong></div>
            <input id="zones" type="range" min="1" max="4" value={zones} onChange={event => setZones(Number(event.target.value))} />
          </>}
          {step === 2 && <>
            <div className="options-grid compact">
              {urgencies.map(item => <button type="button" key={item.id} aria-pressed={urgency === item.id} className={'option-card ' + (urgency === item.id ? 'active' : '')} onClick={() => setUrgency(item.id)}>
                <strong>{item.label}</strong><span>{item.hint}</span>
              </button>)}
            </div>
            <h4>Optional add-ons</h4>
            <div className="addons-list">
              {ADD_ONS.map(item => <label className="addon-item" key={item.id}>
                <input type="checkbox" checked={addOns.includes(item.id)} onChange={() => setAddOns(current => current.includes(item.id) ? current.filter(id => id !== item.id) : [...current, item.id])} />
                <span>{item.label}</span><span>{money(item.minPrice)}–{money(item.maxPrice)}</span>
              </label>)}
            </div>
          </>}
          {step === 3 && <div className="form-grid">
            {([
              ['customerName', 'Full name', 'text', 'name'],
              ['customerEmail', 'Email address', 'email', 'email'],
              ['customerPhone', 'Phone number', 'tel', 'tel'],
              ['zipCode', 'ZIP code', 'text', 'postal-code'],
              ['preferredDate', 'Preferred date', 'date', 'off'],
            ] as const).map(([key, label, type, autocomplete]) => <label className={'field ' + (key === 'preferredDate' ? 'full-width' : '')} key={key}>
              <span>{label}</span>
              <input required type={type} autoComplete={autocomplete} min={type === 'date' ? localToday() : undefined} value={details[key]} onChange={event => setDetails({ ...details, [key]: event.target.value })} />
            </label>)}
          </div>}
        </div>
        <p className="disclaimer"><ShieldCheck size={17} /> Preliminary estimate only. Final pricing depends on an on-site assessment. Appointment dates are subject to confirmation.</p>
        <div className="step-actions">
          {step > 0 && <button type="button" className="btn btn-secondary" onClick={() => setStep(step - 1)}><ArrowLeft size={17} /> Back</button>}
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Sending request…' : step === 3 ? 'Request appointment' : 'Continue'} <ArrowRight size={17} />
          </button>
        </div>
      </form>
    </section>
  )
}
