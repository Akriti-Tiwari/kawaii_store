import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api, { formatINR } from "../lib/api";
import { Heart, ShoppingBag, Minus, Plus, ArrowLeft } from "lucide-react";
import { Button } from "../components/ui/button";
import ProductCard from "../components/ProductCard";
import { useStore } from "../contexts/StoreContext";
import { useAuth } from "../contexts/AuthContext";
import { toast } from "sonner";

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart, toggleFavourite, favIds } = useStore();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setQty(1);
    api.get(`/products/${id}`).then(({ data }) => {
      setProduct(data);
      api.get(`/products?category=${data.category}`).then((r) =>
        setRelated(r.data.filter((p) => p.id !== data.id).slice(0, 4))
      );
    });
  }, [id]);

  if (!product) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-kawaii-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  const isFav = favIds.includes(product.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-10">
      <button
        onClick={() => navigate(-1)}
        data-testid="back-btn"
        className="text-sm font-semibold text-kawaii-muted hover:text-kawaii-text inline-flex items-center gap-2 mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="grid lg:grid-cols-2 gap-12">
        <div className="aspect-square rounded-[2.5rem] overflow-hidden bg-[#FFF5F7] border border-[#FCE7F3]">
          <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
        </div>
        <div>
          <span className="text-xs uppercase tracking-[0.25em] font-bold text-kawaii-primary">
            {product.category}
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl mt-2">
            {product.name}
          </h1>
          <p className="text-3xl font-display font-bold text-kawaii-primary mt-4" data-testid="detail-price">
            {formatINR(product.price)}
          </p>
          <p className="text-kawaii-muted mt-6 leading-relaxed">{product.description}</p>

          <div className="mt-8 flex items-center gap-4">
            <div className="flex items-center gap-2 bg-white border border-[#FCE7F3] rounded-full p-1.5">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-9 h-9 rounded-full hover:bg-[#FFF5F7] flex items-center justify-center"
                data-testid="qty-dec"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center font-bold" data-testid="qty-value">{qty}</span>
              <button
                onClick={() => setQty((q) => q + 1)}
                className="w-9 h-9 rounded-full hover:bg-[#FFF5F7] flex items-center justify-center"
                data-testid="qty-inc"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <span className="text-sm text-kawaii-muted">In stock: {product.stock}</span>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Button
              data-testid="detail-add-cart"
              onClick={() => {
                addToCart(product, qty);
                toast(`Added ${qty} × ${product.name} to cart`);
              }}
              className="rounded-full bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold py-6 px-8 text-base flex-1"
            >
              <ShoppingBag className="w-5 h-5 mr-2" /> Add to cart
            </Button>
            <Button
              variant="outline"
              data-testid="detail-fav"
              onClick={async () => {
                if (!user) {
                  toast("Login to save favourites");
                  navigate("/login");
                  return;
                }
                const res = await toggleFavourite(product.id);
                toast(res?.added ? "Saved to favourites 💕" : "Removed from favourites");
              }}
              className="rounded-full border-2 border-kawaii-primary text-kawaii-primary hover:bg-[#FFF5F7] py-6 px-8 text-base"
            >
              <Heart
                className="w-5 h-5 mr-2"
                color={isFav ? "#FF4B4B" : "currentColor"}
                fill={isFav ? "#FF4B4B" : "none"}
              />
              {isFav ? "Saved" : "Save"}
            </Button>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="font-display font-bold text-2xl sm:text-3xl mb-8">You might also love</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductDetail;
