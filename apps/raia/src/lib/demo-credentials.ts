export interface DemoAdminAccount {
  label: string;
  email: string;
  password: string;
  role: string;
}

export interface DemoStaffAccount {
  level: 1 | 2 | 3 | 4;
  badge: string;
  fullName: string;
  roleTitle: string;
  email: string;
  password: string;
}

export interface DemoClientAccount {
  name: string;
  regId: string;
  email: string;
  mobile: string;
  status: string;
}

export const DEMO_ADMINS: DemoAdminAccount[] = [
  {
    label: "Super Admin (L4)",
    email: "admin@yourcompany.com",
    password: "Demo@2026",
    role: "SUPER_ADMIN · Full Access",
  },
  {
    label: "Compliance Officer (L3)",
    email: "compliance@yourcompany.com",
    password: "Demo@2026",
    role: "COMPLIANCE_OFFICER",
  },
];

export const DEMO_STAFF_ACCOUNTS: DemoStaffAccount[] = [
  {
    level: 1,
    badge: "LEVEL 1",
    fullName: "Neha Kapoor",
    roleTitle: "Lead Call & Follow-Up Desk",
    email: "neha.l1@yourcompany.com",
    password: "Demo@2026",
  },
  {
    level: 2,
    badge: "LEVEL 2",
    fullName: "Rohit Malhotra",
    roleTitle: "Senior Relationship & Trial Desk",
    email: "rohit.l2@yourcompany.com",
    password: "Demo@2026",
  },
  {
    level: 2,
    badge: "LEVEL 2",
    fullName: "Arjun Verma",
    roleTitle: "CRM Relationship Desk",
    email: "arjun.l1@yourcompany.com",
    password: "Demo@2026",
  },
  {
    level: 2,
    badge: "LEVEL 2",
    fullName: "Priya Nair",
    roleTitle: "Senior Sales & Onboarding",
    email: "priya.l2@yourcompany.com",
    password: "Demo@2026",
  },
  {
    level: 3,
    badge: "LEVEL 3",
    fullName: "Vikram Singhania",
    roleTitle: "Desk Manager & Revenue Ops",
    email: "vikram.l3@yourcompany.com",
    password: "Demo@2026",
  },
  {
    level: 4,
    badge: "LEVEL 4",
    fullName: "Demo Principal Admin",
    roleTitle: "Director & Executive Governance",
    email: "admin@yourcompany.com",
    password: "Demo@2026",
  },
];

export const DEMO_CLIENTS: DemoClientAccount[] = [
  {
    name: "Rohan Sharma",
    regId: "YC-2026-000001",
    email: "rohan.sharma@example.com",
    mobile: "9811001101",
    status: "AGREEMENT_SENT_FOR_SIGNING",
  },
  {
    name: "Amit Patel",
    regId: "YC-2026-000003",
    email: "amit.patel@example.com",
    mobile: "9811001103",
    status: "ACTIVATION_PENDING",
  },
  {
    name: "Nutan",
    regId: "YC-2026-000002",
    email: "priya.verma@example.com",
    mobile: "9811001102",
    status: "NEW_KYC_IN_PROGRESS",
  },
  {
    name: "Demo Investor",
    regId: "YC-2026-000004",
    email: "demo.investor@example.com",
    mobile: "9876543210",
    status: "ONBOARDING_LINK_SENT",
  },
];
