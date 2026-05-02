import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, ShoppingBag, User, LogOut, Sparkles, Menu, X, Package, ShieldCheck } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useStore } from "../contexts/StoreContext";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

const NavLink = ({ to, children, testid }) => (
  <Link
    to={to}
    data-testid={testid}
    className="text-sm font-semibold text-kawaii-text/80 hover:text-kawaii-primaryHover transition-colors"
  >
    {children}
  </Link>
);

const Navbar = () => {
  const { user, logout } = useAuth();
  const { cartCount, favIds } = useStore();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <header
      data-testid="main-navbar"
      className="sticky top-0 z-50 bg-white/80 backdrop-blur-2xl border-b border-[#FCE7F3]/60"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 h-20 flex items-center justify-between">
        <Link to="/" data-testid="logo-link" className="flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FFB6C1] to-[#E6E6FA] flex items-center justify-center shadow-md group-hover:rotate-12 transition-transform">
            <Sparkles className="w-5 h-5 text-white" strokeWidth={2.5} />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display font-extrabold text-xl tracking-tight">Kawaii Store</span>
            <span className="text-[10px] uppercase tracking-[0.25em] text-kawaii-primary font-bold">
              Korean Lifestyle
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          <NavLink to="/" testid="nav-home">Home</NavLink>
          <NavLink to="/?cat=Bags" testid="nav-bags">Bags</NavLink>
          <NavLink to="/?cat=Stationery" testid="nav-stationery">Stationery</NavLink>
          <NavLink to="/?cat=Calculators" testid="nav-calculators">Calculators</NavLink>
          <NavLink to="/track" testid="nav-track">Track Order</NavLink>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link to="/wishlist" data-testid="nav-wishlist" className="relative p-2.5 rounded-full hover:bg-[#FFF5F7] transition-colors">
            <Heart className="w-5 h-5" strokeWidth={2.25} />
            {favIds.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-kawaii-heart text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center" data-testid="wishlist-badge">
                {favIds.length}
              </span>
            )}
          </Link>
          <Link to="/cart" data-testid="nav-cart" className="relative p-2.5 rounded-full hover:bg-[#FFF5F7] transition-colors">
            <ShoppingBag className="w-5 h-5" strokeWidth={2.25} />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-kawaii-primary text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center" data-testid="cart-badge">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button data-testid="user-menu-btn" className="p-2.5 rounded-full hover:bg-[#FFF5F7] transition-colors">
                  <User className="w-5 h-5" strokeWidth={2.25} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-2xl border-[#FCE7F3] w-56">
                <DropdownMenuLabel className="font-display">Hi, {user.name?.split(" ")[0]}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate("/account")} data-testid="menu-account">
                  <User className="w-4 h-4 mr-2" /> My Account
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/account?tab=orders")} data-testid="menu-orders">
                  <Package className="w-4 h-4 mr-2" /> My Orders
                </DropdownMenuItem>
                {user.role === "admin" && (
                  <DropdownMenuItem onClick={() => navigate("/admin")} data-testid="menu-admin">
                    <ShieldCheck className="w-4 h-4 mr-2" /> Admin Dashboard
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={async () => { await logout(); navigate("/"); }} data-testid="menu-logout">
                  <LogOut className="w-4 h-4 mr-2" /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              onClick={() => navigate("/login")}
              data-testid="login-btn"
              className="rounded-full bg-kawaii-primary hover:bg-kawaii-primaryHover text-white font-semibold px-5 hidden sm:inline-flex"
            >
              Login
            </Button>
          )}

          <button
            data-testid="mobile-menu-btn"
            className="md:hidden p-2 rounded-full hover:bg-[#FFF5F7]"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#FCE7F3] bg-white px-6 py-4 flex flex-col gap-3">
          <NavLink to="/" testid="m-nav-home">Home</NavLink>
          <NavLink to="/bags" testid="m-nav-bags">Bags</NavLink>
          <NavLink to="/stationery" testid="m-nav-stationery">Stationery</NavLink>
          <NavLink to="/calculators" testid="m-nav-calculators">Calculators</NavLink>
          <NavLink to="/track" testid="m-nav-track">Track Order</NavLink>
          {!user && <NavLink to="/login" testid="m-nav-login">Login</NavLink>}
        </div>
      )}
    </header>
  );
};

export default Navbar;
