"use client";

import React, { useEffect, useState } from "react";
import { obtenerRifaActiva, Rifa, diasHastaSorteo } from "../lib/rifas-db";
import { obtenerBoletosPorRifa, Boleto } from "../lib/boletos-db";
import { Loading3DIcon } from "../components/Loading3DIcon";
import { useUser } from "../context/UserContext";
import { useRouter } from "next/navigation";

function formatDateLong(ymd: string) {
  const fecha = new Date(ymd + "T00:00:00");
  return fecha.toLocaleDateString("es-ES", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

export default function ComprarPage() {
  const [loading, setLoading] = useState(true);
  const [rifa, setRifa] = useState<Rifa | null>(null);
  const [boletos, setBoletos] = useState<Boleto[]>([]);
  const [filtroEstado, setFiltroEstado] = useState<"todos" | "disponible" | "reservado" | "vendido">("todos");
  const [busquedaNumero, setBusquedaNumero] = useState("");
  const { carrito, addCarrito, removeCarrito } = useUser();
  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const rifaActiva = await obtenerRifaActiva();
        if (!rifaActiva) {
          setLoading(false);
          return;
        }
        setRifa(rifaActiva);
        const boletosData = await obtenerBoletosPorRifa(rifaActiva.id);
        setBoletos(boletosData as Boleto[]);
      } catch (error: any) {
        console.error("Error al cargar datos:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const boletosFiltrados = boletos.filter((boleto) => {
    const cumpleFiltro = filtroEstado === "todos" || boleto.estado === filtroEstado;
    const cumpleBusqueda = busquedaNumero === "" || boleto.numero.toString().includes(busquedaNumero);
    return cumpleFiltro && cumpleBusqueda;
  });

  const toggleBoleto = (boleto: Boleto) => {
    if (boleto.estado !== "disponible") return;
    
    const yaSeleccionado = carrito?.some((b: any) => b.id === boleto.id);
    if (yaSeleccionado) {
      removeCarrito(boleto.id);
    } else {
      addCarrito(boleto);
    }
  };

  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case "disponible": return "bg-green-100 text-green-700 border-green-200";
      case "reservado": return "bg-amber-100 text-amber-700 border-amber-200";
      case "vendido": return "bg-red-100 text-red-700 border-red-200";
      default: return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  const getEstadoLabel = (estado: string) => {
    switch (estado) {
      case "disponible": return "Disponible";
      case "reservado": return "Reservado";
      case "vendido": return "Vendido";
      default: return estado;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center">
        <Loading3DIcon />
      </div>
    );
  }

  if (!rifa) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-xl p-10 text-center max-w-md">
          <span className="text-6xl mb-4 block">🎟️</span>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">No hay rifas activas</h2>
          <p className="text-slate-600 mb-6">En este momento no hay ninguna rifa disponible. Vuelve pronto.</p>
          <button
            onClick={() => router.push("/")}
            className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  const dias = diasHastaSorteo(rifa.fechaSorteo);
  const countdownLabel = dias === null ? "" : dias > 1 ? `Faltan ${dias} días` : dias === 1 ? "¡Es mañana!" : dias === 0 ? "¡Es hoy!" : "Sorteo vencido";
  const esUrgente = dias !== null && dias <= 2;

  const disponibles = boletos.filter(b => b.estado === "disponible").length;
  const vendidos = boletos.filter(b => b.estado === "vendido").length;
  const porcentajeVendido = rifa.totalBoletos > 0 ? Math.round((vendidos / rifa.totalBoletos) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50">
      {/* Header con info de la rifa */}
      <div className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {rifa.premioImagenUrl && (
                <img
                  src={rifa.premioImagenUrl}
                  alt={rifa.premioNombre}
                  className="w-16 h-16 rounded-xl object-cover border-2 border-amber-200"
                />
              )}
              <div>
                <h1 className="text-xl font-bold text-slate-800">{rifa.nombre}</h1>
                <p className="text-sm text-slate-600">🏆 {rifa.premioNombre}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className={`px-4 py-2 rounded-full text-sm font-bold ${
                esUrgente ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
              }`}>
                {countdownLabel}
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Precio por boleto</p>
                <p className="text-lg font-bold text-slate-800">${rifa.precioBoleto?.toFixed(2)}</p>
              </div>
            </div>
          </div>
          
          {/* Barra de progreso */}
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-500">{vendidos} / {rifa.totalBoletos} boletos vendidos</span>
              <span className="text-xs font-bold text-amber-600">{porcentajeVendido}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-amber-500 to-orange-600 transition-all duration-500"
                style={{ width: `${porcentajeVendido}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Filtros y búsqueda */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-600 mb-2">Buscar número</label>
              <input
                type="text"
                placeholder="Ej: 123"
                value={busquedaNumero}
                onChange={(e) => setBusquedaNumero(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-600 mb-2">Filtrar por estado</label>
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value as any)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              >
                <option value="todos">Todos</option>
                <option value="disponible">Disponibles</option>
                <option value="reservado">Reservados</option>
                <option value="vendido">Vendidos</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={() => router.push("/home/boletos-seleccionados")}
                className="w-full md:w-auto px-6 py-2 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-lg hover:shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <span className="material-icons-round text-sm">shopping_cart</span>
                Ver selección ({carrito?.length || 0})
              </button>
            </div>
          </div>
        </div>

        {/* Grid de boletos */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
          {boletosFiltrados.map((boleto) => {
            const seleccionado = carrito?.some((b: any) => b.id === boleto.id);
            return (
              <button
                key={boleto.id}
                onClick={() => toggleBoleto(boleto)}
                disabled={boleto.estado !== "disponible"}
                className={`
                  relative aspect-square rounded-xl border-2 transition-all duration-200
                  ${boleto.estado === "disponible" 
                    ? seleccionado 
                      ? "bg-gradient-to-br from-amber-500 to-orange-600 border-amber-600 text-white shadow-lg shadow-amber-500/30 transform scale-105" 
                      : "bg-white border-slate-200 hover:border-amber-400 hover:shadow-md"
                    : `bg-slate-50 border-slate-200 cursor-not-allowed opacity-60`
                  }
                `}
              >
                <div className="flex flex-col items-center justify-center h-full">
                  <span className={`text-2xl font-bold ${seleccionado ? "text-white" : "text-slate-800"}`}>
                    {boleto.numero}
                  </span>
                  <span className={`text-xs mt-1 px-2 py-0.5 rounded-full ${getEstadoColor(boleto.estado)} ${
                    seleccionado ? "!bg-white/20 !text-white !border-white/30" : ""
                  }`}>
                    {getEstadoLabel(boleto.estado)}
                  </span>
                </div>
                {seleccionado && (
                  <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center border-2 border-white shadow-md">
                    <span className="material-icons-round text-white text-sm">check</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {boletosFiltrados.length === 0 && (
          <div className="text-center py-12">
            <span className="text-4xl mb-4 block">🔍</span>
            <p className="text-slate-600">No se encontraron boletos con los filtros actuales.</p>
          </div>
        )}
      </div>

      {/* Botón flotante para ir a selección */}
      {carrito && carrito.length > 0 && (
        <button
          onClick={() => router.push("/home/boletos-seleccionados")}
          className="fixed bottom-24 right-4 md:bottom-8 md:right-8 bg-gradient-to-r from-amber-500 to-orange-600 text-white px-6 py-3 rounded-full shadow-xl shadow-amber-500/30 hover:shadow-2xl transition-all flex items-center gap-2 z-50"
        >
          <span className="material-icons-round">shopping_cart</span>
          <span className="font-semibold">{carrito.length} boletos</span>
          <span className="material-icons-round">arrow_forward</span>
        </button>
      )}
    </div>
  );
}
