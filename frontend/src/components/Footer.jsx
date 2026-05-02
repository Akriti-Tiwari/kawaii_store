import React from "react";
import { Sparkles } from "lucide-react";

const Footer = () => (
  <footer className="border-t border-[#FCE7F3] bg-white mt-20">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FFB6C1] to-[#E6E6FA] flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="font-display font-bold">Kawaii Store</p>
          <p className="text-xs text-kawaii-muted">Soft, sweet, you · Made in India · ₹INR</p>
        </div>
      </div>
      <div className="text-xs text-kawaii-muted">
        © {new Date().getFullYear()} Kawaii Store. All rights reserved.
      </div>
    </div>
  </footer>
);

export default Footer;
