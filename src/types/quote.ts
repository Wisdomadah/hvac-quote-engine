export type ServiceCategory = 'repair' | 'replacement' | 'maintenance';

export type PropertySize = 'small' | 'medium' | 'large';

export type UrgencyLevel = 'standard' | 'priority' | 'emergency';

export type LeadStatus = 'New Lead' | 'Estimate Sent' | 'Booked';

export interface ServiceOption {
  id: ServiceCategory;
  title: string;
  description: string;
  baseMin: number;
  baseMax: number;
  duration: string;
}

export interface AddOn {
  id: string;
  label: string;
  minPrice: number;
  maxPrice: number;
}

export interface QuoteLead {
  id: string;
  createdAt: string;
  service: ServiceCategory;
  serviceTitle: string;
  propertySize: PropertySize;
  zones: number;
  urgency: UrgencyLevel;
  addOns: string[];
  estimatedMin: number;
  estimatedMax: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  preferredDate: string;
  zipCode: string;
  status: LeadStatus;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  passcode: string;
  role: 'owner' | 'admin';
  addedAt: string;
}
