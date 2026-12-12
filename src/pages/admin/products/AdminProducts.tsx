import { useEffect, useState } from "react";
import { useAdmin } from "@/contexts/AdminContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Loader2,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Package,
  DollarSign,
  Server,
  Cloud,
  HardDrive,
  Shield,
  Globe,
  Edit,
  X,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { whmcsApi } from "@/lib/whmcs-api";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

interface Product {
  pid: number;
  gid: number;
  name: string;
  description: string;
  type: string;
  hidden: number;
  showonorder: number;
  paytype: string;
  price: number;
  setupfee: number;
}

interface ProductGroup {
  gid: number;
  name: string;
  description: string;
  products: Product[];
}

type ProductCategory = "shared" | "vps" | "dedicated" | "cloud" | "ssl" | "domains";

const categoryConfig: Record<ProductCategory, { label: string; icon: any; color: string }> = {
  shared: { label: "Shared Hosting", icon: Server, color: "bg-blue-500" },
  vps: { label: "VPS Hosting", icon: HardDrive, color: "bg-green-500" },
  dedicated: { label: "Dedicated Servers", icon: Server, color: "bg-purple-500" },
  cloud: { label: "Cloud Servers", icon: Cloud, color: "bg-orange-500" },
  ssl: { label: "SSL Certificates", icon: Shield, color: "bg-red-500" },
  domains: { label: "Domains", icon: Globe, color: "bg-cyan-500" },
};

