import { NextResponse } from 'next/server';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';

const MANIFEST_PATH = path.join(process.cwd(), 'data', 'optimized-images.json');

function readManifest(): Record<string, { compressedAt: string; originalBytes: number; webpBytes: number }> {
  try {
    if (fs.existsSync(MANIFEST_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore
  }
  return {};
}

function writeManifest(manifest: Record<string, { compressedAt: string; originalBytes: number; webpBytes: number }>) {
  const dir = path.dirname(MANIFEST_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
}

function hashStr(val: string): string {
  return crypto.createHash('sha256').update(val).digest('hex');
}

async function compressDataUrlOnce(
  dataUrl: string,
  manifest: Record<string, { compressedAt: string; originalBytes: number; webpBytes: number }>
): Promise<{ value: string; converted: boolean; skipped: boolean; savedBytes: number }> {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) {
    return { value: dataUrl, converted: false, skipped: false, savedBytes: 0 };
  }

  // Never re-convert SVGs or already-WebP images or images recorded in manifest
  if (dataUrl.startsWith('data:image/svg+xml') || dataUrl.startsWith('data:image/webp')) {
    return { value: dataUrl, converted: false, skipped: true, savedBytes: 0 };
  }

  const key = hashStr(dataUrl);
  if (manifest[key]) {
    return { value: dataUrl, converted: false, skipped: true, savedBytes: 0 };
  }

  const match = dataUrl.match(/^data:image\/[a-zA-Z0-9+.-]+;base64,(.+)$/);
  if (!match) {
    return { value: dataUrl, converted: false, skipped: true, savedBytes: 0 };
  }

  try {
    const inputBuf = Buffer.from(match[1], 'base64');
    const webpBuf = await sharp(inputBuf)
      .rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 84, effort: 6 })
      .toBuffer();

    const newDataUrl = `data:image/webp;base64,${webpBuf.toString('base64')}`;
    const savedBytes = Math.max(0, inputBuf.length - webpBuf.length);

    manifest[key] = {
      compressedAt: new Date().toISOString(),
      originalBytes: inputBuf.length,
      webpBytes: webpBuf.length,
    };
    manifest[hashStr(newDataUrl)] = manifest[key];

    return { value: newDataUrl, converted: true, skipped: false, savedBytes };
  } catch {
    return { value: dataUrl, converted: false, skipped: true, savedBytes: 0 };
  }
}

export async function POST() {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || !['SUPER_ADMIN', 'MANAGER'].includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const manifest = readManifest();
    let convertedCount = 0;
    let skippedCount = 0;
    let totalSavedBytes = 0;

    // 1. Optimize BlogPost bannerImage, authorImage & inline content images
    const blogs = await prisma.blogPost.findMany();
    for (const b of blogs) {
      let changed = false;
      let nextBanner = b.bannerImage;
      let nextAuthorImg = b.authorImage;
      let nextContent = b.content;

      if (b.bannerImage) {
        const res = await compressDataUrlOnce(b.bannerImage, manifest);
        if (res.converted) {
          nextBanner = res.value;
          changed = true;
          convertedCount++;
          totalSavedBytes += res.savedBytes;
        } else if (res.skipped) skippedCount++;
      }

      if (b.authorImage) {
        const res = await compressDataUrlOnce(b.authorImage, manifest);
        if (res.converted) {
          nextAuthorImg = res.value;
          changed = true;
          convertedCount++;
          totalSavedBytes += res.savedBytes;
        } else if (res.skipped) skippedCount++;
      }

      const inlineMatches = Array.from(b.content.matchAll(/data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+/g));
      for (const m of inlineMatches) {
        const orig = m[0];
        const res = await compressDataUrlOnce(orig, manifest);
        if (res.converted) {
          nextContent = nextContent.replace(orig, res.value);
          changed = true;
          convertedCount++;
          totalSavedBytes += res.savedBytes;
        } else if (res.skipped) skippedCount++;
      }

      if (changed) {
        await prisma.blogPost.update({
          where: { id: b.id },
          data: {
            bannerImage: nextBanner,
            authorImage: nextAuthorImg,
            content: nextContent,
            ogImage: nextBanner || b.ogImage,
          },
        });
      }
    }

    // 2. Optimize PromoPopup bannerImage
    const popups = await prisma.promoPopup.findMany();
    for (const p of popups) {
      if (p.bannerImage) {
        const res = await compressDataUrlOnce(p.bannerImage, manifest);
        if (res.converted) {
          await prisma.promoPopup.update({ where: { id: p.id }, data: { bannerImage: res.value } });
          convertedCount++;
          totalSavedBytes += res.savedBytes;
        } else if (res.skipped) skippedCount++;
      }
    }

    // 3. Optimize PartnerPromoMaterial imageUrl
    const materials = await prisma.partnerPromoMaterial.findMany();
    for (const m of materials) {
      if (m.imageUrl) {
        const res = await compressDataUrlOnce(m.imageUrl, manifest);
        if (res.converted) {
          await prisma.partnerPromoMaterial.update({ where: { id: m.id }, data: { imageUrl: res.value } });
          convertedCount++;
          totalSavedBytes += res.savedBytes;
        } else if (res.skipped) skippedCount++;
      }
    }

    // 4. Optimize JSON-stored logo files (client-logos.json & press-logos.json)
    for (const jsonFile of ['client-logos.json', 'press-logos.json']) {
      const fullPath = path.join(process.cwd(), 'data', jsonFile);
      if (!fs.existsSync(fullPath)) continue;
      try {
        const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
        const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.logos) ? parsed.logos : null;
        if (!list) continue;
        let fileChanged = false;
        for (const item of list) {
          for (const field of ['logoUrl', 'imageUrl']) {
            if (typeof item?.[field] === 'string' && item[field].startsWith('data:image/')) {
              const res = await compressDataUrlOnce(item[field], manifest);
              if (res.converted) {
                item[field] = res.value;
                fileChanged = true;
                convertedCount++;
                totalSavedBytes += res.savedBytes;
              } else if (res.skipped) skippedCount++;
            }
          }
        }
        if (fileChanged) {
          fs.writeFileSync(fullPath, JSON.stringify(parsed, null, 2), 'utf8');
        }
      } catch {
        // ignore malformed JSON
      }
    }

    writeManifest(manifest);

    return NextResponse.json({
      success: true,
      convertedCount,
      skippedCount,
      savedKb: Math.round(totalSavedBytes / 1024),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Image optimization failed.' },
      { status: 500 }
    );
  }
}
