"use client";

import React, { useEffect, useState } from "react";
import { Loading3DIcon } from "../../components/Loading3DIcon";
import { useUser } from "../../context/UserContext";
import { useRouter } from "next/navigation";

type RifaFinalizada = {
  id: string;
  nombre: string;
  premioNombre: string;
  premioImagenUrl?: string;
  fechaSorteo: string;
  boletoGanadorId?: string;
  numeroGanador?: number;
  estado: string;
  createdAt: any;
};

type GanadorInfo = {
  rifa: RifaFinalizada;
  participanteNombre?: string;
  participanteEmail?: string;
  telefono?: string;
};

export default function GanadoresPage() {
  const [loading, setLoading] = useState(true);
  const [ganadores, setGanadores] = useState<GanadorInfo[]>([]);
  const { user } = useUser();
  const router = useRouter();

  useEffect(() => {
    async function fetchGanadores() {
      setLoading(true);
      try {
        // Obtener rifas finalizadas con ganador
        const res = await fetch("/api/rifas/finalizadas");
        if (!res.ok) {
          console.error("Error al cargar ganadores", await res.text());
          setGanadores([]);
          return;
        }
        const data = await res.json();
        setGanadores(data.ganadores || []);
      } catch (error) {
        console.error("Error al cargar ganadores:", error);
        setGanadores([]);
      } finally {
        setLoading(false);
      }
    }
    fetchGanadores();
  }, []);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString + "T00:00:00");
    return date.toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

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
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-800">Ganadores</h1>
              <p className="text-slate-600 text-sm">Historial de ganadores de rifas</p>
            </div>
            <button
              onClick={() => router.push("/home")}
              className="text-sm text-slate-600 hover:text-slate-800"
            >
              Volver al inicio
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Lista de ganadores */}
        {ganadores.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 text-center">
            <span className="text-6xl mb-4 block">🏆</span>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Sin ganadores aún</h2>
            <p className="text-slate-600 mb-4">
              Aún no se han realizado sorteos con ganadores.
            </p>
            <button
              onClick={() => router.push("/home/boletos")}
              className="px-6 py-2 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
            >
              Participar en la rifa actual
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ganadores.map((ganador, index) => (
              <div
                key={ganador.rifa.id}
                className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden hover:shadow-xl transition-all"
              >
                {/* Header con medalla */}
                <div className="bg-gradient-to-br from-amber-500 to-orange-600 p-4 text-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-3xl">
                        {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : "🏆"}
                      </span>
                      <span className="text-sm font-semibold">Ganador</span>
                    </div>
                    <span className="text-xs bg-white/20 px-2 py-1 rounded-full">
                      {formatDate(ganador.rifa.fechaSorteo)}
                    </span>
                  </div>
                </div>

                {/* Contenido */}
                <div className="p-6">
                  {/* Premio */}
                  <div className="mb-4">
                    <p className="text-xs text-slate-500 mb-1">Premio</p>
                    <p className="text-lg font-bold text-slate-800">{ganador.rifa.premioNombre}</p>
                  </div>

                  {/* Rifa */}
                  <div className="mb-4">
                    <p className="text-xs text-slate-500 mb-1">Rifa</p>
                    <p className="text-sm font-semibold text-slate-800">{ganador.rifa.nombre}</p>
                  </div>

                  {/* Boleto ganador */}
                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 mb-4 border border-purple-200">
                    <p className="text-xs text-purple-600 mb-1">Boleto ganador</p>
                    <p className="text-3xl font-bold text-purple-700">#{ganador.rifa.numeroGanador}</p>
                  </div>

                  {/* Ganador */}
                  <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
                    <p className="text-xs text-green-600 mb-1">Ganador</p>
                    <p className="text-lg font-bold text-green-800">{ganador.participanteNombre || "Anónimo"}</p>
                    {ganador.telefono && (
                      <p className="text-sm text-green-700 mt-1">📞 {ganador.telefono}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
