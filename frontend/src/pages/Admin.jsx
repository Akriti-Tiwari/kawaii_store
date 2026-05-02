import React, { useEffect, useState } from "react";
import api, { formatINR } from "../lib/api";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Pencil, Trash2, Plus, Package, IndianRupee, Boxes } from "lucide-react";
import { toast } from "sonner";

const STATUSES = ["Order Placed", "Confirmed", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];
const CATEGORIES = ["Bags", "Stationery", "Calculators"];

const empty = { name: "", category: "Bags", description: "", price: 0, stock: 100, image: "", featured: false };

const Admin = () => {
  const [stats, setStats] = useState({ total_products: 0, total_orders: 0, total_revenue: 0 });
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);

  const refresh = async () => {
    const [s, p, o] = await Promise.all([
      api.get("/admin/stats"),
      api.get("/products"),
      api.get("/admin/orders"),
    ]);
    setStats(s.data);
    setProducts(p.data);
    setOrders(o.data);
  };

  useEffect(() => { refresh(); }, []);

  const startEdit = (p) => { setEditing(p.id); setForm({ ...p }); };
  const startNew = () => { setEditing("new"); setForm(empty); };
  const cancel = () => { setEditing(null); setForm(empty); };

  const submit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, price: Number(form.price), stock: Number(form.stock) };
      if (editing === "new") {
        await api.post("/products", payload);
        toast("Product created");
      } else {
        await api.put(`/products/${editing}`, payload);
        toast("Product updated");
      }
      cancel();
      refresh();
    } catch (err) {
      toast(err?.response?.data?.detail || "Save failed");
    }
  };

  const del = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    await api.delete(`/products/${id}`);
    toast("Product deleted");
    refresh();
  };

  const updateStatus = async (orderId, status) => {
    await api.put(`/admin/orders/${orderId}/status`, { status });
    toast("Order status updated");
    refresh();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-10">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl">Admin dashboard</h1>
          <p className="text-kawaii-muted mt-1">Manage your kawaii empire ✨</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mt-8" data-testid="admin-stats">
        <Stat icon={Boxes} label="Products" value={stats.total_products} />
        <Stat icon={Package} label="Orders" value={stats.total_orders} />
        <Stat icon={IndianRupee} label="Revenue" value={formatINR(stats.total_revenue)} />
      </div>

      <Tabs defaultValue="products" className="mt-10">
        <TabsList className="rounded-full bg-[#FFF5F7] p-1">
          <TabsTrigger value="products" className="rounded-full data-[state=active]:bg-white font-bold">Products</TabsTrigger>
          <TabsTrigger value="orders" className="rounded-full data-[state=active]:bg-white font-bold">Orders</TabsTrigger>
        </TabsList>

        <TabsContent value="products" className="mt-6">
          <div className="flex justify-end mb-4">
            <Button onClick={startNew} data-testid="new-product-btn" className="rounded-full bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold">
              <Plus className="w-4 h-4 mr-2" /> Add product
            </Button>
          </div>
          {editing && (
            <form onSubmit={submit} className="bg-white border border-[#FCE7F3] rounded-3xl p-6 mb-6 grid sm:grid-cols-2 gap-4" data-testid="product-form">
              <div><Label>Name</Label><Input data-testid="pf-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="rounded-2xl mt-1" /></div>
              <div>
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger data-testid="pf-cat" className="rounded-2xl mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Price (₹)</Label><Input data-testid="pf-price" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required className="rounded-2xl mt-1" /></div>
              <div><Label>Stock</Label><Input data-testid="pf-stock" type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required className="rounded-2xl mt-1" /></div>
              <div className="sm:col-span-2"><Label>Image URL</Label><Input data-testid="pf-image" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} required className="rounded-2xl mt-1" /></div>
              <div className="sm:col-span-2"><Label>Description</Label><Textarea data-testid="pf-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required className="rounded-2xl mt-1" rows={3} /></div>
              <label className="flex items-center gap-2 sm:col-span-2"><input type="checkbox" checked={!!form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Featured</label>
              <div className="sm:col-span-2 flex gap-3">
                <Button type="submit" data-testid="pf-save" className="rounded-full bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold">Save</Button>
                <Button type="button" variant="outline" onClick={cancel} className="rounded-full border-2">Cancel</Button>
              </div>
            </form>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="admin-products">
            {products.map((p) => (
              <div key={p.id} className="bg-white border border-[#FCE7F3] rounded-3xl p-4 flex gap-3">
                <img src={p.image} alt={p.name} className="w-20 h-20 rounded-2xl object-cover bg-[#FFF5F7]" />
                <div className="flex-1 min-w-0">
                  <p className="font-display font-bold truncate">{p.name}</p>
                  <p className="text-xs text-kawaii-muted">{p.category} · stock {p.stock}</p>
                  <p className="text-kawaii-primary font-bold mt-1">{formatINR(p.price)}</p>
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => startEdit(p)} data-testid={`edit-${p.id}`} className="p-1.5 rounded-full hover:bg-[#FFF5F7]"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => del(p.id)} data-testid={`del-${p.id}`} className="p-1.5 rounded-full hover:bg-red-50 text-red-500"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="orders" className="mt-6">
          <div className="space-y-3" data-testid="admin-orders">
            {orders.length === 0 && <p className="text-kawaii-muted">No orders yet.</p>}
            {orders.map((o) => (
              <div key={o.id} className="bg-white border border-[#FCE7F3] rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-display font-bold">{o.id}</p>
                  <p className="text-xs text-kawaii-muted">{o.address?.name} · {o.address?.city}, {o.address?.state} · {new Date(o.created_at).toLocaleString("en-IN")}</p>
                  <p className="text-sm mt-1">{o.items?.length} items · <span className="font-bold text-kawaii-primary">{formatINR(o.total)}</span></p>
                </div>
                <Select value={o.status} onValueChange={(v) => updateStatus(o.id, v)}>
                  <SelectTrigger data-testid={`status-${o.id}`} className="rounded-full w-56"><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

const Stat = ({ icon: Icon, label, value }) => (
  <div className="bg-white border border-[#FCE7F3] rounded-3xl p-6">
    <div className="flex items-center justify-between">
      <p className="text-xs uppercase tracking-[0.25em] text-kawaii-muted font-bold">{label}</p>
      <div className="w-10 h-10 rounded-2xl bg-[#FFF5F7] flex items-center justify-center"><Icon className="w-5 h-5 text-kawaii-primary" /></div>
    </div>
    <p className="font-display font-extrabold text-3xl mt-3">{value}</p>
  </div>
);

export default Admin;
