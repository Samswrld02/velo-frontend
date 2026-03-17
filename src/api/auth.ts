import axios from "axios";
import api from "./client";
import type { User } from "./types";

/**
 * Fetches the XSRF-TOKEN cookie from Laravel Sanctum.
 * Must be called before login or register requests.
 * Uses a plain axios instance because /sanctum is not under /api/v1.
 */
async function getCsrfCookie(): Promise<void> {
  await axios.get("/sanctum/csrf-cookie", { withCredentials: true });
}

export async function login(
  email: string,
  password: string,
): Promise<User> {
  await getCsrfCookie();
  const { data } = await api.post<{ user: User }>("/login", {
    email,
    password,
  });
  return data.user;
}

export async function register(
  name: string,
  email: string,
  password: string,
): Promise<void> {
  await getCsrfCookie();
  await api.post("/register", { name, email, password });
}

export async function logout(): Promise<void> {
  await api.post("/logout");
}

export async function getMe(): Promise<User> {
  const { data } = await api.get<User>("/me");
  return data;
}
