import type { User } from "firebase/auth";
import { requestHeaders } from "./logoUpload";

const baseUrl =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1";
const usesNgrokFreeTunnel =
  /^https:\/\/[^/]+\.ngrok-free\.(?:app|dev)(?:\/|$)/i.test(baseUrl);

export async function api<T>(
  user: User,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = await user.getIdToken();
  const headers = requestHeaders(init.body, init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (usesNgrokFreeTunnel) headers.set("ngrok-skip-browser-warning", "true");
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(payload?.message)
      ? payload.message.join(", ")
      : (payload?.message ?? "No fue posible completar la operación.");
    throw new Error(message);
  }
  return payload as T;
}
