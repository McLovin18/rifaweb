"use client";

import React, { useCallback, useState } from "react";

type Participante = {
  uid: string;
  email: string | null;
  displayName: string | null;
  phoneNumber: string | null;
  totalBoletosComprados: number;
  totalGastado: number;
  totalOrdenes: number;
  pedidosAprobados: number;
  disabled: boolean | null;
  createdAt: string | null;
  lastLoginAt: string | null;
};

export default function ParticipantesAdminPage() {
  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const fetchParticipantes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // AGREGAR UN PARÁMETRO RANDOM PARA ROMPER EL CACHÉ
      const randomParam = Date.now();
      const res = await fetch(`/api/admin/participantes?cache=${randomParam}`, {
        method: 'GET',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });
      
      if (!res.ok) {
        const text = await res.text();
        console.error("Error al cargar participantes:", res.status, text);
        setError(`Error ${res.status}: ${text}`);
        setParticipantes([]);
      } else {
        const text = await res.text();
        console.log("Response from API:", text);
        let data;
        try {
          data = JSON.parse(text);
        } catch (parseError) {
          console.error("JSON parse error:", parseError);
          setError(`Error al parsear la respuesta: ${parseError}`);
          setParticipantes([]);
          return;
        }
        setParticipantes(data.participantes || []);
      }
    } catch (e) {
      console.error("Error al cargar participantes", e);
      setError(`Error: ${e}`);
      setParticipantes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const participantesFiltrados = [...participantes].filter((p) => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    
    const email = (p.email || "").toLowerCase();
    const name = (p.displayName || "").toLowerCase();
    const phone = (p.phoneNumber || "").toLowerCase();
    const uid = p.uid.toLowerCase();
    
    return email.includes(term) || name.includes(term) || phone.includes(term) || uid.includes(term);
  }).sort((a, b) => b.totalGastado - a.totalGastado);

  const stats = {
    total: participantes.length,
    totalBoletos: participantes.reduce((sum, p) => sum + p.totalBoletosComprados, 0),
    totalGastado: participantes.reduce((sum, p) => sum + p.totalGastado, 0),
    deshabilitados: participantes.filter(p => p.disabled).length,
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      <div className="max-w-7xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-2">Participantes</h1>
          <p className="text-slate-600 dark:text-slate-400">Gestión de clientes y participantes de rifas</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Total Participantes</p>
            <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{stats.total}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Total Boletos</p>
            <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{stats.totalBoletos}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Total Gastado</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">${stats.totalGastado}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Deshabilitados</p>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.deshabilitados}</p>
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 mb-6">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Buscar:</label>
              <input
                type="text"
                placeholder="Nombre, email, teléfono o UID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm w-80"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={fetchParticipantes}
                disabled={loading}
                className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-medium rounded-lg hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Refrescando..." : "🔄 Cargar Participantes"}
              </button>
            </div>
          </div>
        </div>

        {error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 mb-6">
            <h3 className="text-lg font-semibold text-red-800 mb-2">Error</h3>
            <p className="text-red-600">{error}</p>
          </div>
        ) : null}

        {participantes.length === 0 && !loading ? (
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-10 text-center">
            <p className="text-3xl mb-3">👥</p>
            <p className="text-slate-600 dark:text-slate-300 font-semibold mb-1">No hay participantes cargados</p>
            <p className="text-sm text-slate-400 dark:text-slate-500 mb-4">Haz clic en "Cargar Participantes" para empezar.</p>
            <button
              onClick={fetchParticipantes}
              className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-medium rounded-lg hover:shadow-md"
            >
              Cargar Participantes
            </button>
          </div>
        ) : participantesFiltrados.length === 0 && participantes.length > 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-10 text-center">
            <p className="text-3xl mb-3">🔍</p>
            <p className="text-slate-600 dark:text-slate-300 font-semibold mb-1">No se encontraron participantes</p>
            <p className="text-sm text-slate-400 dark:text-slate-500">Intenta con otros filtros de búsqueda.</p>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">Participante</th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">Email</th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">Teléfono</th>
                    <th className="px-4 py-3 text-center font-semibold text-slate-700 dark:text-slate-300">Boletos</th>
                    <th className="px-4 py-3 text-center font-semibold text-slate-700 dark:text-slate-300">Gastado</th>
                    <th className="px-4 py-3 text-center font-semibold text-slate-700 dark:text-slate-300">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {participantesFiltrados.map((p) => (
                    <tr key={p.uid} className="border-t border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                      <td className="px-4 py-3 align-top">
                        <div className="font-semibold text-slate-800 dark:text-slate-100">{p.displayName || "(sin nombre)"}</div>
                        <div className="text-[11px] text-slate-400 break-all">UID: {p.uid}</div>
                      </td>
                      <td className="px-4 py-3 align-top text-slate-600 dark:text-slate-400">{p.email || "-"}</td>
                      <td className="px-4 py-3 align-top text-slate-600 dark:text-slate-400">{p.phoneNumber || "-"}</td>
                      <td className="px-4 py-3 text-center align-top font-bold text-purple-600 dark:text-purple-400">
                        {p.totalBoletosComprados}
                      </td>
                      <td className="px-4 py-3 text-center align-top font-bold text-green-600 dark:text-green-400">
                        ${p.totalGastado}
                      </td>
                      <td className="px-4 py-3 text-center align-top">
                        {p.disabled ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300">
                            Deshabilitado
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300">
                            Activo
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
