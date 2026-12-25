const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function getStoredToken(): string | null {
  try {
    const raw = localStorage.getItem("takarfit-auth");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { state?: { token?: string | null } };
    return parsed.state?.token ?? null;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);

  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorMessage = `Permintaan gagal (${response.status})`;
    try {
      const data = (await response.json()) as {
        message?: string | string[];
      };
      if (Array.isArray(data.message)) {
        errorMessage = data.message[0] ?? errorMessage;
      } else if (typeof data.message === "string") {
        errorMessage = data.message;
      }
    } catch {
      // Abaikan jika body error bukan JSON
    }
    throw new ApiError(response.status, errorMessage);
  }

  return (await response.json()) as T;
}