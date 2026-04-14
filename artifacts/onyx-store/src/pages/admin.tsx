import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useListProducts, useCreateProduct, useUpdateProduct, useDeleteProduct, useListCategories, useCreateCategory, useGetStoreStats, getListProductsQueryKey, getGetStoreStatsQueryKey, setAuthTokenGetter } from "@workspace/api-client-react";
import { CreateProductBodySection } from "@workspace/api-client-react/src/generated/api.schemas";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Edit, Trash2, LayoutDashboard, Package, Tags, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";

const ADMIN_PHONE = "01214540370";
const ADMIN_PASSWORD = "015512705935mki";

export default function Admin() {
  const { user, logout: authLogout } = useAuth();
  const [, navigate] = useLocation();

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (user?.isAdmin) return true;
    return localStorage.getItem("onyx_admin_auth") === "true";
  });
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [activeTab, setActiveTab] = useState<"dashboard" | "products" | "categories">("dashboard");
  const [loginError, setLoginError] = useState("");

  useEffect(() => {
    if (user?.isAdmin) {
      setIsAuthenticated(true);
      localStorage.setItem("onyx_admin_auth", "true");
    }
  }, [user]);

  useEffect(() => {
    if (isAuthenticated) {
      setAuthTokenGetter(() => "ONYX_ADMIN_2024");
    }
    return () => { setAuthTokenGetter(null); };
  }, [isAuthenticated]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const cleanPhone = phone.replace(/\s/g, "");
    if (cleanPhone === ADMIN_PHONE && password === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      localStorage.setItem("onyx_admin_auth", "true");
      setAuthTokenGetter(() => "ONYX_ADMIN_2024");
    } else {
      setLoginError("رقم الهاتف أو كلمة المرور غير صحيحة");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("onyx_admin_auth");
    setIsAuthenticated(false);
    authLogout();
    navigate("/");
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6" dir="rtl">
        <form onSubmit={handleLogin} className="w-full max-w-sm space-y-6 bg-zinc-900 p-8 border border-white/10">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-black uppercase tracking-widest text-white">ONYX</h1>
            <p className="text-white font-bold mt-1 text-lg uppercase tracking-widest">Admin Panel</p>
            <p className="text-gray-500 mt-2 text-sm">منطقة مقيدة</p>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-widest text-gray-400 mb-2">رقم الهاتف</label>
              <Input
                type="tel"
                placeholder="01XXXXXXXXX"
                value={phone}
                onChange={e => { setPhone(e.target.value); setLoginError(""); }}
                className="bg-black border-white/20 text-white text-center tracking-widest"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-widest text-gray-400 mb-2">كلمة المرور</label>
              <Input
                type="password"
                placeholder="••••••••••••"
                value={password}
                onChange={e => { setPassword(e.target.value); setLoginError(""); }}
                className="bg-black border-white/20 text-white text-center tracking-[0.2em]"
              />
            </div>
            {loginError && (
              <p className="text-red-400 text-xs text-center">{loginError}</p>
            )}
          </div>
          <Button type="submit" className="w-full bg-white text-black hover:bg-gray-200 uppercase tracking-widest font-bold">
            دخول
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white pt-24 px-6 flex flex-col md:flex-row gap-8">
      {/* Sidebar */}
      <div className="w-full md:w-64 shrink-0 border-r border-white/10 md:pr-8 space-y-2">
        <h2 className="text-2xl font-black uppercase tracking-widest mb-8 text-white">ONYX Admin</h2>
        
        <button
          onClick={() => setActiveTab("dashboard")}
          className={`flex items-center gap-3 w-full p-3 text-left uppercase tracking-wider text-sm font-bold transition-colors ${activeTab === "dashboard" ? "bg-white text-black" : "text-gray-400 hover:text-white"}`}
        >
          <LayoutDashboard size={18} /> Dashboard
        </button>
        
        <button
          onClick={() => setActiveTab("products")}
          className={`flex items-center gap-3 w-full p-3 text-left uppercase tracking-wider text-sm font-bold transition-colors ${activeTab === "products" ? "bg-white text-black" : "text-gray-400 hover:text-white"}`}
        >
          <Package size={18} /> Products
        </button>
        
        <button
          onClick={() => setActiveTab("categories")}
          className={`flex items-center gap-3 w-full p-3 text-left uppercase tracking-wider text-sm font-bold transition-colors ${activeTab === "categories" ? "bg-white text-black" : "text-gray-400 hover:text-white"}`}
        >
          <Tags size={18} /> Categories
        </button>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full p-3 text-left uppercase tracking-wider text-sm font-bold text-red-500 hover:bg-red-500 hover:text-white transition-colors mt-auto pt-12"
        >
          <LogOut size={18} /> Logout
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 pb-24">
        {activeTab === "dashboard" && <DashboardTab />}
        {activeTab === "products" && <ProductsTab />}
        {activeTab === "categories" && <CategoriesTab />}
      </div>
    </div>
  );
}

