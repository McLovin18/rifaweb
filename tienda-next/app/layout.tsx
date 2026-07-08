import "./globals.css";
import type { Metadata, Viewport } from "next";
import { UserProvider } from "./context/UserContext";
import Navbar from "./components/Navbar";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const SITE_NAME = "Mi Rifa";

export const metadata: Metadata = {
  title: {
    default: "Mi Rifa - Sistema de Rifas",
    template: "%s | Mi Rifa",
  },
  description:
    "Sistema de rifas online para participar y ganar premios increíbles. Boletos digitales, sorteos transparentes y premios seguros.",
  creator: "Mi Rifa",
  metadataBase: new URL(SITE_URL),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link href="https://fonts.googleapis.com/icon?family=Material+Icons+Round" rel="stylesheet" />
      </head>
      <body className="relative">
        <UserProvider>
          <Navbar />
          {children}
        </UserProvider>
      </body>
    </html>
  );
}
