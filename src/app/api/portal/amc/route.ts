import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { readAmcPlans, writeAmcPlans } from '@/lib/amc-store';
import { AMC_BENEFIT_CATEGORIES, AmcPlan } from '@/lib/project-phases';
import { updateProjectAmc } from '@/lib/project-phases-store';

function isAdminUser(user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>): boolean {
  return ['SUPER_ADMIN', 'MANAGER'].includes(user.role);
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const allPlans = await readAmcPlans();
    const plans = isAdminUser(user) ? allPlans : allPlans.filter((p) => p.active);

    return NextResponse.json({
      success: true,
      plans,
      benefitCategories: AMC_BENEFIT_CATEGORIES,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load AMC plans.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');

    // Client self-serve AMC purchase
    if (action === 'purchase_amc') {
      const projectId = String(body.projectId || '').trim();
      const planId = String(body.planId || '').trim();
      if (!projectId || !planId) {
        return NextResponse.json({ error: 'projectId and planId are required.' }, { status: 400 });
      }

      const project = await prisma.project.findUnique({
        where: { id: projectId },
        include: {
          clientUser: {
            select: { id: true, fullName: true, email: true, phone: true, clientProfile: true },
          },
        },
      });
      if (!project) {
        return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
      }
      if (user.role === 'CLIENT' && project.clientUserId !== user.id) {
        return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
      }

      const plans = await readAmcPlans();
      const plan = plans.find((p) => p.id === planId && p.active);
      if (!plan) {
        return NextResponse.json({ error: 'Selected AMC plan is unavailable.' }, { status: 404 });
      }

      const baseProjectValue = project.budget && project.budget > 0 ? project.budget : 100000;
      const computedAmount =
        plan.billingModel === 'PERCENTAGE'
          ? Math.max(5000, Math.round((baseProjectValue * (plan.percentageRate || 15)) / 100))
          : Math.max(1000, Math.round(plan.priceInr));

      const invoiceRef = `SAP-AMC-${new Date().getFullYear()}-${crypto
        .randomBytes(2)
        .toString('hex')
        .toUpperCase()}`;

      const cp = project.clientUser.clientProfile;
      const billingSnapshot = {
        fullName: project.clientUser.fullName,
        email: project.clientUser.email,
        phone: project.clientUser.phone || '',
        companyName: cp?.companyName || '',
        gstin: cp?.gstin || '',
        panNumber: cp?.panNumber || '',
        billingAddress: cp?.billingAddress || '',
        billingCity: cp?.billingCity || '',
        billingState: cp?.billingState || '',
        billingPincode: cp?.billingPincode || '',
        country: cp?.country || 'India',
      };

      const lineItems = [
        {
          title: `${plan.name} — ${project.title} (${project.projectCode})`,
          description: `${plan.billingCycle} AMC (${plan.includedHoursPerMonth} hrs/mo updates, ${plan.backupFrequency})`,
          sacCode: '998314',
          qty: 1,
          rate: computedAmount,
          amount: computedAmount,
        },
      ];

      const invoice = await prisma.invoice.create({
        data: {
          invoiceRef,
          clientUserId: project.clientUserId,
          projectId: project.id,
          description: `AMC Contract: ${plan.name} for ${project.title}`,
          amount: computedAmount,
          currency: 'INR',
          status: 'UNPAID',
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          verifiedByAdmin: true,
          verifiedAt: new Date(),
          verifiedByEmail: 'client-amc-selfserve@sapcod.com',
          billingSnapshotJson: JSON.stringify(billingSnapshot),
          lineItemsJson: JSON.stringify(lineItems),
          notes: `AMC Billing Model: ${plan.billingModel} | SLA: ${plan.slaResponse}`,
          createdByEmail: user.email,
        },
      });

      await updateProjectAmc({
        projectId: project.id,
        amcPatch: {
          status: 'PENDING_PAYMENT',
          planId: plan.id,
          planName: plan.name,
          billingModel: plan.billingModel,
          amountInr: computedAmount,
          hoursIncluded: plan.includedHoursPerMonth,
          invoiceRef: invoice.invoiceRef,
        },
      });

      return NextResponse.json({
        success: true,
        invoice,
        checkoutUrl: `/checkout?invoiceId=${encodeURIComponent(invoice.id)}&amount=${computedAmount}&service=${encodeURIComponent(
          `AMC: ${plan.name}`
        )}&from=${encodeURIComponent('/portal/client')}`,
      });
    }

    // Admin create AMC plan
    if (!isAdminUser(user)) {
      return NextResponse.json({ error: 'Forbidden. Admin access required.' }, { status: 403 });
    }

    const plans = await readAmcPlans();
    const newPlan: AmcPlan = {
      id: `amc-${Date.now()}`,
      name: String(body.name || '').trim() || 'Custom AMC Plan',
      billingModel: ['PERCENTAGE', 'TIERED', 'HOURLY'].includes(body.billingModel)
        ? body.billingModel
        : 'TIERED',
      badge: String(body.badge || 'AMC PLAN').trim(),
      summary: String(body.summary || '').trim(),
      priceInr: Number(body.priceInr || 0),
      percentageRate: Number(body.percentageRate || 0),
      billingCycle: ['ANNUAL', 'QUARTERLY', 'MONTHLY', 'HOURLY'].includes(body.billingCycle)
        ? body.billingCycle
        : 'ANNUAL',
      includedHoursPerMonth: Number(body.includedHoursPerMonth || 2),
      backupFrequency: String(body.backupFrequency || 'Daily Cloud Backup').trim(),
      slaResponse: String(body.slaResponse || '12-Hour Priority SLA').trim(),
      features: Array.isArray(body.features)
        ? body.features.map((f: unknown) => String(f).trim()).filter(Boolean)
        : String(body.features || '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
      active: body.active !== false,
      popular: Boolean(body.popular),
    };

    const next = [newPlan, ...plans];
    await writeAmcPlans(next);
    return NextResponse.json({ success: true, plan: newPlan, plans: next });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'AMC operation failed.' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !isAdminUser(user)) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const id = String(body.id || '').trim();
    if (!id) return NextResponse.json({ error: 'Plan id required.' }, { status: 400 });

    const plans = await readAmcPlans();
    const updated = plans.map((p) => {
      if (p.id !== id) return p;
      return {
        ...p,
        ...body,
        features: Array.isArray(body.features)
          ? body.features
          : typeof body.features === 'string'
            ? body.features
                .split('\n')
                .map((s: string) => s.trim())
                .filter(Boolean)
            : p.features,
      };
    });

    await writeAmcPlans(updated);
    return NextResponse.json({ success: true, plans: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update AMC plan.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !isAdminUser(user)) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Plan id required.' }, { status: 400 });

    const plans = await readAmcPlans();
    const filtered = plans.filter((p) => p.id !== id);
    await writeAmcPlans(filtered);
    return NextResponse.json({ success: true, plans: filtered });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete AMC plan.' },
      { status: 500 }
    );
  }
}
