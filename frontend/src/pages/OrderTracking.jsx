import React, { useEffect, useState } from "react";
import api, { formatINR } from "../lib/api";
import { useSearchParams } from "react-router-dom";
import OrderTimeline from "../components/OrderTimeline";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";

const OrderTracking = () => {
  const [params, setParams] = useSearchParams();
  const [orderId, setOrderId] = useState(params.get("id") || "");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  const fetchOrder = async (id) => {
    setError("");
    if (!id) return;
    try {
      const { data } = await api.get(`/orders/track/${id}`);
      setOrder(data);
    } catch {
      setOrder(null);
      setError("Order not found. Check your Order ID.");
    }
  };

  useEffect(() => {
    if (params.get("id")) fetchOrder(params.get("id"));
  }, []); // eslint-disable-line

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display font-extrabold text-3xl sm:text-4xl">Track your order</h1>
      <p className="text-kawaii-muted mt-1">Enter your Order ID to see live status</p>

      <div className="mt-8 flex flex-col sm:flex-row gap-3">
        <Input
          data-testid="track-input"
          placeholder="Order ID (e.g. ord_abc123)"
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          className="rounded-full px-6"
        />
        <Button
          data-testid="track-submit"
          onClick={() => { setParams({ id: orderId }); fetchOrder(orderId); }}
          className="rounded-full bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold px-8"
        >
          Track
        </Button>
      </div>

      {error && <p className="mt-6 text-red-500 text-sm">{error}</p>}

      {order && (
        <div className="mt-10 bg-white border border-[#FCE7F3] rounded-3xl p-6 sm:p-8" data-testid="track-result">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-kawaii-muted font-bold">Order ID</p>
              <p className="font-display font-bold text-xl">{order.id}</p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-[0.2em] text-kawaii-muted font-bold">Total</p>
              <p className="font-display font-bold text-xl text-kawaii-primary">{formatINR(order.total)}</p>
            </div>
          </div>
          {order.estimated_delivery && (
            <p className="text-sm text-kawaii-muted mt-2">
              Estimated delivery: {new Date(order.estimated_delivery).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
            </p>
          )}
          <div className="mt-8">
            <OrderTimeline status={order.status} />
          </div>
          <div className="mt-8 grid sm:grid-cols-2 gap-3">
            {order.items?.map((it) => (
              <div key={it.product_id} className="flex items-center gap-3 bg-[#FFF5F7] rounded-2xl p-3">
                <img src={it.image} alt={it.name} className="w-12 h-12 rounded-xl object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{it.name}</p>
                  <p className="text-xs text-kawaii-muted">Qty: {it.quantity}</p>
                </div>
                <p className="font-bold text-sm">{formatINR(it.line_total)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderTracking;
