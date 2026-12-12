import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, Eye, CheckCircle2, Calendar, ArrowRight, BookOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { StructuredData, createBreadcrumbSchema } from "@/components/StructuredData";
import { usePageContent } from "@/hooks/use-page-content";
import { API_BASE, CMSBlog } from "@/lib/api";

const defaultArticles = [
  {
    id: "default-1",
    category: "Cloud",
    title: "Getting Started with Cloud Migration: A Complete Guide",
    excerpt: "Learn how to migrate your infrastructure to the cloud with zero downtime and maximum efficiency.",
    updatedAt: "2024-12-10T00:00:00.000Z",
    readTime: 8,
    slug: "cloud-migration-guide",
  },
  {
    id: "default-2",
    category: "Hosting",
    title: "Why Performance-Optimized Hosting Matters for Business",
    excerpt: "Discover how specialized hosting solutions can dramatically improve website performance.",
    updatedAt: "2024-12-08T00:00:00.000Z",
    readTime: 6,
    slug: "performance-optimized-hosting",
  },
  {
    id: "default-3",
    category: "AI",
    title: "AI Chatbots: Transforming Customer Support in 2025",
    excerpt: "Explore how AI-powered automation is revolutionizing customer service and infrastructure operations.",
    updatedAt: "2024-12-05T00:00:00.000Z",
    readTime: 10,
    slug: "ai-chatbots-customer-support",
  },
];

