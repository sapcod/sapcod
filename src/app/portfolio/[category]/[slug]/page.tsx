import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import {
  PORTFOLIO_PROJECTS,
  getProjectBySlug,
  getRelatedProjects,
  PortfolioCategory,
} from '@/lib/portfolio-data';
import PortfolioCard from '@/components/PortfolioCard';
import ProjectPricingTiers from '@/components/ProjectPricingTiers';
import '@/styles/portfolio-premium.css';

interface ProjectDetailPageProps {
  params: Promise<{
    category: string;
    slug: string;
  }>;
}

export async function generateStaticParams() {
  return PORTFOLIO_PROJECTS.map((project) => ({
    category: project.category,
    slug: project.slug,
  }));
}

export async function generateMetadata({ params }: ProjectDetailPageProps): Promise<Metadata> {
  const { category, slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project || project.category !== category) {
    return {
      title: 'Project Not Found | SapCod Innovation Lab',
    };
  }

  return {
    title: `${project.title} — Technical Specifications & Packages | SapCod`,
    description: project.seoDescription,
    alternates: {
      canonical: `https://sapcod.com/portfolio/${project.category}/${project.slug}`,
    },
    openGraph: {
      title: `${project.title} | SapCod Innovation Lab`,
      description: project.seoDescription,
      url: `https://sapcod.com/portfolio/${project.category}/${project.slug}`,
      type: 'article',
    },
  };
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const { category, slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project || project.category !== category) {
    notFound();
  }

  const relatedProjects = getRelatedProjects(project.slug, project.category as PortfolioCategory, 2);

  return (
    <>
      <Header />
      <main className="portfolio-page-wrapper">
        {/* Top Breadcrumb & Header */}
      <section className="project-detail-hero">
        <nav className="project-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <i className="fas fa-chevron-right" style={{ fontSize: '0.7rem' }}></i>
          <Link href="/portfolio">Portfolio</Link>
          <i className="fas fa-chevron-right" style={{ fontSize: '0.7rem' }}></i>
          <span style={{ textTransform: 'capitalize' }}>{project.categoryLabel}</span>
          <i className="fas fa-chevron-right" style={{ fontSize: '0.7rem' }}></i>
          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{project.title}</span>
        </nav>

        <div className="project-detail-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span className={`category-badge ${project.categoryBadgeClass}`}>
              {project.categoryLabel}
            </span>
            <span
              style={{
                fontSize: '0.82rem',
                color: '#10b981',
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                padding: '4px 12px',
                borderRadius: '999px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontWeight: 600,
              }}
            >
              <i className="fas fa-circle-check"></i>
              {project.demoStatusLabel}
            </span>
          </div>

          <h1 className="project-detail-title">{project.title}</h1>
          <p className="project-detail-tagline">{project.tagline}</p>
          <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', maxWidth: '850px', lineHeight: 1.6 }}>
            {project.shortDescription}
          </p>
        </div>
      </section>

      {/* Main Grid: Details (Left) + Pricing/CTAs (Right) */}
      <div className="project-detail-grid">
        {/* Left Column: Architecture & Technical Breakdown */}
        <div>
          {/* Visual Architecture Representation */}
          <div
            className="project-section-block"
            style={{
              background: project.imagePlaceholder.gradient,
              color: '#ffffff',
              padding: '36px',
              border: 'none',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
              <div>
                <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.8 }}>
                  System Architecture Overview
                </span>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: '4px' }}>
                  {project.imagePlaceholder.previewHeadline}
                </h3>
              </div>
              <i className={`${project.imagePlaceholder.icon}`} style={{ fontSize: '2.5rem', opacity: 0.9 }}></i>
            </div>

            <p style={{ fontSize: '0.95rem', opacity: 0.9, marginBottom: '24px', lineHeight: 1.6 }}>
              {project.imagePlaceholder.previewSubtext}
            </p>

            {project.imagePlaceholder.kpis && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '16px' }}>
                {project.imagePlaceholder.kpis.map((kpi, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: 'rgba(255, 255, 255, 0.08)',
                      backdropFilter: 'blur(10px)',
                      borderRadius: '12px',
                      padding: '14px',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                    }}
                  >
                    <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{kpi.value}</div>
                    <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', opacity: 0.8, marginTop: '4px' }}>
                      {kpi.label}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Problem vs Solution */}
          <div className="project-section-block">
            <h2 className="section-block-title">
              <i className="fas fa-crosshairs"></i>
              <span>Problem &amp; Engineered Solution</span>
            </h2>

            <div className="problem-solution-box">
              <div className="ps-item ps-problem">
                <h4>
                  <i className="fas fa-triangle-exclamation"></i>
                  The Industry Bottleneck
                </h4>
                <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {project.problem}
                </p>
              </div>

              <div className="ps-item ps-solution">
                <h4>
                  <i className="fas fa-lightbulb"></i>
                  SapCod Engineered Architecture
                </h4>
                <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {project.solution}
                </p>
              </div>
            </div>
          </div>

          {/* Key Functional Modules */}
          <div className="project-section-block">
            <h2 className="section-block-title">
              <i className="fas fa-cubes-stacked"></i>
              <span>Core Functional Modules &amp; Capabilities</span>
            </h2>

            <ul className="features-list">
              {project.keyFeatures.map((feat, idx) => (
                <li key={idx} className="feature-list-item">
                  <i className="fas fa-check-circle"></i>
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Technology Stack & Target User */}
          <div className="project-section-block">
            <h2 className="section-block-title">
              <i className="fas fa-microchip"></i>
              <span>Production Technology Stack</span>
            </h2>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '24px' }}>
              {project.techStack.map((tech) => (
                <span
                  key={tech}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    background: 'var(--pill-bg, rgba(255, 255, 255, 0.06))',
                    border: '1px solid var(--border-color, rgba(255, 255, 255, 0.12))',
                    color: 'var(--text-primary)',
                  }}
                >
                  {tech}
                </span>
              ))}
            </div>

            <div
              style={{
                padding: '16px 20px',
                borderRadius: '12px',
                background: 'var(--card-bg-subtle, rgba(255, 255, 255, 0.03))',
                border: '1px solid var(--border-color, rgba(255, 255, 255, 0.08))',
              }}
            >
              <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: '#38bdf8', fontWeight: 700, letterSpacing: '0.05em' }}>
                Primary Target Industry
              </span>
              <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', marginTop: '4px', margin: 0 }}>
                {project.targetAudience}
              </p>
            </div>
          </div>

          {/* Simulated Disclaimer for FinTech / Trading */}
          {project.simulatedDisclaimer && (
            <div
              style={{
                padding: '16px 20px',
                borderRadius: '12px',
                background: 'rgba(234, 179, 8, 0.08)',
                border: '1px solid rgba(234, 179, 8, 0.3)',
                color: '#facc15',
                fontSize: '0.82rem',
                lineHeight: 1.5,
                marginBottom: '32px',
              }}
            >
              <i className="fas fa-shield-halved" style={{ marginRight: '8px' }}></i>
              <strong>Compliance &amp; Risk Disclosure:</strong> {project.simulatedDisclaimer}
            </div>
          )}
        </div>

        {/* Right Column: Packages, Interactive Demo & Quick Actions */}
        <div>
          <div className="project-sidebar-sticky">
            {/* Interactive Demo Tour Status */}
            <div className="demo-status-banner">
              <i className="fas fa-circle-play"></i>
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#38bdf8' }}>
                  Interactive Live Preview
                </h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0 0 10px 0' }}>
                  Launch an isolated 60-minute guest sandbox. Test modules and simulate workflows with zero registration.
                </p>
                <Link
                  href={`/demo/${project.category}/${project.slug}`}
                  className="btn-primary-tier"
                  style={{
                    padding: '8px 14px',
                    fontSize: '0.82rem',
                    background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
                    textDecoration: 'none',
                  }}
                >
                  <i className="fas fa-play"></i> Launch Sandbox Demo
                </Link>
              </div>
            </div>

            {/* Turnkey Package Tiers */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Turnkey Packages
                </h3>
                <span style={{ fontSize: '0.76rem', color: '#38bdf8', fontWeight: 600 }}>
                  100% Code Ownership
                </span>
              </div>

              <ProjectPricingTiers packages={project.packages} projectTitle={project.title} />
            </div>

            {/* Customization Callout */}
            <div
              style={{
                padding: '24px',
                borderRadius: '16px',
                background: 'var(--card-bg, rgba(17, 24, 39, 0.8))',
                border: '1px solid var(--border-color, rgba(255, 255, 255, 0.1))',
              }}
            >
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px' }}>
                <i className="fas fa-sliders" style={{ color: '#38bdf8', marginRight: '8px' }}></i>
                Need Custom Modifications?
              </h4>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '16px' }}>
                Every business workflow is unique. We can customize any module, connect your legacy databases, or build proprietary algorithms under a strict non-disclosure agreement (NDA).
              </p>
              <Link
                href={`/#contact?subject=${encodeURIComponent(`Customization Request for ${project.title}`)}`}
                className="btn-primary-tier"
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: 'var(--text-primary)',
                  boxShadow: 'none',
                }}
              >
                <i className="fas fa-hand-holding-hand"></i> Request Custom Engineering
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Related Projects Section */}
      {relatedProjects.length > 0 && (
        <section style={{ maxWidth: '1200px', margin: '80px auto 0', padding: '0 24px' }}>
          <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '24px', color: 'var(--text-primary)' }}>
            More in {project.categoryLabel}
          </h3>
          <div className="portfolio-grid">
            {relatedProjects.map((p) => (
              <PortfolioCard key={p.id} project={p} />
            ))}
          </div>
        </section>
      )}
    </main>
    <Footer />
  </>
  );
}

