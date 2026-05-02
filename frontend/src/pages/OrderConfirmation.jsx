import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { formatINR } from "../lib/api";
import { CheckCircle2, Package, ArrowRight } from "lucide-react";
import { Button } from "../components/ui/button";

const OrderConfirmation = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    api.get(`/orders/${id}`).then(({ data }) => setOrder(data));
  }, [id]);

  if (!order) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-kawaii-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  const eta = order.estimated_delivery ? new Date(order.estimated_delivery).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }) : "—";

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
      <div className="w-20 h-20 rounded-full bg-[#FFF5F7] flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-10 h-10 text-kawaii-primary" />
      </div>
      <h1 className="font-display font-extrabold text-3xl sm:text-4xl mt-6">Order placed! 💕</h1>
      <p className="text-kawaii-muted mt-2">Thanks for shopping with Kawaii Store. We're packing your goodies.</p>

      <div className="mt-8 bg-white border border-[#FCE7F3] rounded-3xl p-6 text-left" data-testid="confirm-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-kawaii-muted font-bold">Order ID</p>
            <p className="font-display font-extrabold text-xl mt-1" data-testid="order-id">{order.id}</p>
          </div>
          <Package className="w-7 h-7 text-kawaii-primary" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <div><p className="text-kawaii-muted">Status</p><p className="font-semibold">{order.status}</p></div>
          <div><p className="text-kawaii-muted">Estimated delivery</p><p className="font-semibold">{eta}</p></div>
          <div><p className="text-kawaii-muted">Total paid</p><p className="font-semibold">{formatINR(order.total)}</p></div>
          <div><p className="text-kawaii-muted">Items</p><p className="font-semibold">{order.items?.length || 0}</p></div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
        <Link to={`/track?id=${order.id}`}>
          <Button data-testid="track-btn" className="rounded-full bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold px-8 py-6">
            Track this order <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>
        <Link to="/">
          <Button variant="outline" className="rounded-full border-2 border-kawaii-primary text-kawaii-primary px-8 py-6">
            Continue shopping
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default OrderConfirmation;
