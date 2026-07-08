"use client";
import Sidebar from "../components/Sidebar";
import BottomBar from "../components/BottomBar";
import { useEffect, useState } from "react";
import { getCurrentUser } from "../lib/firebase-auth";

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState("client");
  useEffect(() => {
    getCurrentUser().then((user) => {
      if (user?.role === "admin") setRole("admin");
      else setRole("client");
    });
  }, []);
  return (
    
    <div className="flex">

      <Sidebar role={role} />
      <main className="flex-1">
        {children}
      </main>
      <BottomBar role={role} />
    </div>
  );
}
