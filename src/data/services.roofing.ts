import type { AddOn, PropertySize, ServiceOption, UrgencyLevel } from '../types/quote';

export const BRAND_CONFIG = {
  companyName: 'Summit Roofing Co.',
  tagline: 'Fast, Transparent Roof Quotes — Know Where to Start.',
  phone: '(555) 410-2030',
  badgeText: 'Licensed & Insured • Local Warranty Coverage',
};

export const SERVICES: ServiceOption[] = [
  {
    id: 'repair',
    title: 'Roof Repair',
    description: 'Leak diagnosis, flashing repairs, shingle replacement, and storm damage fixes.',
    baseMin: 850,
    baseMax: 2600,
    duration: '1 day',
  },
  {
    id: 'replacement',
    title: 'Full Roof Replacement',
    description: 'Complete tear-off and installation for asphalt, metal, or architectural roofing.',
    baseMin: 8000,
    baseMax: 22000,
    duration: '2–5 days',
  },
  {
    id: 'maintenance',
    title: 'Roof Inspection & Maintenance',
    description: 'Roof, flashing, gutter, and sealant inspection with minor tune-ups.',
    baseMin: 225,
    baseMax: 550,
    duration: '1–3 hours',
  },
];

export const SIZE_MULTIPLIERS: Record<PropertySize, { label: string; range: string; multiplier: number }> = {
  small: { label: 'Small Roof', range: 'Under 1,500 sq ft', multiplier: 1.0 },
  medium: { label: 'Standard Roof', range: '1,500 – 3,000 sq ft', multiplier: 1.35 },
  large: { label: 'Large / Complex Roof', range: 'Over 3,000 sq ft', multiplier: 1.75 },
};

export const URGENCY_FEES: Record<UrgencyLevel, { label: string; fee: number }> = {
  standard: { label: 'Standard Scheduling', fee: 0 },
  priority: { label: 'Priority (Within 48 Hours)', fee: 250 },
  emergency: { label: 'Emergency Weather Tarp / Response', fee: 500 },
};

export const ADD_ONS: AddOn[] = [
  { id: 'gutter-replacement', label: 'Gutter Replacement', minPrice: 900, maxPrice: 2200 },
  { id: 'attic-ventilation', label: 'Attic Ventilation Upgrade', minPrice: 650, maxPrice: 1800 },
  { id: 'premium-underlayment', label: 'Premium Underlayment', minPrice: 1200, maxPrice: 3500 },
];

export function calculateEstimate(
  serviceId: ServiceOption['id'],
  size: PropertySize,
  zones: number,
  urgency: UrgencyLevel,
  selectedAddOnIds: string[]
): { min: number; max: number } {
  const service = SERVICES.find((s) => s.id === serviceId) ?? SERVICES[0];
  const sizeMultiplier = SIZE_MULTIPLIERS[size].multiplier;
  const zoneMultiplier = 1 + (zones - 1) * 0.25;
  const urgencyFee = URGENCY_FEES[urgency].fee;

  const addOnTotals = ADD_ONS.filter((a) => selectedAddOnIds.includes(a.id)).reduce(
    (acc, item) => ({ min: acc.min + item.minPrice, max: acc.max + item.maxPrice }),
    { min: 0, max: 0 }
  );

  const min = Math.round((service.baseMin * sizeMultiplier * zoneMultiplier + urgencyFee + addOnTotals.min) / 10) * 10;
  const max = Math.round((service.baseMax * sizeMultiplier * zoneMultiplier + urgencyFee + addOnTotals.max) / 10) * 10;

  return { min, max };
}
