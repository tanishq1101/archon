import axios from "axios";
import { API_BASE } from "@/lib/env";

let tokenGetter = async () => null;
export function setTokenGetter(fn) {
  tokenGetter = fn;
}
export async function getToken() {
  try {
    return await tokenGetter();
  } catch {
    return null;
  }
}

export const api = axios.create({ baseURL: API_BASE, timeout: 120_000 });

api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function errorMessage(err, fallback = "Something went wrong.") {
  const data = err?.response?.data;
  return data?.message || data?.detail || err?.message || fallback;
}
