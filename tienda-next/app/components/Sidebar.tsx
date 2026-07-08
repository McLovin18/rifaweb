"use client";
import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { logoutUser } from "../lib/firebase-auth";

const Sidebar = ({ role = "client" }) => {
  const pathname = usePathname();
  const router = useRouter();
  const isAdminArea = pathname?.startsWith("/admin");
  const isClientArea = pathname?.startsWith("/home");
  const effectiveRole = isAdminArea ? "admin" : isClientArea ? "client" : role;

  const handleLogout = async () => {
    try {
      await logoutUser();
      router.push("/login");
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };
  
  // Opciones para cliente (participante de rifas)
  const clientItems = [
    { name: "Inicio", path: "/home", icon: "home" },
    { name: "Mis Boletos", path: "/home/boletos", icon: "confirmation_number" },
    { name: "Selección", path: "/home/boletos-seleccionados", icon: "shopping_cart" },
    { name: "Compras", path: "/home/compras", icon: "receipt_long" },
    { name: "Ganadores", path: "/home/ganadores", icon: "emoji_events" },
    { name: "Configuración", path: "/home/config", icon: "settings" },
  ];
  
  // Opciones para admin (gestión de rifas)
  const adminItems = [
    { name: "Dashboard", path: "/admin", icon: "dashboard" },
    { name: "Crear Rifa", path: "/admin/crear-rifa", icon: "add_circle" },
    { name: "Inventario Premios", path: "/admin/inventario-premios", icon: "inventory" },
    { name: "Boletos", path: "/admin/boletos", icon: "confirmation_number" },
    { name: "Compras", path: "/admin/compras", icon: "receipt_long" },
    { name: "Participantes", path: "/admin/participantes", icon: "people" },
    { name: "Sorteo", path: "/admin/sorteo", icon: "emoji_events" },
    { name: "Landing", path: "/admin/edit-landing", icon: "edit" },
    { name: "Perfil", path: "/admin/perfil", icon: "person" },
    { name: "Configuración", path: "/admin/config", icon: "settings" },
  ];
  
  const items = effectiveRole === "admin" ? adminItems : clientItems;
  
  return (
    <aside className="hidden lg:flex flex-col w-64 min-h-screen bg-white border-r border-slate-200 shadow-sm px-4 py-6">
      {/* Logo/Brand */}
      <div className="px-4 mb-8">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-amber-500 to-orange-600 bg-clip-text text-transparent">
          MI RIFA
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {effectiveRole === "admin" ? "Panel de administración" : "Panel de participante"}
        </p>
      </div>
      
      <ul className="space-y-1">
        {items.map((item) => {
          const isActive = pathname && (pathname === item.path || pathname.startsWith(item.path + "/"));
          return (
            <li key={item.path}>
              <a 
                href={item.path} 
                className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all ${
                  isActive 
                    ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/20" 
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span className="material-icons-round text-xl">{item.icon}</span>
                <span>{item.name}</span>
              </a>
            </li>
          );
        })}
      </ul>
      
      {/* Footer del sidebar */}
      <div className="mt-auto px-4 pt-6 border-t border-slate-200">
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-4 border border-amber-200 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="material-icons-round text-amber-600 text-lg">info</span>
            <span className="text-xs font-semibold text-amber-800">¿Necesitas ayuda?</span>
          </div>
          <p className="text-xs text-slate-600 mb-3">
            Contacta a soporte para cualquier duda sobre tus boletos o compras.
          </p>
          <a 
            href="https://wa.me/593962873167" 
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700 hover:text-amber-800"
          >
            <span className="material-icons-round text-sm">chat</span>
            Chat de WhatsApp
          </a>
        </div>

        {/* Botón de cerrar sesión */}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-lg font-medium text-red-600 hover:bg-red-50 hover:text-red-700 transition-all w-full"
        >
          <span className="material-icons-round text-xl">logout</span>
          <span>Cerrar Sesión</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
