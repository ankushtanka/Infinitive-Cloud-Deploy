import { useState, useEffect, useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, ChevronDown, User, UserPlus, Globe, Server, ShieldCheck, Search, Phone, Mail } from "lucide-react";
import logo from "@/assets/logo-icon.webp";
import ServicesMegaMenu from "@/components/ServicesMegaMenu";
import CurrencyLanguageDropdown from "@/components/CurrencyLanguageDropdown";
import ThemeToggle from "@/components/ThemeToggle";
import { CONTACT, INTEGRATIONS } from "@/config/contact";
import { useCmsMenu } from "@/hooks/use-cms-menu";
import { useReferralTracking } from "@/hooks/useReferralTracking";

const WHMCS_LOGIN = "https://client.infinitivecloud.com/login";
const WHMCS_REGISTER = "https://client.infinitivecloud.com/register.php";

const serviceLinks = [
  {
    heading: "Hosting",
    links: [
      { label: "Web Hosting", path: "/solutions/shared-hosting" },
      { label: "Cloud Hosting", path: "/solutions/cloud-hosting" },
      { label: "Reseller Hosting", path: "/solutions/reseller-hosting" },
      { label: "WordPress Hosting", path: "/solutions/wordpress-hosting" },
      { label: "WooCommerce Hosting", path: "/solutions/woocommerce-hosting" },
      { label: "Node.js Hosting", path: "/solutions/nodejs-hosting" },
      { label: "Self-Hosted n8n", path: "/solutions/n8n-hosting" },
      { label: "Openclaw", path: "/solutions/openclaw" },
    ],
  },
  {
    heading: "Servers",
    links: [
      { label: "VPS Server", path: "/solutions/vps-server" },
      { label: "Dedicated Server", path: "/solutions/dedicated-servers" },
      { label: "GPU Server", path: "/solutions/gpu-dedicated-server" },
      { label: "Server Management", path: "/solutions/server-management" },
    ],
  },
  {
    heading: "Domains",
    links: [
      { label: "Domain Registration", path: "/solutions/domains" },
      { label: "Domain Search", path: "/solutions/domains" },
      { label: "Domain Transfer", path: "/domain-transfer" },
      { label: "Manage Domains", path: "/domain-management" },
    ],
  },
  {
    heading: "Email & Security",
    links: [
      { label: "Zoho Email", path: "/solutions/email-security#zoho" },
      { label: "Microsoft 365", path: "/solutions/email-security#office365" },
      { label: "Google Workspace", path: "/solutions/google-workspace" },
      { label: "SSL Certificates", path: "/solutions/email-security#ssl" },
    ],
  },
];

const productQuickLinks = [
  { label: "Hosting", icon: Globe, category: "Hosting" },
  { label: "Servers", icon: Server, category: "Servers" },
  { label: "Domains", icon: Search, category: "Domains" },
  { label: "Security", icon: ShieldCheck, category: "Email & Security" },
];

