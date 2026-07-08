"use client";
import React, { useEffect, useState } from "react";
import { obtenerRifaActiva, Rifa, diasHastaSorteo } from "../lib/rifas-db";
import { obtenerBoletosPorParticipante, Boleto } from "../lib/boletos-db";
import { obtenerParticipantePorId, Participante } from "../lib/participantes-db";
import { Loading3DIcon } from "../components/Loading3DIcon";
import { useUser } from "../context/UserContext";
import { useRouter } from "next/navigation";

function formatDateLong(ymd: string) {
  const fecha = new Date(ymd + "T00:00:00");
  return fecha.toLocaleDateString("es-ES", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [rifa, setRifa] = useState<Rifa | null>(null);
  const [misBoletos, setMisBoletos] = useState<Boleto[]>([]);
  const [participante, setParticipante] = useState<Participante | null>(null);
  const { user, carrito } = useUser();
  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
      if (!user?.uid) return;
      setLoading(true);
      try {
        const [rifaActiva, boletos, participanteData] = await Promise.all([
          obtenerRifaActiva(),
          obtenerBoletosPorParticipante(user.uid),
          obtenerParticipantePorId(user.uid),
        ]);
        setRifa(rifaActiva);
        setMisBoletos(boletos);
        setParticipante(participanteData);
      } catch (error) {
        console.error("Error al cargar datos:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center">
        <Loading3DIcon />
      </div>
    );
  }

  const dias = rifa ? diasHastaSorteo(rifa.fechaSorteo) : null;
  const countdownLabel = dias === null ? "" : dias > 1 ? `Faltan ${dias} días` : dias === 1 ? "¡Es mañana!" : dias === 0 ? "¡Es hoy!" : "Sorteo vencido";
  const esUrgente = dias !== null && dias <= 2;

  const boletosVendidos = misBoletos.filter(b => b.estado === "vendido").length;
  const boletosReservados = misBoletos.filter(b => b.estado === "reservado").length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-800">
                ¡Hola, {user?.displayName || "Participante"}! 👋
              </h1>
              <p className="text-slate-600 mt-1">Bienvenido a tu panel de participante</p>
            </div>
            {rifa && (
              <div className={`px-4 py-2 rounded-full text-sm font-bold ${
                esUrgente ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
              }`}>
                {countdownLabel}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-all cursor-pointer" onClick={() => router.push("/home/boletos")}>
            <div className="flex items-center justify-between mb-4">
              <span className="material-icons-round text-3xl text-amber-600">confirmation_number</span>
              <span className="text-2xl font-bold text-slate-800">{misBoletos.length}</span>
            </div>
            <p className="text-sm text-slate-600">Total boletos</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-all cursor-pointer" onClick={() => router.push("/home/boletos")}>
            <div className="flex items-center justify-between mb-4">
              <span className="material-icons-round text-3xl text-green-600">check_circle</span>
              <span className="text-2xl font-bold text-slate-800">{boletosVendidos}</span>
            </div>
            <p className="text-sm text-slate-600">Boletos comprados</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-all cursor-pointer" onClick={() => router.push("/home/boletos-seleccionados")}>
            <div className="flex items-center justify-between mb-4">
              <span className="material-icons-round text-3xl text-blue-600">shopping_cart</span>
              <span className="text-2xl font-bold text-slate-800">{carrito?.length || 0}</span>
            </div>
            <p className="text-sm text-slate-600">En selección</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-all cursor-pointer" onClick={() => router.push("/home/compras")}>
            <div className="flex items-center justify-between mb-4">
              <span className="material-icons-round text-3xl text-purple-600">receipt_long</span>
              <span className="text-2xl font-bold text-slate-800">${participante?.totalGastado?.toFixed(2) || "0.00"}</span>
            </div>
            <p className="text-sm text-slate-600">Total gastado</p>
          </div>
        </div>

        {/* Rifa Activa Card */}
        {rifa && (
          <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 mb-8">
            <div className="flex flex-col md:flex-row gap-6">
              {rifa.premioImagenUrl && (
                <div className="md:w-48 h-48 rounded-xl overflow-hidden bg-gradient-to-br from-amber-100 to-orange-100 shrink-0">
                  <img src={rifa.premioImagenUrl} alt={rifa.premioNombre} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="flex-1">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <span className="text-xs font-semibold text-amber-600 uppercase tracking-wide">Rifa activa</span>
                    <h2 className="text-2xl font-bold text-slate-800 mt-1">{rifa.nombre}</h2>
                    <p className="text-slate-600">🏆 {rifa.premioNombre}</p>
                  </div>
                  <button
                    onClick={() => router.push("/home/boletos")}
                    className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
                  >
                    Comprar boletos
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div>
                    <p className="text-xs text-slate-500">Precio por boleto</p>
                    <p className="text-lg font-bold text-slate-800">${rifa.precioBoleto?.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Total boletos</p>
                    <p className="text-lg font-bold text-slate-800">{rifa.totalBoletos}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Fecha sorteo</p>
                    <p className="text-lg font-bold text-slate-800">{formatDateLong(rifa.fechaSorteo)}</p>
                  </div>
                </div>

                {boletosReservados > 0 && (
                  <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                    <p className="text-sm font-semibold text-amber-800 mb-2">
                      Tienes {boletosReservados} boleto(s) reservado(s)
                    </p>
                    <p className="text-xs text-amber-700">
                      Completa el pago para confirmar tu participación.
                    </p>
                    <button
                      onClick={() => router.push("/home/compras")}
                      className="mt-2 text-sm font-semibold text-amber-600 hover:text-amber-800"
                    >
                      Ver mis compras →
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Mis Últimos Boletos */}
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-slate-800">Mis últimos boletos</h2>
            <button
              onClick={() => router.push("/home/boletos")}
              className="text-sm font-semibold text-amber-600 hover:text-amber-800"
            >
              Ver todos →
            </button>
          </div>

          {misBoletos.length === 0 ? (
            <div className="text-center py-8">
              <span className="text-4xl mb-3 block">🎟️</span>
              <p className="text-slate-600 mb-4">Aún no tienes boletos</p>
              <button
                onClick={() => router.push("/home/boletos")}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
              >
                Comprar mi primer boleto
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {misBoletos.slice(0, 6).map((boleto) => (
                <div
                  key={boleto.id}
                  className={`aspect-square rounded-xl border-2 flex flex-col items-center justify-center ${
                    boleto.estado === "vendido"
                      ? "bg-green-50 border-green-200"
                      : boleto.estado === "reservado"
                        ? "bg-amber-50 border-amber-200"
                        : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <span className="text-2xl font-bold text-slate-800">{boleto.numero}</span>
                  <span className={`text-xs mt-1 px-2 py-0.5 rounded-full ${
                    boleto.estado === "vendido"
                      ? "bg-green-100 text-green-700"
                      : boleto.estado === "reservado"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-slate-100 text-slate-700"
                  }`}>
                    {boleto.estado === "vendido" ? "Comprado" : boleto.estado === "reservado" ? "Reservado" : boleto.estado}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Accesos rápidos */}
        <div className="grid md:grid-cols-3 gap-4">
          <button
            onClick={() => router.push("/home/boletos")}
            className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 text-left hover:shadow-md transition-all group"
          >
            <div className="flex items-center gap-3 mb-3">
              <span className="material-icons-round text-3xl text-amber-600 group-hover:text-amber-700 transition-colors">add_shopping_cart</span>
              <h3 className="font-bold text-slate-800">Comprar boletos</h3>
            </div>
            <p className="text-sm text-slate-600">Selecciona tus números de la suerte</p>
          </button>

          <button
            onClick={() => router.push("/home/ganadores")}
            className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 text-left hover:shadow-md transition-all group"
          >
            <div className="flex items-center gap-3 mb-3">
              <span className="material-icons-round text-3xl text-purple-600 group-hover:text-purple-700 transition-colors">emoji_events</span>
              <h3 className="font-bold text-slate-800">Ver ganadores</h3>
            </div>
            <p className="text-sm text-slate-600">Historial de rifas y ganadores</p>
          </button>

          <button
            onClick={() => router.push("/home/perfil")}
            className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 text-left hover:shadow-md transition-all group"
          >
            <div className="flex items-center gap-3 mb-3">
              <span className="material-icons-round text-3xl text-blue-600 group-hover:text-blue-700 transition-colors">person</span>
              <h3 className="font-bold text-slate-800">Mi perfil</h3>
            </div>
            <p className="text-sm text-slate-600">Actualiza tu información personal</p>
          </button>
        </div>
      </div>
    </div>
  );
}