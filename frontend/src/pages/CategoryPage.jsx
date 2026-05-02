import React, { useEffect, useState } from "react";
import api from "../lib/api";
import ProductCard from "../components/ProductCard";
import { Sparkles } from "lucide-react";

const CATEGORY_META = {
  Bags: {
    title: "Bags",
    tagline: "Totes, crossbodies & pouches — soft, cute, everyday.",
    accent: "from-[#FFD6E0] to-[#FFE5B4]",
  },
  Stationery: {
    title: "Stationery",
    tagline: "Notebooks, pens, tapes & sticky notes — make your desk kawaii.",
    accent: "from-[#E6E6FA] to-[#FFD6E0]",
  },
  Calculators: {
    title: "Calculators",
    tagline: "Tiny pastel number crunchers for school and work.",
    accent: "from-[#FFB6C1] to-[#E6E6FA]",
  },
};

const CategoryPage = ({ category }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const meta = CATEGORY_META[category];

  useEffect(() => {
    setLoading(true);
    api
      .get(`/products`, { params: { category } })
      .then(({ data }) => setProducts(data))
      .finally(() => setLoading(false));
  }, [category]);

  return (
    <div>
      <section className={`relative overflow-hidden bg-gradient-to-br ${meta.accent}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-16 sm:py-20">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 backdrop-blur border border-white/60 shadow-sm mb-5">
            <Sparkles className="w-4 h-4 text-kawaii-primary" />
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-kawaii-primary">
              Category · {meta.title}
            </span>
          </div>
          <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl leading-[1.05] tracking-tight">
            {meta.title}
          </h1>
          <p className="text-base sm:text-lg text-kawaii-text/80 mt-4 max-w-xl">{meta.tagline}</p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-12">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="aspect-[3/4] rounded-[2rem] bg-[#FFF5F7] animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <p className="text-center text-kawaii-muted py-16">No products in {meta.title} yet.</p>
        ) : (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8"
            data-testid={`category-grid-${category.toLowerCase()}`}
          >
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default CategoryPage;