function DashboardTab() {
  const { data: stats, isLoading } = useGetStoreStats();

  if (isLoading) return <div className="flex justify-center py-12"><Loader2 className="animate-spin w-8 h-8" /></div>;
  if (!stats) return null;

  return (
    <div className="space-y-8">
      <h2 className="text-3xl font-black uppercase tracking-widest mb-8">Store Overview</h2>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard title="Total Products" value={stats.totalProducts} />
        <StatCard title="New Collection" value={stats.newCollectionCount} />
        <StatCard title="Best Sellers" value={stats.bestSellersCount} />
        <StatCard title="Limited Edition" value={stats.limitedEditionCount} />
        <StatCard title="Out of Stock" value={stats.outOfStockCount} critical={stats.outOfStockCount > 0} />
      </div>
    </div>
  );
}

function StatCard({ title, value, critical = false }: { title: string, value: number, critical?: boolean }) {
  return (
    <div className={`p-6 border ${critical ? 'border-red-500/50 bg-red-950/20' : 'border-white/10 bg-zinc-900/50'}`}>
      <h3 className="text-sm uppercase tracking-widest text-gray-500 mb-2">{title}</h3>
      <p className={`text-4xl font-black font-mono ${critical ? 'text-red-500' : 'text-white'}`}>{value}</p>
    </div>
  );
}

