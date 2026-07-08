"use client";

import React, { useEffect, useState } from "react";
import { Loading3DIcon } from "../../components/Loading3DIcon";
import { obtenerPremios, crearPremio, actualizarPremio, eliminarPremio, Premio } from "../../lib/premios-db";

export default function InventarioPremiosPage() {
  const [premios, setPremios] = useState<Premio[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState<string>("todos");
  const [searchNombre, setSearchNombre] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [premioEditando, setPremioEditando] = useState<Premio | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchPremios() {
      try {
        setLoading(true);
        setError("");
        console.log("[DEBUG] Iniciando fetchPremios");
        const premiosData = await obtenerPremios();
        console.log("[DEBUG] Premios obtenidos:", premiosData);
        setPremios(premiosData);
      } catch (error) {
        console.error("Error al cargar premios:", error);
        console.error("[DEBUG] Error details:", JSON.stringify(error, null, 2));
        setError("Error al cargar premios. Intenta de nuevo.");
      } finally {
        setLoading(false);
      }
    }
    fetchPremios();
  }, []);

  const premiosFiltrados = premios.filter((premio) => {
    const cumpleEstado = filtroEstado === "todos" || premio.estado === filtroEstado;
    const cumpleBusqueda = searchNombre === "" || premio.nombre.toLowerCase().includes(searchNombre.toLowerCase());
    return cumpleEstado && cumpleBusqueda;
  });

  const stats = {
    total: premios.length,
    disponibles: premios.filter((p) => p.estado === "disponible").length,
    asignados: premios.filter((p) => p.estado === "asignado").length,
    entregados: premios.filter((p) => p.estado === "entregado").length,
  };

  const handleNuevoPremio = () => {
    setPremioEditando(null);
    setShowModal(true);
  };

  const handleEditarPremio = (premio: Premio) => {
    setPremioEditando(premio);
    setShowModal(true);
  };

  const handleGuardarPremio = async (premio: Premio) => {
    try {
      setSaving(true);
      setError("");
      
      if (premioEditando) {
        // Actualizar premio existente
        await actualizarPremio(premioEditando.id!, {
          nombre: premio.nombre,
          descripcion: premio.descripcion,
          imagen: premio.imagen,
          valor: premio.valor,
          stock: premio.stock,
          categoria: premio.categoria,
          estado: premio.estado,
        });
      } else {
        // Crear nuevo premio
        await crearPremio({
          nombre: premio.nombre,
          descripcion: premio.descripcion,
          imagen: premio.imagen,
          valor: premio.valor,
          stock: premio.stock,
          categoria: premio.categoria,
          estado: premio.estado,
        });
      }
      
      // Recargar premios
      const premiosActualizados = await obtenerPremios();
      setPremios(premiosActualizados);
      setShowModal(false);
      setPremioEditando(null);
    } catch (error) {
      console.error("Error al guardar premio:", error);
      setError("Error al guardar premio. Intenta de nuevo.");
    } finally {
      setSaving(false);
    }
  };

  const handleEliminarPremio = async (id: string) => {
    if (!confirm("¿Estás seguro de que quieres eliminar este premio?")) return;
    
    try {
      setSaving(true);
      setError("");
      await eliminarPremio(id);
      
      // Recargar premios
      const premiosActualizados = await obtenerPremios();
      setPremios(premiosActualizados);
    } catch (error) {
      console.error("Error al eliminar premio:", error);
      setError("Error al eliminar premio. Intenta de nuevo.");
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
      <div className="max-w-7xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-2">Inventario de Premios</h1>
            <p className="text-slate-600 dark:text-slate-400">Gestiona los premios disponibles para las rifas</p>
          </div>
          <button
            onClick={handleNuevoPremio}
            className="px-4 py-2 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors"
          >
            + Nuevo Premio
          </button>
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
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Asignados</p>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{stats.asignados}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Entregados</p>
            <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{stats.entregados}</p>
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
                <option value="disponible">Disponibles</option>
                <option value="asignado">Asignados</option>
                <option value="entregado">Entregados</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Nombre:</label>
              <input
                type="text"
                value={searchNombre}
                onChange={(e) => setSearchNombre(e.target.value)}
                placeholder="Buscar por nombre..."
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm w-48"
              />
            </div>
            {error && (
              <div className="text-sm text-red-600 dark:text-red-400">{error}</div>
            )}
          </div>
        </div>

        {/* Grid de premios */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {premiosFiltrados.map((premio) => (
            <div key={premio.id} className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden hover:shadow-lg transition-shadow">
              <div className="aspect-video bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                <span className="text-4xl">🎁</span>
              </div>
              <div className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-slate-800 dark:text-slate-100">{premio.nombre}</h3>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      premio.estado === "disponible"
                        ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
                        : premio.estado === "asignado"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                        : "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300"
                    }`}
                  >
                    {premio.estado}
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">{premio.descripcion}</p>
                <div className="flex justify-between items-center text-sm mb-3">
                  <span className="text-slate-500 dark:text-slate-400">Stock: {premio.stock}</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-100">${premio.valor}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditarPremio(premio)}
                    className="flex-1 px-3 py-2 text-sm font-medium rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => handleEliminarPremio(premio.id)}
                    className="px-3 py-2 text-sm font-medium rounded-lg bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-900/60 transition-colors"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {premiosFiltrados.length === 0 && (
          <div className="text-center py-8 text-slate-500 dark:text-slate-400">
            No se encontraron premios con los filtros actuales.
          </div>
        )}

        {/* Modal para crear/editar premio */}
        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-slate-800 rounded-xl p-6 max-w-md w-full mx-4">
              <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-4">
                {premioEditando ? "Editar Premio" : "Nuevo Premio"}
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.target as HTMLFormElement);
                  const premio: Premio = {
                    nombre: formData.get("nombre") as string,
                    descripcion: formData.get("descripcion") as string,
                    imagen: formData.get("imagen") as string,
                    valor: Number(formData.get("valor")),
                    stock: Number(formData.get("stock")),
                    categoria: formData.get("categoria") as string,
                    estado: (formData.get("estado") as Premio["estado"]) || "disponible",
                  };
                  handleGuardarPremio(premio);
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nombre</label>
                  <input
                    name="nombre"
                    type="text"
                    defaultValue={premioEditando?.nombre}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Descripción</label>
                  <textarea
                    name="descripcion"
                    defaultValue={premioEditando?.descripcion}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                    rows={3}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">URL de Imagen</label>
                  <input
                    name="imagen"
                    type="text"
                    defaultValue={premioEditando?.imagen}
                    placeholder="https://ejemplo.com/imagen.jpg"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Valor ($)</label>
                    <input
                      name="valor"
                      type="number"
                      defaultValue={premioEditando?.valor}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Stock</label>
                    <input
                      name="stock"
                      type="number"
                      defaultValue={premioEditando?.stock}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Categoría</label>
                    <input
                      name="categoria"
                      type="text"
                      defaultValue={premioEditando?.categoria}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Estado</label>
                    <select
                      name="estado"
                      defaultValue={premioEditando?.estado || "disponible"}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                    >
                      <option value="disponible">Disponible</option>
                      <option value="asignado">Asignado</option>
                      <option value="entregado">Entregado</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setPremioEditando(null);
                    }}
                    className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 text-sm font-medium rounded-lg bg-purple-600 text-white hover:bg-purple-700 transition-colors disabled:opacity-50"
                  >
                    {saving ? "Guardando..." : "Guardar"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
