"use client";

import React, { useEffect, useState } from "react";
import { Rifa } from "../../lib/rifas-db";
import { Loading3DIcon } from "../../components/Loading3DIcon";

export default function SorteoAdminPage() {
  const [rifa, setRifa] = useState<Rifa | null>(null);
  const [todasRifas, setTodasRifas] = useState<Rifa[]>([]);
  const [loading, setLoading] = useState(true);
  const [sorteoRealizado, setSorteoRealizado] = useState(false);
  const [ganador, setGanador] = useState<any>(null);
  const [numerosSorteo, setNumerosSorteo] = useState<number[]>([]);
  const [selectedRifaId, setSelectedRifaId] = useState<string | null>(null);

  async function fetchRifa(rifaId?: string) {
    try {
      setLoading(true);
      const url = rifaId 
        ? `/api/admin/sorteo?rifaId=${rifaId}` 
        : "/api/admin/sorteo";
      const res = await fetch(url);
      const data = await res.json();
      console.log("fetchRifa data:", data);
      console.log("fetchRifa todasRifas:", data.todasRifas);
      setTodasRifas(data.todasRifas || []);
      if (data.rifa) setRifa(data.rifa);
      if (data.sorteoRealizado) {
        setSorteoRealizado(true);
        setGanador(data.ganador);
      } else {
        setSorteoRealizado(false);
        setGanador(null);
      }
    } catch (error) {
      console.error("Error al cargar rifa:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchRifa();
  }, []);

  const handleSelectRifa = (rifaId: string) => {
    setSelectedRifaId(rifaId);
    fetchRifa(rifaId);
  };

  const handleActivateRifa = async (rifaId: string) => {
    try {
      const res = await fetch("/api/admin/rifas/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rifaId }),
      });
      if (!res.ok) {
        console.error("Error al activar la rifa");
        return;
      }
      // Refresh data
      await fetchRifa(rifaId);
    } catch (error) {
      console.error("Error al activar la rifa:", error);
    }
  };

  const realizarSorteo = async () => {
    try {
      setNumerosSorteo([]);
      let counter = 0;
      
      // Animación de sorteo
      const interval = setInterval(() => {
        const numeroAleatorio = Math.floor(Math.random() * 100);
        setNumerosSorteo(prev => [...prev, numeroAleatorio]);
        counter++;
        
        if (counter >= 20) {
          clearInterval(interval);
          // Llamar a la API para realizar el sorteo real
          ejecutarSorteoReal();
        }
      }, 100);
    } catch (error) {
      console.error("Error al realizar sorteo:", error);
    }
  };

  const ejecutarSorteoReal = async () => {
    try {
      const res = await fetch("/api/admin/sorteo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rifaId: rifa?.id }),
      });
      if (!res.ok) {
        console.error("Error al realizar sorteo", await res.text());
        return;
      }
      const data = await res.json();
      setGanador(data.ganador);
      setSorteoRealizado(true);
    } catch (error) {
      console.error("Error al ejecutar sorteo real:", error);
    }
  };

  const resetearSorteo = () => {
    setSorteoRealizado(false);
    setGanador(null);
    setNumerosSorteo([]);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      <div className="max-w-4xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-2">Sorteo</h1>
        </div>

        {/* Lista de Rifas */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 mb-8">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">Seleccionar Rifa</h2>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loading3DIcon />
            </div>
          ) : (
            <div className="space-y-3">
              {(todasRifas || []).length === 0 ? (
                <div className="p-6 bg-slate-50 dark:bg-slate-700 rounded-lg text-center">
                  <p className="text-slate-600 dark:text-slate-300">No hay rifas creadas. Crea una rifa primero.</p>
                </div>
              ) : (
                (todasRifas || []).map((r) => (
                  <div 
                    key={r.id}
                    onClick={() => handleSelectRifa(r.id)}
                    className={`flex items-center justify-between p-4 rounded-lg border cursor-pointer transition-all ${
                      rifa?.id === r.id 
                        ? "bg-purple-50 dark:bg-purple-900/20 border-purple-300 dark:border-purple-700 ring-2 ring-purple-500" 
                        : "bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-600"
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-100">
                        {r.nombre} 
                        {r.estado === "activa" && (
                          <span className="ml-2 px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded-full">
                            Activa
                          </span>
                        )}
                        {r.estado === "finalizada" && (
                          <span className="ml-2 px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded-full">
                            Finalizada
                          </span>
                        )}
                        {r.estado === "inactiva" && (
                          <span className="ml-2 px-2 py-0.5 text-xs bg-slate-100 text-slate-700 rounded-full">
                            Inactiva
                          </span>
                        )}
                        {r.estado === "cancelada" && (
                          <span className="ml-2 px-2 py-0.5 text-xs bg-red-100 text-red-700 rounded-full">
                            Cancelada
                          </span>
                        )}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        Premio: {r.premioNombre} | Fecha sorteo: {r.fechaSorteo}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectRifa(r.id);
                        }}
                        className="px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 bg-slate-200 dark:bg-slate-600 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 transition-colors"
                      >
                        Ver
                      </button>
                      {r.estado !== "activa" && r.estado !== "finalizada" && r.estado !== "cancelada" && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleActivateRifa(r.id);
                          }}
                          className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-purple-700 rounded-lg hover:from-purple-700 hover:to-purple-800 transition-all"
                        >
                          Activar
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {rifa && (
          <>
            <div className="mb-8">
              <p className="text-slate-600 dark:text-slate-400">
                Rifa Seleccionada: <span className="font-semibold">{rifa.nombre}</span>
              </p>
            </div>

            {/* Info de la rifa */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 mb-8">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Premio</p>
                  <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">{rifa.premioNombre}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Fecha del sorteo</p>
                  <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">{rifa.fechaSorteo}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Precio por boleto</p>
                  <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">${rifa.precioBoleto}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Total de boletos</p>
                  <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">{rifa.totalBoletos}</p>
                </div>
              </div>
            </div>

            {/* Área del sorteo */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-8 mb-8">
              {!sorteoRealizado ? (
                <div className="text-center">
                  <div className="mb-6">
                    <p className="text-6xl mb-4">🎲</p>
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">
                      Listo para realizar el sorteo
                    </h2>
                    <p className="text-slate-600 dark:text-slate-400">
                      El ganador será seleccionado aleatoriamente entre todos los boletos vendidos
                    </p>
                  </div>
                  
                  {numerosSorteo.length > 0 && (
                    <div className="mb-6">
                      <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">Sorteando...</p>
                      <div className="flex justify-center gap-2 flex-wrap">
                        {numerosSorteo.map((num, idx) => (
                          <span 
                            key={idx} 
                            className="text-3xl font-bold text-purple-600 dark:text-purple-400"
                          >
                            {num}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  <button
                    onClick={realizarSorteo}
                    disabled={numerosSorteo.length > 0}
                    className="px-8 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white font-semibold rounded-xl hover:from-purple-700 hover:to-purple-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-500/20"
                  >
                    {numerosSorteo.length > 0 ? "Sorteando..." : "Realizar Sorteo"}
                  </button>
                </div>
              ) : (
                <div className="text-center">
                  <div className="mb-6">
                    <p className="text-6xl mb-4">🏆</p>
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">
                      ¡Ganador del Sorteo!
                    </h2>
                  </div>
                  
                  {ganador && (
                    <div className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-xl p-6 border border-amber-200 dark:border-amber-800 mb-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Nombre del Ganador</p>
                          <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">{ganador.participanteNombre}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Email</p>
                          <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">{ganador.email}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Boleto Ganador</p>
                          <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">#{ganador.numero}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Teléfono</p>
                          <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">{ganador.telefono}</p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex gap-4 justify-center">
                    <button
                      onClick={resetearSorteo}
                      className="px-6 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                    >
                      Resetear Sorteo
                    </button>
                    <button
                      className="px-6 py-2 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Contactar Ganador
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Instrucciones */}
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
              <h3 className="font-semibold text-blue-800 dark:text-blue-300 mb-2">Instrucciones</h3>
              <ul className="text-sm text-blue-700 dark:text-blue-400 space-y-1">
                <li>• Asegúrate de que todos los boletos vendidos estén correctamente registrados</li>
                <li>• El sorteo seleccionará un número aleatorio entre los boletos vendidos</li>
                <li>• El resultado se registrará automáticamente en el sistema</li>
                <li>• Contacta al ganador utilizando la información proporcionada</li>
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  );
}