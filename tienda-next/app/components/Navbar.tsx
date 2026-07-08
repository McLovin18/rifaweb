"use client";
 
import React, { useEffect, useState } from "react";
import { collection, onSnapshot, query, where, limit } from "@firebase/firestore";
import { db } from "../lib/firebase";
import { diasHastaSorteo } from "../lib/rifas-db";
import { useUser } from "../context/UserContext";
 
// ─────────────────────────────────────────────
// Placa tipo "talón de boleto" con la cuenta regresiva al sorteo.
// Escucha la rifa activa en tiempo real desde Firestore.
// ─────────────────────────────────────────────
function CuentaRegresivaSorteo({ compact = false }: { compact?: boolean }) {
  const [rifa, setRifa] = useState<{ nombre: string; fechaSorteo: string } | null>(null);
 
  useEffect(() => {
    const q = query(collection(db, "rifas"), where("estado", "==", "activa"), limit(1));
    const unsub = onSnapshot(q, (snap) => {
      if (snap.empty) { setRifa(null); return; }
      const d = snap.docs[0].data();
      setRifa({ nombre: d.nombre, fechaSorteo: d.fechaSorteo });
    });
    return () => unsub();
  }, []);
 
  if (!rifa) return null;
 
  const dias = diasHastaSorteo(rifa.fechaSorteo);
  const urgente = dias <= 2;
 
  const label =
    dias > 1 ? `Faltan ${dias} días` : dias === 1 ? "¡Es mañana!" : dias === 0 ? "¡Es hoy!" : "Sorteo realizado";
 
  return (
    <div
      className={`flex items-center gap-2 rounded-full pl-1 pr-3 py-1 border ${
        urgente ? "bg-rose-50 border-rose-200" : "bg-amber-50 border-amber-200"
      }`}
      title={rifa.nombre}
    >
      <span
        className={`flex items-center justify-center w-6 h-6 rounded-full text-xs ${
          urgente ? "bg-rose-500" : "bg-amber-500"
        } text-white`}
      >
        🎟️
      </span>
      <span
        className={`border-l border-dashed pl-2 text-xs font-semibold whitespace-nowrap ${
          urgente ? "border-rose-300 text-rose-700" : "border-amber-300 text-amber-700"
        }`}
      >
        {!compact && "Próximo sorteo · "}
        {label}
      </span>
    </div>
  );
}
 
