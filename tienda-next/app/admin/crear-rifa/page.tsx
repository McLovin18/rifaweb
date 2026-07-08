"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loading3DIcon } from "../../components/Loading3DIcon";
import { obtenerPremiosParaRifas, Premio } from "../../lib/premios-db";
import { crearRifaConPremio } from "../../lib/rifas-db";
import { generarBoletosParaRifa, obtenerBoletosPorRifa } from "../../lib/boletos-db";

export default function CrearRifaPage() {
  const router = useRouter();
  const [premios, setPremios] = useState<Premio[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedPremio, setSelectedPremio] = useState<Premio | null>(null);
  const [formData, setFormData] = useState({
    nombre: "",
    descripcion: "",
    precioBoleto: 10,
    totalBoletos: 100,
    fechaSorteo: "",
  });
  const [error, setError] = useState("");
  const [step, setStep] = useState(1); // 1: Seleccionar premio, 2: Configurar rifa, 3: Generar boletos

  useEffect(() => {
    async function fetchPremios() {
      try {
        setLoading(true);
        setError("");
        const premiosData = await obtenerPremiosParaRifas();
        setPremios(premiosData);
      } catch (error) {
        console.error("Error al cargar premios:", error);
        setError("Error al cargar premios disponibles.");
      } finally {
        setLoading(false);
      }
    }
    fetchPremios();
  }, []);

  const handlePremioSelect = (premio: Premio) => {
    setSelectedPremio(premio);
    setStep(2);
  };

  const handleConfigSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep(3);
  };

  const handleCrearRifa = async () => {
    if (!selectedPremio || !selectedPremio.id) return;

    try {
      setSaving(true);
      setError("");

      // Crear la rifa con el premio seleccionado
      const rifaId = await crearRifaConPremio(
        {
          nombre: formData.nombre,
          descripcion: formData.descripcion,
          precioBoleto: formData.precioBoleto,
          totalBoletos: formData.totalBoletos,
          fechaSorteo: formData.fechaSorteo,
        },
        selectedPremio.id
      );

      // Generar boletos para la rifa
      await generarBoletosParaRifa(rifaId, formData.totalBoletos);

      router.push("/admin");
    } catch (error) {
      console.error("Error al crear rifa:", error);
      setError("Error al crear la rifa. Intenta de nuevo.");
    } finally {
      setSaving(false);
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
      <div className="max-w-4xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-2">Crear Nueva Rifa</h1>
          <p className="text-slate-600 dark:text-slate-400">Selecciona un premio del inventario y configura tu rifa</p>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 text-red-700 dark:text-red-300 text-sm font-medium mb-6">
            {error}
          </div>
        )}

        {/* Paso 1: Seleccionar Premio */}
        {step === 1 && (
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4">
              Paso 1: Selecciona el Premio
            </h2>
            {premios.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-3xl mb-3">🎁</p>
                <p className="text-slate-600 dark:text-slate-300 font-semibold mb-2">
                  No hay premios disponibles
                </p>
                <p className="text-sm text-slate-400 dark:text-slate-500 mb-4">
                  Agrega premios al inventario antes de crear una rifa
                </p>
                <button
                  onClick={() => router.push("/admin/inventario-premios")}
                  className="px-4 py-2 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors"
                >
                  Ir al Inventario
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {premios.map((premio) => (
                  <div
                    key={premio.id}
                    onClick={() => handlePremioSelect(premio)}
                    className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 cursor-pointer hover:shadow-lg hover:border-purple-500 border-2 border-transparent transition-all"
                  >
                    <div className="aspect-video bg-slate-100 dark:bg-slate-700 rounded-lg mb-3 flex items-center justify-center">
                      <span className="text-4xl">🎁</span>
                    </div>
                    <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-1">{premio.nombre}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">{premio.descripcion}</p>
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-semibold text-purple-600 dark:text-purple-400">${premio.valor}</span>
                      <span className="text-slate-500 dark:text-slate-400">Stock: {premio.stock}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Paso 2: Configurar Rifa */}
        {step === 2 && selectedPremio && (
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4">
              Paso 2: Configura la Rifa
            </h2>

            {/* Premio seleccionado */}
            <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-4 mb-6 border border-purple-200 dark:border-purple-800">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/40 rounded-lg flex items-center justify-center">
                  <span className="text-3xl">🎁</span>
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800 dark:text-slate-100">{selectedPremio.nombre}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{selectedPremio.descripcion}</p>
                  <p className="text-sm font-semibold text-purple-600 dark:text-purple-400">${selectedPremio.valor}</p>
                </div>
                <button
                  onClick={() => setStep(1)}
                  className="ml-auto text-sm text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300"
                >
                  Cambiar
                </button>
              </div>
            </div>

            <form onSubmit={handleConfigSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nombre de la Rifa</label>
                <input
                  type="text"
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-900"
                  required
                  placeholder="Ej: Gran Sorteo de PlayStation 5"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Descripción</label>
                <textarea
                  value={formData.descripcion}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-900"
                  rows={3}
                  placeholder="Describe los detalles de la rifa..."
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Precio por Boleto ($)</label>
                  <input
                    type="number"
                    value={formData.precioBoleto}
                    onChange={(e) => setFormData({ ...formData, precioBoleto: Number(e.target.value) })}
                    className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-900"
                    required
                    min="1"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Total de Boletos</label>
                  <input
                    type="number"
                    value={formData.totalBoletos}
                    onChange={(e) => setFormData({ ...formData, totalBoletos: Number(e.target.value) })}
                    className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-900"
                    required
                    min="1"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Fecha del Sorteo</label>
                  <input
                    type="date"
                    value={formData.fechaSorteo}
                    onChange={(e) => setFormData({ ...formData, fechaSorteo: e.target.value })}
                    className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-900"
                    required
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                >
                  Atrás
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-purple-600 text-white hover:bg-purple-700 transition-colors"
                >
                  Continuar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Paso 3: Confirmar y Crear */}
        {step === 3 && selectedPremio && (
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4">
              Paso 3: Confirmar y Crear Rifa
            </h2>

            {/* Resumen */}
            <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-6 mb-6">
              <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4">Resumen de la Rifa</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Nombre:</p>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{formData.nombre}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Premio:</p>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{selectedPremio.nombre}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Precio por boleto:</p>
                  <p className="font-medium text-slate-800 dark:text-slate-100">${formData.precioBoleto}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Total boletos:</p>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{formData.totalBoletos}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Fecha sorteo:</p>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{formData.fechaSorteo}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Valor recaudado potencial:</p>
                  <p className="font-medium text-green-600 dark:text-green-400">${formData.precioBoleto * formData.totalBoletos}</p>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setStep(2)}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
              >
                Atrás
              </button>
              <button
                onClick={handleCrearRifa}
                disabled={saving}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-green-600 text-white hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                {saving ? "Creando..." : "Crear Rifa y Generar Boletos"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}