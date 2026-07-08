"use client";
import React from "react";
import { useUser } from "../context/UserContext";
import { usePathname, useRouter } from "next/navigation";
import { logoutUser } from "../lib/firebase-auth";

const clientItems = [
  { name: "Inicio", path: "/home", icon: "home" },
  { name: "Boletos", path: "/home/boletos", icon: "confirmation_number" },
  { name: "Selección", path: "/home/boletos-seleccionados", icon: "shopping_cart" },
  { name: "Compras", path: "/home/compras", icon: "receipt_long" },
  { name: "Ganadores", path: "/home/ganadores", icon: "emoji_events" },
  { name: "Config", path: "/home/config", icon: "settings" },
];

const adminItems = [
  { name: "Dashboard", path: "/admin", icon: "dashboard" },
  { name: "Inventario", path: "/admin/inventario-premios", icon: "inventory" },
  { name: "Boletos", path: "/admin/boletos", icon: "confirmation_number" },
  { name: "Compras", path: "/admin/compras", icon: "receipt_long" },
  { name: "Participantes", path: "/admin/participantes", icon: "people" },
  { name: "Sorteo", path: "/admin/sorteo", icon: "emoji_events" },
  { name: "Landing", path: "/admin/edit-landing", icon: "edit" },
  { name: "Perfil", path: "/admin/perfil", icon: "person" },
  { name: "Config", path: "/admin/config", icon: "settings" },
  { name: "Cerrar", path: "/logout", icon: "logout" },
];

export default function BottomBar({ role = "client" }) {
  const { carrito } = useUser();
  const pathname = usePathname();
  const router = useRouter();
  const isAdminArea = pathname?.startsWith("/admin");
  const isClientArea = pathname?.startsWith("/home");
  const effectiveRole = isAdminArea ? "admin" : isClientArea ? "client" : role;
  const items = effectiveRole === "admin" ? adminItems : clientItems;

  const handleLogout = async () => {
    try {
      await logoutUser();
      router.push("/login");
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };
  
  return (
    <nav className="lg:hidden fixed bottom-0 left-0 w-full bg-white border-t border-slate-200 flex overflow-x-auto z-50 shadow-lg">
      <ul className="flex w-full justify-between items-center">
        {items.map((item) => {
          const isActive = pathname === item.path || (pathname && pathname.startsWith(item.path + "/"));
          const isLogout = item.name === "Cerrar";
          return (
            <li key={item.path} className="flex-1">
              {isLogout ? (
                <button
                  onClick={handleLogout}
                  className="flex flex-col items-center py-3 px-2 relative transition-all w-full text-red-600 hover:bg-red-50"
                >
                  <span className="material-icons-round text-xl">{item.icon}</span>
                  <span className="text-xs font-medium mt-0.5">{item.name}</span>
                </button>
              ) : (
                <a 
                  href={item.path} 
                  className={`flex flex-col items-center py-3 px-2 relative transition-all ${
                    isActive 
                      ? "text-amber-600" 
                      : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span className="material-icons-round text-xl">{item.icon}</span>
                  {/* Badge para selección de boletos */}
                  {(item.icon === "shopping_cart" || item.icon === "confirmation_number") ? (
                    carrito && carrito.length > 0 && (
                      <span className="absolute top-1 right-4 bg-gradient-to-r from-amber-500 to-orange-600 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center border-2 border-white shadow-md z-[20]">
                        {carrito.length}
                      </span>
                    )
                  ) : null}
                  <span className="text-xs font-medium mt-0.5">{item.name}</span>
                  {/* Active indicator */}
                  {isActive && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-gradient-to-r from-amber-500 to-orange-600 rounded-full" />
                  )}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
