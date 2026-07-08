"use client";
import React, { useState } from "react";
import { getAuth, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from "@firebase/auth";

export default function ConfigPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      <div className="max-w-4xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-2">Configuración</h1>
          <p className="text-slate-600 dark:text-slate-400">Ajustes generales del sistema</p>
        </div>

        <div className="space-y-6">
          {/* Configuración de la Rifa */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4">Configuración de Rifa</h2>
            <RifaConfigForm />
          </div>

          {/* Configuración de Pagos */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4">Configuración de Pagos</h2>
            <PaymentConfigForm />
          </div>

          {/* Cambiar contraseña */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4">Seguridad</h2>
            <ChangePasswordForm />
          </div>
        </div>
      </div>
    </div>
  );
}

// Componente para cambiar contraseña
function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    if (!currentPassword || !newPassword || !confirmPassword) {
      setMessage("Por favor completa todos los campos.");
      return;
    }
    if (newPassword.length < 6) {
      setMessage("La nueva contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage("Las contraseñas no coinciden.");
      return;
    }
    setLoading(true);
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      if (!user || !user.email) throw new Error("Usuario no autenticado");
      // Reautenticación
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      // Cambiar contraseña
      await updatePassword(user, newPassword);
      setMessage("Contraseña actualizada correctamente.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (e: any) {
      setMessage("Error: " + (e.message || "No se pudo cambiar la contraseña"));
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleChangePassword} className="max-w-md space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Contraseña actual</label>
        <input
          type="password"
          className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-900"
          value={currentPassword}
          onChange={e => setCurrentPassword(e.target.value)}
          disabled={loading}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nueva contraseña</label>
        <input
          type="password"
          className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-900"
          value={newPassword}
          onChange={e => setNewPassword(e.target.value)}
          disabled={loading}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Confirmar nueva contraseña</label>
        <input
          type="password"
          className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-900"
          value={confirmPassword}
          onChange={e => setConfirmPassword(e.target.value)}
          disabled={loading}
        />
      </div>
      <button
        type="submit"
        className="bg-purple-600 text-white px-4 py-2 rounded-lg font-semibold disabled:opacity-60 hover:bg-purple-700 transition-colors"
        disabled={loading}
      >
        {loading ? "Cambiando..." : "Cambiar contraseña"}
      </button>
      {message && (
        <div className={`mt-2 text-sm ${message.startsWith("Error") ? "text-red-600" : "text-green-600"}`}>{message}</div>
      )}
    </form>
  );
}

// Componente para configuración de rifa
function RifaConfigForm() {
  const [config, setConfig] = useState({
    precioBoleto: 10,
    totalBoletos: 100,
    diasSorteo: 30,
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      // Aquí iría la lógica para guardar en Firestore
      console.log("Guardando configuración de rifa:", config);
      setMessage("Configuración guardada correctamente.");
    } catch (error) {
      setMessage("Error al guardar configuración.");
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Precio por boleto ($)</label>
          <input
            type="number"
            className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-900"
            value={config.precioBoleto}
            onChange={(e) => setConfig({...config, precioBoleto: Number(e.target.value)})}
            disabled={loading}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Total de boletos</label>
          <input
            type="number"
            className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-900"
            value={config.totalBoletos}
            onChange={(e) => setConfig({...config, totalBoletos: Number(e.target.value)})}
            disabled={loading}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Días para sorteo</label>
          <input
            type="number"
            className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-900"
            value={config.diasSorteo}
            onChange={(e) => setConfig({...config, diasSorteo: Number(e.target.value)})}
            disabled={loading}
          />
        </div>
      </div>
      <button
        type="submit"
        className="bg-purple-600 text-white px-4 py-2 rounded-lg font-semibold disabled:opacity-60 hover:bg-purple-700 transition-colors"
        disabled={loading}
      >
        {loading ? "Guardando..." : "Guardar configuración"}
      </button>
      {message && (
        <div className={`text-sm ${message.startsWith("Error") ? "text-red-600" : "text-green-600"}`}>{message}</div>
      )}
    </form>
  );
}

// Componente para configuración de pagos
function PaymentConfigForm() {
  const [config, setConfig] = useState({
    stripePublicKey: "",
    stripeSecretKey: "",
    whatsappNumber: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      // Aquí iría la lógica para guardar en variables de entorno
      console.log("Guardando configuración de pagos:", config);
      setMessage("Configuración guardada correctamente.");
    } catch (error) {
      setMessage("Error al guardar configuración.");
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Stripe Public Key</label>
        <input
          type="text"
          className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-900"
          value={config.stripePublicKey}
          onChange={(e) => setConfig({...config, stripePublicKey: e.target.value})}
          disabled={loading}
          placeholder="pk_test_..."
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Stripe Secret Key</label>
        <input
          type="password"
          className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-900"
          value={config.stripeSecretKey}
          onChange={(e) => setConfig({...config, stripeSecretKey: e.target.value})}
          disabled={loading}
          placeholder="sk_test_..."
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Número de WhatsApp</label>
        <input
          type="text"
          className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-900"
          value={config.whatsappNumber}
          onChange={(e) => setConfig({...config, whatsappNumber: e.target.value})}
          disabled={loading}
          placeholder="+593999999999"
        />
      </div>
      <button
        type="submit"
        className="bg-purple-600 text-white px-4 py-2 rounded-lg font-semibold disabled:opacity-60 hover:bg-purple-700 transition-colors"
        disabled={loading}
      >
        {loading ? "Guardando..." : "Guardar configuración"}
      </button>
      {message && (
        <div className={`text-sm ${message.startsWith("Error") ? "text-red-600" : "text-green-600"}`}>{message}</div>
      )}
    </form>
  );
}
