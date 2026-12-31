import fs from 'fs/promises';
import path from 'path';
import { Document, Packer, Paragraph, HeadingLevel, TextRun } from 'docx';
import PDFDocument from 'pdfkit';

const BASE_STORAGE_DIR = path.join(process.cwd(), 'data', 'seo-agent', 'clients');

export async function ensureClientDir(
  clientId: number,
  subDir: 'articles' | 'reports'
): Promise<string> {
  const dir = path.join(BASE_STORAGE_DIR, String(clientId), subDir);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

export async function saveArticleFiles(params: {
  clientId: number;
  slug: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  contentTxt: string;
  sources: string[];
}): Promise<{ docxPath: string; txtPath: string }> {
  const dir = await ensureClientDir(params.clientId, 'articles');
  const safeSlug = params.slug.replace(/[^a-z0-9-_]/gi, '-').slice(0, 80) || `article-${Date.now()}`;
  const txtPath = path.join(dir, `${safeSlug}.txt`);
  const docxPath = path.join(dir, `${safeSlug}.docx`);

  const fullTxt = [
    `TITLE: ${params.title}`,
    `SEO TITLE: ${params.seoTitle}`,
    `META DESCRIPTION: ${params.metaDescription}`,
    `URL SLUG: ${params.slug}`,
    '',
    params.contentTxt,
    '',
    'SOURCES:',
    ...params.sources.map((s, i) => `${i + 1}. ${s}`),
  ].join('\n');

  await fs.writeFile(txtPath, fullTxt, 'utf-8');

  const lines = params.contentTxt.split('\n');
  const children: Paragraph[] = [
    new Paragraph({
      text: params.title,
      heading: HeadingLevel.TITLE,
    }),
    new Paragraph({
      children: [
        new TextRun({ text: `SEO Title: ${params.seoTitle}`, bold: true }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({ text: `Meta Description: ${params.metaDescription}`, italics: true }),
      ],
    }),
    new Paragraph({ text: '' }),
  ];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      children.push(new Paragraph({ text: '' }));
    } else if (trimmed.startsWith('## ')) {
      children.push(
        new Paragraph({
          text: trimmed.replace(/^##\s+/, ''),
          heading: HeadingLevel.HEADING_2,
        })
      );
    } else if (trimmed.startsWith('### ')) {
      children.push(
        new Paragraph({
          text: trimmed.replace(/^###\s+/, ''),
          heading: HeadingLevel.HEADING_3,
        })
      );
    } else {
      children.push(new Paragraph({ text: trimmed }));
    }
  }

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });
  const buffer = await Packer.toBuffer(doc);
  await fs.writeFile(docxPath, buffer);

  return { docxPath, txtPath };
}

