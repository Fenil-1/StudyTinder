"use client";
import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { useAuthStore } from "./useAuthStore";

let socketInstance: Socket | null = null;

export function useSocket() {
  const { user } = useAuthStore();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!user) return;

    if (!socketInstance) {
      socketInstance = io(process.env.NEXT_PUBLIC_SOCKET_URL ?? "", {
        transports: ["websocket"],
      });
    }

    socketRef.current = socketInstance;

    socketInstance.emit("join-user", user._id);

    return () => {
      // Don't disconnect on unmount — keep persistent connection
    };
  }, [user]);

  return socketRef.current;
}

export function getSocket(): Socket | null {
  return socketInstance;
}
