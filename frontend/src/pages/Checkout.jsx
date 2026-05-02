import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../contexts/StoreContext";
import { useAuth } from "../contexts/AuthContext";
import api, { formatINR } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { toast } from "sonner";

const SHIPPING_FEE = 49;

const Checkout = () => {
  const { cart, cartSubtotal, clearCart } = useStore();
  const { user } = useAuth();
  const navigate = useNavigate();
  const shipping = cart.length > 0 && cartSubtotal < 999 ? SHIPPING_FEE : 0;
  const total = cartSubtotal + shipping;

  const [form, setForm] = useState({
    name: user?.name || "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const upd = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const placeOrder = async () => {
    if (cart.length === 0) {
      toast("Cart is empty");
      return;
    }
    for (const k of ["name", "phone", "address", "city", "state", "pincode"]) {
      if (!form[k].trim()) {
        toast("Please fill all delivery fields");
        return;
      }
    }
    if (!/^\d{10}$/.test(form.phone)) {
      toast("Phone must be 10 digits");
      return;
    }
    if (!/^\d{6}$/.test(form.pincode)) {
      toast("Pincode must be 6 digits");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post("/orders/create", {
        items: cart.map((c) => ({ product_id: c.product_id, quantity: c.quantity })),
        address: form,
        shipping_fee: shipping,
      });
      const order = data.order;
      const rzp = data.razorpay;

      if (rzp?.enabled && window.Razorpay && rzp.key_id) {
        const options = {
          key: rzp.key_id,
          amount: rzp.amount_paise,
          currency: rzp.currency,
          name: "Kawaii Store",
          description: `Order ${order.id}`,
          order_id: rzp.order_id,
          prefill: { name: form.name, contact: form.phone, email: user?.email || "" },
          theme: { color: "#FFB6C1" },
          handler: async (resp) => {
            try {
              await api.post("/orders/verify", {
                order_id: order.id,
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
              });
              clearCart();
              navigate(`/order-confirmation/${order.id}`);
            } catch {
              toast("Payment verification failed");
            }
          },
          modal: { ondismiss: () => setSubmitting(false) },
        };
        const r = new window.Razorpay(options);
        r.open();
      } else {
        // Mock payment
        await api.post("/orders/verify", { order_id: order.id, mock: true });
        clearCart();
        navigate(`/order-confirmation/${order.id}`);
      }
    } catch (e) {
      toast(e?.response?.data?.detail || "Failed to place order");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-10">
      <h1 className="font-display font-extrabold text-3xl sm:text-4xl">Checkout</h1>

      <div className="grid lg:grid-cols-3 gap-10 mt-10">
        <div className="lg:col-span-2 bg-white border border-[#FCE7F3] rounded-3xl p-6 sm:p-8">
          <h2 className="font-display font-bold text-xl">Delivery address</h2>
          <p className="text-sm text-kawaii-muted mt-1">We currently ship within India only 🇮🇳</p>
          <div className="grid sm:grid-cols-2 gap-4 mt-6">
            <div className="sm:col-span-2"><Label>Full Name</Label><Input data-testid="addr-name" value={form.name} onChange={upd("name")} className="rounded-2xl mt-1.5" /></div>
            <div><Label>Phone</Label><Input data-testid="addr-phone" inputMode="numeric" maxLength={10} value={form.phone} onChange={upd("phone")} className="rounded-2xl mt-1.5" /></div>
            <div><Label>Pincode</Label><Input data-testid="addr-pincode" inputMode="numeric" maxLength={6} value={form.pincode} onChange={upd("pincode")} className="rounded-2xl mt-1.5" /></div>
            <div className="sm:col-span-2"><Label>Address</Label><Input data-testid="addr-address" value={form.address} onChange={upd("address")} className="rounded-2xl mt-1.5" /></div>
            <div><Label>City</Label><Input data-testid="addr-city" value={form.city} onChange={upd("city")} className="rounded-2xl mt-1.5" /></div>
            <div><Label>State</Label><Input data-testid="addr-state" value={form.state} onChange={upd("state")} className="rounded-2xl mt-1.5" /></div>
          </div>
        </div>

        <aside className="bg-white border border-[#FCE7F3] rounded-3xl p-6 h-fit sticky top-24">
          <h2 className="font-display font-bold text-xl">Order summary</h2>
          <div className="mt-4 space-y-3 max-h-64 overflow-y-auto pr-1">
            {cart.map((i) => (
              <div key={i.product_id} className="flex items-center gap-3 text-sm">
                <img src={i.image} alt={i.name} className="w-12 h-12 rounded-xl object-cover bg-[#FFF5F7]" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{i.name}</p>
                  <p className="text-kawaii-muted text-xs">x {i.quantity}</p>
                </div>
                <p className="font-bold">{formatINR(i.price * i.quantity)}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-[#FCE7F3] mt-4 pt-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-kawaii-muted">Subtotal</span><span className="font-semibold">{formatINR(cartSubtotal)}</span></div>
            <div className="flex justify-between"><span className="text-kawaii-muted">Shipping</span><span className="font-semibold">{shipping === 0 ? "Free" : formatINR(shipping)}</span></div>
            <div className="flex justify-between text-base pt-2 border-t border-[#FCE7F3]"><span className="font-display font-bold">Total</span><span className="font-display font-extrabold text-kawaii-primary">{formatINR(total)}</span></div>
          </div>
          <Button
            onClick={placeOrder}
            disabled={submitting}
            data-testid="place-order-btn"
            className="w-full rounded-full bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold mt-6 py-6"
          >
            {submitting ? "Processing…" : `Pay ${formatINR(total)} & place order`}
          </Button>
          <p className="text-[11px] text-kawaii-muted text-center mt-3">UPI · Cards · Net Banking via Razorpay</p>
        </aside>
      </div>
    </div>
  );
};

export default Checkout;
