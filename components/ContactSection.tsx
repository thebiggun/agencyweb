"use client";

import { useState } from "react";

type ServiceType = "New Website" | "Redesign / Rebuild";

export default function ContactSection() {
  const [selectedService, setSelectedService] =
    useState<ServiceType>("New Website");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!agreed) return;
    setSubmitted(true);
  }

  return (
    <section
      id="contact"
      className="relative w-full overflow-hidden bg-black"
    >
      <div className="relative mx-auto flex max-w-[1440px] flex-col items-start gap-10 px-6 py-16 sm:px-10 lg:flex-row lg:items-center lg:gap-[56px] lg:px-[72px] lg:py-[72px]">
        {/* Ambient Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[700px] -top-[120px] h-[800px] w-[800px]"
          style={{
            background:
              "radial-gradient(circle, rgba(255,85,0,0.16) 0%, rgba(255,85,0,0) 68%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-[140px] -top-[160px] h-[680px] w-[680px]"
          style={{
            background:
              "radial-gradient(circle, rgba(212,255,0,0.08) 0%, rgba(212,255,0,0) 68%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[60px] top-[240px] h-[680px] w-[680px]"
          style={{
            background:
              "radial-gradient(circle, rgba(0,85,255,0.1) 0%, rgba(0,85,255,0) 68%)",
          }}
        />

        {/* Background Technical Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden lg:block"
        >
          <div className="absolute left-[72px] top-0 h-full w-px bg-white/5" />
          <div className="absolute left-[650px] top-0 h-full w-px bg-white/5" />
          <div className="absolute left-[1368px] top-0 h-full w-px bg-white/5" />
          <div className="absolute left-0 top-[120px] h-px w-full bg-white/5" />
          <div className="absolute left-[66px] top-[120px] h-px w-3 bg-white/35" />
          <div className="absolute left-[72px] top-[114px] h-3 w-px bg-white/35" />
        </div>

        {/* Left Editorial Column */}
        <div className="relative z-10 w-full lg:w-[540px] lg:shrink-0">
          <div className="h-[5px] w-[96px] bg-[#ff5500]" />
          <h2 className="mt-4 font-display text-[56px] leading-[1] tracking-[-0.01em] uppercase sm:text-[72px] lg:text-[84px] lg:leading-[84px]">
            <span className="block text-white">LET&apos;S COOK</span>
            <span className="block text-white">YOUR NEXT</span>
            <span className="block text-[#ff5500]">PROJECT.</span>
          </h2>
          <p className="mt-4 max-w-[440px] text-[17px] leading-[26px] text-[#a1a1aa]">
            3-point scope &amp; callback details.
          </p>
        </div>

        {/* Right Lead Survey Card */}
        <form
          onSubmit={handleSubmit}
          className="relative z-10 flex w-full flex-col gap-[18px] rounded-[10px] border border-[#2a2a2e] p-7 shadow-[0_16px_30px_rgba(0,0,0,0.45)] lg:w-[700px]"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,85,0,0.02) 50%, rgba(0,0,0,0.25) 100%), rgba(17,17,17,0.94)",
          }}
        >
          {/* 01 // SERVICE */}
          <div className="flex flex-col gap-2">
            <span className="font-plex-mono text-[11px] font-medium leading-4 tracking-[1.2px] text-[#d4ff00]">
              01&nbsp;&nbsp;//&nbsp;&nbsp;SERVICE
            </span>
            <div className="flex flex-wrap gap-2">
              {(["New Website", "Redesign / Rebuild"] as const).map(
                (option) => {
                  const isSelected = selectedService === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setSelectedService(option)}
                      className={
                        isSelected
                          ? "cursor-pointer rounded-full border border-[#ff5500] bg-[#ff5500]/14 px-4 py-[9px] text-[13px] font-semibold leading-[18px] tracking-[-0.01em] text-white"
                          : "cursor-pointer rounded-full border border-[#2a2a2e] bg-[#111111] px-4 py-[9px] text-[13px] font-medium leading-[18px] tracking-[-0.01em] text-[#a1a1aa] transition-colors hover:text-white"
                      }
                    >
                      {option}
                    </button>
                  );
                },
              )}
            </div>
          </div>

          {/* 02 // CONTACT */}
          <div className="flex flex-col gap-[10px]">
            <span className="font-plex-mono text-[11px] font-medium leading-4 tracking-[1.2px] text-[#d4ff00]">
              02&nbsp;&nbsp;//&nbsp;&nbsp;CONTACT
            </span>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="group flex flex-col gap-1.5">
                <span className="font-plex-mono text-[11px] font-medium leading-[14px] tracking-[0.06em] text-[#a1a1aa] group-focus-within:text-[#ff5500]">
                  NAME
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="h-[46px] w-full rounded-[8px] border border-[#2a2a2e] bg-[#111111] px-[14px] py-3 text-[14px] leading-5 text-white placeholder-[#6e6e73] outline-none transition-colors focus:border-[#ff5500] focus:shadow-[0_0_0_3px_rgba(255,85,0,0.22)]"
                />
              </label>

              <label className="group flex flex-col gap-1.5">
                <span className="font-plex-mono text-[11px] font-medium leading-[14px] tracking-[0.06em] text-[#a1a1aa] group-focus-within:text-[#ff5500]">
                  PHONE NUMBER
                </span>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="h-[46px] w-full rounded-[8px] border border-[#2a2a2e] bg-[#111111] px-[14px] py-3 text-[14px] leading-5 text-white placeholder-[#6e6e73] outline-none transition-colors focus:border-[#ff5500] focus:shadow-[0_0_0_3px_rgba(255,85,0,0.22)]"
                />
              </label>
            </div>

            <label className="group flex flex-col gap-1.5">
              <span className="font-plex-mono text-[11px] font-medium leading-[14px] tracking-[0.06em] text-[#a1a1aa] group-focus-within:text-[#ff5500]">
                CURRENT WEBSITE (OPTIONAL)
              </span>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://... or leave blank if new"
                className="h-[46px] w-full rounded-[8px] border border-[#2a2a2e] bg-[#111111] px-[14px] py-3 text-[14px] leading-5 text-white placeholder-[#6e6e73] outline-none transition-colors focus:border-[#ff5500] focus:shadow-[0_0_0_3px_rgba(255,85,0,0.22)]"
              />
            </label>
          </div>

          {/* Consent Row */}
          <label className="flex cursor-pointer items-center gap-[10px] text-[12px] leading-[18px] text-[#a1a1aa]">
            <input
              type="checkbox"
              required
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="h-4 w-4 rounded-[4px] border border-[#2a2a2e] bg-[#111111] accent-[#ff5500]"
            />
            <span>
              I agree to the{" "}
              <a href="#privacy" className="text-white underline">
                Privacy Policy
              </a>{" "}
              and{" "}
              <a href="#terms" className="text-white underline">
                Terms of Use
              </a>
              .
            </span>
          </label>

          {/* Submit CTA */}
          <button
            type="submit"
            className="flex h-[44px] w-full cursor-pointer items-center justify-center rounded-full bg-[#ff5500] px-6 py-3.5 text-[13px] font-semibold tracking-[0.04em] text-white transition-colors hover:bg-[#e64d00]"
          >
            GET A 3-POINT SCOPE&nbsp;&nbsp;↗
          </button>

          {submitted && (
            <p className="font-plex-mono text-[12px] text-[#d4ff00]">
              Thanks{name ? `, ${name}` : ""}! Scope request noted for{" "}
              {selectedService}.
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
