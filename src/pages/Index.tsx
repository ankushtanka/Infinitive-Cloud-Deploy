import { lazy, Suspense } from "react";
import { Helmet } from "react-helmet";
import Navigation from "@/components/Navigation";
import HeroSection from "@/components/HeroSection";
import TechLogosSection from "@/components/TechLogosSection";
import DomainSearchSection from "@/components/DomainSearchSection";
import { StructuredData, createBreadcrumbSchema, createFAQSchema } from "@/components/StructuredData";
import { usePageContent } from "@/hooks/use-page-content";

// Below-the-fold sections are lazy-loaded so their JS (and framer-motion
// animations) don't run on the initial render — this lowers TBT / main-thread work.
import ActiveOffersSection from "@/components/ActiveOffersSection";

const HomePricingSection = lazy(() => import("@/components/HomePricingSection"));
const PremiumInfographicSection = lazy(() => import("@/components/PremiumInfographicSection"));
const HowItWorksSection = lazy(() => import("@/components/HowItWorksSection"));
const ComparisonSection = lazy(() => import("@/components/ComparisonSection"));
const TestimonialsSection = lazy(() => import("@/components/TestimonialsSection"));
const FreeTrialSection = lazy(() => import("@/components/FreeTrialSection"));
const SEOContentSection = lazy(() => import("@/components/SEOContentSection"));
const FAQSection = lazy(() => import("@/components/FAQSection"));
const Footer = lazy(() => import("@/components/Footer"));

const Index = () => {



  
  const { c } = usePageContent("home");

  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", url: "https://infinitivecloud.com/" } 
  ]);

  const faqSchema = createFAQSchema([
    { question: "Which is the best web hosting provider in India?", answer: "Infinitive Cloud provides fast, secure and scalable hosting solutions with NVMe storage and expert support." },
    { question: "Does Infinitive Cloud provide cloud hosting?", answer: "Yes, Infinitive Cloud offers flexible and scalable cloud hosting solutions for businesses and websites." },
    { question: "Is SSL included with hosting plans?", answer: "SSL certificates are available to secure websites and improve trust and SEO performance." },
    { question: "What makes Infinitive Cloud one of the Best Web Hosting India providers?", answer: "Fast servers, strong security, expert support and scalable hosting solutions." },
    { question: "Is Cloud Hosting India suitable for growing businesses?", answer: "Yes, Cloud hosting offers scalability and high availability to businesses." },
    { question: "Why NVMe Hosting Should I Choose?", answer: "faster loading speeds and better website performance with Navme Hosting" },
    { question: "Do you provide WooCommerce hosting in India?", answer: "Yes, optimised WooCommerce hosting solutions are available for eCommerce stores." },
    { question: "What is included in the Server Management Service Jaipur?", answer: "Server monitoring, updates, maintenance, optimisation and security management services." },
  ]);

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: "Best Web Hosting India – Fast, Secure & Reliable Hosting Solutions",
    description:
      "Discover the best web hosting solutions in India with Infinitive Cloud. Fast NVMe hosting, cloud hosting, VPS servers, SSL security and expert support.",
    author: {
      "@type": "Organization",
      name: "Infinitive Cloud",
    },
    publisher: {
      "@type": "Organization",
      name: "Infinitive Cloud",
      logo: {
        "@type": "ImageObject",
        url: "https://infinitivecloud.com/logo.png",
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": "https://infinitivecloud.com/",
    },
    datePublished: "2026-06-17",
    dateModified: "2026-06-17",
  };

  return (
    <div className="min-h-screen">
      <Helmet>
        <title>{c("meta_title", "Best Web Hosting India | Fast & Secure Hosting | Infinitive Cloud")}</title>
        <meta name="description" content={c("meta_description", "Get fast, secure, and reliable web hosting in India with Infinitive Cloud. NVMe hosting, free SSL, 99.99% uptime, cloud & VPS solutions.")} />
        <meta name="keywords" content="Best Web Hosting India, Cloud Hosting India, NVMe Hosting, Fast Web Hosting India, Secure Web Hosting, VPS Hosting India, WordPress Hosting India, WooCommerce Hosting India, SSL Certificate India, Dedicated Server India, Reliable Hosting Provider" />
        <link rel="canonical" href="https://infinitivecloud.com/" />
        <meta property="og:title" content={c("og_title", "Best Web Hosting India | Fast & Secure Hosting | Infinitive Cloud")} />
        <meta property="og:description" content={c("og_description", "Discover fast, secure and reliable web hosting solutions in India with Infinitive Cloud. NVMe Hosting, Cloud Hosting, VPS & SSL included.")} />
        <meta property="og:url" content="https://infinitivecloud.com/" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Infinitive Cloud" />
        <meta property="og:image" content="https://infinitivecloud.com/og-image.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Best Web Hosting India | Fast & Secure Hosting" />
        <meta name="twitter:description" content="Fast, secure and reliable hosting solutions with NVMe storage, SSL security and 99.99% uptime." />
        <meta name="twitter:image" content="https://infinitivecloud.com/og-image.png" />
      </Helmet>

      <StructuredData data={breadcrumbSchema} />
      <StructuredData data={faqSchema} />
      <StructuredData data={articleSchema} />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:shadow-lg"
      >
        Skip to main content
      </a>
      <Navigation />
      <main id="main-content">
        <HeroSection
          heading={c("hero_heading")}
          subtext={c("hero_subtext")}
          ctaPrimary={c("hero_cta_primary")}
          ctaSecondary={c("hero_cta_secondary")}
          announcement={c("announcement_enabled") === "true" ? c("announcement_text") : undefined}
        />
        <TechLogosSection />
        <DomainSearchSection
          title={c("domain_title")}
          subtitle={c("domain_subtitle")}
        />
        <ActiveOffersSection />
        <Suspense fallback={<div className="min-h-screen" aria-hidden />}>
          <HomePricingSection />
          <PremiumInfographicSection />
          <HowItWorksSection />
          <ComparisonSection />
          <TestimonialsSection
            title={c("testimonials_title")}
            subtitle={c("testimonials_subtitle")}
          />
          <FreeTrialSection />
          <SEOContentSection />
          <FAQSection
            title={c("faq_title")}
            subtitle={c("faq_subtitle")}
          />
        </Suspense>
      </main>
      <Suspense fallback={<div className="min-h-[300px]" aria-hidden />}>
        <Footer />
      </Suspense>
    </div>
  );
};

export default Index;
