"use client";

import Sidebar from "../components/Sidebar";
import BottomBar from "../components/BottomBar";
import { ReactNode } from "react";

interface HomeLayoutProps {
  children: ReactNode;
}

export default function HomeLayout({ children }: HomeLayoutProps) {
  return (
    <div className="flex">
      <Sidebar role="client" />
      <main className="flex-1">
        {children}
      </main>
      <BottomBar role="client" />
    </div>
  );
}
