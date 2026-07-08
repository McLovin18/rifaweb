"use client";

import React, { useEffect, useState } from "react";
import { obtenerRifaActiva, Rifa } from "../../lib/rifas-db";
import { onSnapshot, collection, query, where } from "@firebase/firestore";
import { db } from "../../lib/firebase";
import type { LandingSectionStyles, LandingFieldStyle } from "../../lib/landing-types";

type CurrentRaffleSectionProps = {
  title?: string;
  styles?: LandingSectionStyles;
  fieldStyles?: Record<string, LandingFieldStyle>;
};

export default function CurrentRaffleSection({
  title = "🎟️ RIFA ACTIVA",
  styles = {},
  fieldStyles = {},
}: CurrentRaffleSectionProps) {
  const [rifa, setRifa] = useState<Rifa | null>(null);
  const [stats, setStats] = useState({
    totalBoletos: 0,
    vendidos: 0,
    disponibles: 0,
    reservados: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    async function setupRifaListener() {
      try {
        const rifaActiva = await obtenerRifaActiva();
        if (!rifaActiva) {
          setRifa(null);
          setLoading(false);
          return;
        }

        setRifa(rifaActiva);

        const boletosQuery = query(
          collection(db, "boletos"),
          where("rifaId", "==", rifaActiva.id)
        );

        unsubscribe = onSnapshot(
          boletosQuery,
          (snapshot) => {
            const boletos = snapshot.docs.map((doc) => doc.data());
            const vendidos = boletos.filter((b) => b.estado === "vendido").length;
            const reservados = boletos.filter((b) => b.estado === "reservado").length;
            const disponibles = boletos.filter((b) => b.estado === "disponible").length;

            setStats({
              totalBoletos: boletos.length,
              vendidos,
              reservados,
              disponibles,
            });
            setLoading(false);
          },
          () => setLoading(false)
        );
      } catch {
        setRifa(null);
        setLoading(false);
      }
    }

    setupRifaListener();

    return () => {
      unsubscribe?.();
    };
  }, []);

  const diasHastaSorteo = (fechaSorteo: string) => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const fecha = new Date(fechaSorteo + "T00:00:00");
    const diffTime = fecha.getTime() - hoy.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const porcentajeVendidos = stats.totalBoletos > 0 
    ? ((stats.vendidos + stats.reservados) / stats.totalBoletos) * 100 
    : 0;

  const containerStyle = {
    backgroundColor: styles.backgroundColor || "#fffbeb",
    paddingTop: styles.paddingTop || "4rem",
    paddingBottom: styles.paddingBottom || "4rem",
    borderRadius: styles.borderRadius ? `${styles.borderRadius}px` : "0",
  };

  if (loading) {
    return (
      <section style={containerStyle} className="py-16 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <div className="animate-pulse">
            <div className="h-8 bg-amber-200 rounded w-64 mx-auto mb-4"></div>
            <div className="h-4 bg-amber-200 rounded w-96 mx-auto mb-8"></div>
            <div className="grid grid-cols-3 gap-4">
              <div className="h-24 bg-white rounded-lg"></div>
              <div className="h-24 bg-white rounded-lg"></div>
              <div className="h-24 bg-white rounded-lg"></div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!rifa) {
    return null; // No mostrar nada si no hay rifa activa
  }

  const dias = diasHastaSorteo(rifa.fechaSorteo);
  const countdownLabel = dias > 1 ? `Faltan ${dias} días` : dias === 1 ? "¡Es mañana!" : dias === 0 ? "¡Es hoy!" : "Sorteo vencido";

  return (
    <section style={containerStyle} className="py-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 
            className="text-4xl md:text-5xl font-bold text-slate-800 mb-4"
            style={{ color: styles.textColor || "#1e293b" }}
          >
            {title}
          </h2>
          <p className="text-xl text-slate-600 mb-6" style={{ color: styles.textColor ? `${styles.textColor}dd` : "#475569" }}>
            Participa y gana premios increíbles
          </p>
          <div className="inline-block px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-600 text-white rounded-full text-lg font-bold shadow-lg">
            {countdownLabel}
          </div>
        </div>

        {/* Info de la rifa */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8 mb-8">
          <div className="flex flex-col md:flex-row gap-6 items-center">
            {rifa.premioImagenUrl && (
              <div className="w-32 h-32 rounded-xl overflow-hidden bg-gradient-to-br from-amber-100 to-orange-100 shrink-0">
                <img src={rifa.premioImagenUrl} alt={rifa.premioNombre} className="w-full h-full object-cover" />
              </div>
            )}
            <div className="flex-1 text-center md:text-left">
              <p className="text-sm text-slate-500 uppercase tracking-wide mb-1">🏆 Premio</p>
              <h3 className="text-2xl font-bold text-slate-800 mb-2" style={{ color: styles.textColor || "#1e293b" }}>
                {rifa.premioNombre}
              </h3>
              <p className="text-slate-600" style={{ color: styles.textColor ? `${styles.textColor}dd` : "#475569" }}>
                {rifa.nombre}
              </p>
            </div>
            <div className="text-center md:text-right">
              <p className="text-sm text-slate-500 mb-1">💰 Precio por boleto</p>
              <p className="text-3xl font-bold text-slate-800" style={{ color: styles.textColor || "#1e293b" }}>
                ${rifa.precioBoleto?.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        {/* Barra de progreso */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-800" style={{ color: styles.textColor || "#1e293b" }}>
              Progreso de venta
            </h3>
            <span className="text-2xl font-bold text-amber-600">
              {porcentajeVendidos.toFixed(1)}%
            </span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-6 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-orange-600 transition-all duration-500 ease-out rounded-full"
              style={{ width: `${porcentajeVendidos}%` }}
            >
              <div className="w-full h-full bg-gradient-to-r from-transparent to-white/20 animate-pulse"></div>
            </div>
          </div>
          <p className="text-sm text-slate-600 mt-2 text-center" style={{ color: styles.textColor ? `${styles.textColor}dd` : "#475569" }}>
            {stats.vendidos + stats.reservados} de {stats.totalBoletos} boletos vendidos
          </p>
        </div>

        {/* Estadísticas */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 text-center hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-gradient-to-br from-green-100 to-green-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">✓</span>
            </div>
            <p className="text-4xl font-bold text-green-600 mb-2">{stats.vendidos}</p>
            <p className="text-slate-600 font-medium" style={{ color: styles.textColor ? `${styles.textColor}dd` : "#475569" }}>
              Vendidos
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 text-center hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-gradient-to-br from-amber-100 to-amber-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">🎟️</span>
            </div>
            <p className="text-4xl font-bold text-amber-600 mb-2">{stats.disponibles}</p>
            <p className="text-slate-600 font-medium" style={{ color: styles.textColor ? `${styles.textColor}dd` : "#475569" }}>
              Disponibles
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 text-center hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">⏳</span>
            </div>
            <p className="text-4xl font-bold text-blue-600 mb-2">{stats.reservados}</p>
            <p className="text-slate-600 font-medium" style={{ color: styles.textColor ? `${styles.textColor}dd` : "#475569" }}>
              Reservados
            </p>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center mt-12">
          <a
            href="/home/boletos"
            className="inline-block px-8 py-4 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold text-lg rounded-xl hover:shadow-2xl transition-all transform hover:scale-105"
          >
            Comprar boletos →
          </a>
        </div>
      </div>
    </section>
  );
}
