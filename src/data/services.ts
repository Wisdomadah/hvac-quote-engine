import type { AddOn, PropertySize, ServiceOption, UrgencyLevel } from '../types/quote';

export const BRAND_CONFIG = {
  companyName: 'Apex Climate Pro',
  tagline: 'Fast, Transparent HVAC Quotes — No Waiting on Hold.',
  phone: '(555) 234-8910',
  badgeText: 'Licensed & Insured • 24/7 Local Service',
};

export const SERVICES: ServiceOption[] = [
  {
    id: 'repair',
    title: 'AC & Heating Repair',
    description: 'Fast diagnostics, refrigerant leaks, blower motors, and thermostat fixes.',
    baseMin: 220,
    baseMax: 650,
    duration: '1–3 hours',
  },
  {
    id: 'replacement',
    title: 'Full System Replacement',
    description: 'High-efficiency central AC or heat pump installation with full warranty.',
    baseMin: 4800,
    baseMax: 9500,
    duration: '1–2 days',
  },
  {
    id: 'maintenance',
    title: 'Seasonal Tune-Up',
    description: '21-point inspection, coil cleaning, and airflow optimization.',
    baseMin: 120,
    baseMax: 240,
    duration: '1 hour',
  },
];

export const SIZE_MULTIPLIERS: Record<PropertySize, { label: string; range: string; multiplier: number }> = {
  small: { label: 'Small Home / Condo', range: 'Under 1,500 sq ft', multiplier: 1.0 },
  medium: { label: 'Standard Home', range: '1,500 – 2,800 sq ft', multiplier: 1.25 },
  large: { label: 'Large Home', range: 'Over 2,800 sq ft', multiplier: 1.55 },
};

export const URGENCY_FEES: Record<UrgencyLevel, { label: string; fee: number }> = {
  standard: { label: 'Standard (2–5 Days)', fee: 0 },
  priority: { label: 'Priority (Next 48 Hours)', fee: 120 },
  emergency: { label: 'Same-Day Emergency', fee: 250 },
};

export const ADD_ONS: AddOn[] = [
  { id: 'smart-thermostat', label: 'Smart Thermostat Upgrade', minPrice: 250, maxPrice: 450 },
  { id: 'duct-cleaning', label: 'Air Duct Cleaning', minPrice: 350, maxPrice: 600 },
  { id: 'air-purifier', label: 'UV Air Purifier', minPrice: 450, maxPrice: 800 },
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
