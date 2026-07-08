
"use client";
import React from "react";
import { useUser } from "../context/UserContext";
import { usePathname } from "next/navigation";

const publicItems = [
  { name: "Inicio", path: "/", icon: "home" },
  { name: "Comprar", path: "/comprar", icon: "confirmation_number" },
  { name: "Selección", path: "/home/boletos-seleccionados", icon: "shopping_cart" },
  { name: "Ganadores", path: "/ganadores", icon: "emoji_events" },
];

export default function BottomBarPublic() {
  const { carrito } = useUser();
  const cartCount = carrito?.length ?? 0;
  const pathname = usePathname();

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 w-full bg-white border-t border-slate-200 flex z-50 shadow-lg">
      <ul className="flex w-full justify-between items-center">
        {publicItems.map((item) => {
          const isCart = item.icon === "shopping_cart" || item.icon === "confirmation_number";
          const showBadge = isCart && cartCount > 0;
          const isActive = pathname === item.path || (pathname && pathname.startsWith(item.path + "/"));

          return (
            <li key={item.path} className="flex-1">
              <a
                href={item.path}
                className={`flex flex-col items-center py-3 px-2 relative transition-all ${
                  isActive ? "text-amber-600" : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                }`}
              >
                {/* Ícono + badge */}
                <span className="relative inline-flex items-center justify-center">
                  <span className="material-icons-round text-xl">{item.icon}</span>

                  {showBadge && (
                    <span
                      className="absolute flex items-center justify-center font-bold bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md"
                      style={{
                        top: "-6px",
                        right: "-8px",
                        minWidth: cartCount > 9 ? 18 : 16,
                        height: cartCount > 9 ? 18 : 16,
                        paddingLeft: cartCount > 9 ? 4 : 0,
                        paddingRight: cartCount > 9 ? 4 : 0,
                        fontSize: cartCount > 99 ? 8 : 10,
                        lineHeight: 1,
                        borderRadius: 999,
                        outline: "2px solid white",
                        animation: "badgePop 0.35s cubic-bezier(0.34,1.56,0.64,1) both",
                        zIndex: 10,
                      }}
                    >
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </span>

                <span className="text-xs font-medium mt-0.5">{item.name}</span>
                
                {/* Active indicator */}
                {isActive && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-gradient-to-r from-amber-500 to-orange-600 rounded-full" />
                )}
              </a>
            </li>
          );
        })}
      </ul>

      <style>{`
        @keyframes badgePop {
          0%   { transform: scale(0) rotate(-12deg); opacity: 0; }
          70%  { transform: scale(1.2) rotate(4deg); opacity: 1; }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }
      `}</style>
    </nav>
  );
}