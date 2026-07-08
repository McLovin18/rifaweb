"use client";

import React, { useState } from "react";
import { Loading3DIcon } from "../../components/Loading3DIcon";
import { useUser } from "../../context/UserContext";
import { useRouter } from "next/navigation";

export default function BoletosSeleccionadosPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { user, carrito, removeCarrito } = useUser();
  const router = useRouter();

  const total = carrito.reduce((sum: number, item: any) => sum + item.precio, 0);

  const handleEliminarBoleto = (id: string) => {
    removeCarrito(id);
  };

  const handleVaciarCarrito = () => {
    carrito.forEach((item: any) => removeCarrito(item.id));
  };

  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingPurchaseData, setPendingPurchaseData] = useState<any>(null);

  const handleComprar = async () => {
    if (!user?.uid) {
      setError("Debes iniciar sesión para comprar boletos");
      return;
    }

    if (carrito.length === 0) {
      setError("No tienes boletos en el carrito");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Agrupar boletos por rifa
      const boletosPorRifa: { [key: string]: any[] } = {};
      carrito.forEach((item: any) => {
        if (!boletosPorRifa[item.rifaId]) {
          boletosPorRifa[item.rifaId] = [];
        }
        boletosPorRifa[item.rifaId].push(item);
      });

      // Crear compra para cada rifa
      let someBoletosUnavailable = false;
      let allBoletosUnavailable = false;
      let warningMessage = "";
      let newCarrito = [...carrito];

      for (const [rifaId, boletos] of Object.entries(boletosPorRifa)) {
        const compraData = {
          participanteId: user.uid,
          participanteNombre: user.displayName || "Usuario",
          participanteEmail: user.email || "",
          rifaId,
          rifaNombre: boletos[0].rifaNombre,
          boletos: boletos.map((b: any) => b.numero),
          total: boletos.reduce((sum: number, b: any) => sum + b.precio, 0),
          estado: "pendiente",
          createdAt: new Date().toISOString(),
        };

        const res = await fetch("/api/compras", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(compraData),
        });

        console.log("[DEBUG] Response status:", res.status);
        const data = await res.json();
        
        if (res.status === 206 && data.warning) {
          // Some boletos are unavailable
          someBoletosUnavailable = true;
          warningMessage = data.warning;
          setPendingPurchaseData({
            boletosDisponibles: data.boletosDisponibles,
            boletosNoDisponibles: data.boletosNoDisponibles,
            rifaId,
            boletosPorRifa
          });
          setShowConfirmDialog(true);
          // Remove unavailable boletos from carrito
          newCarrito = newCarrito.filter(b => 
            b.rifaId !== rifaId || data.boletosDisponibles.includes(b.numero)
          );
          break; // Stop processing other rifas for now
        } else if (!res.ok) {
          console.error("[DEBUG] Error data:", data);
          throw new Error(data.error || data.details || "Error al crear la compra");
        }
      }

      // If some boletos were unavailable and we showed the dialog, don't continue
      if (someBoletosUnavailable) {
        setLoading(false);
        return;
      }

      // Vaciar carrito después de compra exitosa
      handleVaciarCarrito();

      // Redirigir a compras
      router.push("/home/compras");
    } catch (error: any) {
      console.error("Error al comprar:", error);
      setError(error.message || "Error al procesar la compra");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPartialPurchase = async () => {
    if (!pendingPurchaseData) return;
    setLoading(true);

    try {
      const { boletosDisponibles, rifaId, boletosPorRifa } = pendingPurchaseData;
      const boletos = boletosPorRifa[rifaId].filter((b: any) => 
        boletosDisponibles.includes(b.numero)
      );

      // Update carrito to only include available boletos
      const newCarrito = carrito.filter((b: any) => 
        b.rifaId !== rifaId || boletosDisponibles.includes(b.numero)
      );
      
      // Create compra for available boletos only
      const compraData = {
        participanteId: user.uid,
        participanteNombre: user.displayName || "Usuario",
        participanteEmail: user.email || "",
        rifaId,
        rifaNombre: boletos[0].rifaNombre,
        boletos: boletos.map((b: any) => b.numero),
        total: boletos.reduce((sum: number, b: any) => sum + b.precio, 0),
        estado: "pendiente",
        createdAt: new Date().toISOString(),
      };

      const res = await fetch("/api/compras", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(compraData),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || errorData.details || "Error al crear la compra");
      }

      // Update local carrito
      newCarrito.forEach(item => removeCarrito(item.id));

      setShowConfirmDialog(false);
      setPendingPurchaseData(null);

      // Vaciar carrito y redirigir
      router.push("/home/compras");
    } catch (error: any) {
      console.error("Error al comprar boletos disponibles:", error);
      setError(error.message || "Error al procesar la compra");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center">
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-8 text-center max-w-md">
          <span className="text-6xl mb-4 block">🔒</span>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Inicia sesión</h2>
          <p className="text-slate-600 mb-4">Debes iniciar sesión para comprar boletos.</p>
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
              <h1 className="text-2xl font-bold text-slate-800">Boletos seleccionados</h1>
              <p className="text-slate-600 text-sm">Revisa tu selección antes de comprar</p>
            </div>
            <button
              onClick={() => router.push("/home/boletos")}
              className="text-sm text-slate-600 hover:text-slate-800"
            >
              ← Volver a seleccionar
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Error message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 text-red-700">
            {error}
          </div>
        )}

        {/* Carrito vacío */}
        {carrito.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 text-center">
            <span className="text-6xl mb-4 block">🛒</span>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Carrito vacío</h2>
            <p className="text-slate-600 mb-4">No tienes boletos seleccionados.</p>
            <button
              onClick={() => router.push("/home/boletos")}
              className="px-6 py-2 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
            >
              Seleccionar boletos
            </button>
          </div>
        ) : (
          <>
            {/* Lista de boletos */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-slate-800">
                  {carrito.length} boleto(s) seleccionado(s)
                </h2>
                <button
                  onClick={handleVaciarCarrito}
                  className="text-sm text-red-600 hover:text-red-800"
                >
                  Vaciar carrito
                </button>
              </div>

              {/* Agrupar por rifa */}
              {Object.entries(
                carrito.reduce((acc: { [key: string]: any[] }, item: any) => {
                  if (!acc[item.rifaId]) acc[item.rifaId] = [];
                  acc[item.rifaId].push(item);
                  return acc;
                }, {})
              ).map(([rifaId, boletos]: any) => (
                <div key={rifaId} className="mb-6 last:mb-0">
                  <div className="bg-amber-50 rounded-lg p-3 mb-3">
                    <p className="font-semibold text-amber-800">{boletos[0].rifaNombre}</p>
                    <p className="text-sm text-amber-700">{boletos.length} boleto(s)</p>
                  </div>
                  <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
                    {boletos
                      .sort((a: any, b: any) => a.numero - b.numero)
                      .map((boleto: any) => (
                        <div
                          key={boleto.id}
                          className="aspect-square rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 border-2 border-amber-600 text-white flex flex-col items-center justify-center relative"
                        >
                          <span className="text-lg font-bold">{boleto.numero}</span>
                          <button
                            onClick={() => handleEliminarBoleto(boleto.id)}
                            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600 transition-colors"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Resumen y compra */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm text-slate-500">Total a pagar</p>
                  <p className="text-3xl font-bold text-slate-800">${total.toFixed(2)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-500">Boletos</p>
                  <p className="text-lg font-semibold text-slate-800">{carrito.length}</p>
                </div>
              </div>

              <button
                onClick={handleComprar}
                disabled={loading}
                className="w-full px-6 py-4 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loading3DIcon />
                    <span>Procesando...</span>
                  </>
                ) : (
                  "Completar compra"
                )}
              </button>

              <p className="text-xs text-slate-500 mt-4 text-center">
                Al completar la compra, tus boletos quedarán reservados y deberás esperar la aprobación del administrador.
              </p>
            </div>
          </>
        )}
      </div>

      {/* Confirm Dialog for Partial Purchase */}
      {showConfirmDialog && pendingPurchaseData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="text-center mb-6">
              <span className="text-6xl mb-4 block">⚠️</span>
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Boletos no disponibles</h2>
              <p className="text-slate-600">{pendingPurchaseData.warning || "Algunos boletos ya no están disponibles."}</p>
            </div>

            <div className="space-y-3 mb-6">
              {pendingPurchaseData.boletosNoDisponibles && pendingPurchaseData.boletosNoDisponibles.length > 0 && (
                <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                  <h3 className="font-semibold text-red-800 mb-2">Boletos no disponibles:</h3>
                  <p className="text-slate-600">{pendingPurchaseData.boletosNoDisponibles.join(", ")}</p>
                </div>
              )}
              {pendingPurchaseData.boletosDisponibles && pendingPurchaseData.boletosDisponibles.length > 0 && (
                <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                  <h3 className="font-semibold text-green-800 mb-2">Boletos que aún puedes comprar:</h3>
                  <p className="text-slate-600">{pendingPurchaseData.boletosDisponibles.join(", ")}</p>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirmDialog(false)}
                className="flex-1 px-4 py-3 border border-slate-300 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmPartialPurchase}
                disabled={loading || !pendingPurchaseData.boletosDisponibles || pendingPurchaseData.boletosDisponibles.length === 0}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Procesando..." : "Comprar disponibles"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
