import { Button } from "@/components/ui/button";
import { ArrowRight, Shield, Headphones, Server, Cloud, CheckCircle2 } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

const useCountUp = (end: number, duration: number = 2000, suffix: string = "") => {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const startTime = performance.now();
          const animate = (now: number) => {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.floor(eased * end));
            if (progress < 1) requestAnimationFrame(animate);
          };
          requestAnimationFrame(animate);
        }
      },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [end, duration]);

  return { ref, value: count, suffix };
};

interface HeroSectionProps {
  heading?: string;
  subtext?: string;
  ctaPrimary?: string;
  ctaSecondary?: string;
  announcement?: string;
}

const HeroSection = ({ heading, subtext, ctaPrimary, ctaSecondary, announcement }: HeroSectionProps = {}) => {
  const [activeOffer, setActiveOffer] = useState(0);

  const defaultOffers = [
    { text: "🔥 Limited Time: Get 50% OFF on first 3 months", code: "WELCOME50" },
    { text: "🚀 Start your 14-day Free Trial — No credit card required", code: null },
    { text: "⚡ Hosting starting at just ₹79/mo — Launch today!", code: null },
  ];

  const offers = announcement
    ? [{ text: announcement, code: null }]
    : defaultOffers;

  useEffect(() => {
    const timer = setInterval(() => setActiveOffer((p) => (p + 1) % offers.length), 3500);
    return () => clearInterval(timer);
  }, []);

  const stat1 = useCountUp(50, 2500, "+");
  const stat2 = useCountUp(99, 2000, ".9%");
  const stat3 = useCountUp(5, 1500, "x");
  const stat4 = useCountUp(100, 1500, "%");

  return (
    <section className="relative w-full flex flex-col items-center justify-center overflow-hidden bg-background pt-16 lg:pt-24 min-h-[85vh] md:min-h-screen">
      {/* Static gradient background — heavy animated blur blobs removed for perf */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-background via-muted/30 to-background" />
        <div className="absolute inset-0" style={{ background: "var(--gradient-glow)" }} />
      </div>

      {/* Top offer ticker */}
      <div className="relative z-10 w-full max-w-4xl mx-auto px-3 sm:px-4 mt-2 md:mt-4 mb-4 md:mb-8">
        <Link to="/contact" className="block">
          <div className="overflow-hidden rounded-xl sm:rounded-2xl md:rounded-full bg-gradient-to-r from-primary/10 via-accent/10 to-secondary/10 border border-primary/20 hover:border-primary/40 transition-all cursor-pointer backdrop-blur-sm shadow-[0_0_20px_hsl(var(--primary)/0.1)]">
            <div className="flex items-center justify-center min-h-[40px] sm:min-h-[48px] md:h-12 px-3 sm:px-5 md:px-6 py-1.5 md:py-0">
              <motion.div
                key={activeOffer}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 md:gap-3 text-[11px] sm:text-xs md:text-base font-semibold text-center leading-snug"
              >
                <span className="text-foreground">{offers[activeOffer].text}</span>
                {offers[activeOffer].code && (
                  <span className="font-mono px-2 sm:px-3 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] sm:text-xs font-bold whitespace-nowrap">
                    {offers[activeOffer].code}
                  </span>
                )}
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary flex-shrink-0" />
              </motion.div>
            </div>
          </div>
        </Link>
      </div>

      {/* Main hero content */}
      <div className="section-container w-full relative z-10 flex flex-col items-center justify-center flex-1">
        <div className="max-w-5xl w-full flex flex-col items-center text-center">
          <h1 className="mb-4 md:mb-6 font-extrabold leading-[1.3] md:leading-[1.35] text-2xl sm:text-3xl md:text-[clamp(2.5rem,4.5vw,4.5rem)] tracking-tight">
            {heading ? (
              <span>{heading}</span>
            ) : (
              <>
                <span className="whitespace-nowrap">Premium{" "}
                <span className="gradient-text">Cloud & Web Hosting</span></span>
                <br />
                <span className="text-primary text-xl sm:text-2xl md:text-3xl lg:text-4xl font-semibold mt-1 md:mt-2 block">Built for Speed & Scale</span>
              </>
            )}
          </h1>

          <p className="text-sm sm:text-base md:text-xl lg:text-2xl text-muted-foreground mb-4 md:mb-5 max-w-3xl mx-auto leading-relaxed px-2">
            {subtext || "Managed VPS, dedicated servers, shared hosting & enterprise infrastructure — powered by NVMe SSD, LiteSpeed, and 24/7 expert support."}
          </p>

          {/* Star rating trust line — inspired by Hostinger/SiteGround */}
          <div className="flex items-center gap-2 mb-5 md:mb-7">
            <div className="flex items-center gap-0.5">
              {[1,2,3,4,5].map((i) => (
                <svg key={i} className={`w-4 h-4 md:w-5 md:h-5 ${i <= 4 ? "fill-yellow-400 text-yellow-400" : "fill-yellow-400/50 text-yellow-400/50"}`} viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                </svg>
              ))}
            </div>
            <span className="text-sm font-bold text-foreground">4.8/5</span>
            <span className="text-xs md:text-sm text-muted-foreground">· Trusted by 1,200+ businesses across India</span>
          </div>

          {/* Feature pills - hidden on mobile */}
          <div className="hidden sm:flex flex-wrap items-center justify-center gap-3 mb-10">
            {[
              "NVMe SSD Storage",
              "Free SSL & CDN",
              "cPanel Included",
              "Free Migration",
            ].map((feature) => (
              <div key={feature} className="flex items-center gap-1.5 text-sm font-medium text-foreground/80 bg-muted/50 px-3 py-1.5 rounded-full border border-border/50">
                <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                {feature}
              </div>
            ))}
          </div>

          {/* CTA buttons */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center w-full mb-6 md:mb-10 px-2">
            <Link to="/free-trial">
              <Button
                size="lg"
                className="btn-gradient glow-effect text-base md:text-xl px-8 md:px-12 h-12 md:h-16 rounded-xl md:rounded-2xl group font-bold shadow-lg hover:shadow-xl transition-all w-full sm:w-auto"
                style={{ boxShadow: "var(--shadow-medium)" }}
              >
                {ctaPrimary || "Start Free Trial"}
                <ArrowRight className="ml-2 w-5 h-5 md:w-6 md:h-6 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Link to="/pricing">
              <Button
                size="lg"
                variant="outline"
                className="text-base md:text-xl px-8 md:px-12 h-12 md:h-16 rounded-xl md:rounded-2xl border-2 border-foreground/20 hover:border-primary hover:bg-primary/10 transition-all font-semibold w-full sm:w-auto"
              >
                {ctaSecondary || "View Plans — From ₹79/mo"}
              </Button>
            </Link>
          </div>

          {/* Trust badges - compact on mobile, only show 3 */}
          <div className="flex flex-wrap items-center justify-center gap-3 md:gap-6 text-xs md:text-base text-muted-foreground mb-6 md:mb-10">
            <div className="flex items-center gap-1.5 md:gap-2">
              <Shield className="w-4 h-4 md:w-5 md:h-5 text-primary" />
              <span className="font-medium">99.99% Uptime</span>
            </div>
            <div className="flex items-center gap-1.5 md:gap-2">
              <Headphones className="w-4 h-4 md:w-5 md:h-5 text-primary" />
              <span className="font-medium">24/7 Support</span>
            </div>
            <div className="flex items-center gap-1.5 md:gap-2">
              <Cloud className="w-4 h-4 md:w-5 md:h-5 text-primary" />
              <span className="font-medium">14-Day Free Trial</span>
            </div>
            <div className="hidden sm:flex items-center gap-2">
              <Server className="w-5 h-5 text-primary" />
              <span className="font-medium">Free Migration</span>
            </div>
            <div className="hidden sm:flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-primary" />
              <span className="font-medium">30-Day Money-Back</span>
            </div>
          </div>
        </div>

        {/* Animated stats counter */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.7 }}
          className="w-full max-w-4xl grid grid-cols-4 gap-2 sm:gap-4 md:gap-6 mb-6 md:mb-8 px-1 sm:px-0"
        >
          {[
            { ...stat1, label: "Data Centers", fullLabel: "Global Data Centers", icon: "🌍" },
            { ...stat2, label: "Satisfaction", fullLabel: "Client Satisfaction", icon: "⭐" },
            { ...stat3, label: "Faster Speed", fullLabel: "Faster Load Speeds", icon: "⚡" },
            { ...stat4, label: "Free SSL", fullLabel: "Free SSL & Security", icon: "🔒" },
          ].map((stat, i) => (
            <div
              key={i}
              ref={stat.ref}
              className="relative group bg-card/80 border border-border/50 rounded-lg sm:rounded-2xl p-2 sm:p-5 md:p-6 text-center hover:border-primary/30 transition-all hover:shadow-lg"
            >
              <div className="text-sm sm:text-2xl mb-0.5 sm:mb-2">{stat.icon}</div>
              <div className="text-base sm:text-3xl md:text-4xl font-black gradient-text tabular-nums leading-tight">
                {stat.value}{stat.suffix}
              </div>
              <div className="text-[8px] sm:text-sm text-muted-foreground font-medium mt-0.5 sm:mt-1 leading-tight">
                <span className="sm:hidden">{stat.label}</span>
                <span className="hidden sm:inline">{stat.fullLabel}</span>
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;