import React from "react";
import { CheckCircle2, Package, Truck, Bike, Home as HomeIcon } from "lucide-react";

const STAGES = [
  { key: "Order Placed", icon: CheckCircle2 },
  { key: "Confirmed", icon: Package },
  { key: "Shipped", icon: Truck },
  { key: "Out for Delivery", icon: Bike },
  { key: "Delivered", icon: HomeIcon },
];

const OrderTimeline = ({ status }) => {
  const activeIndex = STAGES.findIndex((s) => s.key === status);
  return (
    <div className="w-full" data-testid="order-timeline">
      <div className="hidden sm:flex items-center justify-between">
        {STAGES.map((s, i) => {
          const Icon = s.icon;
          const reached = i <= activeIndex;
          return (
            <React.Fragment key={s.key}>
              <div className="flex flex-col items-center text-center min-w-[80px]">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                    reached ? "bg-kawaii-primary text-white shadow-md" : "bg-[#FFF5F7] text-kawaii-muted"
                  }`}
                  data-testid={`stage-${s.key.replace(/\s+/g, "-").toLowerCase()}`}
                >
                  <Icon className="w-5 h-5" strokeWidth={2.25} />
                </div>
                <p className={`text-xs mt-2 font-semibold ${reached ? "text-kawaii-text" : "text-kawaii-muted"}`}>
                  {s.key}
                </p>
              </div>
              {i < STAGES.length - 1 && (
                <div className={`flex-1 h-1 mx-2 rounded-full ${i < activeIndex ? "bg-kawaii-primary" : "bg-[#FCE7F3]"}`} />
              )}
            </React.Fragment>
          );
        })}
      </div>
      <div className="sm:hidden flex flex-col gap-3">
        {STAGES.map((s, i) => {
          const Icon = s.icon;
          const reached = i <= activeIndex;
          return (
            <div key={s.key} className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${reached ? "bg-kawaii-primary text-white" : "bg-[#FFF5F7] text-kawaii-muted"}`}>
                <Icon className="w-4 h-4" />
              </div>
              <span className={`font-semibold ${reached ? "text-kawaii-text" : "text-kawaii-muted"}`}>{s.key}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default OrderTimeline;
