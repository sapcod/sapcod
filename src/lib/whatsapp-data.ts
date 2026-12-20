export interface WhatsAppAgent {
  id: string;
  name: string;
  roleLabel: string;
  phoneNumber: string;
  welcomeMessage: string;
  avatarUrl: string;
  isOnline: boolean;
  isActive: boolean;
  sortOrder: number;
}

export const DEFAULT_WHATSAPP_AGENTS: WhatsAppAgent[] = [
  {
    id: 'wa-sales',
    name: 'Sanjeev Kumar',
    roleLabel: 'Founder • Project & Quote Desk',
    phoneNumber: '917838020709',
    welcomeMessage: 'Hi SapCod Innovation Lab! I would like to discuss a new project.',
    avatarUrl: '',
    isOnline: true,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'wa-support',
    name: 'SapCod Support',
    roleLabel: 'Technical & Billing Support',
    phoneNumber: '917838020709',
    welcomeMessage: 'Hi SapCod Support! I need quick assistance.',
    avatarUrl: '',
    isOnline: true,
    isActive: true,
    sortOrder: 2,
  },
];
