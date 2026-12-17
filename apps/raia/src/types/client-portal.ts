import type { MessageAttachmentDTO } from "@/components/ChatAttachmentView";

export type PortalSection =
  | "overview"
  | "tips"
  | "journal"
  | "plans"
  | "billing"
  | "profile"
  | "kyc"
  | "affiliate"
  | "support"
  | "notifications";

export const PORTAL_TABS: ReadonlyArray<Exclude<PortalSection, "notifications">> = [
  "overview",
  "tips",
  "journal",
  "plans",
  "billing",
  "profile",
  "kyc",
  "affiliate",
  "support",
];

export function isTipOpenStatus(outcomeStatus: string | null | undefined): boolean {
  return ["ACTIVE_OPEN", "OPEN", "PARTIAL_PROFIT", "PARTIAL_LOSS"].includes(
    String(outcomeStatus || "").toUpperCase()
  );
}

export function normalizePortalTab(raw: string | null | undefined): Exclude<PortalSection, "notifications"> {
  if (!raw) return "overview";
  const found = PORTAL_TABS.find((t) => t === raw);
  return found || "overview";
}

export interface ClientProfile {
  id: string;
  registrationId: string;
  fullName: string;
  mobile: string;
  email: string;
  address: string | null;
  clientCategory: string;
  status: string;
  panMasked: string | null;
  panVerified: boolean;
  panVerifiedAt: string | null;
  kycCompleted: boolean;
  kycCompletedAt: string | null;
  agreementSigned: boolean;
  agreementSignedAt: string | null;
  activatedAt: string | null;
  profileImageUrl: string | null;
  createdAt: string;
}

export interface PauseRules {
  allowClientSelfPause: boolean;
  maxPausesPerSubscription: number;
  maxTotalPausedDays: number;
  minRemainingDaysRequired: number;
  cooldownDaysBetweenPauses: number;
  allowClientSelfResume: boolean;
  requireReason: boolean;
}

export interface PauseHistoryItem {
  action: "PAUSED" | "RESUMED";
  at: string;
  by: string;
  reason?: string;
  remainingDaysAtPause?: number;
  pausedDays?: number;
}

export interface SubscriptionItem {
  id: string;
  packageName: string;
  amount: number;
  durationLabel: string;
  startDate: string | null;
  endDate: string | null;
  isDraft: boolean;
  isPaused: boolean;
  pausedAt: string | null;
  pausedRemainingDays: number | null;
  totalPausedDays: number;
  pausedCount: number;
  pauseReason: string | null;
  pauseHistory: PauseHistoryItem[];
  daysRemaining: number | null;
  canSelfPause: boolean;
  pauseBlockReason: string | null;
  canSelfResume: boolean;
  createdAt: string;
}

export interface BankWireDetailsInfo {
  accountName: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  branchName: string;
  upiId: string;
  instructions: string;
}

export interface PaymentItem {
  id: string;
  orderId: string;
  amountPaid: number;
  remainingAmount?: number;
  refundedAmount: number;
  paymentMode: string;
  paymentStatus: string;
  gatewayProvider?: string | null;
  paymentLinkId?: string | null;
  paymentLinkUrl?: string | null;
  paymentLinkStatus?: string | null;
  wireUtrNumber?: string | null;
  wireDetails?: BankWireDetailsInfo | null;
  failureCode?: string | null;
  failureReason?: string | null;
  postSuccessFailed?: boolean;
  createdAt: string;
  completedAt: string | null;
}

export interface PaymentTransactionLogItem {
  id: string;
  paymentId: string | null;
  eventType: string;
  gateway: string;
  status: string;
  amount: number;
  orderId: string | null;
  gatewayRef: string | null;
  paymentUrl: string | null;
  failureCode: string | null;
  failureReason: string | null;
  wasPreviouslyPaid: boolean;
  actorType: string;
  actorLabel: string | null;
  createdAt: string;
}

export interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  paymentDate: string;
  totalAmount: number;
  gstAmount: number;
  baseAmount: number;
  status: string;
  downloadUrl: string | null;
}

export interface KycInfo {
  panStatus: string;
  kraProvider: string;
  kraStatus: string;
  kraReference: string | null;
  newKycMethod: string | null;
  newKycStatus: string;
  authorizationUrl?: string | null;
  completedAt: string | null;
  documents: Array<{
    id: string;
    label: string;
    fileName: string;
    createdAt: string;
    downloadUrl: string | null;
  }>;
}

export interface ActiveOnboardingLinkInfo {
  path: string;
  url: string;
  expiresAt: string;
  createdAt: string | null;
  resendCount: number;
}

export interface AgreementInfo {
  agreementCode: string;
  status: string;
  agreementDate: string;
  currentVersion: number;
  signedAt: string | null;
  digioDocumentId: string | null;
  signingUrl?: string | null;
  auditTrailUrl: string | null;
  downloadUrl: string | null;
}

