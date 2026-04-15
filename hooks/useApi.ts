"use client";
import axios from "axios";
import { useAuthStore } from "./useAuthStore";

export function useApi() {
  const { token } = useAuthStore();

  const api = axios.create({
    baseURL: "/api",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  return api;
}
