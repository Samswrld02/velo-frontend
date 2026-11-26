import axios from "axios";
import api from "./client";
import type { User } from "./types";

/**
 * Fetches the XSRF-TOKEN cookie from Laravel Sanctum.
 * Must be called before login requests.
 * Uses a plain axios instance because /sanctum is not under /api/v1.
 */
async function getCsrfCookie(): Promise<void> {
  await axios.get("/sanctum/csrf-cookie", { withCredentials: true });
}

export type LoginResult =
  | { twoFactor: true }
  | { twoFactor: false; user: User };

/**
 * Logs in with email and password. When the user has 2FA enabled the backend
 * does not log in yet: the session waits for a code via submitTwoFactorChallenge.
 */
export async function login(
  email: string,
  password: string,
): Promise<LoginResult> {
  await getCsrfCookie();
  const { data } = await api.post<{ user: User } | { two_factor: true }>(
    "/login",
    { email, password },
  );

  if ("two_factor" in data) {
    return { twoFactor: true };
  }

  return { twoFactor: false, user: data.user };
}

export async function logout(): Promise<void> {
  await api.post("/logout");
}

export async function getMe(): Promise<User> {
  const { data } = await api.get<User>("/me");
  return data;
}

export async function forgotPassword(email: string): Promise<void> {
  await getCsrfCookie();
  await api.post("/forgot-password", { email });
}

export async function resetPassword(
  token: string,
  email: string,
  password: string,
  passwordConfirmation: string,
): Promise<void> {
  await getCsrfCookie();
  await api.post("/reset-password", {
    token,
    email,
    password,
    password_confirmation: passwordConfirmation,
  });
}