export async function saveReportFiles(params: {
  clientId: number;
  businessName: string;
  periodLabel: string;
  summaryText: string;
  metrics: {
    articlesWritten: number;
    articlesPublished: number;
    checksRun: number;
    mentionRatePct: number;
    citationRatePct: number;
    topWins: string[];
    nextMonthPlan: string[];
  };
}): Promise<{ docxPath: string; pdfPath: string }> {
  const dir = await ensureClientDir(params.clientId, 'reports');
  const safePeriod = params.periodLabel.replace(/[^a-z0-9-_]/gi, '-').toLowerCase();
  const docxPath = path.join(dir, `report-${safePeriod}-${Date.now()}.docx`);
  const pdfPath = path.join(dir, `report-${safePeriod}-${Date.now()}.pdf`);

  // 1. Generate DOCX
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: `SEO + AI Search (AEO/GEO) Progress Report`,
            heading: HeadingLevel.TITLE,
          }),
          new Paragraph({
            text: `${params.businessName} — ${params.periodLabel}`,
            heading: HeadingLevel.HEADING_2,
          }),
          new Paragraph({ text: '' }),
          new Paragraph({ text: 'Executive Summary', heading: HeadingLevel.HEADING_2 }),
          new Paragraph({ text: params.summaryText }),
          new Paragraph({ text: '' }),
          new Paragraph({ text: 'Deliverables & Visibility Metrics', heading: HeadingLevel.HEADING_2 }),
          new Paragraph({ text: `• Articles Written: ${params.metrics.articlesWritten}` }),
          new Paragraph({ text: `• Articles Published: ${params.metrics.articlesPublished}` }),
          new Paragraph({ text: `• AI Visibility Checks Run: ${params.metrics.checksRun}` }),
          new Paragraph({ text: `• Brand Mention Rate: ${params.metrics.mentionRatePct}%` }),
          new Paragraph({ text: `• Direct Citation Rate: ${params.metrics.citationRatePct}%` }),
          new Paragraph({ text: '' }),
          new Paragraph({ text: 'Key Wins', heading: HeadingLevel.HEADING_2 }),
          ...params.metrics.topWins.map((w) => new Paragraph({ text: `• ${w}` })),
          new Paragraph({ text: '' }),
          new Paragraph({ text: "Next Month's Plan", heading: HeadingLevel.HEADING_2 }),
          ...params.metrics.nextMonthPlan.map((p) => new Paragraph({ text: `• ${p}` })),
          new Paragraph({ text: '' }),
          new Paragraph({ text: 'How We Measure This', heading: HeadingLevel.HEADING_2 }),
          new Paragraph({
            text: 'AI search answers vary from run to run based on model updates and personalization. We track directional share-of-mentions and citations across fixed buyer questions over time.',
          }),
        ],
      },
    ],
  });
  const docxBuffer = await Packer.toBuffer(doc);
  await fs.writeFile(docxPath, docxBuffer);

  // 2. Generate PDF
  await new Promise<void>((resolve, reject) => {
    const pdf = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];
    pdf.on('data', (chunk: Buffer) => chunks.push(chunk));
    pdf.on('end', async () => {
      try {
        await fs.writeFile(pdfPath, Buffer.concat(chunks));
        resolve();
      } catch (e) {
        reject(e);
      }
    });
    pdf.on('error', reject);

    pdf.fontSize(20).text('SEO + AI Search (AEO/GEO) Progress Report', { align: 'left' });
    pdf.moveDown(0.5);
    pdf.fontSize(13).fillColor('#334155').text(`${params.businessName} | ${params.periodLabel}`);
    pdf.moveDown(1);

    pdf.fontSize(14).fillColor('#0f172a').text('Executive Summary');
    pdf.moveDown(0.3);
    pdf.fontSize(11).fillColor('#1e293b').text(params.summaryText);
    pdf.moveDown(1);

    pdf.fontSize(14).fillColor('#0f172a').text('Deliverables & Visibility Metrics');
    pdf.moveDown(0.3);
    pdf.fontSize(11).fillColor('#1e293b');
    pdf.text(`• Articles Written: ${params.metrics.articlesWritten}`);
    pdf.text(`• Articles Published: ${params.metrics.articlesPublished}`);
    pdf.text(`• AI Visibility Checks Run: ${params.metrics.checksRun}`);
    pdf.text(`• Brand Mention Rate: ${params.metrics.mentionRatePct}%`);
    pdf.text(`• Direct Citation Rate: ${params.metrics.citationRatePct}%`);
    pdf.moveDown(1);

    pdf.fontSize(14).fillColor('#0f172a').text('Key Wins');
    pdf.moveDown(0.3);
    pdf.fontSize(11).fillColor('#1e293b');
    params.metrics.topWins.forEach((w) => pdf.text(`• ${w}`));
    pdf.moveDown(1);

    pdf.fontSize(14).fillColor('#0f172a').text("Next Month's Plan");
    pdf.moveDown(0.3);
    pdf.fontSize(11).fillColor('#1e293b');
    params.metrics.nextMonthPlan.forEach((p) => pdf.text(`• ${p}`));
    pdf.moveDown(1);

    pdf.fontSize(10).fillColor('#475569').text(
      'How we measure this: AI search answers vary from run to run. We track directional share-of-mentions and citations across fixed buyer questions over time.'
    );

    pdf.end();
  });

  return { docxPath, pdfPath };
}
