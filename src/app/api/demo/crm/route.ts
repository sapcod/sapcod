import { NextRequest, NextResponse } from 'next/server';
import {
  validateDemoSession,
  DEMO_COOKIE_NAME,
} from '@/lib/demo-runtime/session-manager';
import { demoStore } from '@/lib/demo-runtime/memory-store';
import {
  ApexCrmState,
  generateInitialApexCrmState,
  CrmLead,
} from '@/lib/demo-runtime/apex-crm-fixtures';

/**
 * SapCod Innovation Lab — Phase 3.3A
 * ApexFlow CRM Data Controller
 *
 * SPECIFICATION:
 * - GET: Retrieves the visitor's in-memory CRM state (initializes if empty).
 * - POST: Mutates CRM state (create lead, update stage, update lead, delete lead).
 *
 * SECURITY INVARIANTS:
 * - Requires a valid, non-expired, non-revoked `sapcod_demo_session` cookie.
 * - Restricts access to sessions initialized for `apex-revenue-crm`.
 * - ZERO DATABASE CALLS: All records live strictly within the volatile memory store partition.
 */

function getCrmSession(req: NextRequest) {
  const token = req.cookies.get(DEMO_COOKIE_NAME)?.value;
  if (!token) return { error: 'UNAUTHORIZED_DEMO_SESSION', status: 401 };

  const { valid, session, error } = validateDemoSession(token);
  if (!valid || !session) return { error: error || 'SESSION_EXPIRED', status: 401 };

  if (session.projectSlug !== 'apex-revenue-crm') {
    return { error: 'PROJECT_UNAUTHORIZED: Token does not match ApexFlow CRM', status: 403 };
  }

  return { session };
}

export async function GET(req: NextRequest) {
  const auth = getCrmSession(req);
  if ('error' in auth && auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { session } = auth;
  if (!session) return NextResponse.json({ error: 'SESSION_MISSING' }, { status: 401 });

  // Initialize CRM state if absent in this guest session
  if (!session.state.crm) {
    session.state.crm = generateInitialApexCrmState();
  }

  const crmState = session.state.crm as ApexCrmState;

  return NextResponse.json({
    success: true,
    sessionId: session.sessionId,
    crm: crmState,
  });
}

export async function POST(req: NextRequest) {
  const auth = getCrmSession(req);
  if ('error' in auth && auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { session } = auth;
  if (!session) return NextResponse.json({ error: 'SESSION_MISSING' }, { status: 401 });

  if (!session.state.crm) {
    session.state.crm = generateInitialApexCrmState();
  }

  const crmState = session.state.crm as ApexCrmState;

  let body: {
    action: 'CREATE_LEAD' | 'UPDATE_STAGE' | 'UPDATE_LEAD' | 'DELETE_LEAD' | 'SEND_SIMULATED_EMAIL' | 'ADD_ACTIVITY';
    payload: any;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON_BODY' }, { status: 400 });
  }

  const { action, payload } = body;

  switch (action) {
    case 'CREATE_LEAD': {
      if (!payload.fullName || !payload.company) {
        return NextResponse.json({ error: 'fullName and company are mandatory' }, { status: 400 });
      }

      const newLead: CrmLead = {
        id: `lead_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        fullName: payload.fullName,
        company: payload.company,
        email: payload.email || `${payload.fullName.toLowerCase().replace(/\s+/g, '.')}@example.com`,
        phone: payload.phone || '+1 555 019 2831',
        source: payload.source || 'Organic Web',
        status: payload.status || 'NEW',
        priority: payload.priority || 'MEDIUM',
        dealValue: Number(payload.dealValue) || 15000,
        stage: payload.stage || 'new',
        expectedCloseDate: payload.expectedCloseDate || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        notes: payload.notes || 'Created during interactive CRM demo tour.',
        createdAt: new Date().toISOString().split('T')[0],
      };

      crmState.leads.unshift(newLead);
      break;
    }

    case 'UPDATE_STAGE': {
      const { leadId, newStage } = payload;
      const lead = crmState.leads.find((l) => l.id === leadId);
      if (!lead) return NextResponse.json({ error: 'Lead not found in session' }, { status: 404 });

      lead.stage = newStage;
      if (newStage === 'won') lead.status = 'QUALIFIED';
      if (newStage === 'lost') lead.status = 'UNQUALIFIED';
      break;
    }

    case 'UPDATE_LEAD': {
      const { leadId, updates } = payload;
      const index = crmState.leads.findIndex((l) => l.id === leadId);
      if (index === -1) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

      crmState.leads[index] = { ...crmState.leads[index], ...updates };
      break;
    }

    case 'DELETE_LEAD': {
      const { leadId } = payload;
      crmState.leads = crmState.leads.filter((l) => l.id !== leadId);
      break;
    }

    case 'SEND_SIMULATED_EMAIL': {
      const { recipient, subject, messageBody } = payload;
      demoStore.appendOutbox(session.sessionId, {
        type: 'email',
        recipient: recipient || 'demo@client.com',
        title: `CRM Mail: ${subject || 'Follow-up regarding proposal'}`,
        payload: { body: messageBody, simulatedAt: new Date().toISOString() },
      });
      break;
    }

    case 'ADD_ACTIVITY': {
      crmState.activities.unshift({
        id: `act_${Date.now()}`,
        title: payload.title || 'Scheduled demo touchpoint',
        leadName: payload.leadName || 'Selected Contact',
        type: payload.type || 'meeting',
        timestamp: 'Just now',
        status: 'PENDING',
      });
      break;
    }

    default:
      return NextResponse.json({ error: 'UNKNOWN_ACTION' }, { status: 400 });
  }

  return NextResponse.json({
    success: true,
    crm: crmState,
    simulatedOutboxCount: session.simulatedOutbox.length,
  });
}

