import type { AddOn, PropertySize, ServiceOption, UrgencyLevel } from './types/quote'

export type PresetPricingName = 'hvac' | 'roofing' | 'solar'
export type PricingConfig = {
  SERVICES: ServiceOption[]
  SIZE_MULTIPLIERS: Record<PropertySize, { label: string; range: string; multiplier: number }>
  URGENCY_FEES: Record<UrgencyLevel, { label: string; fee: number }>
  ADD_ONS: AddOn[]
}

export type PricingOverrides = {
  services: Record<ServiceOption['id'], { baseMin: number; baseMax: number }>
  sizes: Record<PropertySize, { multiplier: number }>
  urgencies: Record<UrgencyLevel, { fee: number }>
  addOns: Record<string, { minPrice: number; maxPrice: number }>
  zoneIncrement: number
  roundingIncrement: number
}

export const pricingStorageKey = (preset: PresetPricingName) => `pricing_overrides_${preset}`

export function createDefaults(config: PricingConfig): PricingOverrides {
  return {
    services: {
      repair: { baseMin: config.SERVICES.find(item => item.id === 'repair')?.baseMin ?? 0, baseMax: config.SERVICES.find(item => item.id === 'repair')?.baseMax ?? 0 },
      replacement: { baseMin: config.SERVICES.find(item => item.id === 'replacement')?.baseMin ?? 0, baseMax: config.SERVICES.find(item => item.id === 'replacement')?.baseMax ?? 0 },
      maintenance: { baseMin: config.SERVICES.find(item => item.id === 'maintenance')?.baseMin ?? 0, baseMax: config.SERVICES.find(item => item.id === 'maintenance')?.baseMax ?? 0 },
    },
    sizes: {
      small: { multiplier: config.SIZE_MULTIPLIERS.small.multiplier },
      medium: { multiplier: config.SIZE_MULTIPLIERS.medium.multiplier },
      large: { multiplier: config.SIZE_MULTIPLIERS.large.multiplier },
    },
    urgencies: {
      standard: { fee: config.URGENCY_FEES.standard.fee },
      priority: { fee: config.URGENCY_FEES.priority.fee },
      emergency: { fee: config.URGENCY_FEES.emergency.fee },
    },
    addOns: Object.fromEntries(config.ADD_ONS.map(item => [item.id, { minPrice: item.minPrice, maxPrice: item.maxPrice }])),
    zoneIncrement: 0.25,
    roundingIncrement: 10,
  }
}

export function readPricingOverrides(preset: PresetPricingName, config: PricingConfig): PricingOverrides {
  const defaults = createDefaults(config)
  try {
    const stored = JSON.parse(localStorage.getItem(pricingStorageKey(preset)) ?? 'null') as Partial<PricingOverrides> | null
    if (!stored) return defaults
    return {
      services: {
        repair: { ...defaults.services.repair, ...stored.services?.repair },
        replacement: { ...defaults.services.replacement, ...stored.services?.replacement },
        maintenance: { ...defaults.services.maintenance, ...stored.services?.maintenance },
      },
      sizes: {
        small: { ...defaults.sizes.small, ...stored.sizes?.small },
        medium: { ...defaults.sizes.medium, ...stored.sizes?.medium },
        large: { ...defaults.sizes.large, ...stored.sizes?.large },
      },
      urgencies: {
        standard: { ...defaults.urgencies.standard, ...stored.urgencies?.standard },
        priority: { ...defaults.urgencies.priority, ...stored.urgencies?.priority },
        emergency: { ...defaults.urgencies.emergency, ...stored.urgencies?.emergency },
      },
      addOns: Object.fromEntries(config.ADD_ONS.map(item => [item.id, { ...defaults.addOns[item.id], ...stored.addOns?.[item.id] }])),
      zoneIncrement: stored.zoneIncrement ?? defaults.zoneIncrement,
      roundingIncrement: stored.roundingIncrement ?? defaults.roundingIncrement,
    }
  } catch {
    return defaults
  }
}

export function calculateEstimateWithOverrides(
  preset: PresetPricingName,
  config: PricingConfig,
  serviceId: ServiceOption['id'],
  size: PropertySize,
  zones: number,
  urgency: UrgencyLevel,
  selectedAddOnIds: string[]
) {
  const pricing = readPricingOverrides(preset, config)
  const servicePrices = pricing.services[serviceId]
  const zoneMultiplier = 1 + (zones - 1) * pricing.zoneIncrement
  const urgencyFee = pricing.urgencies[urgency].fee
  const addOnTotals = config.ADD_ONS.filter(item => selectedAddOnIds.includes(item.id)).reduce((totals, item) => {
    const prices = pricing.addOns[item.id] ?? { minPrice: item.minPrice, maxPrice: item.maxPrice }
    return { min: totals.min + prices.minPrice, max: totals.max + prices.maxPrice }
  }, { min: 0, max: 0 })
  const round = (value: number) => {
    const increment = Math.max(1, pricing.roundingIncrement)
    return Math.round(value / increment) * increment
  }
  return {
    min: round(servicePrices.baseMin * pricing.sizes[size].multiplier * zoneMultiplier + urgencyFee + addOnTotals.min),
    max: round(servicePrices.baseMax * pricing.sizes[size].multiplier * zoneMultiplier + urgencyFee + addOnTotals.max),
  }
}
