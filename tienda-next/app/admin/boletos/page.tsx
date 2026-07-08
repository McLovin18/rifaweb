"use client";

import React, { useEffect, useState } from "react";
import { obtenerBoletosPorRifa, EstadoBoleto, Boleto, obtenerTodosLosBoletosDebug } from "../../lib/boletos-db";
import { obtenerRifaActiva, Rifa } from "../../lib/rifas-db";
import { Loading3DIcon } from "../../components/Loading3DIcon";

export default function BoletosAdminPage() {
  const [rifa, setRifa] = useState<Rifa | null>(null);
  const [boletos, setBoletos] = useState<Boleto[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState<EstadoBoleto | "todos">("todos");
  const [searchNumero, setSearchNumero] = useState("");

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        // Primero obtén todos los boletos para debug
        const todosLosBoletos = await obtenerTodosLosBoletosDebug();
        console.log("[BoletosAdminPage] TODOS LOS BOLETOS EN DB:", todosLosBoletos);
        
        const rifaActiva = await obtenerRifaActiva();
        console.log("[BoletosAdminPage] rifaActiva:", rifaActiva);
        setRifa(rifaActiva);

        if (rifaActiva) {
          const boletosData = await obtenerBoletosPorRifa(rifaActiva.id);
          console.log("[BoletosAdminPage] boletosData recibidos:", boletosData);
          console.log("[BoletosAdminPage] boletosData.length:", boletosData.length);
          console.log("[BoletosAdminPage] vendidos count:", boletosData.filter((b) => b.estado === "vendido").length);
          setBoletos(boletosData);
        }
      } catch (error) {
        console.error("Error al cargar boletos:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const boletosFiltrados = boletos.filter((boleto) => {
    const cumpleEstado = filtroEstado === "todos" || boleto.estado === filtroEstado;
    const cumpleBusqueda = searchNumero === "" || boleto.numero.toString().includes(searchNumero);
    return cumpleEstado && cumpleBusqueda;
  });

  const stats = {
    total: boletos.length,
    disponibles: boletos.filter((b) => b.estado === "disponible").length,
    reservados: boletos.filter((b) => b.estado === "reservado").length,
    vendidos: boletos.filter((b) => b.estado === "vendido").length,
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loading3DIcon />
      </div>
    );
  }

  if (!rifa) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-10 text-center">
        <p className="text-3xl mb-3">🎟️</p>
        <p className="text-slate-600 dark:text-slate-300 font-semibold mb-1">No hay ninguna rifa activa</p>
        <p className="text-sm text-slate-400 dark:text-slate-500">Necesitas crear una rifa para gestionar boletos.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      <div className="max-w-7xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-2">Gestión de Boletos</h1>
          <p className="text-slate-600 dark:text-slate-400">Rifa: {rifa.nombre}</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Total</p>
            <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{stats.total}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Disponibles</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.disponibles}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Reservados</p>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{stats.reservados}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Vendidos</p>
            <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{stats.vendidos}</p>
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 mb-6">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Estado:</label>
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value as EstadoBoleto | "todos")}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
              >
                <option value="todos">Todos</option>
                <option value="disponible">Disponibles</option>
                <option value="reservado">Reservados</option>
                <option value="vendido">Vendidos</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Número:</label>
              <input
                type="text"
                value={searchNumero}
                onChange={(e) => setSearchNumero(e.target.value)}
                placeholder="Buscar por número..."
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm w-48"
              />
            </div>
          </div>
        </div>

        {/* Tabla de boletos */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">Número</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">Estado</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">Participante</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">Método Pago</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">Fecha Venta</th>
                </tr>
              </thead>
              <tbody>
                {boletosFiltrados.map((boleto) => (
                  <tr key={boleto.id} className="border-t border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">
                      #{boleto.numero}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          boleto.estado === "disponible"
                            ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
                            : boleto.estado === "reservado"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                            : "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300"
                        }`}
                      >
                        {boleto.estado}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {boleto.participanteNombre || "-"}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {boleto.metodoPago || "-"}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {boleto.fechaVenta
                        ? new Date(boleto.fechaVenta.seconds * 1000).toLocaleDateString()
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {boletosFiltrados.length === 0 && (
            <div className="text-center py-8 text-slate-500 dark:text-slate-400">
              No se encontraron boletos con los filtros actuales.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}