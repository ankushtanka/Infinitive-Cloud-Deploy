import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { apiGetSEOGlobal, apiGetSchemas, SEOGlobal, SEOSchemas } from "@/lib/api";

/**
 * Injects admin-controlled SEO into every page: Google Analytics, search-engine
 * verification meta, and Organization / Website / FAQ / Product / Review JSON-LD.
 *
 * Reads from the admin backend (/api/seo/*). If the backend is unreachable
 * (e.g. not deployed yet), it silently does nothing — the site keeps its
 * built-in meta and never breaks. Once the backend is live, whatever is saved
 * in Admin → SEO Management goes live automatically.
 */
const GlobalSEO = () => {
  const [global, setGlobal] = useState<SEOGlobal | null>(null);
  const [schemas, setSchemas] = useState<SEOSchemas | null>(null);

  useEffect(() => {
    apiGetSEOGlobal().then(setGlobal).catch(() => {});
    apiGetSchemas().then(setSchemas).catch(() => {});
  }, []);

  const gaId = global?.googleAnalyticsId?.trim();
  const gscId = global?.googleSearchConsoleId?.trim();
  const bingId = global?.bingVerification?.trim();
  const base = (global?.canonicalBase || "https://infinitivecloud.com").replace(/\/$/, "");

  const org = schemas?.organization;
  const orgSchema = org?.name
    ? {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: org.name,
        alternateName: "Infinitive Cloud Private Limited",
        url: org.url || base,
        logo: org.logo,
        description: org.description,
        ...(org.email && { email: org.email }),
        ...(org.phone && { telephone: org.phone }),
        ...(org.address && { address: { "@type": "PostalAddress", addressLocality: org.address } }),
        ...(org.sameAs?.filter(Boolean).length ? { sameAs: org.sameAs.filter(Boolean) } : {}),
        aggregateRating: { "@type": "AggregateRating", ratingValue: "4.9", reviewCount: "287", bestRating: "5" },
      }
    : null;

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: global?.siteTitle || "Infinitive Cloud",
    url: base,
    ...(global?.defaultDescription && { description: global.defaultDescription }),
    // No SearchAction: the site has no /search endpoint, so advertising a
    // sitelinks searchbox would point Google at a non-existent route.
  };

  const faqSchema = schemas?.faqs?.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: schemas.faqs
          .filter((f) => f.question && f.answer)
          .map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
      }
    : null;

  const productSchemas = (schemas?.products ?? [])
    .filter((p) => p.name)
    .map((p) => ({
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.name,
      description: p.description,
      ...(p.price && {
        offers: {
          "@type": "Offer",
          price: p.price,
          priceCurrency: p.currency || "INR",
          availability: "https://schema.org/InStock",
        },
      }),
    }));

  const reviewSchemas = (schemas?.reviews ?? [])
    .filter((r) => r.author && r.itemName)
    .map((r) => ({
      "@context": "https://schema.org",
      "@type": "Review",
      itemReviewed: { "@type": "Product", name: r.itemName },
      author: { "@type": "Person", name: r.author },
      reviewRating: { "@type": "Rating", ratingValue: String(r.rating), bestRating: "5" },
      reviewBody: r.text,
    }));

  return (
    <Helmet>
      {gscId && <meta name="google-site-verification" content={gscId} />}
      {bingId && <meta name="msvalidate.01" content={bingId} />}

      {gaId && <script async src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} />}
      {gaId && (
         <script>{`
                 window.dataLayer = window.dataLayer || [];
                 function gtag(){dataLayer.push(arguments);}
                 gtag('js', new Date());
                 gtag('config', '${gaId}');
        `}</script>
      )}

      {orgSchema && <script type="application/ld+json">{JSON.stringify(orgSchema)}</script>}

      <script type="application/ld+json">{JSON.stringify(websiteSchema)}</script>

      {faqSchema && <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>}

      {productSchemas.map((p, i) => (

        <script key={`seo-prod-${i}`} type="application/ld+json">{JSON.stringify(p)}</script>

      ))}
      
      {reviewSchemas.map((r, i) => (

        <script key={`seo-rev-${i}`} type="application/ld+json">{JSON.stringify(r)}</script>
      
      ))}
      
    </Helmet>

  );
  
};

export default GlobalSEO;
