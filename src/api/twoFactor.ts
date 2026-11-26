import api from "./client";

/**
 * Fortify's 2FA routes live under /api/auth instead of /api/v1,
 * so every call overrides the baseURL of the shared client.
 */
const AUTH_BASE_URL = "/api/auth";

export type TwoFactorChallenge = { code: string } | { recovery_code: string };

export interface TwoFactorQrCode {
  svg: string;
  url: string;
}

export async function submitTwoFactorChallenge(
  challenge: TwoFactorChallenge,
): Promise<void> {
  await api.post("/two-factor-challenge", challenge, {
    baseURL: AUTH_BASE_URL,
  });
}

export async function isPasswordConfirmed(): Promise<boolean> {
  const { data } = await api.get<{ confirmed: boolean }>(
    "/user/confirmed-password-status",
    { baseURL: AUTH_BASE_URL },
  );
  return data.confirmed;
}

export async function confirmPassword(password: string): Promise<void> {
  await api.post(
    "/user/confirm-password",
    { password },
    { baseURL: AUTH_BASE_URL },
  );
}

export async function enableTwoFactor(): Promise<void> {
  await api.post("/user/two-factor-authentication", null, {
    baseURL: AUTH_BASE_URL,
  });
}

export async function disableTwoFactor(): Promise<void> {
  await api.delete("/user/two-factor-authentication", {
    baseURL: AUTH_BASE_URL,
  });
}

export async function getTwoFactorQrCode(): Promise<TwoFactorQrCode> {
  const { data } = await api.get<TwoFactorQrCode>("/user/two-factor-qr-code", {
    baseURL: AUTH_BASE_URL,
  });
  return data;
}

export async function getTwoFactorSecretKey(): Promise<string> {
  const { data } = await api.get<{ secretKey: string }>(
    "/user/two-factor-secret-key",
    { baseURL: AUTH_BASE_URL },
  );
  return data.secretKey;
}

export async function confirmTwoFactor(code: string): Promise<void> {
  await api.post(
    "/user/confirmed-two-factor-authentication",
    { code },
    { baseURL: AUTH_BASE_URL },
  );
}

export async function getRecoveryCodes(): Promise<string[]> {
  const { data } = await api.get<string[]>("/user/two-factor-recovery-codes", {
    baseURL: AUTH_BASE_URL,
  });
  return data;
}

export async function regenerateRecoveryCodes(): Promise<void> {
  await api.post("/user/two-factor-recovery-codes", null, {
    baseURL: AUTH_BASE_URL,
  });
}
