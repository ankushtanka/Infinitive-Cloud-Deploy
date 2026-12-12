import { useEffect, useState } from "react";
import { apiGetPublicCoupons, CMSCoupon } from "@/lib/api";
import { Sparkles, Tag, Copy, Check, ArrowRight, Clock, Percent } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export default function ActiveOffersSection() {
  const [coupons, setCoupons] = useState<CMSCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    let isMounted = true;
    apiGetPublicCoupons()
      .then((data) => {
        if (isMounted && Array.isArray(data)) {
          setCoupons(data);
        }
      })
      .catch((err) => {
        console.error("Failed to load public offers:", err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading || coupons.length === 0) {
    return null;
  }

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast({
      title: "Promo Code Copied!",
      description: `Code '${code}' copied to clipboard. Apply it at checkout!`,
    });
    setTimeout(() => {
      setCopiedCode(null);
    }, 2500);
  };

  const scrollToPricingOrSearch = () => {
    const el = document.getElementById("pricing") || document.getElementById("main-content");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section className="py-12 relative overflow-hidden bg-gradient-to-b from-primary/5 via-background to-background border-y border-primary/10">
      {/* Decorative Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary mb-2">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              <span>Exclusive Discounts</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Active Offers & Promo Codes
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Save more on your hosting & domain purchases with our active promotional codes.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={scrollToPricingOrSearch}
            className="group font-semibold text-xs border-primary/30 hover:border-primary shrink-0"
          >
            Browse Hosting Plans
            <ArrowRight className="w-3.5 h-3.5 ml-1.5 transition-transform group-hover:translate-x-1" />
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {coupons.map((coupon) => (
            <div
              key={coupon.code}
              className="group relative rounded-2xl border border-primary/20 bg-card/60 backdrop-blur-md p-5 shadow-sm hover:shadow-xl hover:border-primary/50 transition-all duration-300 flex flex-col justify-between"
            >
              {/* Badge */}
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/20">
                  <Percent className="w-3 h-3" />
                  {coupon.discountType === "percentage"
                    ? `${coupon.discountValue}% OFF`
                    : `₹${coupon.discountValue} OFF`}
                </span>
                {coupon.expiryDate && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    Expires {new Date(coupon.expiryDate).toLocaleDateString()}
                  </span>
                )}
              </div>

              {/* Promo Code Display Box */}
              <div className="my-2 p-3 rounded-xl bg-background/80 border border-dashed border-primary/40 flex items-center justify-between gap-3 group-hover:border-primary transition-colors">
                <div className="flex items-center gap-2 min-w-0">
                  <Tag className="w-4 h-4 text-primary shrink-0" />
                  <span className="font-mono text-base font-extrabold tracking-wider text-primary uppercase truncate">
                    {coupon.code}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant={copiedCode === coupon.code ? "default" : "secondary"}
                  onClick={() => handleCopy(coupon.code)}
                  className="h-8 text-xs font-bold shrink-0 transition-all"
                >
                  {copiedCode === coupon.code ? (
                    <>
                      <Check className="w-3.5 h-3.5 mr-1" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1" />
                      Copy Code
                    </>
                  )}
                </Button>
              </div>

              {/* Description & Requirements */}
              <div className="mt-2 text-xs text-muted-foreground space-y-1">
                {coupon.description ? (
                  <p className="line-clamp-2 font-medium text-foreground/90">{coupon.description}</p>
                ) : (
                  <p className="italic">Applicable on checkout for eligible products.</p>
                )}
                {coupon.minOrderAmount && coupon.minOrderAmount > 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    Min order subtotal: <span className="font-semibold">₹{coupon.minOrderAmount}</span>
                  </p>
                ) : null}
                {coupon.firstTimeUserOnly ? (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
                    ★ First-time customers only
                  </p>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
