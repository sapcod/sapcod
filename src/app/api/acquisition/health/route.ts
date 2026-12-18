import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ensureAcquisitionSystemReady } from '@/lib/acquisition-bootstrap';

export async function GET() {
  try {
    // Force verify or bootstrap acquisition system
    const ready = await ensureAcquisitionSystemReady(true);

    let tables: string[] = [];
    try {
      const isSqlite = (process.env.DATABASE_URL || '').startsWith('file:');
      const rows: any = await prisma.$queryRawUnsafe(
        isSqlite
          ? `SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'Acquisition%';`
          : `SHOW TABLES LIKE 'Acquisition%';`
      );
      if (Array.isArray(rows)) {
        tables = rows.map((r: any) => String(r.name || Object.values(r)[0] || ''));
      }
    } catch {
      // ignore
    }

    let userCount = 0;
    try {
      userCount = await prisma.acquisitionUser.count();
    } catch {
      // ignore
    }

    let serviceCount = 0;
    try {
      serviceCount = await prisma.acquisitionService.count();
    } catch {
      // ignore
    }

    return NextResponse.json({
      status: ready && tables.length >= 10 ? 'healthy' : 'degraded',
      bootstrapped: ready,
      tablesCount: tables.length,
      tables,
      userCount,
      serviceCount,
      timestamp: new Date().toISOString(),
      platform: 'SapCod Client Acquisition Master System v2.1.0',
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        status: 'error',
        error: err.message || 'Health check error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

