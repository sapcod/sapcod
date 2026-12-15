export interface QuoteReceiptPdfData {
  quoteRef: string;
  fullName: string;
  email: string;
  serviceCategory: string;
  budgetRange: string;
  currency: string;
  timeline?: string;
  assignedDepartment?: string;
  portalUrl?: string;
  username?: string;
  tempPassword?: string;
  emailSent?: boolean;
}

function sanitizePdfText(input: string): string {
  return input
    .replace(/₹/g, 'Rs. ')
    .replace(/[•–—]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Generates a valid single-page PDF 1.4 receipt blob using built-in Type1 Helvetica fonts.
 */
export function createQuoteReceiptPdfBlob(data: QuoteReceiptPdfData): Blob {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.sapcod.com';
  const portalLoginUrl = `${origin}${data.portalUrl || '/portal/login'}`;

  const commands: string[] = [];

  // Header banner
  commands.push('0.043 0.365 0.420 rg');
  commands.push('40 735 515 62 re f');
  commands.push('1 1 1 rg');
  commands.push('BT /F2 16 Tf 56 772 Td (SAPCOD INNOVATION LAB) Tj ET');
  commands.push('BT /F1 10 Tf 56 753 Td (QUOTATION CONFIRMATION & PORTAL ACCESS RECEIPT) Tj ET');

  // Reference & Date strip
  commands.push('0.957 0.980 0.984 rg');
  commands.push('40 692 515 34 re f');
  commands.push('0.059 0.090 0.165 rg');
  commands.push(`BT /F2 11 Tf 56 705 Td (Reference: #${sanitizePdfText(data.quoteRef)}) Tj ET`);
  commands.push(
    `BT /F1 10 Tf 360 705 Td (Date: ${sanitizePdfText(new Date().toLocaleDateString('en-IN'))}) Tj ET`
  );

  // Body rows
  const rows: Array<[string, string]> = [
    ['Client Name', data.fullName],
    ['Username / Email', data.username || data.email],
    ['Service Scope', data.serviceCategory],
    ['Investment Tier', `${data.budgetRange} (${data.currency})`],
    ['Estimated Timeline', data.timeline || 'Discuss on Discovery Call'],
    ['Assigned Team', data.assignedDepartment || 'DEVELOPER'],
    ['Confirmation Mail', data.emailSent ? 'Sent to ' + data.email : 'Queued / Logged'],
  ];

  let y = 656;
  commands.push('0.043 0.365 0.420 rg');
  commands.push('BT /F2 11 Tf 40 672 Td (QUOTATION SUMMARY) Tj ET');
  commands.push('0.886 0.925 0.937 RG 1 w 40 664 m 555 664 l S');

  for (const [label, value] of rows) {
    commands.push('0.278 0.333 0.412 rg');
    commands.push(`BT /F2 10 Tf 44 ${y} Td (${sanitizePdfText(label)}:) Tj ET`);
    commands.push('0.059 0.090 0.165 rg');
    commands.push(`BT /F1 10 Tf 185 ${y} Td (${sanitizePdfText(value).slice(0, 68)}) Tj ET`);
    y -= 24;
  }

  // Client Portal Credentials Box
  y -= 12;
  commands.push('0.902 0.969 0.980 rg');
  commands.push(`40 ${y - 78} 515 96 re f`);
  commands.push('0.271 0.769 0.839 RG 1 w');
  commands.push(`40 ${y - 78} 515 96 re S`);

  commands.push('0.043 0.365 0.420 rg');
  commands.push(`BT /F2 11 Tf 56 ${y} Td (CLIENT PORTAL LOGIN DETAILS) Tj ET`);
  commands.push('0.059 0.090 0.165 rg');
  commands.push(`BT /F1 10 Tf 56 ${y - 22} Td (Portal URL: ${sanitizePdfText(portalLoginUrl)}) Tj ET`);
  commands.push(`BT /F1 10 Tf 56 ${y - 40} Td (Username / Email: ${sanitizePdfText(data.username || data.email)}) Tj ET`);

  const passwordLine = data.tempPassword
    ? `Temporary Password: ${data.tempPassword}`
    : 'Password: Use your existing Client Portal password (or Forgot Password on login)';
  commands.push(`BT /F2 10 Tf 56 ${y - 58} Td (${sanitizePdfText(passwordLine)}) Tj ET`);

  // Footer
  commands.push('0.392 0.455 0.545 rg');
  commands.push(
    'BT /F1 9 Tf 40 64 Td (Our Solutions Architect will review your scope and publish your tailored proposal within 24 hours.) Tj ET'
  );
  commands.push(
    'BT /F1 9 Tf 40 48 Td (SapCod Innovation Lab | https://www.sapcod.com | info@sapcod.com) Tj ET'
  );

  const streamContent = commands.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}
