"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ServiceItem } from "./ServicesRibbonStage";

const SERVICES: ServiceItem[] = [
  {
    number: "01",
    title: "Web Design & UI/UX",
    description:
      "Beautiful, intuitive interfaces designed to turn visitors into customers.",
    image: "/images/services/web-design.jpg",
  },
  {
    number: "02",
    title: "Web Development",
    description:
      "Fast, responsive, custom-built websites engineered for performance and scalability.",
    image: "/images/services/web-development.jpg",
  },
  {
    number: "03",
    title: "E-commerce Solutions",
    description:
      "Conversion-focused online stores with seamless shopping and checkout experiences.",
    image: "/images/services/ecommerce-solutions.jpg",
  },
  {
    number: "04",
    title: "SEO & Growth",
    description:
      "Improve search visibility, attract qualified traffic, and grow your online presence.",
    image: "/images/services/seo-growth.jpg",
  },
  {
    number: "05",
    title: "Web Applications",
    description:
      "Powerful custom platforms, dashboards, and business tools built around your workflow.",
    image: "/images/services/web-applications.jpg",
  },
  {
    number: "06",
    title: "Maintenance & Optimization",
    description:
      "Ongoing updates, security, performance improvements, and technical support.",
    image: "/images/services/maintenance-optimization.jpg",
  },
];

const ServicesRibbonStage = dynamic(() => import("./ServicesRibbonStage"), {
  ssr: false,
  loading: () => null,
});

function StaticServicesSection() {
  return (
    <section
      id="services"
      className="relative w-full overflow-hidden bg-[#0b0b0b]"
    >
      <div className="relative mx-auto max-w-[1440px] px-6 py-16 sm:px-10 lg:px-[72px] lg:py-[96px]">
        <div className="relative z-10">
          <div className="mb-[13px] h-[5px] w-[96px] bg-[#ff5500]" />
          <h2 className="font-display text-[48px] leading-[1.05] tracking-[-0.01em] uppercase text-white sm:text-[60px] lg:text-[72px] lg:leading-[76px]">
            OUR SERVICES
          </h2>
        </div>

        <div className="relative z-10 mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:mt-12 lg:grid-cols-3">
          {SERVICES.map((service) => (
            <article
              key={service.number}
              className="flex flex-col gap-[14px] rounded-[10px] border border-[#2a2a2e] p-5 pb-6 shadow-[0_16px_30px_rgba(0,0,0,0.45)]"
              style={{
                background:
                  "linear-gradient(180deg, rgba(255,255,255,0.05) 0%, rgba(255,85,0,0.02) 50%, rgba(0,0,0,0.25) 100%), rgba(20,20,24,0.92)",
              }}
            >
              <div className="h-[220px] w-full overflow-hidden rounded-[6px] border border-[#2a2a2e] bg-[#161618]">
                <Image
                  src={service.image}
                  alt={service.title}
                  width={1344}
                  height={756}
                  sizes="(max-width: 767px) calc(100vw - 48px), (max-width: 1023px) calc(50vw - 52px), 416px"
                  quality={75}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[18px] font-semibold leading-6 tracking-[-0.01em] text-white">
                  {service.title}
                </h3>
                <span className="font-plex-mono text-[13px] font-medium leading-[18px] tracking-[0.04em] text-[#a1a1aa]">
                  {service.number}
                </span>
              </div>

              <p className="text-[14px] leading-[21px] text-[#a1a1aa]">
                {service.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function ServicesSection() {
  const gateRef = useRef<HTMLDivElement>(null);
  const [shouldMountStage, setShouldMountStage] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const handleWebGLUnavailable = useCallback(() => {
    setWebglUnavailable(true);
  }, []);

  useEffect(() => {
    const el = gateRef.current;
    if (!el || webglUnavailable) return;

    if (typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setShouldMountStage(true));
      return () => cancelAnimationFrame(id);
    }

    // Mount WebGL stage & fetch 6 service images only when near #services;
    // unmount when scrolled far away to free WebGL context & VRAM.
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShouldMountStage(entry.isIntersecting);
      },
      { rootMargin: "700px 0px" },
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, [webglUnavailable]);

  if (webglUnavailable) {
    return <StaticServicesSection />;
  }

  return (
    <div
      id="services"
      ref={gateRef}
      className="relative h-[440dvh] min-h-[3000px] w-full bg-[#0b0b0b]"
    >
      {/* Keep semantic content present even before the WebGL stage mounts */}
      {!shouldMountStage && (
        <ul className="sr-only">
          {SERVICES.map((service) => (
            <li key={service.number}>
              <h3>
                {service.number} {service.title}
              </h3>
              <p>{service.description}</p>
            </li>
          ))}
        </ul>
      )}
      {shouldMountStage && (
        <ServicesRibbonStage
          services={SERVICES}
          onWebGLUnavailable={handleWebGLUnavailable}
        />
      )}
    </div>
  );
}
