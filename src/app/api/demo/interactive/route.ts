import { NextRequest, NextResponse } from 'next/server';
import {
  validateDemoSession,
  createGuestSession,
  DEMO_COOKIE_NAME,
} from '@/lib/demo-runtime/session-manager';
import { demoStore } from '@/lib/demo-runtime/memory-store';
import { getInitialDemoStateForProject } from '@/lib/demo-runtime/interactive-demo-fixtures';

/**
 * SapCod Innovation Lab — Phase 3 Milestone 3.5
 * Interactive Demo Sandbox Action Dispatcher API
 *
 * Enforces:
 * 1. Guest session validation via sapcod_demo_session cookie (auto-bootstraps if missing).
 * 2. Project slug matching (cross-demo isolation).
 * 3. In-memory state mutation with zero database access.
 * 4. Simulated outbox event generation.
 */

export async function GET(req: NextRequest) {
  const token = req.cookies.get(DEMO_COOKIE_NAME)?.value;
  let auth = token ? validateDemoSession(token) : { valid: false, session: null };
  let newCookieToken: string | null = null;

  const { searchParams } = new URL(req.url);
  const slug = searchParams.get('slug') || auth.session?.projectSlug;

  // Auto-bootstrap guest session if missing or switching projects
  if (!auth.valid || !auth.session || (slug && auth.session.projectSlug !== slug)) {
    if (!slug) {
      return NextResponse.json({ success: false, error: 'UNAUTHORIZED' }, { status: 401 });
    }
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';
    const userAgent = req.headers.get('user-agent') || 'BrowserGuest';
    const created = createGuestSession({
      projectSlug: slug,
      clientIp,
      userAgent,
    });
    if (!created.session || !created.token) {
      return NextResponse.json({ success: false, error: created.error || 'CAPACITY_REACHED' }, { status: 429 });
    }
    auth = { valid: true, session: created.session };
    newCookieToken = created.token;
  }

  const activeSlug = slug || auth.session!.projectSlug;

  // If state is empty, seed it with default fixtures
  if (!auth.session!.state || Object.keys(auth.session!.state).length === 0) {
    const initialState = getInitialDemoStateForProject(activeSlug);
    demoStore.updateState(auth.session!.sessionId, 'appState', initialState);
  }

  const currentSession = demoStore.get(auth.session!.sessionId);

  const res = NextResponse.json({
    success: true,
    sessionId: auth.session!.sessionId,
    projectSlug: auth.session!.projectSlug,
    appState: currentSession?.state['appState'] || getInitialDemoStateForProject(activeSlug),
    outboxCount: currentSession?.simulatedOutbox.length || 0,
    remainingSeconds: Math.max(0, Math.floor((auth.session!.expiresAt - Date.now()) / 1000)),
  });

  if (newCookieToken) {
    res.cookies.set(DEMO_COOKIE_NAME, newCookieToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 3600, // 60 minutes
    });
  }

  return res;
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get(DEMO_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ success: false, error: 'UNAUTHORIZED' }, { status: 401 });
  }
  const auth = validateDemoSession(token);
  if (!auth.valid || !auth.session) {
    return NextResponse.json({ success: false, error: auth.error || 'UNAUTHORIZED' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { projectSlug, action, payload } = body;

    if (!projectSlug || auth.session.projectSlug !== projectSlug) {
      return NextResponse.json({ success: false, error: 'CROSS_PROJECT_ACCESS_DENIED' }, { status: 403 });
    }

    const session = demoStore.get(auth.session.sessionId);
    if (!session) {
      return NextResponse.json({ success: false, error: 'SESSION_NOT_FOUND' }, { status: 404 });
    }

    // Get current app state or initialize
    let appState: any = session.state['appState'] || getInitialDemoStateForProject(projectSlug);

    // Dispatch action by project
    switch (projectSlug) {
      // 1. OmniCore ERP
      case 'omni-core-erp': {
        if (action === 'CREATE_PO') {
          const newPo = {
            id: `PO-${Math.floor(1000 + Math.random() * 9000)}`,
            supplier: payload.supplier || 'Tier-1 Optical Supply',
            itemsCount: Number(payload.qty) || 25,
            totalCost: (Number(payload.qty) || 25) * 85,
            status: 'APPROVED' as const,
          };
          appState = {
            ...appState,
            purchaseOrders: [newPo, ...appState.purchaseOrders],
          };
          demoStore.appendOutbox(session.sessionId, {
            type: 'email',
            recipient: 'purchasing@tier1optics.com',
            title: `PO Dispatched: ${newPo.id} ($${newPo.totalCost})`,
            payload: newPo,
          });
        }
        break;
      }

      // 2. PulsePeople HRMS
      case 'pulse-people-hrms': {
        if (action === 'APPROVE_LEAVE') {
          const reqId = payload.requestId;
          appState = {
            ...appState,
            leaveRequests: appState.leaveRequests.map((r: any) =>
              r.id === reqId ? { ...r, status: 'APPROVED' } : r
            ),
          };
          demoStore.appendOutbox(session.sessionId, {
            type: 'email',
            recipient: 'hr-notifications@sapcod.com',
            title: `Leave Request Approved: ${reqId}`,
            payload: { requestId: reqId },
          });
        } else if (action === 'EXECUTE_PAYROLL') {
          appState = {
            ...appState,
            payrollStatus: 'PROCESSED',
          };
          demoStore.appendOutbox(session.sessionId, {
            type: 'payment',
            title: `Automated Payroll Run Dispatched: $${appState.monthlyPayrollUsd}`,
            payload: { amountUsd: appState.monthlyPayrollUsd, employeeCount: appState.employees.length },
          });
        }
        break;
      }

      // 3. TaskFlow Sprint OS
      case 'taskflow-sprint-os': {
        if (action === 'MOVE_TASK') {
          const { taskId, newColumn } = payload;
          appState = {
            ...appState,
            tasks: appState.tasks.map((t: any) =>
              t.id === taskId ? { ...t, column: newColumn } : t
            ),
          };
        } else if (action === 'CREATE_TASK') {
          const newTask = {
            id: `TSK-${Math.floor(500 + Math.random() * 500)}`,
            title: payload.title || 'Investigate Redis replica latency',
            assignee: payload.assignee || 'Aarav P.',
            points: Number(payload.points) || 3,
            column: 'todo' as const,
          };
          appState = {
            ...appState,
            tasks: [...appState.tasks, newTask],
          };
        }
        break;
      }

      // 4. Lumina Pine Suite
      case 'lumina-pine-suite': {
        if (action === 'TRIGGER_ALERT') {
          const newSig = {
            id: `SIG-${Math.floor(950 + Math.random() * 50)}`,
            timestamp: new Date().toISOString().substring(11, 16) + ' UTC',
            type: payload.signalType || 'BUY',
            price: Number(payload.price) || 93100,
            rsi: 36.8,
            note: 'Manual Indicator Test Triggered from Dashboard',
          };
          appState = {
            ...appState,
            signals: [newSig, ...appState.signals],
          };
          demoStore.appendOutbox(session.sessionId, {
            type: 'trade',
            title: `Pine Script Signal Webhook: ${newSig.type} ${appState.activeSymbol} @ $${newSig.price}`,
            payload: newSig,
          });
        }
        break;
      }

      // 5. TradeCraft Analytics
      case 'tradecraft-analytics-journal': {
        if (action === 'LOG_TRADE') {
          const newTrade = {
            id: `TRD-${Math.floor(600 + Math.random() * 400)}`,
            symbol: payload.symbol || 'AAPL',
            direction: payload.direction || 'LONG',
            pnlUsd: Number(payload.pnlUsd) || 840,
            returnPct: Number(payload.returnPct) || 3.2,
            riskReward: payload.riskReward || '1:2.5',
            status: 'CLOSED' as const,
          };
          const updatedTrades = [newTrade, ...appState.trades];
          const totalPnL = updatedTrades.reduce((acc: number, t: any) => acc + t.pnlUsd, 0);
          const winCount = updatedTrades.filter((t: any) => t.pnlUsd > 0).length;
          appState = {
            ...appState,
            trades: updatedTrades,
            metrics: {
              ...appState.metrics,
              totalClosedPnL: totalPnL,
              winRatePct: Math.round((winCount / updatedTrades.length) * 1000) / 10,
            },
          };
        }
        break;
      }

      // 6. MatrixCompute Backtest Cluster
      case 'backtest-matrix-cluster': {
        if (action === 'RUN_OPTIMIZATION') {
          appState = {
            ...appState,
            clusterStatus: 'OPTIMIZING',
            totalCombinationsTested: appState.totalCombinationsTested + 3600,
            topSharpeRatio: 2.58,
          };
          demoStore.appendOutbox(session.sessionId, {
            type: 'trade',
            title: `Distributed Backtest Completed: 18,000 combinations, Top Sharpe: 2.58`,
            payload: { bestSharpe: 2.58, nodesActive: 16 },
          });
        }
        break;
      }

      // 7. HyperStore E-Commerce
      case 'hyperstore-headless-ecom': {
        if (action === 'APPLY_DISCOUNT') {
          appState = {
            ...appState,
            discountCodeApplied: payload.code || 'SAPCOD15',
          };
        } else if (action === 'CHECKOUT') {
          const orderNum = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;
          appState = {
            ...appState,
            orderPlaced: true,
            orderNumber: orderNum,
          };
          demoStore.appendOutbox(session.sessionId, {
            type: 'payment',
            title: `Simulated Stripe Payment Succeeded: ${orderNum} ($227.80)`,
            payload: { orderNumber: orderNum, currency: 'USD' },
          });
        }
        break;
      }

      // 8. ScheduleLux Booking
      case 'schedulux-booking-system': {
        if (action === 'BOOK_SLOT') {
          const newAppt = {
            id: `BK-${Math.floor(800 + Math.random() * 200)}`,
            clientName: payload.clientName || 'Elena Rostova',
            service: payload.service || appState.selectedService,
            time: payload.time || 'Tomorrow 02:30 PM UTC',
            status: 'CONFIRMED' as const,
          };
          appState = {
            ...appState,
            bookedAppointments: [newAppt, ...appState.bookedAppointments],
          };
          demoStore.appendOutbox(session.sessionId, {
            type: 'email',
            recipient: 'client@example.com',
            title: `Appointment Confirmed: ${newAppt.service}`,
            payload: newAppt,
          });
        }
        break;
      }

      // 9. VaultPortal
      case 'vaultportal-client-collab': {
        if (action === 'UPLOAD_FILE') {
          const newDoc = {
            id: `DOC-${Math.floor(10 + Math.random() * 90)}`,
            title: payload.title || 'Q4 Financial Audit Appendix.pdf',
            category: payload.category || 'Financial',
            sizeKb: Number(payload.sizeKb) || 1240,
            uploadedAt: 'Just Now',
            securityTier: 'CONFIDENTIAL' as const,
          };
          appState = {
            ...appState,
            documents: [newDoc, ...appState.documents],
          };
          demoStore.appendOutbox(session.sessionId, {
            type: 'email',
            recipient: 'compliance-vault@sapcod.com',
            title: `Document Uploaded to Secure Vault: ${newDoc.title}`,
            payload: newDoc,
          });
        }
        break;
      }

      // 10. EnterprisePrime Hub
      case 'enterpriseprime-corp-hub': {
        if (action === 'POST_ANNOUNCEMENT') {
          const newAnn = {
            id: `ANN-${Math.floor(10 + Math.random() * 90)}`,
            text: payload.text || 'Global System Upgrade scheduled for 02:00 UTC Sunday',
            date: 'Today',
            priority: 'HIGH' as const,
          };
          appState = {
            ...appState,
            announcements: [newAnn, ...appState.announcements],
          };
        }
        break;
      }

      // 11. FieldForce Service Mobile
      case 'fieldforce-service-app': {
        if (action === 'COMPLETE_DISPATCH') {
          const jobId = payload.jobId;
          appState = {
            ...appState,
            dispatches: appState.dispatches.map((d: any) =>
              d.id === jobId ? { ...d, status: 'COMPLETED' } : d
            ),
          };
          demoStore.appendOutbox(session.sessionId, {
            type: 'whatsapp',
            recipient: '+15558923011',
            title: `Service Work Order Signed: ${jobId}`,
            payload: { jobId },
          });
        }
        break;
      }

      // 12. ZenithFit Mobile
      case 'zenith-wellness-mobile': {
        if (action === 'LOG_WATER') {
          appState = {
            ...appState,
            waterGlasses: (appState.waterGlasses || 0) + 1,
          };
        } else if (action === 'LOG_EXERCISE') {
          const newEx = {
            name: payload.name || 'Barbell Romanian Deadlift',
            sets: '3',
            reps: '12',
          };
          appState = {
            ...appState,
            completedExercises: [...appState.completedExercises, newEx],
          };
        }
        break;
      }

      // 13. DistribuX Wholesale Mobile
      case 'distribux-mobile-ordering': {
        if (action === 'SUBMIT_ORDER') {
          appState = {
            ...appState,
            orderStatus: 'SUBMITTED',
          };
          demoStore.appendOutbox(session.sessionId, {
            type: 'email',
            recipient: 'orders@distribux-logistics.com',
            title: `Wholesale Order Requisition Submitted: $550.00`,
            payload: { status: 'SUBMITTED', itemsCount: appState.activeOrderItems.length },
          });
        }
        break;
      }

      // 14. DocuLex AI Intelligence
      case 'doculex-ai-intelligence': {
        if (action === 'RUN_REDLINE') {
          const newFinding = {
            id: `FND-${Math.floor(10 + Math.random() * 90)}`,
            clause: 'Section 14.1 — IP Ownership & Derivative Rights',
            issue: 'Ambiguous licensing of trained weights and client proprietary datasets.',
            severity: 'HIGH' as const,
            redlineSuggestion: 'Explicitly reserve Client exclusive title to all fine-tuned checkpoints and training artifacts.',
          };
          appState = {
            ...appState,
            findings: [...appState.findings, newFinding],
          };
          demoStore.appendOutbox(session.sessionId, {
            type: 'email',
            recipient: 'legal-counsel@sapcod.com',
            title: `DocuLex Redline Audit Report Generated`,
            payload: newFinding,
          });
        }
        break;
      }

      // 15. Voxen Conversational AI
      case 'voxen-conversational-ai': {
        if (action === 'SIMULATE_CALL') {
          appState = {
            ...appState,
            todayCallsHandled: appState.todayCallsHandled + 1,
            activeCall: {
              ...appState.activeCall,
              transcript: [
                ...appState.activeCall.transcript,
                { speaker: 'Caller' as const, text: 'Can you also email me the compliance brief?' },
                { speaker: 'Voxen AI' as const, text: 'Done! I have queued the enterprise compliance packet to your email.' },
              ],
            },
          };
          demoStore.appendOutbox(session.sessionId, {
            type: 'whatsapp',
            recipient: '+1 (555) 839-2041',
            title: `SMS Confirmation: Enterprise Strategy Call booked for tomorrow 2:30 PM UTC`,
            payload: { caller: '+1 (555) 839-2041' },
          });
        }
        break;
      }

      // 16. OmniSync Lead Pipeline
      case 'omnisync-autonomous-pipeline': {
        if (action === 'ENRICH_DOMAIN') {
          const newLead = {
            id: `L-${Math.floor(10 + Math.random() * 90)}`,
            domain: payload.domain || 'quantumai.systems',
            companyName: 'Quantum AI Systems',
            enrichmentScore: 96,
            techStack: 'Python, PyTorch, Kubernetes, AWS',
            decisionMaker: 'VP of AI Research (Verified)',
            status: 'ENRICHED' as const,
          };
          appState = {
            ...appState,
            leadsProcessed: appState.leadsProcessed + 1,
            leadsQueue: [newLead, ...appState.leadsQueue],
          };
          demoStore.appendOutbox(session.sessionId, {
            type: 'email',
            recipient: 'sales-growth@sapcod.com',
            title: `High-Value Prospect Enriched: ${newLead.companyName} (Score: 96/100)`,
            payload: newLead,
          });
        }
        break;
      }

      default:
        return NextResponse.json({ success: false, error: 'UNKNOWN_PROJECT' }, { status: 400 });
    }

    // Persist updated appState in memoryStore
    demoStore.updateState(session.sessionId, 'appState', appState);

    const refreshedSession = demoStore.get(session.sessionId);

    return NextResponse.json({
      success: true,
      appState,
      outboxCount: refreshedSession?.simulatedOutbox.length || 0,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ success: false, error: 'BAD_REQUEST', message }, { status: 400 });
  }
}
