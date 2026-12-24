import { createAuthClient } from '@neon/auth';

const authUrl = import.meta.env.VITE_NEON_AUTH_URL as string | undefined;

if (!authUrl) {
  // Dikonfigurasi lewat .env (VITE_NEON_AUTH_URL).
  console.error('VITE_NEON_AUTH_URL belum diatur.');
}

export const auth = createAuthClient(authUrl || '');

/** URL API backend (Neon Functions). Bisa dioverride lewat VITE_NEON_API_URL. */
export const API_URL: string =
  (import.meta.env.VITE_NEON_API_URL as string | undefined) ||
  'https://br-shy-resonance-bih81bqi-api.compute.c-5.ap-southeast-1.aws.neon.tech';

export async function getAccessToken(): Promise<string> {
  // Better Auth (Managed) menyediakan JWT lewat method token().
  const res: any = await auth.token({} as any);
  const token = res?.data?.token ?? res?.token;
  if (!token) throw new Error('Sesi login tidak ditemukan. Silakan masuk lagi.');
  return token as string;
}