export interface TipFollowUpLogItem {
  id: string;
  eventType: string;
  headline: string;
  message: string;
  currentPrice: number | null;
  updatedStopLoss: number | null;
  partialBookPct: number | null;
  bookedQty: number | null;
  bookedPnlAmount: number;
  cumulativePnl: number;
  isClosingEvent: boolean;
  createdByName: string;
  createdAt: string;
}

export interface TipItem {
  id: string;
  tipCode: string;
  packageName: string;
  marketCategory: string;
  tradeType: string;
  action: string;
  exchange: string;
  symbol: string;
  entryPrice: number | null;
  entryRangeText: string | null;
  stopLoss: number | null;
  target1: number | null;
  target2: number | null;
  quantityOrLot: string | null;
  rationale: string | null;
  chartImageUrl?: string | null;
  outcomeStatus: string;
  exitPrice: number | null;
  profitLossAmount: number | null;
  performanceNotes?: string | null;
  dispatchedAt: string;
  closedAt: string | null;
  deliveredChannels: string[];
  followUps?: TipFollowUpLogItem[];
}

export interface TradeJournalItem {
  id: string;
  tradeDate: string;
  symbol: string;
  segment: string;
  side: string;
  entryPrice: number;
  exitPrice: number | null;
  quantity: number;
  pnl: number;
  status: string;
  strategyTag: string | null;
  tipCode: string | null;
  notes: string | null;
}

export interface TradeJournalStats {
  totalTrades: number;
  closedTrades: number;
  openTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRatePct: number;
  totalPnl: number;
  grossProfit?: number;
  grossLoss?: number;
  profitFactor?: number;
  bestTradePnl: number;
  worstTradePnl: number;
  equityCurve: Array<{ date: string; symbol: string; pnl: number; cumulativePnl: number }>;
}

export interface AffiliateSummary {
  id: string;
  affiliateCode: string;
  status: string;
  commissionType: string;
  commissionRate: number;
  approvedAt: string | null;
  rejectionReason: string | null;
  totalClicks: number;
  totalImpressions: number;
  completeRegistrations: number;
  incompleteRegistrations: number;
  totalCommissionEarned: number;
  totalCommissionPaid: number;
  recentClicks: Array<{
    id: string;
    eventType: string;
    ipAddress: string | null;
    registrationStage: string;
    createdAt: string;
  }>;
  commissions: Array<{
    id: string;
    commissionAmount: number;
    grossAmount: number;
    status: string;
    createdAt: string;
  }>;
}

export interface AffiliateAssetItem {
  id: string;
  title: string;
  assetType: string;
  bannerText: string | null;
  bannerCtaText?: string | null;
  targetUrl: string;
  bannerWidth?: number;
  bannerHeight?: number;
  dimensions: string | null;
  imageUrl: string | null;
  utmCampaign?: string | null;
}

export interface SupportThreadItem {
  id: string;
  subject: string;
  category: string;
  status: string;
  lastMessageAt: string;
  messages: Array<{
    id: string;
    senderType: string;
    senderName: string;
    body: string;
    createdAt: string;
    attachment?: MessageAttachmentDTO | null;
  }>;
}

export interface ClientNotificationItem {
  recipientId: string;
  id: string;
  title: string;
  message: string;
  category: string;
  priority: string;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  isRead: boolean;
  readAt?: string | null;
  deliveredAt: string;
}

export interface ClientPackageOption {
  id: string;
  name: string;
  segment: string;
}

export interface PortalResponse {
  client: ClientProfile;
  pauseRules: PauseRules;
  subscriptions: SubscriptionItem[];
  paymentsSummary: {
    totalPaid: number;
    totalRefunded: number;
    netPaid: number;
    paymentsCount: number;
  };
  payments: PaymentItem[];
  activePaymentLink?: PaymentItem | null;
  paymentTxLogs?: PaymentTransactionLogItem[];
  invoices: InvoiceItem[];
  kyc: KycInfo | null;
  activeOnboardingLink?: ActiveOnboardingLinkInfo | null;
  agreement: AgreementInfo | null;
  tips: TipItem[];
  tradeJournal: TradeJournalItem[];
  tradeJournalStats: TradeJournalStats;
  affiliate: AffiliateSummary | null;
  affiliateAssets: AffiliateAssetItem[];
  supportThreads: SupportThreadItem[];
  unreadNotificationsCount: number;
  notifications: ClientNotificationItem[];
  packages?: ClientPackageOption[];
}

export function formatInr(val: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(val || 0);
}

export function formatInrSigned(val: number): string {
  const abs = formatInr(Math.abs(val || 0));
  return val > 0 ? `+${abs}` : val < 0 ? `-${abs}` : abs;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}
