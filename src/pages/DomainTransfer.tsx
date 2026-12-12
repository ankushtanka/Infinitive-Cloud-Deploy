import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, Globe, Key, Shield, Mail } from "lucide-react";
import { Helmet } from "react-helmet";
import { WHMCS_DOMAIN_TRANSFER_URL } from "@/config/whmcs-links";

const DomainTransfer = () => {
  const steps = [
    { icon: Key, title: "Unlock Domain", desc: "Unlock your domain at your current registrar and get the EPP/auth code." },
    { icon: Globe, title: "Enter Details", desc: "Provide your domain name, EPP code, and contact information on the transfer page." },
    { icon: Mail, title: "Approve Transfer", desc: "Approve the transfer via the confirmation email from your registrar." },
    { icon: Shield, title: "Transfer Complete", desc: "Your domain moves to Infinitive Cloud with a free 1-year extension!" },
  ];

  return (
    <>
      <Helmet>
        <title>Transfer Domain | Move Your Domain to Infinitive Cloud</title>
        <meta name="description" content="Transfer your domain to Infinitive Cloud. Get a free 1-year extension on every transfer with free WHOIS privacy and DNS management." />
      </Helmet>
      <div className="min-h-screen">
        <Navigation />
        <main className="pt-28 pb-20">
          <section className="section-container max-w-5xl mx-auto">
            <div className="text-center mb-12">
              <h1 className="text-4xl font-bold mb-4">
                Transfer Your Domain to <span className="gradient-text">Infinitive Cloud</span>
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Move your domain in 4 simple steps. Free 1-year extension included with every transfer.
              </p>
            </div>

            {/* Steps */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
              {steps.map((s, i) => {
                const Icon = s.icon;
                return (
                  <Card key={i} className="text-center">
                    <CardContent className="p-6">
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                        <Icon className="w-6 h-6 text-primary" />
                      </div>
                      <p className="text-xs text-primary font-bold mb-1">Step {i + 1}</p>
                      <h3 className="font-bold mb-1">{s.title}</h3>
                      <p className="text-xs text-muted-foreground">{s.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* CTA — transfer happens on the WHMCS client area */}
            <Card className="max-w-3xl mx-auto bg-gradient-to-br from-primary/10 via-accent/10 to-background border-2 border-primary/20">
              <CardContent className="py-12 text-center">
                <h2 className="text-2xl font-bold mb-3">Ready to transfer your domain?</h2>
                <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
                  Start your transfer securely in our client area — enter your domain and EPP code, and we'll handle the rest.
                </p>
                <a href={WHMCS_DOMAIN_TRANSFER_URL} target="_blank" rel="noopener noreferrer">
                  <Button className="btn-gradient glow-effect font-bold h-14 px-8">
                    Start Domain Transfer <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </a>
              </CardContent>
            </Card>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
};

export default DomainTransfer;
