import React, { useEffect, useState } from "react";
import api, { formatINR } from "../lib/api";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useStore } from "../contexts/StoreContext";
import { Button } from "../components/ui/button";
import { toast } from "sonner";

const Wishlist = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToCart, toggleFavourite, refreshFavourites } = useStore();

  const load = async () => {
    setLoading(true);
    const { data } = await api.get("/favourites");
    setItems(data.products || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const remove = async (id) => {
    await toggleFavourite(id);
    await refreshFavourites();
    setItems((prev) => prev.filter((p) => p.id !== id));
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-kawaii-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-10">
      <h1 className="font-display font-extrabold text-3xl sm:text-4xl">Your favourites</h1>
      <p className="text-kawaii-muted mt-1">All the cute things you've saved 💕</p>

      {items.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-20 h-20 rounded-full bg-[#FFF5F7] flex items-center justify-center mx-auto">
            <Heart className="w-9 h-9 text-kawaii-heart" />
          </div>
          <p className="font-display font-bold text-xl mt-6">No favourites yet</p>
          <Link to="/"><Button className="rounded-full mt-4 bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold px-8 py-6">Discover products</Button></Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mt-10" data-testid="wishlist-grid">
          {items.map((p) => (
            <div key={p.id} data-testid={`wish-${p.id}`} className="kawaii-card overflow-hidden">
              <Link to={`/product/${p.id}`} className="block aspect-square bg-[#FFF5F7]">
                <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
              </Link>
              <div className="p-5">
                <h3 className="font-display font-semibold truncate">{p.name}</h3>
                <p className="text-kawaii-primary font-bold mt-1">{formatINR(p.price)}</p>
                <div className="flex gap-2 mt-4">
                  <Button
                    onClick={() => { addToCart(p, 1); toast(`${p.name} added to cart`); }}
                    data-testid={`wish-move-${p.id}`}
                    className="flex-1 rounded-full bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold"
                  >
                    <ShoppingBag className="w-4 h-4 mr-2" /> Move to cart
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => remove(p.id)}
                    data-testid={`wish-remove-${p.id}`}
                    className="rounded-full border-2"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Wishlist;
