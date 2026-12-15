import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { CouponItem, readCoupons, writeCoupons } from '@/lib/coupons-store';

function isAdmin(role?: string) {
  return role === 'SUPER_ADMIN' || role === 'MANAGER';
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user.role)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }
  const coupons = await readCoupons();
  return NextResponse.json({ success: true, coupons });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));

  // Public coupon validation during checkout
  if (body?.action === 'validate') {
    const code = String(body?.code || '').trim().toUpperCase();
    const amount = Number(body?.amount || 0);
    if (!code) {
      return NextResponse.json({ success: false, error: 'Please enter a coupon code.' }, { status: 400 });
    }
    const coupons = await readCoupons();
    const match = coupons.find((c) => c.code.toUpperCase() === code && c.isActive);
    if (!match) {
      return NextResponse.json({ success: false, error: 'Invalid or expired coupon code.' }, { status: 404 });
    }
    if (amount < (match.minAmount || 0)) {
      return NextResponse.json(
        { success: false, error: `Minimum order amount for ${match.code} is ${match.minAmount}.` },
        { status: 400 }
      );
    }

    const discountAmount =
      match.discountType === 'PERCENT'
        ? Math.round((amount * match.discountValue) / 100)
        : Math.min(amount, match.discountValue);

    return NextResponse.json({
      success: true,
      coupon: {
        code: match.code,
        discountType: match.discountType,
        discountValue: match.discountValue,
        description: match.description,
      },
      discountAmount,
      finalAmount: Math.max(0, amount - discountAmount),
    });
  }

  // Admin create coupon
  const user = await getCurrentUser();
  if (!user || !isAdmin(user.role)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }

  const code = String(body?.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const discountType = body?.discountType === 'FLAT' ? 'FLAT' : 'PERCENT';
  const discountValue = Number(body?.discountValue || 0);
  const minAmount = Number(body?.minAmount || 0);
  const description = String(body?.description || '').trim();

  if (!code || discountValue <= 0) {
    return NextResponse.json({ error: 'Valid coupon code and discount value are required.' }, { status: 400 });
  }

  const existing = await readCoupons();
  if (existing.some((c) => c.code.toUpperCase() === code)) {
    return NextResponse.json({ error: 'Coupon code already exists.' }, { status: 400 });
  }

  const newCoupon: CouponItem = {
    id: `cpn-${Date.now()}`,
    code,
    discountType,
    discountValue,
    minAmount,
    description: description || `${discountValue}${discountType === 'PERCENT' ? '%' : ' Flat'} Off`,
    isActive: true,
    usageCount: 0,
    createdAt: new Date().toISOString(),
  };

  const updated = [newCoupon, ...existing];
  await writeCoupons(updated);
  return NextResponse.json({ success: true, coupon: newCoupon, coupons: updated });
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user.role)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const id = String(body?.id || '');
  const coupons = await readCoupons();
  const idx = coupons.findIndex((c) => c.id === id);
  if (idx === -1) return NextResponse.json({ error: 'Coupon not found.' }, { status: 404 });

  coupons[idx] = {
    ...coupons[idx],
    isActive: body?.isActive !== undefined ? Boolean(body.isActive) : coupons[idx].isActive,
  };
  await writeCoupons(coupons);
  return NextResponse.json({ success: true, coupons });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user.role)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  const coupons = await readCoupons();
  const updated = coupons.filter((c) => c.id !== id);
  await writeCoupons(updated);
  return NextResponse.json({ success: true, coupons: updated });
}
