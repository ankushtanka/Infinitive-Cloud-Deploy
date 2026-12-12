import { useState, useEffect, useRef, useMemo } from "react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Globe, Shield, Zap, Search, Lock, RefreshCw, Headphones, ArrowRight, Star, Tag, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet";
import { useDomainSearch } from "@/hooks/use-domain-search";
import DomainResultsGrid from "@/components/DomainResultsGrid";
import { useDomainPricing } from "@/hooks/use-domain-pricing";
import { bulkDomainSearch, checkSingleDomain } from "@/lib/whmcs";
import { usePageContent } from "@/hooks/use-page-content";
import { whmcsDomainUrl, WHMCS_DOMAIN_TRANSFER_URL } from "@/config/whmcs-links";

const staticExtensions = [
  { ext: ".com", type: "Commercial", price: 799, original: "₹1,199", desc: "The world's #1 domain extension", popular: true },
  { ext: ".in", type: "India", price: 449, original: "₹699", desc: "Perfect for Indian businesses", popular: true },
  { ext: ".co.in", type: "Company India", price: 299, original: "₹499", desc: "Indian company identity", popular: false },
  { ext: ".net", type: "Network", price: 899, original: "₹1,299", desc: "Great for tech & networking", popular: false },
  { ext: ".org", type: "Organization", price: 749, original: "₹1,099", desc: "Ideal for non-profits & communities", popular: false },
  { ext: ".online", type: "Online Business", price: 199, original: "₹599", desc: "Modern & affordable", popular: true },
  { ext: ".site", type: "Website", price: 199, original: "₹499", desc: "Simple & recognizable", popular: false },
  { ext: ".xyz", type: "Universal", price: 99, original: "₹299", desc: "The next generation domain", popular: true },
  { ext: ".store", type: "E-Commerce", price: 299, original: "₹699", desc: "Built for online stores", popular: false },
  { ext: ".tech", type: "Technology", price: 399, original: "₹799", desc: "For tech companies & startups", popular: false },
  { ext: ".io", type: "Tech / SaaS", price: 2499, original: "₹3,499", desc: "Startup & developer favourite", popular: true },
  { ext: ".dev", type: "Developer", price: 999, original: "₹1,499", desc: "For developers & portfolios", popular: false },
];

const EXTENSION_TLDS = staticExtensions.map((e) => e.ext);

const bulkPricing = [
  { years: "1 Year", discount: "0%", note: "Standard pricing" },
  { years: "2 Years", discount: "10% OFF", note: "Save more with 2-year plans" },
  { years: "3 Years", discount: "15% OFF", note: "Best value for long-term" },
  { years: "5 Years", discount: "20% OFF", note: "Maximum savings" },
];

const features = [
  { icon: Zap, title: "Instant Activation", description: "Your domain goes live immediately after registration. No waiting, no delays — start building right away." },
  { icon: Lock, title: "Free WHOIS Privacy", description: "Your personal details stay hidden. We include complimentary WHOIS privacy protection on every domain." },
  { icon: Shield, title: "Domain Lock Protection", description: "Prevent unauthorized domain transfers with registrar lock security enabled by default on all domains." },
  { icon: RefreshCw, title: "Easy Auto-Renewal", description: "Never accidentally lose your domain. Get renewal reminders and enable one-click auto-renewal." },
  { icon: Globe, title: "Full DNS Management", description: "Complete DNS control panel to manage A, AAAA, CNAME, MX, TXT, SRV, and NS records with ease." },
  { icon: Headphones, title: "Domain Expert Support", description: "Our team handles domain transfers, DNS configuration, email routing, and any domain-related queries 24/7." },
];

const transferSteps = [
  { step: "01", title: "Unlock Domain", description: "Unlock your domain at your current registrar and get the EPP/authorization code." },
  { step: "02", title: "Initiate Transfer", description: "Submit a transfer request with us and provide the authorization code." },
  { step: "03", title: "Approve Transfer", description: "Approve the transfer via the confirmation email sent by your registrar." },
  { step: "04", title: "Transfer Complete", description: "Your domain is now with Infinitive Cloud with a free 1-year extension added." },
];

const placeholderWords = [
  "mybusiness.com",
  "mystore.in",
  "myportfolio.net",
  "mycompany.co.in",
  "mywebsite.online",
  "mybrand.org",
  "myagency.site",
  "mystartup.xyz"
];

