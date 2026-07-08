"use client";

import React, { useEffect, useState } from "react";
import { Loading3DIcon } from "../../components/Loading3DIcon";
import { useUser } from "../../context/UserContext";
import { useRouter } from "next/navigation";

type Compra = {
  id: string;
  participanteId: string;
  participanteNombre: string;
  participanteEmail: string;
  rifaId: string;
  rifaNombre: string;
  boletos: number[];
  total: number;
  estado: "pendiente" | "aprobada" | "rechazada";
  createdAt: any;
};

export default function ComprasPage() {
  const [loading, setLoading] = useState(true);
  const [compras, setCompras] = useState<Compra[]>([]);
  const { user } = useUser();
  const router = useRouter();

  useEffect(() => {
    async function fetchCompras() {
      if (!user?.uid) return;
      setLoading(true);
      try {
        console.log("[DEBUG] Fetching compras for user:", user.uid);
        const res = await fetch(`/api/compras?participanteId=${user.uid}`);
        console.log("[DEBUG] Response status:", res.status);
        console.log("[DEBUG] Response ok:", res.ok);
        
        if (!res.ok) {
          const errorText = await res.text();
          console.error("Error al cargar compras", errorText);
          console.error("[DEBUG] Error details:", errorText);
          setCompras([]);
          return;
        }
        const data = await res.json();
        console.log("[DEBUG] Compras data:", data);
        setCompras(data.compras || []);
      } catch (error) {
        console.error("Error al cargar compras:", error);
        setCompras([]);
      } finally {
        setLoading(false);
      }
    }
    fetchCompras();
  }, [user]);

  const formatDate = (timestamp: any) => {
    if (!timestamp) return "-";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case "aprobada":
        return "bg-green-100 text-green-700";
      case "rechazada":
        return "bg-red-100 text-red-700";
      case "pendiente":
      default:
        return "bg-amber-100 text-amber-700";
    }
  };

  const getEstadoLabel = (estado: string) => {
    switch (estado) {
      case "aprobada":
        return "Aprobada";
      case "rechazada":
        return "Rechazada";
      case "pendiente":
      default:
        return "Pendiente";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center">
        <Loading3DIcon />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center">
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-8 text-center max-w-md">
          <span className="text-6xl mb-4 block">🔒</span>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Inicia sesión</h2>
          <p className="text-slate-600 mb-4">Debes iniciar sesión para ver tus compras.</p>
          <button
            onClick={() => router.push("/login")}
            className="px-6 py-2 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
          >
            Iniciar sesión
          </button>
        </div>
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
              <h1 className="text-2xl font-bold text-slate-800">Mis compras</h1>
              <p className="text-slate-600 text-sm">Historial de compras de boletos</p>
            </div>
            <button
              onClick={() => router.push("/home/boletos")}
              className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
            >
              Comprar más boletos
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-3xl font-bold text-slate-800">{compras.length}</span>
              <span className="material-icons-round text-3xl text-amber-600">receipt_long</span>
            </div>
            <p className="text-sm text-slate-600">Total compras</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-3xl font-bold text-green-600">
                {compras.filter((c) => c.estado === "aprobada").length}
              </span>
              <span className="material-icons-round text-3xl text-green-600">check_circle</span>
            </div>
            <p className="text-sm text-slate-600">Aprobadas</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-3xl font-bold text-slate-800">
                ${compras.reduce((sum, c) => sum + c.total, 0).toFixed(2)}
              </span>
              <span className="material-icons-round text-3xl text-purple-600">payments</span>
            </div>
            <p className="text-sm text-slate-600">Total gastado</p>
          </div>
        </div>

        {/* Lista de compras */}
        {compras.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 text-center">
            <span className="text-6xl mb-4 block">📋</span>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Sin compras</h2>
            <p className="text-slate-600 mb-4">Aún no has realizado ninguna compra.</p>
            <button
              onClick={() => router.push("/home/boletos")}
              className="px-6 py-2 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
            >
              Comprar boletos
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {compras.map((compra) => (
              <div key={compra.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="text-lg font-bold text-slate-800">{compra.rifaNombre}</h3>
                        <p className="text-sm text-slate-500">Compra #{compra.id.slice(-6)}</p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${getEstadoBadge(
                          compra.estado
                        )}`}
                      >
                        {getEstadoLabel(compra.estado)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-3">
                      <div>
                        <p className="text-xs text-slate-500">Fecha</p>
                        <p className="text-sm font-semibold text-slate-800">{formatDate(compra.createdAt)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Total</p>
                        <p className="text-sm font-semibold text-slate-800">${compra.total.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Boletos</p>
                        <p className="text-sm font-semibold text-slate-800">{compra.boletos.length}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Números</p>
                        <p className="text-sm font-semibold text-slate-800">
                          {compra.boletos.slice(0, 5).join(", ")}
                          {compra.boletos.length > 5 && "..."}
                        </p>
                      </div>
                    </div>

                    {compra.estado === "pendiente" && (
                      <div className="bg-amber-50 rounded-lg p-3 border border-amber-200">
                        <p className="text-sm text-amber-800">
                          ⏳ Tu compra está pendiente de aprobación por el administrador.
                        </p>
                      </div>
                    )}

                    {compra.estado === "aprobada" && (
                      <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                        <p className="text-sm text-green-800">
                          ✓ ¡Tu compra ha sido aprobada! Tus boletos están confirmados.
                        </p>
                      </div>
                    )}

                    {compra.estado === "rechazada" && (
                      <div className="bg-red-50 rounded-lg p-3 border border-red-200">
                        <p className="text-sm text-red-800">
                          ✗ Tu compra fue rechazada. Contacta al administrador para más información.
                        </p>
                      </div>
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
