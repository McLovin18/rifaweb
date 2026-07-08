
"use client";
import React, { useEffect, useState, useRef } from "react";
import { getAuth, updateProfile } from "@firebase/auth";
import { app, storage } from "../../lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "@firebase/storage";

export default function PerfilPage() {
  const [user, setUser] = useState<any>(null);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [editName, setEditName] = useState(false);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const auth = getAuth(app);
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        setUser(user);
        setDisplayName(user.displayName || "");
        setEmail(user.email || "");
        setPhotoURL(user.photoURL || "");
      }
    });
    return () => unsubscribe();
  }, []);

  const handleNameSave = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await updateProfile(user, { displayName });
      setEditName(false);
    } catch (e: any) {
      alert("Error al actualizar el nombre");
    }
    setLoading(false);
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setLoading(true);
    try {
      // Sube la imagen a Storage en la carpeta del usuario
      const storageRef = ref(storage, `profile_pictures/${user.uid}/${file.name}`);
      await uploadBytes(storageRef, file);
      // Obtén la URL pública
      const url = await getDownloadURL(storageRef);
      setPhotoURL(url);
      await updateProfile(user, { photoURL: url });
    } catch (e: any) {
      alert("Error al subir la foto de perfil");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      <div className="max-w-4xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-2">Mi Perfil</h1>
          <p className="text-slate-600 dark:text-slate-400">Administra tu información personal</p>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-8">
          <div className="flex flex-col md:flex-row gap-8">
            {/* Foto de perfil */}
            <div className="flex flex-col items-center">
              <div className="relative mb-4">
                <div
                  className="w-32 h-32 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center overflow-hidden border-4 border-purple-600 dark:border-purple-400 cursor-pointer hover:border-purple-700 dark:hover:border-purple-300 transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                  title="Cambiar foto de perfil"
                >
                  {photoURL ? (
                    <img src={photoURL} alt="Foto de perfil" className="w-full h-full object-cover" />
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-20 h-20 text-slate-400 dark:text-slate-500">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 20.25a8.25 8.25 0 1115 0v.75a.75.75 0 01-.75.75H5.25a.75.75 0 01-.75-.75v-.75z" />
                    </svg>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    ref={fileInputRef}
                    onChange={handlePhotoChange}
                  />
                </div>
                {loading && (
                  <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
                    <div className="text-white text-xs">Subiendo...</div>
                  </div>
                )}
              </div>
              <button
                className="text-sm font-medium text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300"
                onClick={() => fileInputRef.current?.click()}
              >
                Cambiar foto
              </button>
            </div>

            {/* Datos personales */}
            <div className="flex-1 space-y-6">
              {/* Nombre editable */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Nombre</label>
                {editName ? (
                  <div className="flex gap-2">
                    <input
                      className="flex-1 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                      value={displayName}
                      onChange={e => setDisplayName(e.target.value)}
                      disabled={loading}
                    />
                    <button className="bg-green-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-700 transition-colors" onClick={handleNameSave} disabled={loading}>
                      Guardar
                    </button>
                    <button className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-4 py-2 rounded-lg font-medium hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors" onClick={() => setEditName(false)} disabled={loading}>
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2 items-center">
                    <span className="text-lg text-slate-800 dark:text-slate-100">{displayName || <span className="italic text-slate-400">Sin nombre</span>}</span>
                    <button className="text-purple-600 dark:text-purple-400 underline text-sm font-medium hover:text-purple-700 dark:hover:text-purple-300" onClick={() => setEditName(true)}>
                      Editar
                    </button>
                  </div>
                )}
              </div>

              {/* Correo solo lectura */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Correo electrónico</label>
                <input
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 cursor-not-allowed"
                  value={email}
                  disabled
                  readOnly
                />
              </div>

              {/* Información adicional */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Rol</p>
                  <p className="font-semibold text-slate-800 dark:text-slate-100">Administrador</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">UID</p>
                  <p className="font-mono text-sm text-slate-600 dark:text-slate-400 break-all">{user?.uid}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
