'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { StatisticsIcon, SecurityShieldIcon, TrendUpIcon } from './AttachedIcons';

interface HeroProps {
  onOpenQuote?: () => void;
  onOpenAppointment?: () => void;
}

export default function Hero({ onOpenQuote, onOpenAppointment }: HeroProps) {
  const terminalBodyRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<HTMLDivElement>(null);
  const card1Ref = useRef<HTMLDivElement>(null);
  const card2Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const terminalBody = terminalBodyRef.current;
    if (!terminalBody) return;

    let isMounted = true;
    let timeoutId: NodeJS.Timeout;

    const terminalScript = [
      {
        type: 'command',
        prompt: 'sapcod@root:~$',
        text: 'system.init()',
        delay: 350,
      },
      {
        type: 'output',
        text: 'Initializing SapCod AI Engine...',
        delay: 250,
        className: 'terminal-output',
      },
      {
        type: 'output',
        text: '✓ System ready',
        delay: 200,
        className: 'terminal-success',
      },
      {
        type: 'command',
        prompt: 'sapcod@root:~$',
        text: 'ai.analyze --market=fintech --mode=deepseek',
        delay: 500,
      },
      {
        type: 'output',
        text: 'Running AI analysis on algorithmic execution models...',
        delay: 250,
        className: 'terminal-output',
      },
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
      {
        type: 'command',
        prompt: 'sapcod@root:~$',
        text: 'projects.list --status=active',
        delay: 450,
      },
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
      {
        type: 'command',
        prompt: 'sapcod@root:~$',
        text: 'clients.satisfaction()',
        delay: 350,
      },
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
      {
        type: 'command',
        prompt: 'sapcod@root:~$',
        text: 'security.status()',
        delay: 350,
      },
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
      {
        type: 'command',
        prompt: 'sapcod@root:~$',
        text: 'team.status()',
        delay: 350,
      },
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
      {
        type: 'command',
        prompt: 'sapcod@root:~$',
        text: '_',
        delay: 900,
        isFinal: true,
      },
    ];

    let currentLineIndex = 0;

    function createTerminalLine(type: string, promptText?: string, text?: string) {
      const lineDiv = document.createElement('div');
      lineDiv.className = 'terminal-line';

      if (type === 'command') {
        const promptSpan = document.createElement('span');
        promptSpan.className = 'terminal-prompt';
        promptSpan.textContent = promptText || 'sapcod@root:~$';
        lineDiv.appendChild(promptSpan);

        const cmdSpan = document.createElement('span');
        cmdSpan.className = 'terminal-command';
        cmdSpan.id = 'typing-' + currentLineIndex;
        lineDiv.appendChild(cmdSpan);

        const cursor = document.createElement('span');
        cursor.className = 'terminal-cursor';
        cursor.id = 'cursor-' + currentLineIndex;
        lineDiv.appendChild(cursor);
      } else if (type === 'output') {
        lineDiv.innerHTML = '<span class="terminal-output">' + (text || '') + '</span>';
      }

      return lineDiv;
    }

    function typeText(
      element: HTMLElement,
      text: string,
      cursor: HTMLElement | null,
      callback: () => void,
      speed: number = 45
    ) {
      let charIndex = 0;

      function typeNextChar() {
        if (!isMounted) return;
        if (charIndex < text.length) {
          element.textContent += text.charAt(charIndex);
          charIndex++;
          let delay = speed + Math.random() * 30;
          if (Math.random() < 0.08) delay += 120;
          if (terminalBody) terminalBody.scrollTop = terminalBody.scrollHeight;
          timeoutId = setTimeout(typeNextChar, delay);
        } else {
          timeoutId = setTimeout(() => {
            if (cursor) cursor.style.display = 'none';
            if (callback) callback();
          }, 200);
        }
      }

      typeNextChar();
    }

    function processNextCommand() {
      if (!isMounted || !terminalBody) return;

      if (currentLineIndex >= terminalScript.length) {
        timeoutId = setTimeout(() => {
          if (!isMounted || !terminalBody) return;
          terminalBody.innerHTML = '';
          currentLineIndex = 0;
          processNextCommand();
        }, 5000);
        return;
      }

      const cmd = terminalScript[currentLineIndex];

      if (cmd.type === 'command') {
        const lineDiv = createTerminalLine(cmd.type, cmd.prompt, cmd.text);
        terminalBody.appendChild(lineDiv);

        const textEl = document.getElementById('typing-' + currentLineIndex);
        const cursorEl = document.getElementById('cursor-' + currentLineIndex);

        timeoutId = setTimeout(() => {
          if (textEl && isMounted) {
            typeText(textEl, cmd.text, cursorEl, () => {
              currentLineIndex++;
              timeoutId = setTimeout(processNextCommand, 180);
            });
          }
        }, cmd.delay || 250);
      } else if (cmd.type === 'output') {
        timeoutId = setTimeout(() => {
          if (!isMounted || !terminalBody) return;
          const lineDiv = createTerminalLine(cmd.type, '', cmd.text);
          if (cmd.className) {
            const outSpan = lineDiv.querySelector('.terminal-output');
            if (outSpan) outSpan.className = cmd.className;
          }
          terminalBody.appendChild(lineDiv);
          terminalBody.scrollTop = terminalBody.scrollHeight;
          currentLineIndex++;
          processNextCommand();
        }, cmd.delay || 180);
      }
    }

    timeoutId = setTimeout(processNextCommand, 600);

    // Parallax 3D mouse tracking
    const handleMouseMove = (e: MouseEvent) => {
      if (window.innerWidth < 768) return;
      const x = (e.clientX / window.innerWidth - 0.5) * 16;
      const y = (e.clientY / window.innerHeight - 0.5) * 12;

      if (terminalRef.current) {
        terminalRef.current.style.transform = `translateY(-10px) rotateY(${x * 0.25}deg) rotateX(${-y * 0.25}deg)`;
      }
      if (card1Ref.current) {
        card1Ref.current.style.transform = `translate(${x * 0.8}px, ${y * 0.8}px)`;
      }
      if (card2Ref.current) {
        card2Ref.current.style.transform = `translate(${-x * 0.6}px, ${-y * 0.6}px)`;
      }
    };

    const handleMouseLeave = () => {
      if (terminalRef.current) terminalRef.current.style.transform = 'translateY(0)';
      if (card1Ref.current) card1Ref.current.style.transform = 'translate(0, 0)';
      if (card2Ref.current) card2Ref.current.style.transform = 'translate(0, 0)';
    };

    window.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <section className="sapcod-hero-tech" id="home">
      <div className="hero-tech-container">
        <div className="hero-tech-grid">
          {/* Left Content */}
          <div className="hero-tech-content">
            {/* Status */}
            <div className="hero-tech-status">
              <span className="status-light"></span>
              <span>SYSTEM ONLINE • AVAILABLE FOR PROJECTS</span>
            </div>

            {/* Heading */}
            <h1 className="hero-tech-heading">
              Growth Of<br />
              <span className="highlight-blue">Future</span> with{' '}
              <span className="highlight-green">AI</span> &amp;<br />
              <span className="highlight-purple">Intelligence</span>
            </h1>

            {/* Code Line */}
            <div className="hero-tech-code-line">
              <span className="code-bracket">&#123;</span>
              <span className="code-text">sapcod.</span>
              <span className="code-highlight">build</span>
              <span className="code-text">(</span>
              <span className="code-string">&quot;digital_excellence&quot;</span>
              <span className="code-text">)</span>
              <span className="code-bracket">&#125;</span>
            </div>

            {/* Description */}
            <p className="hero-tech-desc">
              We architect intelligent solutions — from high-performance websites to AI-driven
              trading systems and enterprise software. SapCod Innovation Lab transforms complex technology into
              compounding enterprise growth.
            </p>

            {/* CTA */}
            <div className="hero-tech-cta">
              <button
                type="button"
                className="btn-tech-primary"
                onClick={() => {
                  if (onOpenQuote) onOpenQuote();
                  else {
                    const el = document.getElementById('quote');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
              >
                <i className="fas fa-terminal"></i> Initialize Project
                <i className="fas fa-arrow-right"></i>
              </button>
              <Link href="#services" className="btn-tech-outline">
                <i className="fas fa-cube"></i> Explore Modules
              </Link>
            </div>
          </div>

          {/* Right Visual */}
          <div className="hero-tech-visual" style={{ position: 'relative' }}>
            {/* Motion Graphics SVG Flowlines Backdrop */}
            <div className="cyber-motion-backdrop" aria-hidden="true">
              <svg width="100%" height="100%" viewBox="0 0 500 400" fill="none" style={{ position: 'absolute', inset: 0 }}>
                {/* Circuit Grid Paths */}
                <path d="M20 50 H 180 V 160 H 320" stroke="rgba(0,102,255,0.18)" strokeWidth="1.5" />
                <path d="M20 50 H 180 V 160 H 320" stroke="rgba(0,102,255,0.7)" strokeWidth="2" className="stroke-flow-line" />
                <path d="M480 320 H 340 V 220 H 220" stroke="rgba(16,185,129,0.18)" strokeWidth="1.5" />
                <path d="M480 320 H 340 V 220 H 220" stroke="rgba(16,185,129,0.7)" strokeWidth="2" className="stroke-flow-line-fast" />
                <circle cx="180" cy="160" r="4" fill="#0066ff" className="motion-pulse" />
                <circle cx="340" cy="220" r="4" fill="#10b981" className="motion-pulse" />
              </svg>
            </div>

            {/* Terminal Window */}
            <div className="hero-tech-terminal" ref={terminalRef}>
              <div className="terminal-header">
                <span className="terminal-dot red"></span>
                <span className="terminal-dot yellow"></span>
                <span className="terminal-dot green"></span>
                <span className="terminal-title">sapcod@root: ~/production</span>
              </div>
              <div className="terminal-body" id="terminalBody" ref={terminalBodyRef}>
                {/* Lines generated by typing effect */}
              </div>
            </div>

            {/* Float Card 1: 99.9% Uptime SLA with Attached StatisticsIcon */}
            <div className="hero-tech-float-card fc-1" ref={card1Ref}>
              <StatisticsIcon size={38} badgeVariant="cyan" animated={true} />
              <div className="fc-info">
                <div className="fc-val">99.9%</div>
                <div className="fc-lbl">Uptime SLA</div>
              </div>
            </div>

            {/* Float Card 2: AES-256 Encryption with Attached SecurityShieldIcon */}
            <div className="hero-tech-float-card fc-2" ref={card2Ref}>
              <SecurityShieldIcon size={38} badgeVariant="mint" animated={true} />
              <div className="fc-info">
                <div className="fc-val">AES-256</div>
                <div className="fc-lbl">Encryption</div>
              </div>
            </div>

            {/* Float Card 3: Execution Speed with Attached TrendUpIcon */}
            <div
              className="hero-tech-float-card fc-3 motion-float"
              style={{
                position: 'absolute',
                top: '44%',
                right: '-24px',
                zIndex: 4,
              }}
            >
              <TrendUpIcon size={38} badgeVariant="mint" animated={true} />
              <div className="fc-info">
                <div className="fc-val" style={{ color: '#10b981' }}>&lt; 42ms</div>
                <div className="fc-lbl">Algo Speed</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
