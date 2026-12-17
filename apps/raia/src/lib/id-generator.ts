import { prisma } from "./db";

/**
 * Generates dynamic unique Registration IDs formatted as YC-YYYY-NNNNNN.
 * Never hardcoded; always derived from existing database records.
 */
export async function generateRegistrationId(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `YC-${year}-`;

  const existing = await prisma.client.findMany({
    where: { registrationId: { startsWith: prefix } },
    select: { registrationId: true },
  });

  let maxSeq = 0;
  for (const row of existing) {
    const suffix = row.registrationId.slice(prefix.length);
    if (/^\d+$/.test(suffix)) {
      const n = parseInt(suffix, 10);
      if (n > maxSeq) maxSeq = n;
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(6, "0")}`;
}

/**
 * Generates dynamic unique Agreement Codes formatted as AGR-YYYY-NNNNNN.
 */
export async function generateAgreementCode(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `AGR-${year}-`;

  const existing = await prisma.agreement.findMany({
    where: { agreementCode: { startsWith: prefix } },
    select: { agreementCode: true },
  });

  let maxSeq = 0;
  for (const row of existing) {
    const suffix = row.agreementCode.slice(prefix.length);
    if (/^\d+$/.test(suffix)) {
      const n = parseInt(suffix, 10);
      if (n > maxSeq) maxSeq = n;
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(6, "0")}`;
}