const Navigation = () => {
  useReferralTracking();
  const location = useLocation();
  const cmsHeaderMenu = useCmsMenu("header");
  const [isOpen, setIsOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [megaMenuCategory, setMegaMenuCategory] = useState<string | undefined>();
  const [mobileServiceOpen, setMobileServiceOpen] = useState(false);
  const [mobileSubDropdown, setMobileSubDropdown] = useState<string | null>(null);
  const [topBarVisible, setTopBarVisible] = useState(true);

  useEffect(() => {
    const onScroll = () => setTopBarVisible(window.scrollY < 50);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleProductClick = useCallback((category: string) => {
    if (servicesOpen && megaMenuCategory === category) {
      setServicesOpen(false);
      setMegaMenuCategory(undefined);
    } else {
      setMegaMenuCategory(category);
      setServicesOpen(true);
    }
  }, [servicesOpen, megaMenuCategory]);

  // Close mega menu on outside click
  useEffect(() => {
    if (!servicesOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-mega-menu]') && !target.closest('[data-product-trigger]') && !target.closest('[data-services-trigger]')) {
        setServicesOpen(false);
        setMegaMenuCategory(undefined);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [servicesOpen]);

  const staticNavLinks: { label: string; path: string; target?: string }[] = [
    { label: "Pricing", path: "/pricing" },
    { label: "Affiliates", path: "/affiliates" },
    { label: "Internships", path: "/internships" },
    { label: "More", path: "/about" },
    { label: "Contact", path: "/contact" },
  ];

  const cmsNavLinks = (cmsHeaderMenu?.items ?? []).map((item) => ({
    label: item.label,
    path: item.url,
    target: item.target,
  }));

  const navLinks = [...staticNavLinks, ...cmsNavLinks];

  const handleCloseMenus = useCallback(() => {
    setIsOpen(false);
    setServicesOpen(false);
    setMegaMenuCategory(undefined);
    setMobileServiceOpen(false);
    setMobileSubDropdown(null);
  }, []);

  useEffect(() => {
    handleCloseMenus();
  }, [location.pathname, location.hash, handleCloseMenus]);

  return (
    <>
      {/* Top utility bar - desktop only, hides on scroll */}
      <div
        className="hidden lg:block fixed top-0 left-0 right-0 z-50 bg-muted/80 backdrop-blur-md border-b border-border/30 transition-transform duration-300"
        style={{ transform: topBarVisible ? "translateY(0)" : "translateY(-100%)" }}
      >
        <div className="section-container">
          <div className="flex items-center justify-between h-9">
            <div className="flex items-center gap-5 text-xs text-foreground font-medium">
              <span className="flex items-center gap-1.5 hover:text-primary transition-colors cursor-pointer">
                <Phone className="w-3.5 h-3.5 text-primary" /> {CONTACT.phoneDisplay}
              </span>
              <span className="flex items-center gap-1.5 hover:text-primary transition-colors cursor-pointer">
                <Mail className="w-3.5 h-3.5 text-primary" /> {CONTACT.email.support}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <CurrencyLanguageDropdown />
              <div className="h-3.5 w-px bg-border/40" />
              <ThemeToggle />
            </div>
          </div>
        </div>
      </div>

      {/* Main navigation */}
      <nav
        className={`fixed left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-b border-border/50 shadow-soft transition-[top] duration-300 top-0 ${topBarVisible ? "lg:top-9" : "lg:top-0"}`}
      >
        <div className="section-container">
          <div className="flex items-center justify-between h-16 lg:h-14">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 group flex-shrink-0 mr-6 lg:mr-10" onClick={handleCloseMenus}>
              <img src={logo} alt="Infinitive Cloud Logo" width={52} height={52} className="h-10 lg:h-11 w-auto object-contain group-hover:scale-105 transition-transform duration-300" />
              <div className="flex flex-col leading-none">
                <span className="text-base lg:text-lg font-black text-foreground tracking-tight">
                  INFINITIVE <span className="text-primary">CLOUD</span><sup className="text-[0.5em] align-super font-bold text-muted-foreground ml-0.5">™</sup>
                </span>
                <span className="text-[8px] lg:text-[9px] font-semibold text-muted-foreground tracking-[0.2em]">PRIVATE LIMITED</span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center gap-1">
              {/* Product quick links */}
              {productQuickLinks.map((product) => {
                const Icon = product.icon;
                return (
                  <button
                    key={product.label}
                    data-product-trigger
                    className={`relative px-3 py-1.5 font-bold text-sm flex items-center gap-1.5 group transition-all duration-200 rounded-lg ${
                      servicesOpen && megaMenuCategory === product.category
                        ? "text-primary bg-primary/10"
                        : "text-foreground/80 hover:text-primary hover:bg-muted/60"
                    }`}
                    onClick={() => handleProductClick(product.category)}
                  >
                    <Icon className="w-4 h-4 text-primary" />
                    {product.label}
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${servicesOpen && megaMenuCategory === product.category ? "rotate-180" : ""}`} />
                  </button>
                );
              })}

              <div className="h-4 w-px bg-border/40 mx-2" />

              {navLinks.map((link) => (
                link.target === "_blank" ? (
                  <a
                    key={link.path}
                    href={link.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleCloseMenus}
                    className="relative px-3 py-1.5 text-foreground/80 hover:text-primary hover:bg-muted/60 transition-all font-semibold text-sm rounded-lg"
                  >
                    {link.label}
                  </a>
                ) : (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={handleCloseMenus}
                    className="relative px-3 py-1.5 text-foreground/80 hover:text-primary hover:bg-muted/60 transition-all font-semibold text-sm rounded-lg"
                  >
                    {link.label}
                  </Link>
                )
              ))}
            </div>

            {/* Right side CTA */}
            <div className="hidden lg:flex items-center gap-2.5 flex-shrink-0">
              <a href={WHMCS_LOGIN} target="_blank" rel="noopener noreferrer">
                <Button variant="ghost" size="sm" className="h-9 px-3.5 text-sm font-semibold gap-1.5 text-foreground hover:text-primary hover:bg-muted rounded-lg">
                  <User className="w-4 h-4 text-primary" /> Login
                </Button>
              </a>
              <a href={WHMCS_REGISTER} target="_blank" rel="noopener noreferrer">
                <Button size="sm" className="btn-gradient glow-effect text-sm px-4 h-9 font-bold gap-1.5 rounded-lg shadow-sm">
                  <UserPlus className="w-4 h-4" /> Sign Up
                </Button>
              </a>
            </div>

            {/* Mobile: utility icons + hamburger */}
            <div className="flex lg:hidden items-center gap-1">
              <ThemeToggle />
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="p-2.5 text-foreground hover:bg-muted rounded-lg transition-colors"
                aria-label={isOpen ? "Close menu" : "Open menu"}
                aria-expanded={isOpen}
              >
                {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Desktop Mega Menu (existing full menu) */}
      {servicesOpen && (
        <ServicesMegaMenu
          onClose={() => { setServicesOpen(false); setMegaMenuCategory(undefined); }}
          onMouseEnter={() => {}}
          onMouseLeave={() => {}}
          initialCategory={megaMenuCategory}
          topBarVisible={topBarVisible}
        />
      )}

      {/* Mobile Navigation */}
      {isOpen && (
        <div className="lg:hidden fixed inset-0 top-16 bg-background z-[60] overflow-y-auto">
          <div className="flex flex-col gap-2 px-6 py-6">
            {/* Services Accordion */}
            <div className="flex flex-col">
              <button
                className="flex items-center justify-between text-foreground font-bold py-4 px-4 rounded-lg text-lg hover:text-primary transition-colors"
                onClick={() => setMobileServiceOpen(!mobileServiceOpen)}
                aria-expanded={mobileServiceOpen}
                type="button"
              >
                <span className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-primary" />
                  Services
                </span>
                <ChevronDown className={`w-5 h-5 ml-1 transition-transform duration-200 ${mobileServiceOpen ? "rotate-180" : ""}`} />
              </button>
              {mobileServiceOpen && (
                <div className="flex flex-col px-2 py-1 ml-2">
                  {serviceLinks.map((service) => (
                    <div key={service.heading} className="flex flex-col">
                      <button
                        className="flex items-center justify-between py-2.5 px-4 rounded-lg font-semibold text-base text-foreground/80 hover:text-primary hover:bg-muted transition-colors"
                        onClick={() =>
                          mobileSubDropdown === service.heading
                            ? setMobileSubDropdown(null)
                            : setMobileSubDropdown(service.heading)
                        }
                        type="button"
                      >
                        {service.heading}
                        <ChevronDown className={`w-4 h-4 ml-1 transition-transform duration-200 ${mobileSubDropdown === service.heading ? "rotate-180" : ""}`} />
                      </button>
                      {mobileSubDropdown === service.heading && (
                        <div className="flex flex-col ml-6 mt-1">
                          {service.links.map((link) => (
                            link.path.startsWith("http") ? (
                              <a
                                key={link.path}
                                href={link.path}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={handleCloseMenus}
                                className="py-2 px-4 text-foreground/80 hover:text-primary hover:bg-muted font-normal text-base rounded-lg transition-colors"
                              >
                                {link.label}
                              </a>
                            ) : (
                              <Link
                                key={link.path}
                                to={link.path}
                                onClick={handleCloseMenus}
                                className="py-2 px-4 text-foreground/80 hover:text-primary hover:bg-muted font-normal text-base rounded-lg transition-colors"
                              >
                                {link.label}
                              </Link>
                            )
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {navLinks.map((link) => (
              link.target === "_blank" ? (
                <a
                  key={link.path}
                  href={link.path}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleCloseMenus}
                  className="text-foreground hover:text-primary hover:bg-muted transition-colors font-bold py-4 px-4 rounded-lg text-lg"
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={handleCloseMenus}
                  className="text-foreground hover:text-primary hover:bg-muted transition-colors font-bold py-4 px-4 rounded-lg text-lg"
                >
                  {link.label}
                </Link>
              )
            ))}
            
            <div className="flex flex-col gap-2 pt-3 border-t border-border/40 my-2">
              <a
                href={WHMCS_LOGIN}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2 py-3 px-4 text-foreground font-semibold hover:text-primary transition-colors text-lg"
              >
                <User className="w-5 h-5 text-primary" />
                Client Login
              </a>
              <a
                href={WHMCS_REGISTER}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2 py-3 px-4 text-primary font-bold hover:text-primary transition-colors text-lg"
              >
                <UserPlus className="w-5 h-5 text-primary" />
                Sign Up / Register
              </a>
            </div>

            <div className="flex items-center justify-between py-4 px-4">
              <span className="text-foreground font-bold text-lg">Dark Mode</span>
              <ThemeToggle />
            </div>
            <Link to="/free-trial" onClick={handleCloseMenus} className="mt-2">
              <Button className="btn-gradient glow-effect w-full h-14 text-lg font-bold">
                Start Free Trial
              </Button>
            </Link>
          </div>
        </div>
      )}
    </>
  );
};

export default Navigation;
