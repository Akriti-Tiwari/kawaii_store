import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Heart, ShoppingBag } from "lucide-react";
import { useStore } from "../contexts/StoreContext";
import { useAuth } from "../contexts/AuthContext";
import { formatINR } from "../lib/api";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const ProductCard = ({ product }) => {
  const { favIds, toggleFavourite, addToCart } = useStore();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isFav = favIds.includes(product.id);
  const [pop, setPop] = useState(false);

  const onFav = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast("Login to save favourites");
      navigate("/login");
      return;
    }
    setPop(true);
    setTimeout(() => setPop(false), 400);
    const res = await toggleFavourite(product.id);
    toast(res?.added ? "Added to favourites 💕" : "Removed from favourites");
  };

  const onAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1);
    toast(`${product.name} added to cart 🛍️`);
  };

  return (
    <Link
      to={`/product/${product.id}`}
      data-testid={`product-card-${product.id}`}
      className="kawaii-card group block overflow-hidden"
    >
      <div className="relative aspect-square overflow-hidden rounded-t-[2rem] bg-[#FFF5F7]">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <button
          onClick={onFav}
          data-testid={`fav-btn-${product.id}`}
          className={`absolute top-4 right-4 w-11 h-11 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-md hover:scale-110 transition-transform ${pop ? "heart-pop" : ""}`}
          aria-label="Toggle favourite"
        >
          <Heart
            className="w-5 h-5"
            strokeWidth={2.25}
            color={isFav ? "#FF4B4B" : "#1C1917"}
            fill={isFav ? "#FF4B4B" : "none"}
          />
        </button>
        <span className="absolute top-4 left-4 text-xs font-bold uppercase tracking-widest bg-white/90 backdrop-blur px-3 py-1.5 rounded-full text-kawaii-primary">
          {product.category}
        </span>
      </div>
      <div className="p-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display font-semibold text-base sm:text-lg truncate">{product.name}</h3>
          <p className="text-kawaii-primary font-bold mt-1" data-testid={`price-${product.id}`}>
            {formatINR(product.price)}
          </p>
        </div>
        <button
          onClick={onAdd}
          data-testid={`add-cart-btn-${product.id}`}
          className="shrink-0 w-11 h-11 rounded-full bg-kawaii-primary hover:bg-kawaii-primaryHover text-white flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-all"
          aria-label="Add to cart"
        >
          <ShoppingBag className="w-5 h-5" strokeWidth={2.25} />
        </button>
      </div>
    </Link>
  );
};

export default ProductCard;
