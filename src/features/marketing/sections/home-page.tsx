import { AudienceSection } from "./audience-section";
import { CustomCursor } from "../effects/custom-cursor";
import { FaqSection } from "./faq-section";
import { FeaturesSection } from "./features-section";
import { FinalCtaSection } from "./conversion/final-cta-section";
import { FooterSection } from "./layout/footer-section";
import { HeroSection } from "./conversion/hero-section";
import { HowSection } from "./how-section";
import { IntroSplash } from "../effects/intro-splash";
import { MascotGuide } from "../mocks/mascot-guide";
import { MotionRoot } from "../effects/motion-root";
import { NavbarSection } from "./layout/navbar-section";
import { RoadmapSection } from "./roadmap-section";
import { WhySection } from "./why-section";
import "../styles/marketing.css";

export function HomePage() {
  return (
    <MotionRoot>
      <a href="#noi-dung-chinh" className="lp-skip-link">
        Bỏ qua tới nội dung chính
      </a>
      <NavbarSection />
      <main id="noi-dung-chinh">
        <HeroSection />
        <WhySection />
        <AudienceSection />
        <HowSection />
        <FeaturesSection />
        <RoadmapSection />
        <FaqSection />
        <FinalCtaSection />
      </main>
      <FooterSection />
      <MascotGuide />
      <CustomCursor />
      <IntroSplash />
    </MotionRoot>
  );
}
