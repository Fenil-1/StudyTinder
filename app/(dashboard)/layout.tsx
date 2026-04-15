"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/dashboard/Sidebar";
import MobileNav from "@/components/shared/MobileNav";
import { useAuthStore } from "@/hooks/useAuthStore";
import { useSocket } from "@/hooks/useSocket";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, token } = useAuthStore();
  const router = useRouter();
  useSocket(); // Initialise persistent socket connection

  useEffect(() => {
    if (!token) router.push("/login");
  }, [token, router]);

  if (!user) return null;

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {/* Page content — add bottom padding on mobile for the nav bar */}
      <main className="flex-1 overflow-auto pb-16 lg:pb-0">
        {children}
      </main>

      {/* Mobile bottom nav */}
      <MobileNav />
    </div>
  );
}
