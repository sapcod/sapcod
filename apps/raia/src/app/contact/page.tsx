"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import type { SerializedPackageView } from "@/lib/package-utils";
import { DEFAULT_WEBSITE_CONFIG, type WebsiteConfig } from "@/lib/website-config";
import { captureAndReadClientUtms } from "@/lib/utm-tracking";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Mail,
  MapPin,
  MessageCircle,
  PhoneCall,
  Send,
  ShieldCheck,
} from "lucide-react";

function formatWhatsappHref(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text || "Hello Your Company team!")}`;
}

export default function ContactPage() {
  const [packages, setPackages] = useState<SerializedPackageView[]>([]);
  const [config, setConfig] = useState<WebsiteConfig>(DEFAULT_WEBSITE_CONFIG);

  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Research Plan Inquiry");
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketRef, setTicketRef] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/website", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (Array.isArray(json.packages)) setPackages(json.packages);
        if (json.config) setConfig(json.config);
      })
      .catch(() => {});
  }, []);

  const activeAgents = config.whatsappAgents.filter((a) => a.isActive && a.phone.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const tracked = captureAndReadClientUtms();
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          mobile,
          email,
          topic,
          message,
          utmSource: tracked.utmSource,
          utmMedium: tracked.utmMedium,
          utmCampaign: tracked.utmCampaign,
          utmContent: tracked.utmContent,
          value1: tracked.value1,
          value2: tracked.value2,
          value3: tracked.value3,
          value4: tracked.value4,
          value5: tracked.value5,
          sourcePage: tracked.sourcePage,
          gclid: tracked.gclid,
          fbclid: tracked.fbclid,
          adCampaignId: tracked.adCampaignId,
          landingUrl: tracked.landingUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to send inquiry.");
      } else {
        setTicketRef(json.ticketRef);
        setFullName("");
        setMobile("");
        setEmail("");
        setMessage("");
      }
    } catch {
      setError("Network error while sending message.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]">
      <SiteHeader packages={packages} config={config} />

      {/* Institutional FinTech Light Support Hero */}
      <section className="border-b border-[#E2ECEF] bg-white py-10 text-[#0F172A] sm:py-12">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <nav className="mb-5 flex flex-wrap items-center gap-1.5 text-sm font-medium text-[#64748B]">
            <Link href="/" className="hover:text-[#084853]">
              Home
            </Link>
            <ChevronRight className="h-4 w-4 text-[#64748B]" />
            <span className="font-bold text-[#0F172A]">Contact Us</span>
          </nav>

          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="rounded-3xl border border-[#E2ECEF] bg-[#E6F7FA]/50 p-6 shadow-xs sm:p-10 lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E2ECEF] bg-[#E6F7FA] px-3.5 py-1.5 text-xs font-bold tracking-wider text-[#0B5D6B] uppercase">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0B5D6B]" />
                {config.heroBadge}
              </span>
              <h1 className="mt-4 text-3xl leading-tight font-black tracking-tight text-[#0F172A] sm:text-4xl lg:text-5xl">
                Contact &amp;{" "}
                <span className="text-[#0B5D6B]">Your Company Desk</span>
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#475569] sm:text-base">
                Have questions about Research Advisory Plans, KYC / eSign verification, or live
                Market Signals? Reach out via our inquiry form, helpline, or multiple WhatsApp
                support desks below.
              </p>
            </div>

            <div className="flex justify-center lg:col-span-5 lg:justify-end">
              <div className="w-full max-w-sm rounded-3xl border border-[#E2ECEF] bg-white p-6 shadow-md">
                <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#45C4D6]" />
                      <span className="relative inline-flex h-3 w-3 rounded-full bg-[#0B5D6B]" />
                    </span>
                    <span className="font-mono text-sm font-extrabold text-[#0F172A]">
                      LIVE SUPPORT DESK
                    </span>
                  </div>
                  <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-xs font-bold text-[#0B5D6B]">
                    {activeAgents.length} Desks Online
                  </span>
                </div>
                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">Helpline</span>
                    <span className="font-mono font-bold text-[#0F172A]">{config.expertPhone}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">Market Hours</span>
                    <span className="font-bold text-[#0B5D6B]">9:00 AM – 11:30 PM</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">Avg Response</span>
                    <span className="font-bold text-[#0B5D6B]">&lt; 5 Minutes</span>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#E2ECEF] pt-3 text-[11px]">
                  <div className="rounded-lg bg-[#F4FAFB] px-2.5 py-2">
                    <span className="block font-bold text-[#64748B] uppercase">Desk Hours</span>
                    <span className="font-bold text-[#0F172A]">Mon–Fri · 9 AM–6 PM</span>
                  </div>
                  <div className="rounded-lg bg-[#ECFDF5] px-2.5 py-2">
                    <span className="block font-bold text-[#059669] uppercase">Target SLA</span>
                    <span className="font-bold text-[#0F172A]">Under 15 Mins</span>
                  </div>
                </div>
                <p className="mt-3 flex items-center justify-between text-xs font-bold text-[#0B5D6B]">
                  <span>WhatsApp, Phone &amp; Email Active</span>
                  <span className="text-[#0B5D6B]">yourcompany.com</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 lg:px-8 py-10 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left 7 Cols: Contact Inquiry Form */}
          <div className="rounded-3xl border border-[#E2ECEF] bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
            <h2 className="text-xl font-bold text-[#0F172A]">Send Us a Message</h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Instant acknowledgement is emailed and logged directly with our compliance &amp;
              advisory desk.
            </p>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3 text-sm text-[#E11D48]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {ticketRef ? (
              <div className="mt-6 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-6">
                <div className="flex items-center gap-2.5 text-[#0B5D6B]">
                  <CheckCircle2 className="h-6 w-6 shrink-0" />
                  <h3 className="text-lg font-bold text-[#0F172A]">Inquiry Submitted!</h3>
                </div>
                <p className="mt-2 text-sm text-[#475569]">
                  Your support reference ID is{" "}
                  <span className="rounded bg-white px-2 py-0.5 font-mono font-bold text-[#0B5D6B] ring-1 ring-[#E2ECEF]">
                    {ticketRef}
                  </span>
                  . Our team will contact you shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setTicketRef(null)}
                  className="mt-4 rounded-full bg-[#0B5D6B] px-5 py-2 text-xs font-bold text-white hover:opacity-95"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#475569]">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0B5D6B] focus:ring-2 focus:ring-[#0B5D6B]/15 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#475569]">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="10-digit mobile"
                      className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0B5D6B] focus:ring-2 focus:ring-[#0B5D6B]/15 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#475569]">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="rahul@example.com"
                      className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0B5D6B] focus:ring-2 focus:ring-[#0B5D6B]/15 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#475569]">Inquiry Topic</label>
                    <select
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0B5D6B] focus:outline-none"
                    >
                      <option value="Research Plan Inquiry">Research Plan Inquiry</option>
                      <option value="KYC / Agreement Support">KYC / Agreement Support</option>
                      <option value="Plan Change / Renewal">Plan Change / Renewal</option>
                      <option value="Compliance / Grievance">Compliance / Grievance</option>
                      {packages.map((p) => (
                        <option key={p.id} value={`Plan: ${p.name}`}>
                          Plan: {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#475569]">Message *</label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write your question or requirement here..."
                    className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0B5D6B] focus:ring-2 focus:ring-[#0B5D6B]/15 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0B5D6B] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {loading ? "Sending Message..." : "Submit Contact Inquiry"}
                </button>
              </form>
            )}
          </div>

          {/* Right 5 Cols: Multiple WhatsApp Support Desks + Direct Offices */}
          <div className="space-y-5 lg:col-span-5">
            {activeAgents.length > 0 && (
              <div className="rounded-3xl border border-[#25D366]/45 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#25D366] text-[#071015]">
                    <MessageCircle className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A]">
                      {config.whatsappWidgetTitle}
                    </h2>
                    <p className="text-xs text-[#64748B]">{config.whatsappWidgetSubtitle}</p>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  {activeAgents.map((agent) => (
                    <a
                      key={agent.id}
                      href={formatWhatsappHref(agent.phone, agent.greetingMessage)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-3.5 transition hover:border-[#25D366] hover:bg-[#ECFDF5]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#25D366]/20 text-[#059669]">
                          {agent.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={agent.avatarUrl}
                              alt={agent.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <MessageCircle className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#0F172A]">{agent.name}</p>
                          <p className="truncate text-xs text-[#64748B]">{agent.role}</p>
                          <p className="mt-0.5 font-mono text-[11px] font-semibold text-[#0B5D6B]">
                            +{agent.phone.replace(/\D/g, "")}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#25D366] px-3 py-1.5 text-xs font-bold text-[#071015] shadow-2xs">
                        Chat Now
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-3xl border border-[#E2ECEF] bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-[#0F172A]">Direct Desk &amp; Offices</h2>
              <div className="mt-4 space-y-3.5 text-xs">
                <div className="flex items-start gap-3">
                  <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D6B]" />
                  <div>
                    <p className="font-bold text-[#0F172A]">Helpline</p>
                    <a
                      href={`tel:${config.expertPhone.replace(/[^+\d]/g, "")}`}
                      className="text-[#475569] hover:text-[#084853]"
                    >
                      {config.expertPhone}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D6B]" />
                  <div>
                    <p className="font-bold text-[#0F172A]">Official Emails</p>
                    <p className="text-[#475569]">
                      Support: {config.supportEmail}
                      <br />
                      Compliance: {config.complianceEmail}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D6B]" />
                  <div>
                    <p className="font-bold text-[#0F172A]">Registered Office</p>
                    <p className="text-[#475569]">{config.registeredOffice}</p>
                    <p className="mt-2 font-bold text-[#0F172A]">Working Office</p>
                    <p className="text-[#475569]">{config.workingOffice}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter packages={packages} config={config} />
    </div>
  );
}
