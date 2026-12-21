import type { AddOn, PropertySize, ServiceOption, UrgencyLevel } from '../types/quote';

export const BRAND_CONFIG = {
  companyName: 'Solar Horizon',
  tagline: 'Transparent Solar Estimates — Understand Your Options.',
  phone: '(555) 786-4100',
  badgeText: 'Licensed Solar Provider • Financing Options Available',
};

export const SERVICES: ServiceOption[] = [
  {
    id: 'repair',
    title: 'Solar System Diagnostics & Repair',
    description: 'Troubleshooting, inverter issues, wiring faults, monitoring problems, and panel repairs.',
    baseMin: 350,
    baseMax: 2200,
    duration: '2–6 hours',
  },
  {
    id: 'replacement',
    title: 'New Solar System',
    description: 'Home solar design and installation sized around your usage and available roof or ground area.',
    baseMin: 12000,
    baseMax: 32000,
    duration: '2–5 days',
  },
  {
    id: 'maintenance',
    title: 'Solar Inspection & Optimization',
    description: 'System inspection, production review, cleaning, and recommended maintenance.',
    baseMin: 250,
    baseMax: 750,
    duration: '2–4 hours',
  },
];

export const SIZE_MULTIPLIERS: Record<PropertySize, { label: string; range: string; multiplier: number }> = {
  small: { label: 'Small Solar Array', range: 'Up to 6 kW', multiplier: 1.0 },
  medium: { label: 'Standard Solar Array', range: '6 – 10 kW', multiplier: 1.45 },
  large: { label: 'Large Solar Array', range: '10 kW+', multiplier: 1.9 },
};

export const URGENCY_FEES: Record<UrgencyLevel, { label: string; fee: number }> = {
  standard: { label: 'Standard Consultation', fee: 0 },
  priority: { label: 'Priority Site Review', fee: 150 },
  emergency: { label: 'Urgent System Safety Review', fee: 350 },
};

export const ADD_ONS: AddOn[] = [
  { id: 'battery-storage', label: 'Battery Storage', minPrice: 8000, maxPrice: 18000 },
  { id: 'ev-charger', label: 'EV Charger', minPrice: 1200, maxPrice: 3000 },
  { id: 'critical-loads', label: 'Critical Loads Panel', minPrice: 1800, maxPrice: 4500 },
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
