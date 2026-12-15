'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Layers } from 'lucide-react';
import { StatisticsIcon, SecurityShieldIcon, TrendUpIcon } from './AttachedIcons';

interface HeroProps {
  onOpenQuote?: () => void;
  onOpenAppointment?: () => void;
}

interface TerminalScriptStep {
  type: 'command' | 'output';
  prompt?: string;
  text: string;
  delay: number;
  className?: string;
  isFinal?: boolean;
}

const TERMINAL_SCRIPT: TerminalScriptStep[] = [
  { type: 'command', prompt: 'sapcod@root:~$', text: 'system.init()', delay: 350 },
  { type: 'output', text: 'Initializing SapCod AI Engine...', delay: 250, className: 'terminal-output' },
  { type: 'output', text: '✓ System ready', delay: 200, className: 'terminal-success' },
  { type: 'command', prompt: 'sapcod@root:~$', text: 'ai.analyze --market=fintech --mode=deepseek', delay: 450 },
  { type: 'output', text: 'Running AI analysis on algorithmic execution models...', delay: 240, className: 'terminal-output' },
  {
    type: 'output',
    text: '[LATENCY] Execution Latency: <span class="terminal-val">&lt; 42ms</span> (sub-second fills)',
    delay: 220,
    className: 'terminal-output',
  },
  {
    type: 'output',
    text: 'ROI Prediction: <span class="terminal-val">+42.8%</span> (confidence: 94%)',
    delay: 220,
    className: 'terminal-output',
  },
  { type: 'command', prompt: 'sapcod@root:~$', text: 'projects.list --status=active', delay: 400 },
  {
    type: 'output',
    text: 'Active Projects: <span class="terminal-val">156</span>',
    delay: 200,
    className: 'terminal-output',
  },
  {
    type: 'output',
    text: 'Completed: <span class="terminal-val">175+</span> | In Progress: <span class="terminal-val">24</span>',
    delay: 200,
    className: 'terminal-output',
  },
  { type: 'command', prompt: 'sapcod@root:~$', text: 'clients.satisfaction()', delay: 350 },
  {
    type: 'output',
    text: 'Client Satisfaction Rate: <span class="terminal-val">98%</span> <span class="terminal-success">✓</span>',
    delay: 200,
    className: 'terminal-output',
  },
  {
    type: 'output',
    text: '5-Star Reviews: <span class="terminal-val">250+</span>',
    delay: 200,
    className: 'terminal-output',
  },
  { type: 'command', prompt: 'sapcod@root:~$', text: 'security.status()', delay: 350 },
  {
    type: 'output',
    text: 'Encryption: <span class="terminal-val">AES-256</span> | Protocol: <span class="terminal-val">TLS 1.3</span>',
    delay: 200,
    className: 'terminal-output',
  },
  {
    type: 'output',
    text: 'ISO 27001 Certified <span class="terminal-success">●</span> GDPR Compliant <span class="terminal-success">●</span>',
    delay: 200,
    className: 'terminal-output',
  },
  { type: 'command', prompt: 'sapcod@root:~$', text: 'team.status()', delay: 350 },
  {
    type: 'output',
    text: 'Engineers Online: <span class="terminal-val">50+</span>',
    delay: 200,
    className: 'terminal-output',
  },
  {
    type: 'output',
    text: 'Support: <span class="terminal-success">AVAILABLE 24/7</span>',
    delay: 200,
    className: 'terminal-output',
  },
  { type: 'command', prompt: 'sapcod@root:~$', text: '', delay: 4200, isFinal: true },
];

