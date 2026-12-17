import { z } from "zod";
import { DEFAULT_DELIVERY_CHANNEL } from "./subscription-utils";

export const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const PAN_STRICT_REGEX = /^[A-Z]{3}[ABCFGHLJPT][A-Z][0-9]{4}[A-Z]$/;

/**
 * Validates PAN structure against format and obvious dummy/fake repeating patterns
 * (e.g. AAAAA1111A, XXXXX0000X, 0000 or 1111 repeating digits).
 * When `strictHolderCategory` is true (LIVE API mode), also checks 4th char entity code.
 */
export function validateStrictPanStructure(
  rawPan: string,
  strictHolderCategory = false
): { valid: boolean; reason?: string } {
  const pan = rawPan.trim().toUpperCase();
  if (!PAN_REGEX.test(pan)) {
    return {
      valid: false,
      reason: "Invalid PAN format. Enter a valid 10-character PAN (e.g., ABCPE1234F).",
    };
  }
  if (strictHolderCategory && !PAN_STRICT_REGEX.test(pan)) {
    return {
      valid: false,
      reason:
        "Invalid PAN structure: 4th letter must be a valid PAN holder code (e.g. P for Individual, C for Company, F for Firm, H for HUF).",
    };
  }
  const letters5 = pan.slice(0, 5);
  const digits4 = pan.slice(5, 9);
  if (/^([A-Z])\1{2}/.test(letters5) || /^(\d)\1{3}$/.test(digits4)) {
    return {
      valid: false,
      reason: "Invalid dummy PAN pattern (repeating identical letters or digits like 0000/1111 are not allowed).",
    };
  }
  return { valid: true };
}

export function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export const selectedPlanItemSchema = z.object({
  packageId: z.string().trim().min(1),
  durationLabel: z.string().trim().min(1).max(60).optional(),
});

export const publicRegistrationSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full Name must be at least 2 characters").max(120),
    mobile: z
      .string()
      .transform((v) => normalizeIndianMobile(v))
      .refine((v) => INDIAN_MOBILE_REGEX.test(v), "Enter a valid 10-digit Indian mobile number"),
    email: z.string().trim().toLowerCase().email("Enter a valid email address"),
    packageId: z.string().trim().optional().default(""),
    preferredDuration: z.string().trim().max(60).optional().default(""),
    selectedPlans: z.array(selectedPlanItemSchema).max(20).optional(),
    address: z.string().trim().max(400).optional().or(z.literal("")),
    utmSource: z.string().trim().max(100).optional(),
    utmMedium: z.string().trim().max(100).optional(),
    utmCampaign: z.string().trim().max(150).optional(),
    utmContent: z.string().trim().max(150).optional(),
    value1: z.string().trim().max(180).optional(),
    value2: z.string().trim().max(180).optional(),
    value3: z.string().trim().max(180).optional(),
    value4: z.string().trim().max(180).optional(),
    value5: z.string().trim().max(180).optional(),
    sourcePage: z.string().trim().max(300).optional(),
    gclid: z.string().trim().max(150).optional(),
    fbclid: z.string().trim().max(150).optional(),
    adCampaignId: z.string().trim().max(80).optional(),
    landingUrl: z.string().trim().max(300).optional(),
  })
  .refine(
    (data) => Boolean(data.packageId) || Boolean(data.selectedPlans && data.selectedPlans.length > 0),
    { message: "Select at least one research advisory plan", path: ["packageId"] }
  );

export const adminCreateClientSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  mobile: z
    .string()
    .transform((v) => normalizeIndianMobile(v))
    .refine((v) => INDIAN_MOBILE_REGEX.test(v), "Invalid 10-digit Indian mobile number"),
  email: z.string().trim().toLowerCase().email(),
  address: z.string().trim().max(400).optional().or(z.literal("")),
  clientCategory: z
    .enum([
      "Individual",
      "HUF",
      "Non-individual",
      "Accredited Investor",
      "Institutional",
      "QIB",
    ])
    .default("Individual"),
  registrationSource: z.enum(["ADMIN_PANEL", "SELF_WEBSITE"]).default("ADMIN_PANEL"),
  isDraft: z.boolean().default(false),

  // Package & Subscription
  packageId: z.string().optional().nullable(),
  packageName: z.string().trim().min(1),
  segment: z.string().trim().min(1),
  durationLabel: z.string().trim().min(1),
  commencementDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  agreedFee: z.coerce.number().min(0),
  gstAmount: z.coerce.number().min(0),
  totalPayable: z.coerce.number().min(0),
  deliveryChannel: z.string().trim().min(1).default(DEFAULT_DELIVERY_CHANNEL),
  deliveryContact: z.string().trim().max(150).optional().nullable(),

  // Payment
  amountPaid: z.coerce.number().min(0).default(0),
  paymentStatus: z.enum(["PENDING", "PARTIAL", "PAID", "FAILED", "REFUNDED"]).default("PENDING"),
  paymentDate: z.string().optional().nullable(),
  paymentMode: z.string().trim().max(60).optional().nullable(),
  transactionReference: z.string().trim().max(120).optional().nullable(),
  paymentNotes: z.string().trim().max(300).optional().nullable(),
});

export const onboardingVerifyContactSchema = z.object({
  mobile: z
    .string()
    .transform((v) => normalizeIndianMobile(v))
    .refine((v) => INDIAN_MOBILE_REGEX.test(v), "Enter a valid 10-digit mobile number"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  mobileOtp: z.string().trim().optional(),
  emailOtp: z.string().trim().optional(),
});

export const panConfirmSchema = z.object({
  panNumber: z
    .string()
    .trim()
    .toUpperCase()
    .superRefine((v, ctx) => {
      const check = validateStrictPanStructure(v);
      if (!check.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: check.reason || "Invalid PAN format (e.g., ABCPE1234F)",
        });
      }
    }),
  printedName: z.string().trim().min(2, "Printed name on PAN is required").max(120),
  dob: z
    .string()
    .trim()
    .refine((v) => /^\d{4}-\d{2}-\d{2}$/.test(v), "Date of Birth must be YYYY-MM-DD"),
  manualCorrectionFlag: z.boolean().default(false),
  panDocumentId: z.string().optional().nullable(),
  kraAgency: z.enum(["AUTO", "CVL", "NDML", "CAMS"]).optional(),
});
