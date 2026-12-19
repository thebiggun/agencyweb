import Link from "next/link";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 h-16 w-full border-b border-white/5 bg-[#0b0b0b]/85 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-6 sm:px-10 lg:px-16">
        <Link
          href="/"
          className="font-sans text-[24px] font-bold tracking-[-0.03em] text-white"
        >
          WebCook<span className="text-[#ff5500]">.</span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-5 md:flex"
        >
          <a
            href="#work"
            className="px-3 py-2 text-[14px] font-medium text-[#a1a1aa] transition-colors hover:text-white"
          >
            Work
          </a>
          <a
            href="#strategy"
            className="px-3 py-2 text-[14px] font-medium text-[#a1a1aa] transition-colors hover:text-white"
          >
            Strategy
          </a>
          <a
            href="#services"
            className="px-3 py-2 text-[14px] font-medium text-[#a1a1aa] transition-colors hover:text-white"
          >
            Services
          </a>
        </nav>

        <a
          href="#contact"
          className="inline-flex items-center rounded-full bg-[#ff5500] px-6 py-3.5 text-[13px] font-semibold tracking-[0.04em] text-white transition-colors hover:bg-[#e64d00]"
        >
          LET&apos;S TALK&nbsp;&nbsp;↗
        </a>
      </div>
    </header>
  );
}