export default function Hero({ onOpenQuote }: HeroProps) {
  const heroSectionRef = useRef<HTMLElement>(null);
  const [typedText, setTypedText] = useState('FinTech SaaS');

  useEffect(() => {
    const words = ['FinTech SaaS', 'SEBI RA/IA Tech', 'Algo Trading', 'AI Automation'];
    let wordIdx = 0;
    let charIdx = words[0].length;
    let isDeleting = false;
    let timeoutId: ReturnType<typeof setTimeout>;

    const tick = () => {
      const current = words[wordIdx];
      if (!isDeleting) {
        if (charIdx < current.length) {
          charIdx++;
          setTypedText(current.slice(0, charIdx));
          timeoutId = setTimeout(tick, 125);
        } else {
          timeoutId = setTimeout(() => {
            isDeleting = true;
            tick();
          }, 2600);
        }
      } else {
        if (charIdx > 0) {
          charIdx--;
          setTypedText(current.slice(0, charIdx));
          timeoutId = setTimeout(tick, 75);
        } else {
          isDeleting = false;
          wordIdx = (wordIdx + 1) % words.length;
          timeoutId = setTimeout(tick, 450);
        }
      }
    };

    timeoutId = setTimeout(() => {
      isDeleting = true;
      tick();
    }, 2600);

    return () => clearTimeout(timeoutId);
  }, []);
  const terminalBodyRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<HTMLDivElement>(null);
  const card1Ref = useRef<HTMLDivElement>(null);
  const card2Ref = useRef<HTMLDivElement>(null);
  const card3Ref = useRef<HTMLDivElement>(null);

  // Restore original live typing terminal animation
  useEffect(() => {
    const terminalBody = terminalBodyRef.current;
    if (!terminalBody) return;

    let isMounted = true;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const schedule = (fn: () => void, ms: number) => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(fn, ms);
    };

    const runSequence = () => {
      if (!isMounted) return;
      terminalBody.innerHTML = '';
      let stepIndex = 0;

      const appendOutputLine = (step: TerminalScriptStep) => {
        const line = document.createElement('div');
        line.className = `terminal-line ${step.className || 'terminal-output'}`;
        line.innerHTML = step.text;
        terminalBody.appendChild(line);
        terminalBody.scrollTop = terminalBody.scrollHeight;
      };

      const typeCommandLine = (step: TerminalScriptStep, onComplete: () => void) => {
        const line = document.createElement('div');
        line.className = 'terminal-line terminal-command-row';

        const promptSpan = document.createElement('span');
        promptSpan.className = 'terminal-prompt';
        promptSpan.textContent = step.prompt || 'sapcod@root:~$';

        const cmdSpan = document.createElement('span');
        cmdSpan.className = 'terminal-command';

        const cursorSpan = document.createElement('span');
        cursorSpan.className = 'terminal-cursor';
        cursorSpan.setAttribute('aria-hidden', 'true');

        line.appendChild(promptSpan);
        line.appendChild(document.createTextNode(' '));
        line.appendChild(cmdSpan);
        line.appendChild(cursorSpan);
        terminalBody.appendChild(line);
        terminalBody.scrollTop = terminalBody.scrollHeight;

        if (!step.text) {
          onComplete();
          return;
        }

        let charIndex = 0;
        const typeNextChar = () => {
          if (!isMounted) return;
          if (charIndex < step.text.length) {
            cmdSpan.textContent += step.text.charAt(charIndex);
            charIndex += 1;
            terminalBody.scrollTop = terminalBody.scrollHeight;
            schedule(typeNextChar, 22);
          } else {
            if (!step.isFinal) {
              cursorSpan.remove();
            }
            onComplete();
          }
        };

        schedule(typeNextChar, 60);
      };

      const processNextStep = () => {
        if (!isMounted) return;
        if (stepIndex >= TERMINAL_SCRIPT.length) {
          schedule(runSequence, 1800);
          return;
        }

        const step = TERMINAL_SCRIPT[stepIndex];
        stepIndex += 1;

        if (step.type === 'command') {
          typeCommandLine(step, () => {
            schedule(processNextStep, step.delay);
          });
        } else {
          appendOutputLine(step);
          schedule(processNextStep, step.delay);
        }
      };

      schedule(processNextStep, 220);
    };

    runSequence();

    return () => {
      isMounted = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, []);

  // Restore gentle 3D mouse-tracking parallax on the terminal & floating cards
  useEffect(() => {
    const sectionEl = heroSectionRef.current;
    if (!sectionEl) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (window.innerWidth <= 1024) return;
      const rect = sectionEl.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;

      if (terminalRef.current) {
        terminalRef.current.style.transform = `perspective(1000px) rotateY(${x * 5}deg) rotateX(${-y * 4}deg)`;
      }
      if (card1Ref.current) {
        card1Ref.current.style.transform = `translate3d(${x * 16}px, ${y * 14}px, 0)`;
      }
      if (card2Ref.current) {
        card2Ref.current.style.transform = `translate3d(${-x * 14}px, ${-y * 12}px, 0)`;
      }
      if (card3Ref.current) {
        card3Ref.current.style.transform = `translate3d(${x * 18}px, ${-y * 10}px, 0)`;
      }
    };

    const handleMouseLeave = () => {
      if (terminalRef.current) {
        terminalRef.current.style.transform = 'perspective(1000px) rotateY(0deg) rotateX(0deg)';
      }
      if (card1Ref.current) card1Ref.current.style.transform = 'translate3d(0, 0, 0)';
      if (card2Ref.current) card2Ref.current.style.transform = 'translate3d(0, 0, 0)';
      if (card3Ref.current) card3Ref.current.style.transform = 'translate3d(0, 0, 0)';
    };

    sectionEl.addEventListener('mousemove', handleMouseMove);
    sectionEl.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      sectionEl.removeEventListener('mousemove', handleMouseMove);
      sectionEl.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <section className="sapcod-hero-tech" id="home" ref={heroSectionRef}>
      <div className="hero-tech-container">
        <div className="hero-tech-grid">
          {/* Left Content */}
          <div className="hero-tech-content">
            <div className="hero-fintech-eyebrow">
              <span className="eyebrow-dot" />
              <span>AI FINTECH SAAS &amp; SEBI AUTOMATION</span>
            </div>

            <h1 className="hero-tech-heading">
              <style>{`
                @keyframes heroCursorBlink {
                  0%, 49% { opacity: 1; }
                  50%, 100% { opacity: 0; }
                }
                .hero-typing-line {
                  display: block;
                  white-space: nowrap;
                  min-height: 1.22em;
                  margin: 4px 0;
                  font-family: 'Space Grotesk', 'Plus Jakarta Sans', var(--font-sans, system-ui), sans-serif;
                  font-size: clamp(1.55rem, 6.8vw, 3.65rem);
                  font-weight: 900;
                  line-height: 1.15;
                  letter-spacing: -0.03em;
                }
                .hero-typing-gradient {
                  background: linear-gradient(135deg, #0B5D6B 0%, #0EA5E9 52%, #10B981 100%);
                  -webkit-background-clip: text;
                  background-clip: text;
                  -webkit-text-fill-color: transparent;
                }
                [data-theme="dark"] .hero-typing-gradient {
                  background: linear-gradient(135deg, #45C4D6 0%, #38BDF8 52%, #34D399 100%);
                  -webkit-background-clip: text;
                  background-clip: text;
                  -webkit-text-fill-color: transparent;
                }
                .hero-typing-cursor {
                  display: inline-block;
                  width: 3.5px;
                  height: 0.88em;
                  margin-left: 4px;
                  vertical-align: -0.07em;
                  border-radius: 2px;
                  background: #0EA5E9;
                  animation: heroCursorBlink 0.9s steps(1) infinite;
                }
                @media (max-width: 480px) {
                  .hero-typing-line {
                    font-size: clamp(1.38rem, 7.4vw, 2.15rem);
                  }
                }
              `}</style>
              <span style={{ display: 'block' }}>Intelligent</span>
              <span className="hero-typing-line">
                <span className="hero-typing-gradient">{typedText}</span>
                <span className="hero-typing-cursor" aria-hidden="true" />
              </span>
              <span style={{ display: 'block' }}>&amp; Research Automation</span>
            </h1>

            <p className="hero-tech-desc">
              We architect institutional software — from real-time SEBI research call delivery and
              sub-second algorithmic trading engines to high-concurrency SaaS platforms that scale with
              compliance built in.
            </p>

            {/* Primary Deep Teal CTA & Secondary Outlined Button */}
            <div className="hero-tech-cta">
              <button
                type="button"
                className="btn-tech-primary"
                onClick={() => {
                  if (onOpenQuote) onOpenQuote();
                  else {
                    const el = document.getElementById('quote');
                    if (el) el.scrollIntoView({ behavior: 'auto' });
                  }
                }}
              >
                <span>Initialize Project</span>
                <ArrowRight size={16} />
              </button>

              <Link href="#try-it" className="btn-tech-outline">
                <Layers size={16} />
                <span>Explore Live Sandbox</span>
              </Link>
            </div>

            {/* Clean Fintech Telemetry Metrics */}
            <div className="hero-fintech-metrics">
              <div className="hero-metric-item">
                <span className="hero-metric-val">99.9%</span>
                <span className="hero-metric-lbl">Production SLA</span>
              </div>
              <div className="hero-metric-item">
                <span className="hero-metric-val">&lt; 42ms</span>
                <span className="hero-metric-lbl">Signal &amp; Algo Speed</span>
              </div>
              <div className="hero-metric-item">
                <span className="hero-metric-val">156+</span>
                <span className="hero-metric-lbl">Active Deployments</span>
              </div>
            </div>
          </div>

          {/* Right Visual: Restored Typing Terminal + Floating Telemetry Cards + Circuit Flowlines */}
          <div className="hero-tech-visual">
            {/* Motion Graphics SVG Circuit Flowlines Backdrop */}
            <div className="cyber-motion-backdrop" aria-hidden="true">
              <svg width="100%" height="100%" viewBox="0 0 540 420" fill="none" className="hero-circuit-svg">
                <path d="M18 62 H 190 V 170 H 345" stroke="rgba(11, 93, 107, 0.16)" strokeWidth="1.5" />
                <path d="M18 62 H 190 V 170 H 345" stroke="#45C4D6" strokeOpacity="0.85" strokeWidth="2.2" className="stroke-flow-line" />
                <path d="M518 338 H 360 V 230 H 235" stroke="rgba(5, 150, 105, 0.16)" strokeWidth="1.5" />
                <path d="M518 338 H 360 V 230 H 235" stroke="#059669" strokeOpacity="0.78" strokeWidth="2.2" className="stroke-flow-line-fast" />
                <circle cx="190" cy="170" r="4.5" fill="#45C4D6" className="motion-pulse" />
                <circle cx="360" cy="230" r="4.5" fill="#059669" className="motion-pulse" />
              </svg>
            </div>

            {/* Live Typing Terminal Window */}
            <div className="hero-tech-terminal" ref={terminalRef}>
              <div className="terminal-header">
                <span className="terminal-dot red" />
                <span className="terminal-dot yellow" />
                <span className="terminal-dot green" />
                <span className="terminal-title">sapcod@root: ~/production</span>
              </div>
              <div className="terminal-body" id="terminalBody" ref={terminalBodyRef} />
            </div>

            {/* Float Card 1: 99.9% Uptime SLA */}
            <div className="hero-tech-float-card fc-1" ref={card1Ref}>
              <StatisticsIcon size={38} badgeVariant="cyan" animated={true} />
              <div className="fc-info">
                <div className="fc-val">99.9%</div>
                <div className="fc-lbl">Uptime SLA</div>
              </div>
            </div>

            {/* Float Card 2: AES-256 Encryption */}
            <div className="hero-tech-float-card fc-2" ref={card2Ref}>
              <SecurityShieldIcon size={38} badgeVariant="mint" animated={true} />
              <div className="fc-info">
                <div className="fc-val">AES-256</div>
                <div className="fc-lbl">Encryption</div>
              </div>
            </div>

            {/* Float Card 3: Execution Speed */}
            <div className="hero-tech-float-card fc-3 motion-float" ref={card3Ref}>
              <TrendUpIcon size={38} badgeVariant="mint" animated={true} />
              <div className="fc-info">
                <div className="fc-val fc-val-success">&lt; 42ms</div>
                <div className="fc-lbl">Algo Speed</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
