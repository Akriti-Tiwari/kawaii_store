import React, { useEffect, useMemo, useState } from "react";
import api from "../lib/api";
import ProductCard from "../components/ProductCard";
import { useSearchParams, Link } from "react-router-dom";
import { Sparkles, ArrowRight } from "lucide-react";
import { Button } from "../components/ui/button";

const CATEGORIES = ["All", "Bags", "Stationery", "Calculators"];

const Home = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const cat = searchParams.get("cat") || "All";

  useEffect(() => {
    setLoading(true);
    api.get("/products").then(({ data }) => setProducts(data)).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => (cat === "All" ? products : products.filter((p) => p.category === cat)),
    [products, cat]
  );
  const featured = useMemo(() => products.filter((p) => p.featured).slice(0, 4), [products]);

  const setCat = (c) => {
    if (c === "All") setSearchParams({});
    else setSearchParams({ cat: c });
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="kawaii-blob pink w-[420px] h-[420px] -top-32 -left-20" />
        <div className="kawaii-blob lavender w-[460px] h-[460px] top-10 right-0" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-20 sm:py-28 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#FCE7F3] shadow-sm mb-6">
              <Sparkles className="w-4 h-4 text-kawaii-primary" />
              <span className="text-xs font-bold uppercase tracking-[0.25em] text-kawaii-primary">
                New · Aesthetic drop
              </span>
            </div>
            <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl leading-[1.05] tracking-tight">
              Soft, sweet,
              <br />
              <span className="bg-gradient-to-r from-[#FF8EAD] to-[#B197FC] bg-clip-text text-transparent">
                a little kawaii.
              </span>
            </h1>
            <p className="text-base sm:text-lg text-kawaii-muted mt-6 max-w-md">
              Hand-picked bags, stationery & calculators inspired by Korean lifestyle aesthetics — wrapped
              in pastel pink and shipped across India.
            </p>
            <div className="flex items-center gap-4 mt-8">
              <Button
                onClick={() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth" })}
                data-testid="hero-shop-btn"
                className="rounded-full bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold px-7 py-6 text-base shadow-lg"
              >
                Shop the collection
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Link
                to="/track"
                data-testid="hero-track-btn"
                className="text-sm font-semibold underline underline-offset-4 decoration-2 decoration-kawaii-primary hover:text-kawaii-primaryHover"
              >
                Track an order
              </Link>
            </div>
            <div className="flex items-center gap-8 mt-10 text-xs uppercase tracking-[0.2em] text-kawaii-muted font-bold">
              <span>Free shipping ₹999+</span>
              <span className="hidden sm:inline">UPI / Cards / Net Banking</span>
            </div>
          </div>
          <div className="relative">
            <div className="aspect-[4/5] rounded-[3rem] overflow-hidden bg-gradient-to-br from-[#FFD6E0] to-[#E6E6FA] shadow-2xl float-slow">
              <img
                src="https://images.unsplash.com/photo-1629385359375-886444e67724?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NjZ8MHwxfHNlYXJjaHwxfHxhZXN0aGV0aWMlMjBkZXNrJTIwcGluayUyMGJhY2tncm91bmR8ZW58MHx8fHwxNzc3NzI1MjU0fDA&ixlib=rb-4.1.0&q=85"
                alt="Aesthetic pink desk"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-6 -left-6 bg-white rounded-3xl p-4 shadow-xl border border-[#FCE7F3] hidden sm:block">
              <p className="text-xs uppercase tracking-[0.2em] text-kawaii-muted font-bold">Loved by</p>
              <p className="font-display font-extrabold text-2xl">10,000+ besties</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured */}
      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-12">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] font-bold text-kawaii-primary">Featured</p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl mt-1">Editor's picks</h2>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Filter + grid */}
      <section id="products" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] font-bold text-kawaii-primary">Shop</p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl mt-1">Everything cute</h2>
          </div>
          <div className="flex flex-wrap gap-2" data-testid="category-filters">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                data-testid={`filter-${c.toLowerCase()}`}
                onClick={() => setCat(c)}
                className={`px-5 py-2 rounded-full text-sm font-bold transition-all ${
                  cat === c
                    ? "bg-kawaii-primary text-white shadow-md"
                    : "bg-white border border-[#FCE7F3] text-kawaii-text hover:border-kawaii-primary"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="aspect-[3/4] rounded-[2rem] bg-[#FFF5F7] animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-center text-kawaii-muted py-16">No products in this category yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8" data-testid="product-grid">
            {filtered.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;
