"use client";

import React, { useEffect, useState } from "react";
import { Loading3DIcon } from "../../components/Loading3DIcon";

type Compra = {
  id: string;
  userId?: string;
  folio: string;
  fecha: string;
  total: number;
  estado: "pendiente" | "aprobada" | "rechazada";
  boletos: number[];
  clienteNombre?: string;
  clienteEmail?: string;
  clienteTelefono?: string;
};

export default function ComprasAdminPage() {
  const [compras, setCompras] = useState<Compra[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState<string>("todos");
  const [searchFolio, setSearchFolio] = useState("");

  useEffect(() => {
    async function fetchCompras() {
      try {
        setLoading(true);
        const res = await fetch("/api/admin/compras");
        if (!res.ok) {
          console.error("Error al cargar compras", await res.text());
          setCompras([]);
        } else {
          const data = await res.json();
          setCompras(data.compras || []);
        }
      } catch (error) {
        console.error("Error al cargar compras:", error);
        setCompras([]);
      } finally {
        setLoading(false);
      }
    }
    fetchCompras();
  }, []);

  const comprasFiltradas = compras.filter((compra) => {
    const cumpleEstado = filtroEstado === "todos" || compra.estado === filtroEstado;
    const cumpleBusqueda = searchFolio === "" || compra.folio.toLowerCase().includes(searchFolio.toLowerCase());
    return cumpleEstado && cumpleBusqueda;
  });

  const stats = {
    total: compras.length,
    pendientes: compras.filter((c) => c.estado === "pendiente").length,
    aprobadas: compras.filter((c) => c.estado === "aprobada").length,
    rechazadas: compras.filter((c) => c.estado === "rechazada").length,
  };

  const handleAprobar = async (compraId: string) => {
    try {
      const res = await fetch("/api/admin/compras", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ compraId, estado: "aprobada" }),
      });
      if (!res.ok) {
        console.error("Error al aprobar compra", await res.text());
        return;
      }
      // Recargar compras
      const data = await fetch("/api/admin/compras").then(r => r.json());
      setCompras(data.compras || []);
    } catch (error) {
      console.error("Error al aprobar compra:", error);
    }
  };

  const handleRechazar = async (compraId: string) => {
    try {
      const res = await fetch("/api/admin/compras", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ compraId, estado: "rechazada" }),
      });
      if (!res.ok) {
        console.error("Error al rechazar compra", await res.text());
        return;
      }
      // Recargar compras
      const data = await fetch("/api/admin/compras").then(r => r.json());
      setCompras(data.compras || []);
    } catch (error) {
      console.error("Error al rechazar compra:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loading3DIcon />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      <div className="max-w-7xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-2">Gestión de Compras</h1>
          <p className="text-slate-600 dark:text-slate-400">Administra las compras de boletos de rifas</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Total</p>
            <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{stats.total}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Pendientes</p>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{stats.pendientes}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Aprobadas</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.aprobadas}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Rechazadas</p>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.rechazadas}</p>
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 mb-6">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Estado:</label>
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
              >
                <option value="todos">Todos</option>
                <option value="pendiente">Pendientes</option>
                <option value="aprobada">Aprobadas</option>
                <option value="rechazada">Rechazadas</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Folio:</label>
              <input
                type="text"
                value={searchFolio}
                onChange={(e) => setSearchFolio(e.target.value)}
                placeholder="Buscar por folio..."
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm w-48"
              />
            </div>
          </div>
        </div>

        {/* Tabla de compras */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">Folio</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">Cliente</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">Boletos</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">Total</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">Fecha</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">Estado</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {comprasFiltradas.map((compra) => (
                  <tr key={compra.id} className="border-t border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">
                      {compra.folio}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800 dark:text-slate-100 font-medium">{compra.clienteNombre}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{compra.clienteEmail}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{compra.clienteTelefono}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {compra.boletos.join(", ")}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">
                      ${compra.total}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {compra.fecha}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          compra.estado === "pendiente"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                            : compra.estado === "aprobada"
                            ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
                            : "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300"
                        }`}
                      >
                        {compra.estado}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {compra.estado === "pendiente" && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleAprobar(compra.id)}
                            className="px-3 py-1 text-xs font-medium rounded-lg bg-green-600 text-white hover:bg-green-700 transition-colors"
                          >
                            Aprobar
                          </button>
                          <button
                            onClick={() => handleRechazar(compra.id)}
                            className="px-3 py-1 text-xs font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors"
                          >
                            Rechazar
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {comprasFiltradas.length === 0 && (
            <div className="text-center py-8 text-slate-500 dark:text-slate-400">
              No se encontraron compras con los filtros actuales.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}