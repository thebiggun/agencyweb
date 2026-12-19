import Link from "next/link";

const SOCIAL_AND_LEGAL_LINKS = [
  { label: "LinkedIn", href: "https://linkedin.com", external: true },
  { label: "GitHub", href: "https://github.com", external: true },
  { label: "Instagram", href: "https://instagram.com", external: true },
  { label: "Privacy Policy", href: "#privacy", external: false },
  { label: "Terms", href: "#terms", external: false },
];

export default function Footer() {
  return (
    <footer className="w-full border-t border-[#2a2a2e] bg-black">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-12 px-6 pb-9 pt-14 sm:px-10 lg:px-[72px]">
        {/* Footer Columns */}
        <div className="flex flex-col items-start justify-between gap-12 sm:flex-row">
          {/* Col 1 — Entity & CTA */}
          <div className="flex max-w-[380px] flex-col gap-4">
            <Link
              href="/"
              className="font-sans text-[24px] font-bold tracking-[-0.03em] text-white"
            >
              WebCook<span className="text-[#ff5500]">.</span>
            </Link>

            <p className="max-w-[300px] text-[14px] leading-[21px] text-[#a1a1aa]">
              High-speed websites &amp; web apps engineered for conversion.
            </p>

            <div className="flex flex-col font-plex-mono text-[12px] font-medium leading-5 tracking-[0.4px] text-[#a1a1aa]">
              <p>Delhi, India · Remote Worldwide</p>
              <a
                href="mailto:yatish.agarwal2020@gmail.com"
                className="w-fit transition-colors hover:text-white"
              >
                yatish.agarwal2020@gmail.com
              </a>
              <a
                href="tel:+918287069892"
                className="w-fit transition-colors hover:text-white"
              >
                +91 8287069892
              </a>
            </div>

            <a
              href="#contact"
              className="inline-flex w-fit items-center rounded-full bg-[#ff5500] px-5 py-[11px] text-[13px] font-semibold tracking-[0.04em] text-white transition-colors hover:bg-[#e64d00]"
            >
              GET A 3-POINT SCOPE&nbsp;&nbsp;↗
            </a>
          </div>

          {/* Col 4 — Social & Legal */}
          <div className="flex flex-col gap-[14px]">
            <h2 className="font-display text-[16px] leading-5 tracking-[0.04em] uppercase text-white">
              SOCIAL &amp; LEGAL
            </h2>
            <ul className="flex flex-col gap-[10px]">
              {SOCIAL_AND_LEGAL_LINKS.map((item) => (
                <li key={item.label}>
                  {item.external ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[14px] leading-5 text-[#a1a1aa] transition-colors hover:text-white"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <a
                      href={item.href}
                      className="text-[14px] leading-5 text-[#a1a1aa] transition-colors hover:text-white"
                    >
                      {item.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-[#2a2a2e] pt-6">
          <div className="flex flex-col items-start justify-between gap-3 font-plex-mono text-[12px] font-medium leading-[18px] tracking-[0.4px] text-[#a1a1aa] sm:flex-row sm:items-center">
            <p>© 2026 WebCook.</p>
            <p>Built for speed, SEO &amp; GEO</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
