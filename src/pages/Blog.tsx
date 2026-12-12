import { useState, useEffect, useMemo } from "react";
import { Helmet } from "react-helmet";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Calendar, ArrowRight, Cloud, Server, Code, Sparkles, Search,
  Clock, Tag, User, BookOpen, Share2, X, Filter
} from "lucide-react";
import { Link } from "react-router-dom";
import { StructuredData, createBreadcrumbSchema } from "@/components/StructuredData";
import { usePageContent } from "@/hooks/use-page-content";
import { API_BASE, CMSBlog } from "@/lib/api";

const DEFAULT_ARTICLES: CMSBlog[] = [
  {
    id: "def-1",
    title: "Accelerating Enterprise AI & Infrastructure with Infinitive Cloud",
    slug: "accelerating-enterprise-ai-infinitive-cloud",
    category: "AI",
    excerpt: "Discover how Infinitive Cloud helps enterprises deploy and scale custom LLM workloads and high-performance GPU instances.",
    content: `
      <h2>The Future of Enterprise AI Infrastructure</h2>
      <p>As artificial intelligence shifts from experimental lab projects to mission-critical business systems, enterprises need infrastructure that delivers raw compute, low latency, and uncompromising security.</p>
      <h3>Key Pillars of Modern AI Architecture</h3>
      <ul>
        <li><strong>NVIDIA Tensor Core GPUs:</strong> Access top-tier GPU instances optimized for inference and deep learning training.</li>
        <li><strong>Dedicated Low-Latency Networking:</strong> High-bandwidth interconnects ensuring fast data pipeline processing.</li>
        <li><strong>Predictable Transparent Pricing:</strong> Zero hidden egress charges or unexpected billing spikes.</li>
      </ul>
      <p>At Infinitive Cloud, we provide turn-key GPU dedicated servers and custom cloud clusters engineered specifically for high-throughput AI tasks.</p>
    `,
    featuredImage: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80",
    status: "published",
    scheduledAt: null,
    tags: ["AI", "GPU", "Enterprise", "Cloud"],
    author: "Infinitive Cloud Engineering",
    readTime: 6,
    seo: {
      title: "Enterprise AI Infrastructure - Infinitive Cloud",
      description: "Deploy scalable GPU servers for AI workloads.",
      ogTitle: "Enterprise AI Infrastructure",
      ogDescription: "Deploy scalable GPU servers for AI workloads.",
    },
    createdAt: "2025-01-15T00:00:00.000Z",
    updatedAt: "2025-01-15T00:00:00.000Z",
  },
  {
    id: "def-2",
    title: "Getting Started with Zero-Downtime Cloud Migration",
    slug: "zero-downtime-cloud-migration-guide",
    category: "Cloud",
    excerpt: "A complete step-by-step framework to migrate your databases, workloads, and DNS without breaking active user sessions.",
    content: `
      <h2>Why Migration Planning Strategy Matters</h2>
      <p>Migrating enterprise applications to the cloud requires careful orchestration of database replication, static file sync, and TTL DNS management.</p>
      <h3>Step 1: Inventory and Dependency Mapping</h3>
      <p>Identify all API endpoints, background workers, and persistent volume storage paths before initiating transfers.</p>
      <h3>Step 2: Live Database Mirroring</h3>
      <p>Set up master-slave replication to ensure real-time data sync right up until the final cutover window.</p>
    `,
    featuredImage: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80",
    status: "published",
    scheduledAt: null,
    tags: ["Cloud", "Migration", "DevOps"],
    author: "Solutions Architecture Team",
    readTime: 8,
    seo: {
      title: "Cloud Migration Guide",
      description: "Zero downtime cloud migration strategy.",
      ogTitle: "Cloud Migration Guide",
      ogDescription: "Zero downtime cloud migration strategy.",
    },
    createdAt: "2024-12-10T00:00:00.000Z",
    updatedAt: "2024-12-10T00:00:00.000Z",
  },
  {
    id: "def-3",
    title: "Why High-Performance NVMe Hosting Matters for E-Commerce",
    slug: "high-performance-nvme-hosting-ecommerce",
    category: "Hosting",
    excerpt: "Learn how sub-second page response times boost WooCommerce checkout conversion rates and SEO rankings.",
    content: `
      <h2>Speed Equals Revenue in Modern E-Commerce</h2>
      <p>Studies consistently demonstrate that every 100ms delay in page load time directly degrades cart conversion metrics by up to 7%.</p>
      <p>By leveraging LiteSpeed Enterprise web servers paired with Gen4 NVMe storage, Infinitive Cloud hosting plans deliver lightning-fast response times globally.</p>
    `,
    featuredImage: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80",
    status: "published",
    scheduledAt: null,
    tags: ["Hosting", "NVMe", "WooCommerce", "Performance"],
    author: "Hosting Specialist Team",
    readTime: 5,
    seo: {
      title: "NVMe Hosting for E-Commerce",
      description: "Improve speed and SEO for online stores.",
      ogTitle: "NVMe Hosting for E-Commerce",
      ogDescription: "Improve speed and SEO for online stores.",
    },
    createdAt: "2024-12-08T00:00:00.000Z",
    updatedAt: "2024-12-08T00:00:00.000Z",
  },
  {
    id: "def-4",
    title: "Modern Web Development Best Practices for Scalability",
    slug: "modern-web-development-best-practices",
    category: "Development",
    excerpt: "Essential architectural design patterns for building fast, resilient single-page applications and micro-frontends.",
    content: `
      <h2>Building for Long-Term Scalability</h2>
      <p>Modern web engineering prioritizes component decoupling, automated tree-shaking, static generation (SSG), and edge API caching.</p>
    `,
    featuredImage: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80",
    status: "published",
    scheduledAt: null,
    tags: ["Development", "React", "TypeScript"],
    author: "Frontend Tech Lead",
    readTime: 7,
    seo: {
      title: "Web Development Practices",
      description: "Scalable frontend design patterns.",
      ogTitle: "Web Development Practices",
      ogDescription: "Scalable frontend design patterns.",
    },
    createdAt: "2024-12-03T00:00:00.000Z",
    updatedAt: "2024-12-03T00:00:00.000Z",
  },
];

