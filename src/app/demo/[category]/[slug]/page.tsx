import { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { cookies, headers } from 'next/headers';
import { getProjectBySlug, PORTFOLIO_PROJECTS } from '@/lib/portfolio-data';
import {
  validateDemoSession,
  createGuestSession,
  DEMO_COOKIE_NAME,
} from '@/lib/demo-runtime/session-manager';
import UniversalDemoShellClient from '@/components/demo/UniversalDemoShellClient';

interface DemoPageProps {
  params: Promise<{
    category: string;
    slug: string;
  }>;
}

export async function generateMetadata({ params }: DemoPageProps): Promise<Metadata> {
  const { category, slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project || project.category !== category) {
    return {
      title: 'Demo Not Found | SapCod Innovation Lab',
    };
  }

  return {
    title: `Live Demo: ${project.title} — Interactive Sandbox | SapCod`,
    description: `Explore the interactive working demonstration of ${project.title} in an isolated ephemeral sandbox environment.`,
    robots: {
      index: false, // Demos are interactive sandboxes, prevent search engine duplicate content indexing
      follow: false,
    },
  };
}

export default async function DemoPage({ params }: DemoPageProps) {
  const { category, slug } = await params;
  const project = getProjectBySlug(slug);

  // 1. Validate Project & Category
  if (!project || project.category !== category) {
    notFound();
  }

  // 2. Validate Session or Auto-Provision Server-Side
  const cookieStore = await cookies();
  const existingToken = cookieStore.get(DEMO_COOKIE_NAME)?.value;

  let sessionData: { remainingSeconds: number; outbox: Array<any>; crm?: any; quantflow?: any } | null = null;

  if (existingToken) {
    const { valid, session } = validateDemoSession(existingToken);
    // If valid AND matches the requested project
    if (valid && session && session.projectSlug === project.slug) {
      const remainingSeconds = Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000));
      sessionData = {
        remainingSeconds,
        outbox: session.simulatedOutbox || [],
        crm: session.state.crm,
        quantflow: session.state.quantflow,
      };
    }
  }

  // 3. If no valid session for this specific project, provision one or redirect
  if (!sessionData) {
    const headerList = await headers();
    const clientIp = headerList.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';
    const userAgent = headerList.get('user-agent') || 'ServerRequest';

    const { token, session, error } = createGuestSession({
      projectSlug: project.slug,
      clientIp,
      userAgent,
    });

    if (!token || !session) {
      // If capacity reached or configuration issue
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#090a10',
            color: '#f3f4f6',
            padding: '24px',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '3rem', color: '#facc15', marginBottom: '16px' }}>
            <i className="fas fa-triangle-exclamation"></i>
          </div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '8px' }}>
            Demo Sandbox Busy
          </h2>
          <p style={{ color: '#94a3b8', maxWidth: '500px', lineHeight: 1.6, marginBottom: '24px' }}>
            {error || 'Our interactive demo sandboxes are currently operating at maximum concurrency. Please try again in a few moments.'}
          </p>
          <a
            href={`/portfolio/${project.category}/${project.slug}`}
            style={{
              padding: '12px 24px',
              borderRadius: '8px',
              background: '#0284c7',
              color: '#ffffff',
              textDecoration: 'none',
              fontWeight: 700,
            }}
          >
            Return to Technical Specifications
          </a>
        </div>
      );
    }

    sessionData = {
      remainingSeconds: Math.floor((session.expiresAt - Date.now()) / 1000),
      outbox: session.simulatedOutbox || [],
    };
  }

  return (
    <UniversalDemoShellClient
      project={project}
      initialRemainingSeconds={sessionData.remainingSeconds}
      initialOutbox={sessionData.outbox}
      initialCrmState={sessionData.crm}
      initialQuantflowState={sessionData.quantflow}
    />
  );
}

