import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../contexts/StoreContext";
import { formatINR } from "../lib/api";
import { Trash2, Minus, Plus, ShoppingBag } from "lucide-react";
import { Button } from "../components/ui/button";

const SHIPPING_FEE = 49;

const Cart = () => {
  const { cart, updateQty, removeFromCart, cartSubtotal } = useStore();
  const navigate = useNavigate();
  const shipping = cart.length > 0 && cartSubtotal < 999 ? SHIPPING_FEE : 0;
  const total = cartSubtotal + shipping;

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <div className="w-20 h-20 rounded-full bg-[#FFF5F7] flex items-center justify-center mx-auto">
          <ShoppingBag className="w-9 h-9 text-kawaii-primary" />
        </div>
        <h1 className="font-display font-bold text-3xl mt-6">Your cart is empty</h1>
        <p className="text-kawaii-muted mt-2">Pick something cute and come back ✨</p>
        <Link to="/" data-testid="empty-cart-shop">
          <Button className="rounded-full mt-6 bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold px-8 py-6">
            Continue shopping
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-10">
      <h1 className="font-display font-extrabold text-3xl sm:text-4xl">Your cart</h1>
      <p className="text-kawaii-muted mt-1">Free shipping on orders over ₹999</p>

      <div className="grid lg:grid-cols-3 gap-10 mt-10">
        <div className="lg:col-span-2 space-y-4" data-testid="cart-items">
          {cart.map((item) => (
            <div
              key={item.product_id}
              data-testid={`cart-item-${item.product_id}`}
              className="bg-white border border-[#FCE7F3] rounded-3xl p-4 flex gap-4 items-center"
            >
              <img src={item.image} alt={item.name} className="w-24 h-24 rounded-2xl object-cover bg-[#FFF5F7]" />
              <div className="flex-1 min-w-0">
                <h3 className="font-display font-semibold truncate">{item.name}</h3>
                <p className="text-kawaii-primary font-bold mt-1">{formatINR(item.price)}</p>
                <div className="flex items-center gap-2 mt-3">
                  <div className="flex items-center gap-1 bg-[#FFF5F7] rounded-full p-1">
                    <button
                      onClick={() => updateQty(item.product_id, item.quantity - 1)}
                      className="w-8 h-8 rounded-full hover:bg-white flex items-center justify-center"
                      data-testid={`dec-${item.product_id}`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-7 text-center font-bold text-sm">{item.quantity}</span>
                    <button
                      onClick={() => updateQty(item.product_id, item.quantity + 1)}
                      className="w-8 h-8 rounded-full hover:bg-white flex items-center justify-center"
                      data-testid={`inc-${item.product_id}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.product_id)}
                    data-testid={`remove-${item.product_id}`}
                    className="ml-2 p-2 rounded-full hover:bg-red-50 text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="text-right">
                <p className="font-display font-bold">{formatINR(item.price * item.quantity)}</p>
              </div>
            </div>
          ))}
        </div>

        <aside className="bg-white border border-[#FCE7F3] rounded-3xl p-6 h-fit sticky top-24" data-testid="cart-summary">
          <h2 className="font-display font-bold text-xl">Order summary</h2>
          <div className="mt-6 space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-kawaii-muted">Subtotal</span><span className="font-semibold">{formatINR(cartSubtotal)}</span></div>
            <div className="flex justify-between"><span className="text-kawaii-muted">Shipping</span><span className="font-semibold">{shipping === 0 ? "Free" : formatINR(shipping)}</span></div>
            <div className="border-t border-[#FCE7F3] pt-3 flex justify-between text-base">
              <span className="font-display font-bold">Total</span>
              <span className="font-display font-extrabold text-kawaii-primary">{formatINR(total)}</span>
            </div>
          </div>
          <Button
            onClick={() => navigate("/checkout")}
            data-testid="checkout-btn"
            className="w-full rounded-full bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold mt-6 py-6"
          >
            Proceed to checkout
          </Button>
        </aside>
      </div>
    </div>
  );
};

export default Cart;