const DEFAULT_CATEGORY_IMAGES: Record<string, string> = {
  AI: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80",
  Cloud: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80",
  Hosting: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80",
  Development: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80",
};

const getBlogImage = (blog: CMSBlog): string => {
  if (blog.featuredImage && blog.featuredImage.trim() !== "") {
    return blog.featuredImage;
  }
  return DEFAULT_CATEGORY_IMAGES[blog.category] || DEFAULT_CATEGORY_IMAGES.Cloud;
};

const formatDate = (dateStr?: string | null): string => {
  if (!dateStr) return new Date().toLocaleDateString();
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? new Date().toLocaleDateString() : d.toLocaleDateString();
};

const Blog = () => {
  const { c } = usePageContent("blog");
  const [blogs, setBlogs] = useState<CMSBlog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedBlog, setSelectedBlog] = useState<CMSBlog | null>(null);

  const ogImage = c("og_image", "https://infinitivecloud.com/og-image.png");
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", url: "https://infinitivecloud.com/" },
    { name: "Blog", url: "https://infinitivecloud.com/blog" }
  ]);

  // Fetch blogs live from backend API (MongoDB Atlas)
  useEffect(() => {
    fetch(`${API_BASE}/api/blogs`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const existingSlugs = new Set(data.map((b: CMSBlog) => b.slug));
          const combined = [
            ...data,
            ...DEFAULT_ARTICLES.filter((b) => !existingSlugs.has(b.slug)),
          ];
          setBlogs(combined);
        } else {
          setBlogs(DEFAULT_ARTICLES);
        }
      })
      .catch(() => {
        setBlogs(DEFAULT_ARTICLES);
      })
      .finally(() => setLoading(false));
  }, []);

  // Compute categories & live counts
  const categoriesList = useMemo(() => {
    const counts: Record<string, number> = { All: blogs.length };
    blogs.forEach((b) => {
      const cat = b.category || "General";
      counts[cat] = (counts[cat] || 0) + 1;
    });

    const staticCats = [
      { name: "All", icon: BookOpen },
      { name: "Cloud", icon: Cloud },
      { name: "Hosting", icon: Server },
      { name: "Development", icon: Code },
      { name: "AI", icon: Sparkles },
    ];

    return staticCats.map((c) => ({
      ...c,
      count: counts[c.name] || 0,
    }));
  }, [blogs]);

  // Filter articles based on category pill & live search query
  const filteredBlogs = useMemo(() => {
    return blogs.filter((blog) => {
      const matchesCategory = selectedCategory === "All" || blog.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        blog.title.toLowerCase().includes(q) ||
        blog.excerpt.toLowerCase().includes(q) ||
        (blog.tags && blog.tags.some((t) => t.toLowerCase().includes(q)));

      return matchesCategory && matchesSearch;
    });
  }, [blogs, selectedCategory, searchQuery]);

  const featuredPost = useMemo(() => {
    return blogs.length > 0 ? blogs[0] : null;
  }, [blogs]);

  return (
    <div className="min-h-screen">
      <Helmet>
        <title>{c("meta_title", "Blog - Cloud Computing, Web Hosting & AI Insights | Infinitive Cloud")}</title>
        <meta name="description" content={c("meta_description", "Explore real-time articles, tutorials, and expert technology insights on cloud hosting, DevOps, AI workloads, and web development.")} />
        <meta name="keywords" content="cloud hosting blog, web development insights, AI infrastructure tutorials, tech articles India" />
        <link rel="canonical" href="https://infinitivecloud.com/blog" />
        <meta property="og:title" content={c("og_title", "Knowledge Hub & Tech Blog - Infinitive Cloud")} />
        <meta property="og:description" content={c("og_description", "Live tech insights, cloud infrastructure guides, and AI tutorials.")} />
        <meta property="og:url" content="https://infinitivecloud.com/blog" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content={ogImage} />
      </Helmet>
      
      <StructuredData data={breadcrumbSchema} />
      
      <Navigation />
      <main className="pt-24 pb-20">
        {/* Hero Section */}
        <section className="section-container mb-12">
          <div className="max-w-4xl mx-auto text-center animate-fade-in">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary font-bold text-xs mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              LIVE KNOWLEDGE HUB & ARTICLES
            </div>
            <h1 className="mb-6">
              {c("hero_heading") || <>Tech Insights & <span className="gradient-text">Cloud Knowledge</span></>}
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              {c("hero_subtext", "Expert guides, infrastructure tutorials, and architecture best practices powered directly by Infinitive Cloud engineers.")}
            </p>

            {/* Live Search Input */}
            <div className="relative max-w-xl mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search articles by title, topic, or technology..."
                className="pl-12 pr-4 h-13 text-base rounded-full border-2 border-primary/20 focus:border-primary bg-card/80 shadow-medium"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Category Pill Filters */}
        <section className="section-container mb-12">
          <div className="flex items-center justify-center gap-3 flex-wrap">
            {categoriesList.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold transition-all duration-200 ${
                    isSelected
                      ? "btn-gradient text-white shadow-medium scale-105"
                      : "bg-card hover:bg-muted text-foreground/80 border border-border"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{cat.name}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${isSelected ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"}`}>
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Featured Post (Only show on 'All' category when no search is active) */}
        {featuredPost && selectedCategory === "All" && !searchQuery && (
          <section className="section-container mb-16">
            <Card className="card-hover overflow-hidden border-2 border-primary/30 bg-gradient-to-br from-card via-card to-primary/5">
              <div className="grid md:grid-cols-2 gap-6 p-6 md:p-8 items-center">
                <div className="overflow-hidden rounded-xl h-64 md:h-80 relative">
                  <img
                    src={getBlogImage(featuredPost)}
                    alt={featuredPost.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 bg-primary text-white font-bold text-xs px-3 py-1 rounded-full shadow">
                    ⭐ FEATURED POST
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-primary/20 text-primary border border-primary/30">
                      {featuredPost.category || "General"}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground font-medium">
                      <Clock className="w-3.5 h-3.5" />
                      {featuredPost.readTime || 5} min read
                    </span>
                  </div>
                  <h2 className="text-2xl md:text-3xl font-black leading-tight hover:text-primary transition-colors cursor-pointer" onClick={() => setSelectedBlog(featuredPost)}>
                    {featuredPost.title}
                  </h2>
                  <p className="text-muted-foreground text-base leading-relaxed line-clamp-3">
                    {featuredPost.excerpt}
                  </p>
                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground font-semibold">
                      <User className="w-3.5 h-3.5 text-primary" />
                      <span>{featuredPost.author || "Admin"}</span>
                      <span>•</span>
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{formatDate(featuredPost.updatedAt)}</span>
                    </div>
                    <Button onClick={() => setSelectedBlog(featuredPost)} className="btn-gradient font-bold shadow-medium">
                      Read Full Article
                      <ArrowRight className="ml-2 w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          </section>
        )}

        {/* Articles Grid */}
        <section className="section-container">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Filter className="w-5 h-5 text-primary" />
              {selectedCategory === "All" ? "All Published Articles" : `${selectedCategory} Articles`}
              <span className="text-sm font-normal text-muted-foreground">({filteredBlogs.length})</span>
            </h3>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <Card key={n} className="animate-pulse h-72 bg-card/60 rounded-xl" />
              ))}
            </div>
          ) : filteredBlogs.length === 0 ? (
            <div className="text-center py-16 bg-card/40 rounded-2xl border border-dashed border-border">
              <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-bold mb-2">No articles found</h3>
              <p className="text-muted-foreground mb-6">
                Try adjusting your search criteria or switching categories.
              </p>
              <Button onClick={() => { setSearchQuery(""); setSelectedCategory("All"); }} variant="outline">
                Clear Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredBlogs.map((blog, index) => (
                <Card
                  key={blog.id || index}
                  className="card-hover flex flex-col justify-between overflow-hidden border border-border/60 hover:border-primary/50 transition-all duration-300 group"
                >
                  <div>
                    <div className="h-48 overflow-hidden relative">
                      <img
                        src={getBlogImage(blog)}
                        alt={blog.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <CardHeader className="pt-5">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                          {blog.category || "General"}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground font-medium">
                          <Clock className="w-3.5 h-3.5" />
                          {blog.readTime || 5} min read
                        </span>
                      </div>
                      <CardTitle className="text-xl group-hover:text-primary transition-colors cursor-pointer line-clamp-2" onClick={() => setSelectedBlog(blog)}>
                        {blog.title}
                      </CardTitle>
                      <CardDescription className="line-clamp-3 text-sm">
                        {blog.excerpt}
                      </CardDescription>
                    </CardHeader>
                  </div>

                  <CardContent className="pt-0">
                    {blog.tags && blog.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {blog.tags.slice(0, 3).map((t) => (
                          <span key={t} className="text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground">
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{formatDate(blog.updatedAt)}</span>
                      </div>
                      <span className="font-semibold text-foreground/80">{blog.author || "Admin"}</span>
                    </div>
                    <Button onClick={() => setSelectedBlog(blog)} variant="outline" className="w-full border-primary/30 hover:bg-primary/10 font-bold text-sm">
                      Read Article
                      <ArrowRight className="ml-2 w-4 h-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Article Full View Modal */}
        {selectedBlog && (
          <Dialog open={!!selectedBlog} onOpenChange={() => setSelectedBlog(null)}>
            <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto p-6 md:p-8">
              <DialogHeader className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-primary/20 text-primary border border-primary/30">
                    {selectedBlog.category || "General"}
                  </span>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground font-medium">
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {selectedBlog.readTime || 5} min read</span>
                    <span>•</span>
                    <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {formatDate(selectedBlog.updatedAt)}</span>
                  </div>
                </div>
                <DialogTitle className="text-2xl md:text-3xl font-black text-foreground">
                  {selectedBlog.title}
                </DialogTitle>
                <DialogDescription className="text-base text-muted-foreground">
                  {selectedBlog.excerpt}
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-xl overflow-hidden my-4 max-h-80 border border-border">
                <img src={getBlogImage(selectedBlog)} alt={selectedBlog.title} className="w-full h-full object-cover" />
              </div>

              <div
                className="prose prose-invert max-w-none py-4 text-foreground/90 leading-relaxed font-sans"
                dangerouslySetInnerHTML={{ __html: selectedBlog.content || selectedBlog.excerpt }}
              />

              {selectedBlog.tags && selectedBlog.tags.length > 0 && (
                <div className="pt-4 border-t border-border flex items-center gap-2 flex-wrap">
                  <Tag className="w-4 h-4 text-primary" />
                  {selectedBlog.tags.map((t) => (
                    <span key={t} className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </DialogContent>
          </Dialog>
        )}

        {/* Newsletter Subscription */}
        <section className="section-container mt-20">
          <Card className="bg-gradient-to-br from-primary/10 via-accent/10 to-background border-2 border-primary/20">
            <CardContent className="pt-12 pb-12 text-center">
              <h2 className="mb-4">Stay Ahead in Cloud & AI</h2>
              <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
                Subscribe to the Infinitive Cloud technical newsletter for weekly infrastructure optimization tips and AI release guides.
              </p>
              <Link to="/contact">
                <Button size="lg" className="btn-gradient text-white font-bold px-8 shadow-medium">
                  Subscribe to Knowledge Base
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Blog;
