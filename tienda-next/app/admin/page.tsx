"use client";
 
import React, { useEffect, useState } from "react";
import { obtenerRifaActiva, diasHastaSorteo, Rifa } from "../lib/rifas-db";
import { obtenerBoletosPorRifa, Boleto } from "../lib/boletos-db";
import { obtenerUltimosParticipantes, Participante } from "../lib/participantes-db";
import { useRouter } from "next/navigation";
import { Loading3DIcon } from "../components/Loading3DIcon";
 
function formatDateLong(ymd: string) {
	const fecha = new Date(ymd + "T00:00:00");
	return fecha.toLocaleDateString("es-ES", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}
 
export default function AdminPage() {
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [rifa, setRifa] = useState<Rifa | null>(null);
	const [stats, setStats] = useState<{
		boletosVendidos: number;
		boletosDisponibles: number;
		boletosReservados: number;
		totalRecaudado: number;
	}>({
		boletosVendidos: 0,
		boletosDisponibles: 0,
		boletosReservados: 0,
		totalRecaudado: 0,
	});
	const [ultimosParticipantes, setUltimosParticipantes] = useState<Participante[]>([]);
	const router = useRouter();
 
	// Track page view on admin page load
 
	useEffect(() => {
		async function fetchStats() {
			setLoading(true);
			setError("");
			try {
				const rifaActiva = await obtenerRifaActiva();
				setRifa(rifaActiva);
 
				if (rifaActiva) {
					const [boletosRaw, participantesRaw] = await Promise.all([
						obtenerBoletosPorRifa(rifaActiva.id),
						obtenerUltimosParticipantes(5),
					]);
 
					const boletos = boletosRaw as Boleto[];
 
					const vendidos = boletos.filter((b) => b.estado === "vendido");
					const reservados = boletos.filter((b) => b.estado === "reservado");
					const disponibles = boletos.filter((b) => b.estado === "disponible");
 
					setStats({
						boletosVendidos: vendidos.length,
						boletosDisponibles: disponibles.length,
						boletosReservados: reservados.length,
						totalRecaudado: vendidos.length * (rifaActiva.precioBoleto || 0),
					});
					setUltimosParticipantes(participantesRaw as Participante[]);
				}
			} catch (e) {
				setError("Error al cargar estadísticas. Intenta de nuevo.");
			} finally {
				setLoading(false);
			}
		}
		fetchStats();
	}, []);
 
	const totalBoletos = rifa?.totalBoletos || 0;
	const porcentajeVendido = totalBoletos > 0 ? Math.round((stats.boletosVendidos / totalBoletos) * 100) : 0;
	const dias = rifa ? diasHastaSorteo(rifa.fechaSorteo) : null;
 
	const countdownLabel = (() => {
		if (dias === null) return "";
		if (dias > 1) return `Faltan ${dias} días`;
		if (dias === 1) return "¡Es mañana!";
		if (dias === 0) return "¡Es hoy!";
		return "Sorteo vencido";
	})();
 
	return (
		<div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
			<div className="max-w-3xl mx-auto px-4 py-10">
 
				{/* Header */}
				<div className="mb-8">
					<p className="text-sm text-slate-400 dark:text-slate-500 mb-1">
						{new Date().toLocaleDateString("es-ES", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
					</p>
					<h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Panel de administración</h1>
				</div>
 
				{loading ? (
					<div className="flex flex-col items-center justify-center py-20">
						<Loading3DIcon />
					</div>
				) : error ? (
					<div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 text-red-700 dark:text-red-300 text-sm font-medium">
						{error}
					</div>
				) : !rifa ? (
					<div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-10 text-center">
						<p className="text-3xl mb-3">🎟️</p>
						<p className="text-slate-600 dark:text-slate-300 font-semibold mb-1">No hay ninguna rifa activa</p>
						<p className="text-sm text-slate-400 dark:text-slate-500 mb-4">Crea una nueva rifa para empezar a vender boletos.</p>
						<button
							onClick={() => router.push("/admin/rifas/nueva")}
							className="text-sm font-semibold px-4 py-2 rounded-lg bg-purple-600 text-white hover:bg-purple-700 transition-colors"
						>
							Crear rifa
						</button>
					</div>
				) : (
					<div className="flex flex-col gap-8">
 
 
						{/* Rifa activa - hero card */}
						<div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
							<div className="flex items-start justify-between gap-4 mb-4">
								<div>
									<p className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wide mb-1">
										Rifa activa
									</p>
									<h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">{rifa.nombre}</h2>
									<p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">🏆 {rifa.premioNombre}</p>
								</div>
								{rifa.premioImagenUrl && (
									// eslint-disable-next-line @next/next/no-img-element
									<img
										src={rifa.premioImagenUrl}
										alt={rifa.premioNombre}
										className="w-16 h-16 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
									/>
								)}
							</div>
 
							{/* Barra de progreso de boletos vendidos */}
							<div className="mb-3">
								<div className="flex items-center justify-between mb-1.5">
									<span className="text-xs text-slate-400 dark:text-slate-500">
										{stats.boletosVendidos} / {totalBoletos} boletos vendidos
									</span>
									<span className="text-xs font-bold text-purple-600 dark:text-purple-400">{porcentajeVendido}%</span>
								</div>
								<div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
									<div
										className="h-full rounded-full bg-purple-500 transition-all"
										style={{ width: `${porcentajeVendido}%` }}
									/>
								</div>
							</div>
 
							<div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-700">
								<div>
									<p className="text-xs text-slate-400 dark:text-slate-500">Fecha del sorteo</p>
									<p className="text-sm font-semibold text-slate-700 dark:text-slate-200 capitalize">
										{formatDateLong(rifa.fechaSorteo)}
									</p>
								</div>
								<span
									className={`text-xs font-bold px-3 py-1 rounded-full ${
										dias !== null && dias <= 1
											? "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300"
											: "bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300"
									}`}
								>
									{countdownLabel}
								</span>
							</div>
						</div>
 
						{/* Stats Cards Grid */}
						<div className="grid grid-cols-3 gap-4">
							<div
								className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 cursor-pointer hover:border-green-400 dark:hover:border-green-600 transition-colors"
								onClick={() => router.push("/admin/boletos?estado=vendido")}
							>
								<p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Boletos vendidos</p>
								<p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{stats.boletosVendidos}</p>
							</div>
 
							<div
								className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 cursor-pointer hover:border-amber-400 dark:hover:border-amber-600 transition-colors"
								onClick={() => router.push("/admin/boletos?estado=disponible")}
							>
								<p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Disponibles</p>
								<p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{stats.boletosDisponibles}</p>
							</div>
 
							<div
								className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 cursor-pointer hover:border-purple-400 dark:hover:border-purple-600 transition-colors"
								onClick={() => router.push("/admin/clientes")}
							>
								<p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Participantes</p>
								<p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{ultimosParticipantes.length > 0 ? "Ver todos" : 0}</p>
							</div>
						</div>
 
						{/* Recaudación total (dato de apoyo, calculado a partir de boletos vendidos) */}
						<div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex items-center justify-between">
							<div>
								<p className="text-xs text-slate-400 dark:text-slate-500 mb-1">Recaudación total</p>
								<p className="text-xl font-bold text-slate-800 dark:text-slate-100">
									${stats.totalRecaudado.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
								</p>
							</div>
							{stats.boletosReservados > 0 && (
								<span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
									{stats.boletosReservados} reservados
								</span>
							)}
						</div>
 
						{/* Últimos participantes registrados */}
						<div>
							<div className="flex items-center justify-between mb-3">
								<div>
									<h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
										Últimos participantes
									</h2>
									<p className="text-xs text-slate-400 dark:text-slate-500">Registros más recientes</p>
								</div>
								<button
									onClick={() => router.push("/admin/clientes")}
									className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
								>
									Ver todos →
								</button>
							</div>
 
							{ultimosParticipantes.length === 0 ? (
								<div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-8 text-center">
									<p className="text-2xl mb-2">👥</p>
									<p className="text-sm text-slate-400 dark:text-slate-500">Aún no hay participantes registrados.</p>
								</div>
							) : (
								<div className="space-y-3">
									{ultimosParticipantes.map((p) => (
										<div
											key={p.id}
											className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 cursor-pointer hover:border-purple-300 dark:hover:border-purple-700 hover:shadow-sm transition-all"
											onClick={() => router.push(`/admin/clientes/${p.id}`)}
										>
											<div className="flex items-center justify-between gap-3">
												<div className="min-w-0">
													<p className="font-bold text-slate-800 dark:text-slate-100 text-sm truncate">
														{p.nombre}
													</p>
													<p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
														{p.telefono || p.email || "Sin datos de contacto"}
													</p>
												</div>
												<div className="flex flex-col items-end gap-1 shrink-0">
													<span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300">
														{p.totalBoletosComprados} {p.totalBoletosComprados === 1 ? "boleto" : "boletos"}
													</span>
													<span className="text-sm font-bold text-slate-800 dark:text-slate-100">
														${p.totalGastado.toFixed(2)}
													</span>
												</div>
											</div>
										</div>
									))}
								</div>
							)}
						</div>
 
						{/* Accesos rápidos */}
						<div>
							<h2 className="text-sm font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-3">
								Accesos rápidos
							</h2>
							<div className="grid grid-cols-2 gap-3">
								{[
									{ label: "Boletos", desc: "Ver números vendidos y disponibles", href: "/admin/boletos", icon: "🎟️" },
									{ label: "Participantes", desc: "Compradores registrados", href: "/admin/clientes", icon: "👥" },
									{ label: "Sorteo", desc: "Registrar al ganador", href: "/admin/sorteo", icon: "🏆" },
									{ label: "Configuración", desc: "Ajustes de la rifa", href: "/admin/configuracion", icon: "⚙️" },
								].map((item) => (
									<button
										key={item.href}
										onClick={() => router.push(item.href)}
										className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-left hover:border-purple-300 dark:hover:border-purple-700 hover:shadow-sm transition-all"
									>
										<span className="text-xl mb-2 block" style={{ fontSize: 20 }}>{item.icon}</span>
										<p className="font-semibold text-sm text-slate-800 dark:text-slate-100">{item.label}</p>
										<p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{item.desc}</p>
									</button>
								))}
							</div>
						</div>
 
					</div>
				)}
			</div>
		</div>
	);
}