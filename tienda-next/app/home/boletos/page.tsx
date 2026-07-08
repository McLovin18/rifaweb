"use client";

import React, { useEffect, useState } from "react";
import { obtenerRifaActiva, Rifa, diasHastaSorteo } from "../../lib/rifas-db";
import { obtenerBoletosPorRifa, Boleto } from "../../lib/boletos-db";
import { Loading3DIcon } from "../../components/Loading3DIcon";
import { useUser } from "../../context/UserContext";
import { useRouter } from "next/navigation";

function formatDateLong(ymd: string) {
  const fecha = new Date(ymd + "T00:00:00");
  return fecha.toLocaleDateString("es-ES", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

export default function BoletosPage() {
  const [loading, setLoading] = useState(true);
  const [rifa, setRifa] = useState<Rifa | null>(null);
  const [boletos, setBoletos] = useState<Boleto[]>([]);
  const [boletosSeleccionados, setBoletosSeleccionados] = useState<number[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const { user, addCarrito, isLogged } = useUser();
  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
      if (!isLogged || !user?.uid) {
        setLoading(false);
        if (!isLogged) {
          router.push("/login");
        }
        return;
      }
      setLoading(true);
      try {
        const rifaActiva = await obtenerRifaActiva();
        console.log("[DEBUG] Rifa activa:", rifaActiva);
        if (!rifaActiva) {
          setRifa(null);
          setBoletos([]);
          return;
        }
        setRifa(rifaActiva);
        const boletosData = await obtenerBoletosPorRifa(rifaActiva.id);
        console.log("[DEBUG] Boletos obtenidos:", boletosData.length);
        console.log("[DEBUG] Estados de boletos:", boletosData.map(b => ({ numero: b.numero, estado: b.estado })));
        setBoletos(boletosData);
      } catch (error) {
        console.error("Error al cargar datos:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [user, isLogged, router]);

  const toggleBoleto = (numero: number) => {
    setBoletosSeleccionados((prev) =>
      prev.includes(numero) ? prev.filter((n) => n !== numero) : [...prev, numero]
    );
  };

  const agregarAlCarrito = () => {
    if (boletosSeleccionados.length === 0) return;
    if (!rifa) return;

    const boletosSeleccionadosData = boletosSeleccionados.map((numero) => ({
      id: `${rifa.id}-${numero}`,
      numero,
      rifaId: rifa.id,
      rifaNombre: rifa.nombre,
      precio: rifa.precioBoleto,
    }));

    boletosSeleccionadosData.forEach((boleto) => addCarrito(boleto));
    setBoletosSeleccionados([]);
    router.push("/home/boletos-seleccionados");
  };

  const seleccionarRango = (inicio: number, fin: number) => {
    const nuevosNumeros: number[] = [];
    for (let i = inicio; i <= fin; i++) {
      const boleto = boletos.find((b) => b.numero === i);
      if (boleto && boleto.estado === "disponible" && !boletosSeleccionados.includes(i)) {
        nuevosNumeros.push(i);
      }
    }
    setBoletosSeleccionados((prev) => [...prev, ...nuevosNumeros]);
  };

  const limpiarSeleccion = () => {
    setBoletosSeleccionados([]);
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
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center">
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-8 text-center max-w-md">
          <span className="text-6xl mb-4 block">🎟️</span>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">No hay rifa activa</h2>
          <p className="text-slate-600 mb-4">Actualmente no hay ninguna rifa disponible para comprar boletos.</p>
          <button
            onClick={() => router.push("/home")}
            className="px-6 py-2 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  const dias = diasHastaSorteo(rifa.fechaSorteo);
  const countdownLabel = dias > 1 ? `Faltan ${dias} días` : dias === 1 ? "¡Es mañana!" : dias === 0 ? "¡Es hoy!" : "Sorteo vencido";

  const boletosFiltrados = busqueda
    ? boletos.filter((b) => b.numero.toString().includes(busqueda))
    : boletos;

  const boletosDisponibles = boletosFiltrados.filter((b) => b.estado === "disponible");
  const boletosVendidos = boletosFiltrados.filter((b) => b.estado === "vendido");

  const total = boletosSeleccionados.length * rifa.precioBoleto;

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-800">Selecciona tus boletos</h1>
              <p className="text-slate-600 text-sm">{rifa.nombre}</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="px-4 py-2 rounded-full text-sm font-bold bg-amber-100 text-amber-700">
                {countdownLabel}
              </div>
              <button
                onClick={() => router.push("/home")}
                className="text-sm text-slate-600 hover:text-slate-800"
              >
                Volver
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Info de la rifa */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4 items-center">
            {rifa.premioImagenUrl && (
              <div className="w-24 h-24 rounded-lg overflow-hidden bg-gradient-to-br from-amber-100 to-orange-100 shrink-0">
                <img src={rifa.premioImagenUrl} alt={rifa.premioNombre} className="w-full h-full object-cover" />
              </div>
            )}
            <div className="flex-1 text-center md:text-left">
              <p className="text-sm text-slate-500">Premio</p>
              <p className="text-lg font-bold text-slate-800">{rifa.premioNombre}</p>
            </div>
            <div className="text-center md:text-left">
              <p className="text-sm text-slate-500">Precio por boleto</p>
              <p className="text-lg font-bold text-slate-800">${rifa.precioBoleto?.toFixed(2)}</p>
            </div>
            <div className="text-center md:text-left">
              <p className="text-sm text-slate-500">Total boletos</p>
              <p className="text-lg font-bold text-slate-800">{rifa.totalBoletos}</p>
            </div>
            <div className="text-center md:text-left">
              <p className="text-sm text-slate-500">Disponibles</p>
              <p className="text-lg font-bold text-green-600">{boletosDisponibles.length}</p>
            </div>
          </div>
        </div>

        {/* Controles */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex-1 w-full">
              <input
                type="text"
                placeholder="Buscar número de boleto..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <button
                onClick={() => seleccionarRango(0, 9)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors"
              >
                0-9
              </button>
              <button
                onClick={() => seleccionarRango(10, 19)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors"
              >
                10-19
              </button>
              <button
                onClick={() => seleccionarRango(20, 29)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors"
              >
                20-29
              </button>
              <button
                onClick={limpiarSeleccion}
                className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-sm font-medium transition-colors"
              >
                Limpiar
              </button>
            </div>
          </div>
        </div>

        {/* Selección actual */}
        {boletosSeleccionados.length > 0 && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200 p-4 mb-6 sticky bottom-4 z-10 shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-amber-800">
                  {boletosSeleccionados.length} boleto(s) seleccionado(s)
                </p>
                <p className="text-lg font-bold text-slate-800">Total: ${total.toFixed(2)}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={limpiarSeleccion}
                  className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={agregarAlCarrito}
                  className="px-6 py-2 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-lg hover:shadow-lg transition-all"
                >
                  Agregar al carrito
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Cuadrícula de boletos */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2">
            {boletosFiltrados.map((boleto) => {
              const isSelected = boletosSeleccionados.includes(boleto.numero);
              const isVendido = boleto.estado === "vendido";
              const isDisponible = boleto.estado === "disponible";

              return (
                <button
                  key={boleto.id}
                  onClick={() => isDisponible && toggleBoleto(boleto.numero)}
                  disabled={!isDisponible}
                  className={`aspect-square rounded-lg border-2 flex flex-col items-center justify-center transition-all ${
                    isSelected
                      ? "bg-gradient-to-br from-amber-500 to-orange-600 border-amber-600 text-white shadow-md"
                      : isVendido
                        ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
                        : "bg-white border-slate-200 text-slate-800 hover:border-amber-400 hover:bg-amber-50 cursor-pointer"
                  }`}
                >
                  <span className="text-lg font-bold">{boleto.numero}</span>
                  <span className="text-xs mt-1">
                    {isVendido ? "❌" : isSelected ? "✓" : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Leyenda */}
        <div className="mt-4 flex gap-6 justify-center text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-white border-2 border-slate-200"></div>
            <span className="text-slate-600">Disponible</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-gradient-to-r from-amber-500 to-orange-600"></div>
            <span className="text-slate-600">Seleccionado</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-slate-100 border-2 border-slate-200"></div>
            <span className="text-slate-600">Vendido</span>
          </div>
        </div>
      </div>
    </div>
  );
}