function CategoriesTab() {
  const { data: categories, isLoading } = useListCategories();
  const createCategory = useCreateCategory();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !slug) return;

    createCategory.mutate({ data: { name, slug } }, {
      onSuccess: () => {
        toast.success("Category created");
        setName("");
        setSlug("");
        window.location.reload(); 
      }
    });
  };

  return (
    <div className="space-y-12">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-black uppercase tracking-widest">Categories</h2>
      </div>

      <div className="grid md:grid-cols-2 gap-12">
        <div className="space-y-4">
          <h3 className="text-xl font-bold uppercase tracking-widest mb-4">Existing Categories</h3>
          {isLoading ? <Loader2 className="animate-spin w-6 h-6" /> : (
            <ul className="space-y-2">
              {categories?.categories.map(cat => (
                <li key={cat.id} className="p-4 border border-white/10 bg-zinc-900 flex justify-between items-center">
                  <span className="font-bold">{cat.name}</span>
                  <span className="text-gray-500 font-mono text-sm">{cat.slug}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 className="text-xl font-bold uppercase tracking-widest mb-4">Add New</h3>
          <form onSubmit={handleCreate} className="space-y-4 bg-zinc-900 p-6 border border-white/10">
            <div>
              <label className="block text-xs uppercase tracking-widest text-gray-400 mb-2">Name</label>
              <Input value={name} onChange={e => setName(e.target.value)} className="bg-black border-white/20" />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-widest text-gray-400 mb-2">Slug</label>
              <Input value={slug} onChange={e => setSlug(e.target.value)} className="bg-black border-white/20" />
            </div>
            <Button type="submit" disabled={createCategory.isPending} className="w-full bg-white text-black hover:bg-gray-200">
              {createCategory.isPending ? <Loader2 className="animate-spin" /> : "Create Category"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

const productSchema = z.object({
  name: z.string().min(1, "Name required"),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "Price must be positive"),
  imageUrl: z.string().url("Must be valid URL"),
  category: z.string().min(1, "Category required"),
  section: z.enum(["new_collection", "best_sellers", "limited_edition"]),
  inStock: z.boolean().default(true),
  limitedEditionExpiry: z.string().optional().nullable(),
});

type ProductFormValues = z.infer<typeof productSchema>;

function ProductsTab() {
  const { data: productsData, isLoading } = useListProducts();
  const deleteProduct = useDeleteProduct();
  const queryClient = useQueryClient();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<any>(null);

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this product?")) {
      deleteProduct.mutate({ id }, {
        onSuccess: () => {
          toast.success("Product deleted");
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStoreStatsQueryKey() });
        }
      });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <h2 className="text-3xl font-black uppercase tracking-widest">Products</h2>
        
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="bg-white text-black hover:bg-gray-200 uppercase tracking-widest font-bold rounded-none">
              <Plus className="mr-2" size={16} /> Add Product
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] bg-zinc-950 border-white/20 text-white max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black uppercase tracking-widest">New Product</DialogTitle>
            </DialogHeader>
            <ProductForm onSuccess={() => setIsAddOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="animate-spin w-8 h-8" /></div>
      ) : (
        <div className="border border-white/10 rounded-none overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900 border-b border-white/10 uppercase tracking-widest text-xs text-gray-400">
              <tr>
                <th className="p-4">Product</th>
                <th className="p-4">Price</th>
                <th className="p-4">Section</th>
                <th className="p-4">Stock</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {productsData?.products.map((product) => (
                <tr key={product.id} className="hover:bg-zinc-900/50 transition-colors">
                  <td className="p-4 flex items-center gap-4">
                    <img src={product.imageUrl} alt={product.name} className="w-12 h-16 object-cover bg-zinc-800" />
                    <div>
                      <p className="font-bold uppercase">{product.name}</p>
                      <p className="text-gray-500 text-xs">{product.category}</p>
                    </div>
                  </td>
                  <td className="p-4 font-mono">{product.price} EGP</td>
                  <td className="p-4">
                    <span className="bg-white/10 px-2 py-1 text-xs uppercase tracking-wider">{product.section.replace("_", " ")}</span>
                  </td>
                  <td className="p-4">
                    {product.inStock ? (
                      <span className="text-green-500 font-bold uppercase text-xs tracking-wider">In Stock</span>
                    ) : (
                      <span className="text-red-500 font-bold uppercase text-xs tracking-wider">Out</span>
                    )}
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <Dialog open={editProduct?.id === product.id} onOpenChange={open => !open && setEditProduct(null)}>
                      <DialogTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={() => setEditProduct(product)} className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-none">
                          <Edit size={16} />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[600px] bg-zinc-950 border-white/20 text-white max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle className="text-2xl font-black uppercase tracking-widest">Edit Product</DialogTitle>
                        </DialogHeader>
                        <ProductForm onSuccess={() => setEditProduct(null)} initialData={product} />
                      </DialogContent>
                    </Dialog>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(product.id)} className="text-red-500 hover:text-red-400 hover:bg-red-500/10 rounded-none">
                      <Trash2 size={16} />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ProductForm({ onSuccess, initialData }: { onSuccess: () => void, initialData?: any }) {
  const { data: categories } = useListCategories();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const queryClient = useQueryClient();

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: initialData || {
      name: "",
      description: "",
      price: 0,
      imageUrl: "",
      category: "",
      section: "new_collection",
      inStock: true,
      limitedEditionExpiry: "",
    },
  });

  const onSubmit = (data: ProductFormValues) => {
    const payload = {
      ...data,
      limitedEditionExpiry: data.section === "limited_edition" && data.limitedEditionExpiry ? new Date(data.limitedEditionExpiry).toISOString() : null
    };

    if (initialData) {
      updateProduct.mutate({ id: initialData.id, data: payload }, {
        onSuccess: () => {
          toast.success("Product updated");
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          onSuccess();
        }
      });
    } else {
      createProduct.mutate({ data: payload }, {
        onSuccess: () => {
          toast.success("Product created");
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStoreStatsQueryKey() });
          onSuccess();
        }
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="col-span-2">
                <FormLabel className="text-xs uppercase tracking-widest text-gray-400">Name</FormLabel>
                <FormControl>
                  <Input {...field} className="bg-black border-white/20 rounded-none" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="price"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs uppercase tracking-widest text-gray-400">Price (EGP)</FormLabel>
                <FormControl>
                  <Input type="number" {...field} className="bg-black border-white/20 rounded-none" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs uppercase tracking-widest text-gray-400">Category</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="bg-black border-white/20 rounded-none">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="bg-zinc-900 border-white/20 text-white rounded-none">
                    {categories?.categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.slug} className="focus:bg-zinc-800">{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="section"
            render={({ field }) => (
              <FormItem className="col-span-2 sm:col-span-1">
                <FormLabel className="text-xs uppercase tracking-widest text-gray-400">Section</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="bg-black border-white/20 rounded-none">
                      <SelectValue placeholder="Select section" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="bg-zinc-900 border-white/20 text-white rounded-none">
                    <SelectItem value="new_collection" className="focus:bg-zinc-800">New Collection</SelectItem>
                    <SelectItem value="best_sellers" className="focus:bg-zinc-800">Best Sellers</SelectItem>
                    <SelectItem value="limited_edition" className="focus:bg-zinc-800">Limited Edition</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="imageUrl"
            render={({ field }) => (
              <FormItem className="col-span-2">
                <FormLabel className="text-xs uppercase tracking-widest text-gray-400">Image URL</FormLabel>
                <FormControl>
                  <Input {...field} className="bg-black border-white/20 rounded-none" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {form.watch("section") === "limited_edition" && (
            <FormField
              control={form.control}
              name="limitedEditionExpiry"
              render={({ field }) => (
                <FormItem className="col-span-2">
                  <FormLabel className="text-xs uppercase tracking-widest text-gray-400">Expiry Date</FormLabel>
                  <FormControl>
                    <Input type="datetime-local" {...field} value={field.value || ""} className="bg-black border-white/20 rounded-none" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem className="col-span-2">
                <FormLabel className="text-xs uppercase tracking-widest text-gray-400">Description</FormLabel>
                <FormControl>
                  <Textarea {...field} className="bg-black border-white/20 rounded-none min-h-[100px]" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="inStock"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-none border border-white/20 bg-black p-4 col-span-2">
                <div className="space-y-0.5">
                  <FormLabel className="text-base uppercase tracking-widest font-bold">In Stock</FormLabel>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" className="w-full bg-white text-black hover:bg-gray-200 uppercase tracking-widest font-bold rounded-none h-12" disabled={createProduct.isPending || updateProduct.isPending}>
          {(createProduct.isPending || updateProduct.isPending) ? <Loader2 className="animate-spin" /> : "Save Product"}
        </Button>
      </form>
    </Form>
  );
}
