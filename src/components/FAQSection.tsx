import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "Which is the best web hosting provider in India?",
    answer: "Infinitive Cloud provides fast, secure and scalable hosting solutions with NVMe storage and expert support.",
  },
  {
    question: "Does Infinitive Cloud provide cloud hosting?",
    answer: "Yes, Infinitive Cloud offers flexible and scalable cloud hosting solutions for businesses and websites.",
  },
  {
    question: "Is SSL included with hosting plans?",
    answer: "SSL certificates are available to secure websites and improve trust and SEO performance.",
  },
  {
    question: "What makes Infinitive Cloud one of the Best Web Hosting India providers?",
    answer: "Fast servers, strong security, expert support and scalable hosting solutions.",
  },
  {
    question: "Is Cloud Hosting India suitable for growing businesses?",
    answer: "Yes, Cloud hosting offers scalability and high availability to businesses.",
  },
  {
    question: "Why NVMe Hosting Should I Choose?",
    answer: "faster loading speeds and better website performance with Navme Hosting",
  },
  {
    question: "Do you provide WooCommerce hosting in India?",
    answer: "Yes, optimised WooCommerce hosting solutions are available for eCommerce stores.",
  },
  {
    question: "What is included in the Server Management Service Jaipur?",
    answer: "Server monitoring, updates, maintenance, optimisation and security management services.",
  },
];

interface FAQSectionProps {
  title?: string;
  subtitle?: string;
}

const FAQSection = ({ title, subtitle }: FAQSectionProps = {}) => {
  return (
    <section className="py-12 md:py-24 bg-background">
      <div className="section-container">
        <div className="text-center mb-8 md:mb-12">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-3 md:mb-4">
            {title ? title : <>Frequently Asked <span className="gradient-text">Questions</span></>}
          </h2>
          <p className="text-sm md:text-lg text-muted-foreground max-w-xl mx-auto">
            {subtitle || "Got questions? We've got answers."}
          </p>
        </div>

        <div className="max-w-3xl mx-auto">
          <Accordion type="single" collapsible className="space-y-2 md:space-y-3">
            {/* Mobile: show 5, Desktop: show all */}
            {faqs.map((faq, index) => (
              <AccordionItem
                key={index}
                value={`faq-${index}`}
                className={`bg-card border border-border rounded-xl px-4 md:px-6 data-[state=open]:shadow-md transition-shadow ${index >= 5 ? "hidden md:block" : ""}`}
              >
                <AccordionTrigger className="text-left font-semibold text-sm md:text-base hover:no-underline py-3.5 md:py-5">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground text-xs md:text-sm leading-relaxed pb-3.5 md:pb-5">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
};

export default FAQSection;