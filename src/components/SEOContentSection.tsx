const keyFeatures = [
  {
    title: "NVMe SSD Storage",
    body: "Experience ultra-fast website performance with next-generation NVMe SSD storage. It delivers significantly faster data access and page loading speeds compared to traditional storage solutions, helping improve user experience and search engine rankings.",
  },
  {
    title: "Free SSL Certificate",
    body: "Protect your website and customer information with a free SSL certificate. It secures data transmission, improves website trustworthiness, and supports better SEO performance.",
  },
  {
    title: "Free Domain (1 Year)",
    body: "Start your online journey with a complimentary domain registration for the first year, making it easier and more affordable to establish your digital identity.",
  },
  {
    title: "Free Website Migration",
    body: "Move your existing website without hassle. Our migration experts ensure a smooth transfer with minimal downtime and no data loss.",
  },
  {
    title: "cPanel / WHM Included",
    body: "Manage your hosting account easily using industry-leading cPanel and WHM control panels. Create email accounts, manage files, databases, domains, and hosting resources with ease.",
  },
  {
    title: "99.99% Uptime Service Level Agreement (SLA)",
    body: "Our rock solid infrastructure with 99.99% uptime commitment keeps your website up and running.",
  },
  {
    title: "14 Days Free Trial",
    body: "Try our hosting services risk-free and experience premium performance before you make a long-term commitment.",
  },
  {
    title: "DDoS Protection",
    body: "Next generation DDoS protection keeps your site up and running, and protected from malicious attacks.",
  },
  {
    title: "LiteSpeed Web Server",
    body: "LiteSpeed technology will help to speed up the speed and efficiency of your website. LiteSpeed is designed to provide faster page loading, better resource utilisation and improved performance of your website.",
  },
];

const SEOContentSection = () => {
  return (
    <section className="py-12 md:py-20 bg-muted/20">
      <div className="section-container">
        <div className="max-w-4xl mx-auto space-y-10 text-foreground/80">
          <header className="space-y-4">
            <h2 className="text-2xl md:text-4xl font-bold text-foreground">
              Best Web Hosting India – Fast, Secure &amp; Reliable Hosting Solutions by Infinitive Cloud
            </h2>
            <p className="text-sm md:text-base font-medium text-primary/90">
              [Built for businesses that can't afford downtime.]
            </p>
            <p className="leading-relaxed">
              Every business needs to have a reliable online presence in the digital world of today. Regardless of whether you have a startup, eCommerce store, blog, agency or corporate website, your hosting provider will have a big impact on the speed, security and overall performance of your website. Infinitive Cloud provides powerful, secure, and scalable hosting solutions to help businesses grow without technology limitations.
            </p>
            <p className="leading-relaxed">
              Infinitive Cloud is built on modern cloud infrastructure and high performance servers, offering you everything you need to launch, manage and scale your websites efficiently. Businesses can get total web solutions on one platform. The services include domain registration, web hosting, cloud servers, SSL certificates, and server management.
            </p>
          </header>

          <div>
            <h3 className="text-xl md:text-2xl font-bold mb-4 text-foreground">Key Features</h3>
            <div className="space-y-5">
              {keyFeatures.map((item) => (
                <div key={item.title}>
                  <h4 className="text-base md:text-lg font-semibold mb-1 text-foreground">{item.title}</h4>
                  <p className="leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SEOContentSection;
