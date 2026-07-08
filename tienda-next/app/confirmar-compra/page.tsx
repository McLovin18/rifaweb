"use client";

import React, { useState } from "react";
import { useUser } from "../context/UserContext";
import { useRouter } from "next/navigation";
import { obtenerRifaActiva, Rifa } from "../lib/rifas-db";

export default function ConfirmarCompraPage() {
  const { carrito, user } = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    nombre: user?.displayName || "",
    telefono: "",
    email: user?.email || "",
    metodoPago: "whatsapp" as "whatsapp" | "transferencia",
  });
  const [comprobanteFile, setComprobanteFile] = useState<File | null>(null);

  const total = carrito?.reduce((sum: number, b: any) => sum + (b.precio || 0), 0) || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Aquí iría la lógica para crear la compra en Firestore
      // Por ahora, redirigimos a WhatsApp con el resumen
      const mensaje = `
🎟️ *NUEVA COMPRA DE BOLETOS*

👤 *Nombre:* ${formData.nombre}
📱 *Teléfono:* ${formData.telefono}
📧 *Email:* ${formData.email}

🎫 *Boletos seleccionados:*
${carrito?.map((b: any) => `• Número ${b.numero}`).join('\n') || ''}

💰 *Total:* $${total.toFixed(2)}

💳 *Método de pago:* ${formData.metodoPago === "whatsapp" ? "WhatsApp Pay" : "Transferencia bancaria"}
      `.trim();

      const whatsappUrl = `https://wa.me/593962873167?text=${encodeURIComponent(mensaje)}`;
      window.open(whatsappUrl, "_blank");
      
      // Redirigir al home después de enviar
      router.push("/");
    } catch (error) {
      console.error("Error al procesar la compra:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!carrito || carrito.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-xl p-10 text-center max-w-md">
          <span className="text-6xl mb-4 block">🛒</span>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">No hay boletos seleccionados</h2>
          <p className="text-slate-600 mb-6">Primero selecciona los boletos que deseas comprar.</p>
          <button
            onClick={() => router.push("/comprar")}
            className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
          >
            Ir a seleccionar boletos
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Confirmar Compra</h1>
          <p className="text-slate-600">Revisa tus boletos seleccionados y completa tus datos</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Resumen de boletos */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
              <span className="material-icons-round text-amber-600">confirmation_number</span>
              Boletos seleccionados ({carrito.length})
            </h2>
            
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {carrito.map((boleto: any) => (
                <div key={boleto.id} className="flex items-center justify-between p-3 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg flex items-center justify-center text-white font-bold">
                      {boleto.numero}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">Boleto #{boleto.numero}</p>
                      <p className="text-xs text-slate-500">Estado: {boleto.estado}</p>
                    </div>
                  </div>
                  <p className="font-bold text-slate-800">${(boleto.precio || 0).toFixed(2)}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-6 border-t border-slate-200">
              <div className="flex items-center justify-between text-lg font-bold">
                <span className="text-slate-600">Total a pagar:</span>
                <span className="text-2xl bg-gradient-to-r from-amber-500 to-orange-600 bg-clip-text text-transparent">
                  ${total.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Formulario de datos */}
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
              <span className="material-icons-round text-amber-600">person</span>
              Tus datos
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Nombre completo *
                </label>
                <input
                  type="text"
                  required
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  placeholder="Tu nombre completo"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Teléfono *
                </label>
                <input
                  type="tel"
                  required
                  value={formData.telefono}
                  onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  placeholder="+593 99 999 9999"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  placeholder="tu@email.com"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Método de pago *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, metodoPago: "whatsapp" })}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      formData.metodoPago === "whatsapp"
                        ? "border-amber-500 bg-amber-50"
                        : "border-slate-200 hover:border-amber-300"
                    }`}
                  >
                    <span className="material-icons-round text-2xl text-green-600">chat</span>
                    <p className="text-sm font-semibold mt-1">WhatsApp Pay</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, metodoPago: "transferencia" })}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      formData.metodoPago === "transferencia"
                        ? "border-amber-500 bg-amber-50"
                        : "border-slate-200 hover:border-amber-300"
                    }`}
                  >
                    <span className="material-icons-round text-2xl text-blue-600">account_balance</span>
                    <p className="text-sm font-semibold mt-1">Transferencia</p>
                  </button>
                </div>
              </div>

              {formData.metodoPago === "transferencia" && (
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                  <p className="text-sm font-semibold text-blue-800 mb-2">Datos bancarios:</p>
                  <p className="text-sm text-slate-700">Banco: Pichincha</p>
                  <p className="text-sm text-slate-700">Cuenta: 1234567890</p>
                  <p className="text-sm text-slate-700">Nombre: MI RIFA</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="material-icons-round animate-spin">refresh</span>
                    Procesando...
                  </>
                ) : (
                  <>
                    <span className="material-icons-round">send</span>
                    Enviar pedido por WhatsApp
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Información adicional */}
        <div className="mt-8 bg-white rounded-2xl shadow-lg p-6">
          <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
            <span className="material-icons-round text-amber-600">info</span>
            Información importante
          </h3>
          <ul className="space-y-2 text-sm text-slate-600">
            <li className="flex items-start gap-2">
              <span className="material-icons-round text-green-600 text-sm mt-0.5">check_circle</span>
              <span>Los boletos se reservarán temporalmente hasta confirmar el pago.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="material-icons-round text-green-600 text-sm mt-0.5">check_circle</span>
              <span>Recibirás un mensaje de WhatsApp con los detalles de tu compra.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="material-icons-round text-green-600 text-sm mt-0.5">check_circle</span>
              <span>El sorteo se realizará en la fecha indicada en la rifa.</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
