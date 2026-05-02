import React, { useEffect, useState } from "react";
import api, { formatINR } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { useSearchParams, Link } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { Button } from "../components/ui/button";
import { Package, User as UserIcon } from "lucide-react";

const Account = () => {
  const { user, logout } = useAuth();
  const [params] = useSearchParams();
  const initialTab = params.get("tab") === "orders" ? "orders" : "profile";
  const [tab, setTab] = useState(initialTab);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    api.get("/orders").then(({ data }) => setOrders(data));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display font-extrabold text-3xl sm:text-4xl">My account</h1>
      <p className="text-kawaii-muted mt-1">Welcome back, {user?.name}</p>

      <Tabs value={tab} onValueChange={setTab} className="mt-8">
        <TabsList className="rounded-full bg-[#FFF5F7] p-1">
          <TabsTrigger value="profile" data-testid="acc-tab-profile" className="rounded-full data-[state=active]:bg-white data-[state=active]:text-kawaii-primary font-bold">Profile</TabsTrigger>
          <TabsTrigger value="orders" data-testid="acc-tab-orders" className="rounded-full data-[state=active]:bg-white data-[state=active]:text-kawaii-primary font-bold">My orders</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-6">
          <div className="bg-white border border-[#FCE7F3] rounded-3xl p-6 sm:p-8 space-y-3">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#FFF5F7] flex items-center justify-center"><UserIcon className="w-6 h-6 text-kawaii-primary" /></div>
              <div>
                <p className="font-display font-bold text-lg">{user?.name}</p>
                <p className="text-sm text-kawaii-muted">{user?.email}</p>
              </div>
            </div>
            <p className="text-xs text-kawaii-muted">Auth provider: {user?.auth_provider} · Role: {user?.role}</p>
            <Button onClick={logout} variant="outline" data-testid="account-logout" className="rounded-full border-2 mt-2">Logout</Button>
          </div>
        </TabsContent>

        <TabsContent value="orders" className="mt-6">
          {orders.length === 0 ? (
            <div className="bg-white border border-[#FCE7F3] rounded-3xl p-10 text-center">
              <Package className="w-10 h-10 text-kawaii-primary mx-auto" />
              <p className="font-display font-semibold mt-3">No orders yet</p>
              <Link to="/"><Button className="rounded-full mt-4 bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold px-8">Start shopping</Button></Link>
            </div>
          ) : (
            <div className="space-y-4" data-testid="account-orders-list">
              {orders.map((o) => (
                <div key={o.id} data-testid={`order-${o.id}`} className="bg-white border border-[#FCE7F3] rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex -space-x-3">
                    {o.items?.slice(0, 3).map((it) => (
                      <img key={it.product_id} src={it.image} alt={it.name} className="w-14 h-14 rounded-2xl object-cover border-2 border-white" />
                    ))}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-display font-bold">{o.id}</p>
                    <p className="text-xs text-kawaii-muted">{new Date(o.created_at).toLocaleString("en-IN")}</p>
                    <p className="text-xs mt-1"><span className="px-2 py-0.5 bg-[#FFF5F7] text-kawaii-primary rounded-full font-bold">{o.status}</span></p>
                  </div>
                  <div className="text-right">
                    <p className="font-display font-bold text-kawaii-primary">{formatINR(o.total)}</p>
                    <Link to={`/track?id=${o.id}`} className="text-xs font-semibold underline underline-offset-4 decoration-kawaii-primary">Track</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Account;