const About = () => {
  const { c } = usePageContent("about");
  const [blogs, setBlogs] = useState<CMSBlog[]>([]);
  const [loadingBlogs, setLoadingBlogs] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/api/blogs`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setBlogs(data);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingBlogs(false));
  }, []);

  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", url: "https://infinitivecloud.com/" },
    { name: "More", url: "https://infinitivecloud.com/about" }
  ]);

  const values = [
    "Trust & Transparency",
    "Innovation & Excellence",
    "Sustainability & Green Tech",
    "Reliability & Performance",
    "Customer-Centric Approach",
    "Security First",
  ];

  const displayBlogs = blogs.length > 0 ? blogs.slice(0, 6) : defaultArticles;

  return (
    <div className="min-h-screen">
      <Helmet>
        <title>{c("meta_title", "More - About Us & Knowledge Hub | Infinitive Cloud")}</title>
        <meta name="description" content={c("meta_description", "Learn about Infinitive Cloud, explore our company mission, core values, and read our latest technology articles and blog insights.")} />
        <meta name="keywords" content="Infinitive Cloud, about us, tech blogs, cloud hosting, AI solutions, web development, digital infrastructure" />
        <link rel="canonical" href="https://infinitivecloud.com/about" />
        <meta property="og:title" content={c("og_title", "More - About Infinitive Cloud & Knowledge Hub")} />
        <meta property="og:description" content={c("og_description", "Explore company insights, mission, core values, and latest blog posts.")} />
        <meta property="og:url" content="https://infinitivecloud.com/about" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="https://infinitivecloud.com/og-image.png" />
      </Helmet>
      
      <StructuredData data={breadcrumbSchema} />
      
      <Navigation />
      <main className="pt-24 pb-20">
        {/* Hero Section */}
        <section className="section-container mb-20">
          <div className="max-w-4xl mx-auto text-center animate-fade-in">
            <h1 className="mb-6">
              {c("hero_heading") || <>More About <span className="gradient-text">Infinitive Cloud</span></>}
            </h1>
            <p className="text-xl text-muted-foreground">
              {c("hero_subtext", "A global cloud, hosting, development, and AI solutions company delivering high-performance, scalable, secure, and future-ready digital infrastructure alongside expert tech insights.")}
            </p>
          </div>
        </section>

        {/* Mission & Vision */}
        <section className="section-container mb-20">
          <div className="grid md:grid-cols-2 gap-8">
            <Card className="card-hover animate-fade-in-up">
              <CardContent className="pt-8">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center mb-4">
                  <Target className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-2xl font-bold mb-4">{c("mission_title", "Our Mission")}</h3>
                <p className="text-muted-foreground leading-relaxed">
                  {c("mission_text", "Empower businesses worldwide with reliable, scalable cloud and digital solutions that drive growth, innovation, and transformation. We're committed to making enterprise-grade technology accessible to organizations of all sizes.")}
                </p>
              </CardContent>
            </Card>

            <Card className="card-hover animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
              <CardContent className="pt-8">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-accent to-primary flex items-center justify-center mb-4">
                  <Eye className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-2xl font-bold mb-4">{c("vision_title", "Our Vision")}</h3>
                <p className="text-muted-foreground leading-relaxed">
                  {c("vision_text", "Build a sustainable, intelligent digital future where every business has access to cutting-edge cloud infrastructure, AI capabilities, and expert support. We envision a world where technology seamlessly adapts to business needs.")}
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Dynamic Blog Section */}
        <section className="section-container mb-20">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-10 flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-2 text-primary font-bold text-sm mb-2">
                  <BookOpen className="w-4 h-4" />
                  KNOWLEDGE & INSIGHTS
                </div>
                <h2 className="text-3xl font-black">
                  Latest From Our <span className="gradient-text">Blog & Articles</span>
                </h2>
              </div>
              <Link to="/blog">
                <Button variant="outline" className="border-primary/30 hover:bg-primary/10 font-bold">
                  View All Posts
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
            </div>

            {loadingBlogs ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <Card key={n} className="animate-pulse h-64 bg-card/50" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {displayBlogs.map((article, index) => (
                  <Card
                    key={article.id || index}
                    className="card-hover flex flex-col justify-between animate-fade-in-up"
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    <CardHeader>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                          {article.category || "General"}
                        </span>
                        <span className="text-xs text-muted-foreground font-medium">
                          {article.readTime} min read
                        </span>
                      </div>
                      <CardTitle className="text-xl line-clamp-2">{article.title}</CardTitle>
                      <CardDescription className="line-clamp-3">{article.excerpt}</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{new Date(article.updatedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <Link to={`/blog`}>
                        <Button variant="outline" className="w-full border-primary/20 hover:bg-primary/5 font-semibold text-sm">
                          Read Post
                          <ArrowRight className="ml-2 w-4 h-4" />
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* What Makes Us Different */}
        <section className="section-container mb-20">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-center mb-12 animate-fade-in">
              What Makes <span className="gradient-text">Us Different</span>
            </h2>
            
            <div className="space-y-6">
              <Card className="card-hover animate-fade-in-up">
                <CardContent className="pt-6">
                  <h4 className="text-xl font-semibold mb-3">Complete Tech Ecosystem</h4>
                  <p className="text-muted-foreground">
                    Unlike fragmented providers, Infinitive Cloud offers cloud infrastructure, hosting, development,
                    and AI solutions under one roof. No juggling multiple vendors—everything you need, unified.
                  </p>
                </CardContent>
              </Card>

              <Card className="card-hover animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
                <CardContent className="pt-6">
                  <h4 className="text-xl font-semibold mb-3">Zero-Downtime Promise</h4>
                  <p className="text-muted-foreground">
                    Our Tier-IV infrastructure, redundant systems, and 24×7 monitoring ensure 99.99% uptime.
                    Your business never stops, and neither do we.
                  </p>
                </CardContent>
              </Card>

              <Card className="card-hover animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
                <CardContent className="pt-6">
                  <h4 className="text-xl font-semibold mb-3">Sustainable & Green</h4>
                  <p className="text-muted-foreground">
                    We're committed to eco-friendly hosting powered by renewable energy and carbon-neutral operations.
                    Grow your business while protecting the planet.
                  </p>
                </CardContent>
              </Card>

              <Card className="card-hover animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
                <CardContent className="pt-6">
                  <h4 className="text-xl font-semibold mb-3">Expert 24×7 Support</h4>
                  <p className="text-muted-foreground">
                    Real humans, real expertise, real time. Our support team is always available to solve challenges,
                    optimize performance, and guide your digital journey.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Core Values */}
        <section className="section-container">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-center mb-12 animate-fade-in">
              {c("values_title") || <>Our <span className="gradient-text">Core Values</span></>}
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {values.map((value, index) => (
                <div
                  key={value}
                  className="flex items-center gap-3 bg-card p-4 rounded-lg border border-border card-hover animate-fade-in-up"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <CheckCircle2 className="w-5 h-5 text-accent flex-shrink-0" />
                  <span className="font-medium">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default About;
