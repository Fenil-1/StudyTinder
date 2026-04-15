"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/useApi";
import { useAuthStore } from "@/hooks/useAuthStore";
import { io } from "socket.io-client";

export default function NotificationBell() {
  const api = useApi();
  const { user } = useAuthStore();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    // Initial fetch
    api.get("/notifications").then((r) => {
      setUnread(r.data.data.unreadCount);
    }).catch(() => {});

    // Real-time updates
    const s = io(process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:3000", {
      transports: ["websocket"],
    });
    if (user?._id) s.emit("join-user", user._id);

    s.on("new-notification", () => {
      setUnread((prev) => prev + 1);
    });

    return () => { s.disconnect(); };
  }, [user?._id]); // eslint-disable-line

  return (
    <Link href="/notifications">
      <Button variant="ghost" size="icon" className="relative">
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-primary rounded-full text-[10px] font-bold text-white flex items-center justify-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Button>
    </Link>
  );
}
