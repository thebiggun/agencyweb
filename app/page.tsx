import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";
import HeroShowcaseStage from "@/components/HeroShowcaseStage";
import Navbar from "@/components/Navbar";
import ServicesSection from "@/components/ServicesSection";
import SmoothScroll from "@/components/SmoothScroll";
import TimelineSection from "@/components/TimelineSection";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0b0b0b] text-white">
      <SmoothScroll />
      <Navbar />
      <main>
        <HeroShowcaseStage />
        <TimelineSection />
        <ServicesSection />
        <ContactSection />
      </main>
      <Footer />
    </div>
  );
}