// ─────────────────────────────────────────────
// Navbar principal
// ─────────────────────────────────────────────
export const Navbar = () => {
  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const { user, isLogged, carrito } = useUser();
 
  useEffect(() => { setMounted(true); }, []);
 
  if (!mounted) return null;
 
  const isClient = user?.role === "client" || user?.role === "cliente";
  const isAdmin = user?.role === "admin";
 
  // Cantidad de boletos seleccionados (aún no confirmados) que el usuario lleva para comprar
  const boletosSeleccionados = carrito?.length || 0;
 
  const links = user
    ? [
        { href: isClient ? "/home" : "/admin", label: "Inicio" },
        { href: isClient ? "/home/boletos" : "/admin/boletos", label: "Boletos" },
        { href: isClient ? "/home/ganadores" : "/admin/sorteo", label: isClient ? "Ganadores" : "Sorteo" },
        { href: isClient ? "/home/blogs" : "/admin/blogs", label: "Blogs" },
      ]
    : [
        { href: "/", label: "Inicio" },
        { href: "/#como-funciona", label: "Cómo funciona" },
        { href: "/ganadores", label: "Ganadores" },
        { href: "/blogs", label: "Blogs" },
      ];
 
  return (
    <>
      {/* ══════════════════ NAVBAR ══════════════════ */}
      <nav className="sticky top-0 z-40 bg-white border-b border-neutral-200 shadow-sm">
        {/* ── Fila 1: Logo | Cuenta regresiva | Boletos + Usuario ── */}
        <div className="flex items-center justify-between gap-4 px-4 py-3 lg:px-6">
          {/* ── LEFT: hamburger + logo ── */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              className="lg:hidden p-2 -ml-2 rounded-xl text-neutral-700 hover:bg-neutral-100 transition-colors"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menú"
            >
              <span className="material-icons-round text-2xl">menu</span>
            </button>
 
            {/* Logo — ajusta el nombre de marca de tu rifa aquí */}
            <a
              href={user ? (isClient ? "/home" : "/admin") : "/"}
              className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-neutral-900 whitespace-nowrap"
            >
              <span className="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center text-white text-base">
                🎟️
              </span>
              MI RIFA
            </a>
          </div>
 
          {/* ── CENTER: cuenta regresiva del sorteo (desktop) ── */}
          <div className="hidden md:flex flex-1 justify-center">
            <CuentaRegresivaSorteo />
          </div>
 
          {/* ── RIGHT: boletos seleccionados + usuario ── */}
          <div className="hidden lg:flex items-center gap-4">
            {/* Boletos seleccionados (antes "carrito") */}
            <a
              href={user ? (isClient ? "/home/boletos-seleccionados" : "/admin/boletos") : "/comprar"}
              className="relative flex items-center justify-center w-10 h-10 rounded-xl text-neutral-700 hover:bg-neutral-100 transition-colors"
              aria-label="Boletos seleccionados"
            >
              <span className="material-icons-round text-xl">confirmation_number</span>
              {boletosSeleccionados > 0 && (
                <span className="absolute -top-1 -right-1 bg-amber-500 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center border-2 border-white">
                  {boletosSeleccionados}
                </span>
              )}
            </a>
 
            {/* Usuario: avatar + menú, o botón "Ingresa" */}
            {user ? (
              <div className="relative">
                <button
                  className="rounded-full transition-opacity hover:opacity-80"
                  onClick={() => setUserMenu(!userMenu)}
                  title="Opciones de usuario"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt="Foto de perfil"
                      className="w-9 h-9 rounded-full object-cover border-2 border-neutral-200"
                    />
                  ) : (
                    <span className="material-icons-round text-3xl text-neutral-400">account_circle</span>
                  )}
                </button>
 
                {userMenu && (
                  <div className="absolute right-0 mt-2 w-48 rounded-2xl border border-neutral-200 bg-white shadow-xl overflow-hidden z-50">
                    <a
                      href={isClient ? "/home/perfil" : "/admin/perfil"}
                      className="flex items-center gap-2 px-4 py-3 text-sm text-neutral-800 hover:bg-neutral-50 transition-colors"
                    >
                      <span className="material-icons-round text-base">person</span>
                      Perfil
                    </a>
                    <a
                      href={isClient ? "/home/config" : "/admin/config"}
                      className="flex items-center gap-2 px-4 py-3 text-sm text-neutral-800 hover:bg-neutral-50 transition-colors"
                    >
                      <span className="material-icons-round text-base">settings</span>
                      Configuración
                    </a>
                    <div className="border-t border-neutral-100" />
                    <button
                      className="w-full flex items-center gap-2 px-4 py-3 text-sm text-left text-red-500 font-medium hover:bg-red-50 transition-colors"
                      onClick={async () => {
                        const { logoutUser } = await import("../lib/firebase-auth");
                        await logoutUser();
                        try { await fetch("/api/auth/logout", { method: "POST" }); } catch {}
                        window.location.href = "/";
                      }}
                    >
                      <span className="material-icons-round text-base">logout</span>
                      Cerrar sesión
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <a
                href="/login"
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 text-white text-sm font-semibold hover:bg-amber-600 transition-colors whitespace-nowrap"
              >
                <span className="material-icons-round text-base">person</span>
                Ingresa
              </a>
            )}
          </div>
 
          {/* ── RIGHT móvil: solo boletos seleccionados ── */}
          <div className="lg:hidden flex items-center gap-1">
            <a
              href={user ? (isClient ? "/home/boletos-seleccionados" : "/admin/boletos") : "/comprar"}
              className="relative flex items-center justify-center w-10 h-10 rounded-xl text-neutral-700"
              aria-label="Boletos seleccionados"
            >
              <span className="material-icons-round text-xl">confirmation_number</span>
              {boletosSeleccionados > 0 && (
                <span className="absolute -top-1 -right-1 bg-amber-500 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center border-2 border-white">
                  {boletosSeleccionados}
                </span>
              )}
            </a>
          </div>
        </div>
 
        {/* ── Cuenta regresiva compacta (solo móvil, debajo de la fila 1) ── */}
        <div className="md:hidden flex justify-center pb-2 px-4">
          <CuentaRegresivaSorteo compact />
        </div>
 
        {/* ── Fila 2: Links centrados (solo desktop) ── */}
        <div className="hidden lg:flex items-center justify-center gap-1 px-6 py-1.5 border-t border-neutral-100">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="px-4 py-2 text-sm font-medium text-neutral-700 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition-colors whitespace-nowrap"
            >
              {link.label}
            </a>
          ))}
        </div>
      </nav>
 
      {/* ══════════════════ MOBILE DRAWER ══════════════════ */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="absolute left-0 top-0 w-[80vw] max-w-xs h-full bg-white shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header drawer */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
              <span className="flex items-center gap-2 font-extrabold text-base text-neutral-900">
                <span className="w-7 h-7 rounded-full bg-amber-500 flex items-center justify-center text-white text-sm">
                  🎟️
                </span>
                MI RIFA
              </span>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-xl text-neutral-500 hover:bg-neutral-100 transition-colors"
              >
                <span className="material-icons-round text-xl">close</span>
              </button>
            </div>
 
            <div className="flex-1 px-4 py-4 flex flex-col gap-1 overflow-y-auto">
              {/* Cuenta regresiva */}
              <div className="mb-3">
                <CuentaRegresivaSorteo />
              </div>
 
              {/* Usuario - Iniciar sesión primero si no está logueado */}
              {!user && (
                <>
                  <a
                    href="/login"
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-amber-700 bg-amber-50 mb-2"
                  >
                    <span className="material-icons-round text-base">account_circle</span>
                    Iniciar sesión
                  </a>
                  <div className="border-t border-neutral-100 my-2" />
                </>
              )}
 
              {/* Links */}
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-neutral-800 hover:bg-neutral-50 transition-colors"
                >
                  {link.label}
                </a>
              ))}
 
              <div className="border-t border-neutral-100 my-2" />
 
              {/* Usuario - Opciones si está autenticado */}
              {user && (
                <>
                  <a
                    href={isClient ? "/home/perfil" : "/admin/perfil"}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-neutral-800 hover:bg-neutral-50 transition-colors"
                  >
                    <span className="material-icons-round text-base">person</span>
                    Perfil
                  </a>
                  <a
                    href={isClient ? "/home/config" : "/admin/config"}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-neutral-800 hover:bg-neutral-50 transition-colors"
                  >
                    <span className="material-icons-round text-base">settings</span>
                    Configuración
                  </a>
                  <button
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-left text-red-500 font-medium hover:bg-red-50 transition-colors"
                    onClick={async () => {
                      const { logoutUser } = await import("../lib/firebase-auth");
                      await logoutUser();
                      try { await fetch("/api/auth/logout", { method: "POST" }); } catch {}
                      window.location.href = "/";
                    }}
                  >
                    <span className="material-icons-round text-base">logout</span>
                    Cerrar sesión
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
 
export default Navbar;