"use client";


import BottomBarPublic from "./components/BottomBarPublic";
import { useUser } from "./context/UserContext";

import { useEffect, useState } from "react";
import { getLandingPage } from "./lib/landing-db";
import ProductoCard from "./components/ProductoCard";
import { SectionRenderer } from "./landing/sectionRegistry";
import type { LandingSection } from "./lib/landing-types";
import { obtenerProductosDestacados, onProductosDestacadosChange } from "./lib/productos-db";
import { Loading3DIcon } from "./components/Loading3DIcon";

export default function Home() {
  const { isLogged } = useUser();
  const [landing, setLanding] = useState<any>(null);
  const [landingLoading, setLandingLoading] = useState(true);
  const [productosLoading, setProductosLoading] = useState(true);
  const [productosDestacados, setProductosDestacados] = useState<any[]>([]);

  useEffect(() => {
    async function fetchLanding() {
      try {
        const landingData = await getLandingPage();
        setLanding(landingData);
      } finally {
        setLandingLoading(false);
      }
    }
    fetchLanding();
  }, []);

  useEffect(() => {
    const unsubscribe = onProductosDestacadosChange((destacados) => {
      setProductosDestacados(destacados);
      setProductosLoading(false);
    });
    
    return () => unsubscribe();
  }, []);

  if (landingLoading || productosLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen  sm:py-6">
        <Loading3DIcon />
      </div>
    );
  }

  // Usar productos destacados dinámicos obtenidos del listener
  // Los productos destacados se actualizan en tiempo real cuando se marcan/desmarcan en el inventario
  const destacados = productosDestacados;

  // Normalizar secciones a LandingSection (migrando legacy si hace falta)
  const rawSections: any[] = landing?.sections || [];
  const allSections: LandingSection[] = rawSections.map((s: any, index: number) => {
    let base: LandingSection;
    if (s && s.props) {
      base = s as LandingSection;
    } else {
      base = {
        id: s.id || `section-${index}`,
        type: s.type || "banner",
        props: {
          title: s.title,
          subtitle: s.subtitle,
          content: s.content,
          image: s.image || s.imageUrl || null,
        },
        styles: {},
        order: s.order ?? index + 1,
        hidden: false,
      };
    }

    // Si la sección es de tipo featuredProducts, inyectamos los
    // productos destacados dinámicos desde Firestore.
    if (base.type === "featuredProducts") {
      return {
        ...base,
        props: {
          ...(base.props || {}),
          products: destacados,
        },
      };
    }

    return base;
  });

  return (
    <>
      <div className="bg-white dark:bg-black text-slate-900 dark:text-white min-h-screen flex flex-col w-full">
        <main className="flex-1 w-full flex flex-col gap-0">
          {/* Todas las secciones dinámicas del landing */}
          {allSections.length === 0 ? (
            <div className="py-20 px-6 text-center text-slate-500">
              No hay secciones publicadas en la landing todavía.
            </div>
          ) : (
            allSections
              .slice()
              .sort((a, b) => (a.order || 0) - (b.order || 0))
              .map((section) => (
                <div key={section.id}>
                  <SectionRenderer section={section} />
                </div>
              ))
          )}
        </main>
      </div>
      {/* Mostrar BottomBarPublic solo si NO está autenticado */}
      {!isLogged && <BottomBarPublic />}
    </>
  );
}