const DomainRegistration = () => {
  const { c } = usePageContent("domains");
  const [searchParams] = useSearchParams();
  const [domain, setDomain] = useState("");
  const [inputFocused, setInputFocused] = useState(false);
  const [animatedPlaceholder, setAnimatedPlaceholder] = useState("");
  const wordIndexRef = useRef(0);
  const charIndexRef = useRef(0);
  const isDeletingRef = useRef(false);
  const { loading, results, suggestions, searched, search, reset } = useDomainSearch();
  const hasAutoSearched = useRef(false);
  const { prices: livePrices, loading: pricesLoading } = useDomainPricing(EXTENSION_TLDS);

  const popularExtensions = useMemo(() =>
    staticExtensions.map((e) => {
      const whmcsPrice = livePrices[e.ext]?.register ?? null;
      const displayPrice = whmcsPrice ?? e.price;
      const staticOriginalNum = parseInt(e.original.replace(/[₹,]/g, ""), 10);
      // Only show strikethrough when actual price is genuinely lower than the "original"
      const showOriginal = displayPrice < staticOriginalNum;
      return {
        ...e,
        price: `₹${displayPrice.toLocaleString("en-IN")}`,
        original: showOriginal ? e.original : null,
      };
    }),
    [livePrices]
  );

  // Inline TLD search state
  const [activeTld, setActiveTld] = useState<string | null>(null);
  const [tldInput, setTldInput] = useState("");
  const [tldStatus, setTldStatus] = useState<"idle" | "checking" | "available" | "taken" | "unknown">("idle");
  const tldInputRef = useRef<HTMLInputElement>(null);

  const openTldSearch = (ext: string) => {
    const opening = activeTld !== ext;
    setActiveTld(opening ? ext : null);
    if (!opening) return;
    const baseName = domain.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
    setTldInput(baseName);
    setTldStatus("idle");
    setTimeout(() => tldInputRef.current?.focus(), 120);
  };

  const checkTldDomain = async (ext: string) => {
    const baseName = tldInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (!baseName) return;
    setTldStatus("checking");
    try {
      const res = await bulkDomainSearch(baseName);
      const match = res.domains?.find(d => d.domain === `${baseName}${ext}`);
      if (match !== undefined) {
        setTldStatus(match.available ? "available" : "taken");
      } else {
        // TLD not in bulk_search (e.g. co.in) — check individually
        const single = await checkSingleDomain(`${baseName}${ext}`);
        if (single?.result === "success" && single.available === true) {
          setTldStatus("available");
        } else if (single?.result === "success" && single.available === false) {
          setTldStatus("taken");
        } else {
          // WHOIS check inconclusive (server blocked etc.) — don't show false "taken"
          setTldStatus("unknown");
        }
      }
    } catch { setTldStatus("idle"); }
  };

  // Auto-search if ?search= param is present
  useEffect(() => {
    const query = searchParams.get("search");
    if (query && !hasAutoSearched.current) {
      hasAutoSearched.current = true;
      setDomain(query);
      search(query);
    }
  }, [searchParams]);

  useEffect(() => {
    if (domain || inputFocused) return;
    let timeout: ReturnType<typeof setTimeout>;
    const tick = () => {
      const word = placeholderWords[wordIndexRef.current];
      if (!isDeletingRef.current) {
        charIndexRef.current++;
        setAnimatedPlaceholder(word.slice(0, charIndexRef.current));
        if (charIndexRef.current === word.length) {
          isDeletingRef.current = true;
          timeout = setTimeout(tick, 1800);
        } else {
          timeout = setTimeout(tick, 110);
        }
      } else {
        charIndexRef.current--;
        setAnimatedPlaceholder(word.slice(0, charIndexRef.current));
        if (charIndexRef.current === 0) {
          isDeletingRef.current = false;
          wordIndexRef.current = (wordIndexRef.current + 1) % placeholderWords.length;
          timeout = setTimeout(tick, 350);
        } else {
          timeout = setTimeout(tick, 55);
        }
      }
    };
    timeout = setTimeout(tick, 100);
    return () => clearTimeout(timeout);
  }, [domain, inputFocused]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    search(domain);
  };

  return (
    <>
      <Helmet>
        <title>{c("meta_title", "Domain Registration India | .com & .in from ₹99/yr")}</title>
        <meta name="description" content={c("meta_description", "Register domain names in India from ₹99/year. 500+ extensions with free WHOIS privacy, instant activation and full DNS management included.")} />
        <meta name="keywords" content="domain registration India, buy domain, .com domain, .in domain, cheap domain India" />
        <link rel="canonical" href="https://infinitivecloud.com/solutions/domains" />
        <meta property="og:title" content={c("og_title", "Domain Registration India | .com .in from ₹99/yr")} />
        <meta property="og:description" content={c("og_description", "Register domains from ₹99/yr. 500+ extensions, free WHOIS privacy, instant activation.")} />
        <meta property="og:url" content="https://infinitivecloud.com/solutions/domains" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="https://infinitivecloud.com/og-image.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Domain Registration India | .com .in from ₹99/yr" />
        <meta name="twitter:description" content="Register domains from ₹99/yr. 500+ extensions, free WHOIS privacy, instant activation." />
        <meta name="twitter:image" content="https://infinitivecloud.com/og-image.png" />
      </Helmet>
      <div className="min-h-screen">
        <Navigation />
        <main className="pt-24 pb-20">
          {/* Hero + Search */}
          <section className="section-container mb-16">
            <div className="max-w-4xl mx-auto text-center animate-fade-in">
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary font-semibold text-sm px-4 py-1.5 rounded-full mb-4">
                <Tag className="w-4 h-4" />
                Starting at just ₹99/yr
              </div>
              <h1 className="mb-6">
                  {c("hero_heading") || <>Register Your <span className="gradient-text">Dream Domain</span> Starting at ₹99/yr</>}
                </h1>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed mb-8">
                  {c("hero_subtext", "Secure your brand online with instant domain registration. Choose from 500+ extensions with free WHOIS privacy, DNS management, and expert support.")}
                </p>

              {/* Search Bar */}
              <form onSubmit={handleSearch} className="flex gap-2 max-w-2xl mx-auto mb-4">
                <div className="relative flex-1">
                  <div className={`absolute -inset-[2px] rounded-2xl bg-gradient-to-r from-primary/80 via-accent/60 to-primary/80 bg-[length:200%_100%] transition-all duration-1000 ease-in-out ${inputFocused ? 'opacity-90 animate-[gradient-shift_6s_ease-in-out_infinite]' : 'opacity-15'}`} />
                  <div className={`absolute -inset-[2px] rounded-2xl bg-gradient-to-r from-primary/60 via-accent/40 to-primary/60 bg-[length:200%_100%] transition-all duration-1000 ease-in-out ${inputFocused ? 'opacity-50 animate-[gradient-shift_6s_ease-in-out_infinite] blur-[6px]' : 'opacity-0'}`} />
                  <div className={`absolute -inset-[2px] rounded-2xl bg-gradient-to-r from-primary/40 via-accent/25 to-primary/40 bg-[length:200%_100%] transition-all duration-1000 ease-in-out ${inputFocused ? 'opacity-35 animate-[gradient-shift_6s_ease-in-out_infinite] blur-[16px]' : 'opacity-0'}`} />
                  <div className="relative">
                    <Search className={`absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 transition-all duration-500 ${inputFocused ? 'text-primary scale-110' : 'text-muted-foreground scale-100'}`} />
                    <Input
                      id="domain-search-input"
                      type="text"
                      placeholder={domain ? "" : (!inputFocused ? `${animatedPlaceholder}|` : "")}
                      value={domain}
                      onFocus={() => setInputFocused(true)}
                      onBlur={() => setInputFocused(false)}
                      onChange={(e) => { setDomain(e.target.value); reset(); }}
                      className="pl-12 h-14 text-base md:text-lg rounded-2xl border-0 bg-background focus-visible:ring-0 transition-all duration-500"
                    />
                  </div>
                </div>
                <Button type="submit" disabled={loading} className="btn-gradient h-14 px-8 rounded-xl font-bold text-base">
                  {loading ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Search className="w-5 h-5 mr-2" />}
                  {loading ? "Searching..." : "Search"}
                </Button>

              </form>
              <p className="text-xs text-muted-foreground">Example: yourbusiness.com, mybrand.in, mywebsite.co.in</p>
            </div>
          </section>

          {/* Live Search Results */}
          {searched && (
            <section className="section-container mb-16">
              <div className="max-w-5xl mx-auto">
                <DomainResultsGrid results={results} suggestions={suggestions} loading={loading} searched={searched} searchQuery={domain.trim()} />
              </div>
            </section>
          )}

          {/* Domain Extensions Pricing */}
          <section className="section-container mb-20">
            <h2 className="text-center mb-4">Popular <span className="gradient-text">Domain Extensions</span></h2>
            <p className="text-center text-muted-foreground mb-12 max-w-2xl mx-auto">
              Choose from the most popular domain extensions at India's most competitive prices.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
              {popularExtensions.map((d, i) => {
                const isExpanded = activeTld === d.ext;

                return (
                  <Card
                    key={d.ext}
                    className={`animate-fade-in-up relative overflow-hidden transition-all duration-300 group ${
                      d.popular
                        ? "border-primary/40 shadow-lg shadow-primary/10"
                        : "border-border"
                    } ${isExpanded ? "ring-2 ring-primary shadow-lg shadow-primary/20" : "hover:border-primary/30 hover:shadow-md hover:shadow-primary/10 hover:-translate-y-1"}`}
                    style={{ animationDelay: `${i * 0.05}s` }}
                  >
                    {/* Top accent bar — all cards, stronger for popular */}
                    <div className={`absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-primary to-accent transition-opacity duration-300 ${d.popular ? "opacity-100" : "opacity-0 group-hover:opacity-60"}`} />

                    <CardContent className="p-5 flex flex-col h-full text-center">
                      {/* Badge row — fixed height so all cards align */}
                      <div className="h-5 flex items-center justify-center mb-2">
                        {d.popular && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-primary uppercase tracking-wider bg-primary/8 px-2 py-0.5 rounded-full border border-primary/20">
                            <Star className="w-2.5 h-2.5 fill-primary" /> Popular
                          </span>
                        )}
                      </div>

                      {/* TLD name */}
                      <h3 className="text-2xl md:text-3xl font-black gradient-text mb-0.5">{d.ext}</h3>
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-0.5">{d.type}</p>
                      <p className="text-[11px] text-muted-foreground/60 mb-4 leading-tight">{d.desc}</p>

                      {/* Price — fixed min-height so rows align */}
                      <div className="min-h-[52px] flex flex-col items-center justify-end mb-1">
                        {d.original && (
                          <span className="text-xs text-muted-foreground line-through">{d.original}/yr</span>
                        )}
                        {pricesLoading && !d.price ? (
                          <span className="inline-block h-7 w-24 rounded bg-muted animate-pulse mt-1" />
                        ) : (
                          <span className="text-xl md:text-2xl font-black text-foreground">
                            {d.price}
                            <span className="text-sm font-medium text-muted-foreground">/yr</span>
                          </span>
                        )}
                      </div>

                      {/* Button — pushed to bottom */}
                      <div className="mt-auto pt-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full text-xs font-bold h-9 border-primary/20 hover:bg-primary hover:text-primary-foreground transition-colors"
                          onClick={() => openTldSearch(d.ext)}
                        >
                          {isExpanded ? "Close ✕" : "Check Availability"}
                        </Button>
                      </div>

                      {/* Inline search — expands when activeTld === d.ext */}
                      {isExpanded && (
                        <div className="mt-3 pt-3 border-t border-border text-left">
                          <p className="text-[11px] text-muted-foreground mb-2">
                            Check a name for <span className="font-bold text-foreground">{d.ext}</span>
                          </p>
                          <div className="flex gap-1.5">
                            <Input
                              ref={tldInputRef}
                              value={tldInput}
                              onChange={(e) => { setTldInput(e.target.value); setTldStatus("idle"); }}
                              placeholder={`name${d.ext}`}
                              className="h-8 text-xs rounded-lg flex-1 min-w-0"
                              onKeyDown={(e) => e.key === "Enter" && checkTldDomain(d.ext)}
                            />
                            <Button
                              size="sm"
                              className="h-8 px-3 text-xs shrink-0"
                              onClick={() => checkTldDomain(d.ext)}
                              disabled={tldStatus === "checking" || !tldInput.trim()}
                            >
                              {tldStatus === "checking" ? <Loader2 className="w-3 h-3 animate-spin" /> : "Check"}
                            </Button>
                          </div>

                          {tldStatus === "available" && (
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <span className="text-[11px] text-green-600 font-semibold flex items-center gap-1 min-w-0 truncate">
                                <CheckCircle2 className="w-3 h-3 shrink-0" />
                                {tldInput.replace(/[^a-z0-9-]/g, "")}{d.ext} available!
                              </span>
                              <Button
                                size="sm"
                                className="h-7 px-3 text-[11px] btn-gradient shrink-0"
                                onClick={() => {
                                  const bn = tldInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
                                  window.open(whmcsDomainUrl(`${bn}${d.ext}`), '_blank');
                                }}
                              >
                                Buy Now
                              </Button>
                            </div>
                          )}

                          {tldStatus === "taken" && (
                            <p className="mt-2 text-[11px] text-red-500 flex items-center gap-1">
                              <XCircle className="w-3 h-3" />
                              {tldInput.replace(/[^a-z0-9-]/g, "")}{d.ext} is taken — try another name
                            </p>
                          )}

                          {tldStatus === "unknown" && (
                            <div className="mt-2">
                              <p className="text-[11px] text-muted-foreground mb-1.5">
                                Can't auto-check this TLD — proceed to register and we'll verify.
                              </p>
                              <Button
                                size="sm"
                                className="h-7 w-full px-3 text-[11px] btn-gradient"
                                onClick={() => {
                                  const bn = tldInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
                                  window.open(whmcsDomainUrl(`${bn}${d.ext}`), '_blank');
                                }}
                              >
                                Proceed to Register
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

          {/* Multi-Year Discount */}
          <section className="section-container mb-20">
            <h2 className="text-center mb-4">Save More with <span className="gradient-text">Multi-Year Registration</span></h2>
            <p className="text-center text-muted-foreground mb-12 max-w-2xl mx-auto">
              Lock in today's prices and save up to 20% when you register for multiple years.
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
              {bulkPricing.map((b, i) => (
                <Card key={b.years} className="card-hover text-center animate-fade-in-up" style={{ animationDelay: `${i * 0.1}s` }}>
                  <CardContent className="p-6">
                    <h3 className="text-xl font-bold mb-1">{b.years}</h3>
                    <span className={`text-2xl font-black ${b.discount !== "0%" ? "gradient-text" : "text-muted-foreground"}`}>
                      {b.discount === "0%" ? "—" : b.discount}
                    </span>
                    <p className="text-xs text-muted-foreground mt-2">{b.note}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {/* Domain Transfer */}
          <section className="section-container mb-20">
            <h2 className="text-center mb-4">Transfer Your Domain to <span className="gradient-text">Infinitive Cloud</span></h2>
            <p className="text-center text-muted-foreground mb-12 max-w-2xl mx-auto">
              Move your domain to us in 4 simple steps. Get a free 1-year extension on every transfer.
            </p>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
              {transferSteps.map((s, i) => (
                <Card key={s.step} className="card-hover animate-fade-in-up" style={{ animationDelay: `${i * 0.1}s` }}>
                  <CardContent className="p-6">
                    <span className="text-4xl font-black text-primary/15">{s.step}</span>
                    <h3 className="text-lg font-bold mb-2 mt-1">{s.title}</h3>
                    <p className="text-sm text-muted-foreground">{s.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="text-center mt-8">
              <a href={WHMCS_DOMAIN_TRANSFER_URL} target="_blank" rel="noopener noreferrer">
                <Button className="btn-gradient font-bold h-12 px-8">
                  Start Domain Transfer <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </a>
            </div>
          </section>

          {/* Features */}
          <section className="section-container mb-20">
            <h2 className="text-center mb-4">Everything You Get With <span className="gradient-text">Every Domain</span></h2>
            <p className="text-center text-muted-foreground mb-12 max-w-2xl mx-auto">
              Every domain registered with us includes these premium features at no extra cost.
            </p>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {features.map((f, i) => {
                const Icon = f.icon;
                return (
                  <Card key={f.title} className="card-hover animate-fade-in-up" style={{ animationDelay: `${i * 0.1}s` }}>
                    <CardContent className="p-8">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center mb-4">
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <h3 className="text-xl font-bold mb-2">{f.title}</h3>
                      <p className="text-muted-foreground">{f.description}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

          {/* CTA */}
          <section className="section-container">
            <Card className="bg-gradient-to-br from-primary/10 via-accent/10 to-background border-2 border-primary/20">
              <CardContent className="py-12 text-center">
                <h2 className="mb-4">Ready to Claim Your Domain?</h2>
                <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto">
                  Register a new domain or transfer your existing one. Free WHOIS privacy, instant activation, and expert support included.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Button
                    className="btn-gradient glow-effect font-bold h-14 px-8"
                    onClick={() => {
                      const input = document.getElementById('domain-search-input') as HTMLInputElement | null;
                      input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      setTimeout(() => input?.focus(), 400);
                    }}
                  >
                    Register Domain
                  </Button>
                  <Link to="/contact"><Button variant="outline" className="h-14 px-8 font-semibold">Get a Quote</Button></Link>
                </div>
              </CardContent>
            </Card>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
};

export default DomainRegistration;
