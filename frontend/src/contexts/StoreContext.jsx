import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import api from "../lib/api";
import { useAuth } from "./AuthContext";

const StoreContext = createContext(null);

const CART_KEY = "kawaii_cart_v1";

export const StoreProvider = ({ children }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    } catch {
      return [];
    }
  });
  const [favIds, setFavIds] = useState([]);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  const refreshFavourites = useCallback(async () => {
    if (!user) {
      setFavIds([]);
      return;
    }
    try {
      const { data } = await api.get("/favourites");
      setFavIds(data.product_ids || []);
    } catch {
      setFavIds([]);
    }
  }, [user]);

  useEffect(() => {
    refreshFavourites();
  }, [refreshFavourites]);

  const addToCart = (product, qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product_id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
        return next;
      }
      return [
        ...prev,
        {
          product_id: product.id,
          name: product.name,
          image: product.image,
          price: product.price,
          quantity: qty,
        },
      ];
    });
  };

  const updateQty = (productId, qty) => {
    setCart((prev) =>
      prev.map((i) => (i.product_id === productId ? { ...i, quantity: Math.max(1, qty) } : i))
    );
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((i) => i.product_id !== productId));
  };

  const clearCart = () => setCart([]);

  const toggleFavourite = async (productId) => {
    if (!user) return { needsAuth: true };
    if (favIds.includes(productId)) {
      await api.delete(`/favourites/${productId}`);
      setFavIds((p) => p.filter((id) => id !== productId));
      return { added: false };
    }
    await api.post(`/favourites/${productId}`);
    setFavIds((p) => [...p, productId]);
    return { added: true };
  };

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartSubtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        cart,
        favIds,
        cartCount,
        cartSubtotal,
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
        toggleFavourite,
        refreshFavourites,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => useContext(StoreContext);
