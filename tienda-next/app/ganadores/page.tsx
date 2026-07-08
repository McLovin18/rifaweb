"use client";

import React, { useEffect, useState } from "react";
import { obtenerTodasRifas, Rifa } from "../lib/rifas-db";
import { Loading3DIcon } from "../components/Loading3DIcon";

function formatDateLong(ymd: string) {
  const fecha = new Date(ymd + "T00:00:00");
  return fecha.toLocaleDateString("es-ES", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

export default function GanadoresPage() {
  const [loading, setLoading] = useState(true);
  const [rifas, setRifas] = useState<Rifa[]>([]);
  const [filtroEstado, setFiltroEstado] = useState<"todas" | "finalizada" | "activa">("finalizada");

  useEffect(() => {
    async function fetchRifas() {
      setLoading(true);
      try {
        const todasRifas = await obtenerTodasRifas();
        setRifas(todasRifas);
      } catch (error: any) {
        console.error("Error al cargar rifas:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchRifas();
  }, []);

  const rifasFiltradas = rifas.filter((rifa) => {
    if (filtroEstado === "todas") return true;
    return rifa.estado === filtroEstado;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center">
        <Loading3DIcon />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-amber-500 to-orange-600 bg-clip-text text-transparent mb-2">
              🏆 Ganadores
            </h1>
            <p className="text-slate-600">Historial de rifas y sus ganadores</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Filtros */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6">
          <div className="flex gap-3">
            <button
              onClick={() => setFiltroEstado("finalizada")}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                filtroEstado === "finalizada"
                  ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Finalizadas
            </button>
            <button
              onClick={() => setFiltroEstado("activa")}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                filtroEstado === "activa"
                  ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Activas
            </button>
            <button
              onClick={() => setFiltroEstado("todas")}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                filtroEstado === "todas"
                  ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Todas
            </button>
          </div>
        </div>

        {/* Grid de rifas */}
        {rifasFiltradas.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <span className="text-6xl mb-4 block">🎟️</span>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">No hay rifas</h2>
            <p className="text-slate-600">
              {filtroEstado === "finalizada" 
                ? "Aún no hay rifas finalizadas." 
                : filtroEstado === "activa" 
                  ? "No hay rifas activas en este momento." 
                  : "No hay rifas disponibles."}
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rifasFiltradas.map((rifa) => (
              <div
                key={rifa.id}
                className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all"
              >
                {/* Imagen del premio */}
                {rifa.premioImagenUrl && (
                  <div className="relative h-48 bg-gradient-to-br from-amber-100 to-orange-100">
                    <img
                      src={rifa.premioImagenUrl}
                      alt={rifa.premioNombre}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 right-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          rifa.estado === "finalizada"
                            ? "bg-green-500 text-white"
                            : rifa.estado === "activa"
                              ? "bg-blue-500 text-white"
                              : "bg-slate-500 text-white"
                        }`}
                      >
                        {rifa.estado === "finalizada" ? "Finalizada" : rifa.estado === "activa" ? "Activa" : rifa.estado}
                      </span>
                    </div>
                  </div>
                )}

                <div className="p-6">
                  <h3 className="text-xl font-bold text-slate-800 mb-2">{rifa.nombre}</h3>
                  <p className="text-slate-600 mb-4">🏆 {rifa.premioNombre}</p>
                  
                  <div className="space-y-2 text-sm text-slate-600 mb-4">
                    <div className="flex items-center gap-2">
                      <span className="material-icons-round text-amber-600">calendar_today</span>
                      <span>Sorteo: {formatDateLong(rifa.fechaSorteo)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="material-icons-round text-amber-600">confirmation_number</span>
                      <span>Precio: ${rifa.precioBoleto?.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="material-icons-round text-amber-600">tag</span>
                      <span>Total boletos: {rifa.totalBoletos}</span>
                    </div>
                  </div>

                  {rifa.estado === "finalizada" && rifa.numeroGanador && (
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4 border border-green-200">
                      <p className="text-sm font-semibold text-green-800 mb-1">🎉 Número ganador:</p>
                      <p className="text-3xl font-bold text-green-600">{rifa.numeroGanador}</p>
                    </div>
                  )}

                  {rifa.estado === "activa" && (
                    <button
                      onClick={() => (window.location.href = "/comprar")}
                      className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all"
                    >
                      Participar ahora
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sección de verificación */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-gradient-to-r from-amber-500 to-orange-600 rounded-2xl shadow-xl p-8 text-white">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">¿Ganaste?</h2>
              <p className="text-amber-100">
                Verifica si tu número fue el ganador en alguna de nuestras rifas.
              </p>
            </div>
            <button
              onClick={() => (window.location.href = "/verificar-boleto")}
              className="px-6 py-3 bg-white text-amber-600 font-bold rounded-xl hover:shadow-lg transition-all"
            >
              Verificar mi boleto
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
