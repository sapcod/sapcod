export interface ClientLogoItem {
  id: string;
  companyName: string;
  logoUrl: string;
  brandSlug?: string;
  accentColor?: string;
  isActive: boolean;
  sortOrder: number;
}

export const DEFAULT_CLIENT_LOGOS: ClientLogoItem[] = [
  {
    id: 'client-cashfree',
    companyName: 'Cashfree Payments',
    logoUrl: '',
    brandSlug: 'cashfree',
    accentColor: '#0B5D6B',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'client-smallcase',
    companyName: 'Smallcase',
    logoUrl: '',
    brandSlug: 'smallcase',
    accentColor: '#0F172A',
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'client-dhan',
    companyName: 'Dhan HQ',
    logoUrl: '',
    brandSlug: 'dhan',
    accentColor: '#059669',
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'client-chargebee',
    companyName: 'Chargebee',
    logoUrl: '',
    brandSlug: 'chargebee',
    accentColor: '#0B5D6B',
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'client-darwinbox',
    companyName: 'Darwinbox',
    logoUrl: '',
    brandSlug: 'darwinbox',
    accentColor: '#0F172A',
    isActive: true,
    sortOrder: 5,
  },
  {
    id: 'client-khatabook',
    companyName: 'Khatabook',
    logoUrl: '',
    brandSlug: 'khatabook',
    accentColor: '#E11D48',
    isActive: true,
    sortOrder: 6,
  },
  {
    id: 'client-jupiter',
    companyName: 'Jupiter Money',
    logoUrl: '',
    brandSlug: 'jupiter',
    accentColor: '#0B5D6B',
    isActive: true,
    sortOrder: 7,
  },
  {
    id: 'client-keka',
    companyName: 'Keka HR',
    logoUrl: '',
    brandSlug: 'keka',
    accentColor: '#059669',
    isActive: true,
    sortOrder: 8,
  },
  {
    id: 'client-leadsquared',
    companyName: 'LeadSquared',
    logoUrl: '',
    brandSlug: 'leadsquared',
    accentColor: '#0B5D6B',
    isActive: true,
    sortOrder: 9,
  },
  {
    id: 'client-fyers',
    companyName: 'FYERS',
    logoUrl: '',
    brandSlug: 'fyers',
    accentColor: '#0F172A',
    isActive: true,
    sortOrder: 10,
  },
];
