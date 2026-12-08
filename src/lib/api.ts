// Base URL of the FastAPI backend. Change it in .env.local (see .env.example)
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {}

export async function postJson<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      "Cannot reach the server. Check that the FastAPI backend is running."
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // FastAPI sends errors as { detail: "..." } or { detail: [{ msg }] }
    const detail = data?.detail;
    const message =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
        ? detail.map((d: { msg: string }) => d.msg).join(", ")
        : "Something went wrong. Please try again.";
    throw new ApiError(message);
  }
  return data as T;
}