const AdminProducts = () => {
  const { toast } = useToast();
  const { token } = useAdmin();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [products, setProducts] = useState<ProductGroup[]>([]);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<ProductCategory>("shared");

  useEffect(() => {
    if (token) {
      whmcsApi.setToken(token);
    }
    loadProducts();
  }, [token]);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const response = await whmcsApi.getProducts() as { success: boolean; data?: { products?: any; groups?: any } };
      if (response.success && response.data?.products) {
        // Group products by category (simplified - in reality you'd map by gid)
        const grouped: ProductGroup[] = [];
        const productGroups = response.data.groups || {};

        Object.keys(productGroups).forEach((gid: string) => {
          const group = productGroups[gid];
          grouped.push({
            gid: parseInt(gid),
            name: group.name,
            description: group.description,
            products: group.products || [],
          });
        });

        setProducts(grouped);
      }
    } catch (error: any) {
      toast({
        title: "Error loading products",
        description: error.message,
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setEditDialogOpen(true);
  };

  const handleSaveProduct = async () => {
    if (!editingProduct || !token) return;

    setSaving(true);
    try {
      const updates = {
        name: editingProduct.name,
        description: editingProduct.description,
        price: editingProduct.price,
        setupfee: editingProduct.setupfee,
      };

      await whmcsApi.updateProduct(editingProduct.pid, updates);

      toast({
        title: "Product updated",
        description: `${editingProduct.name} has been updated successfully`,
      });

      setEditDialogOpen(false);
      setEditingProduct(null);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);

      // Reload products
      loadProducts();
    } catch (error: any) {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive",
      });
    }
    setSaving(false);
  };

  const handleUpdatePricing = async (pid: number, pricing: any) => {
    try {
      await whmcsApi.updateProductPricing(pid, pricing);
      toast({
        title: "Pricing updated",
        description: "Product pricing has been updated successfully",
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error: any) {
      toast({
        title: "Pricing update failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getCategoryProducts = () => {
    // This is a simplified mapping - you'd need to map actual WHMCS group IDs to categories
    const categoryGroupMap: Record<ProductCategory, number[]> = {
      shared: [1],
      vps: [3],
      dedicated: [4],
      cloud: [2],
      ssl: [5],
      domains: [6],
    };

    return products.filter(p => categoryGroupMap[activeCategory].includes(p.gid));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Products Management</h1>
          <p className="text-slate-400 text-sm mt-1">
            Manage hosting products, pricing, and configurations via WHMCS
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadProducts}
            disabled={loading}
            className="border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Reload
          </Button>
          {saved && (
            <Button
              size="sm"
              className="btn-gradient font-bold"
              disabled
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Saved!
            </Button>
          )}
        </div>
      </div>

      <Card className="bg-blue-500/5 border-blue-500/20">
        <CardContent className="p-4 flex gap-3">
          <AlertCircle className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
          <p className="text-blue-300 text-xs leading-relaxed">
            All changes made here are synced directly to WHMCS. Products, pricing, and configurations
            are managed through the WHMCS API and will be reflected on your website automatically.
          </p>
        </CardContent>
      </Card>

      <Tabs value={activeCategory} onValueChange={(v) => setActiveCategory(v as ProductCategory)}>
        <TabsList className="grid grid-cols-3 md:grid-cols-6 gap-2 bg-transparent">
          {(Object.keys(categoryConfig) as ProductCategory[]).map((category) => {
            const Config = categoryConfig[category];
            return (
              <TabsTrigger
                key={category}
                value={category}
                className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary data-[state=active]:border-primary/30 border border-transparent rounded-lg px-3 py-2 text-sm font-medium transition-all"
              >
                <Config.icon className="w-4 h-4 mr-2" />
                {Config.label}
              </TabsTrigger>
            );
          })}
        </TabsList>

        {Object.keys(categoryConfig).map((category) => (
          <TabsContent key={category} value={category} className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {getCategoryProducts().length === 0 ? (
                <Card className="bg-slate-800/50 border-slate-700 col-span-full">
                  <CardContent className="p-8 text-center">
                    <Package className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                    <p className="text-slate-400">No products found in this category</p>
                    <p className="text-slate-500 text-sm mt-2">
                      Products are managed in WHMCS. Make sure they're configured correctly.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                getCategoryProducts().flatMap(group => group.products).map((product) => (
                  <Card
                    key={product.pid}
                    className="bg-slate-800/50 border-slate-700 hover:border-slate-600 transition-all"
                  >
                    <CardHeader className="pb-3 pt-4 px-5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Package className="w-4 h-4 text-primary" />
                          <CardTitle className="text-white text-base font-black">
                            {product.name}
                          </CardTitle>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditProduct(product)}
                          className="h-8 w-8 p-0"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="px-5 pb-5 space-y-3">
                      <div className="text-sm text-slate-400 line-clamp-2">
                        {product.description}
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-primary" />
                        <span className="text-white font-bold">
                          ₹{product.price?.toLocaleString("en-IN") || "0"}/mo
                        </span>
                        {product.setupfee > 0 && (
                          <span className="text-slate-500 text-xs">
                            + ₹{product.setupfee.toLocaleString("en-IN")} setup
                          </span>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <span className={`text-[10px] px-2 py-1 rounded-full ${product.hidden ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
                          {product.hidden ? 'Hidden' : 'Visible'}
                        </span>
                        <span className="text-[10px] px-2 py-1 rounded-full bg-slate-700 text-slate-300 capitalize">
                          {product.paytype}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {/* Edit Product Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">Edit Product</DialogTitle>
          </DialogHeader>
          {editingProduct && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-slate-300">Product Name</Label>
                <Input
                  value={editingProduct.name}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, name: e.target.value })
                  }
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Description</Label>
                <textarea
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      description: e.target.value,
                    })
                  }
                  className="w-full min-h-[100px] bg-slate-800 border-slate-700 text-white rounded-md p-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-slate-300">Monthly Price (₹)</Label>
                  <Input
                    type="number"
                    value={editingProduct.price || 0}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        price: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-300">Setup Fee (₹)</Label>
                  <Input
                    type="number"
                    value={editingProduct.setupfee || 0}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        setupfee: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              className="border-slate-700 text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveProduct}
              disabled={saving}
              className="btn-gradient font-bold"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminProducts;