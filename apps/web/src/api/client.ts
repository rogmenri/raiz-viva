/** URL base de la API. En desarrollo Vite reenvía /api al backend (ver vite.config.ts). */
const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

const TOKEN_KEY = 'raizviva.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Error de la API con el mensaje en español que manda el backend. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Convierte el cuerpo de error de NestJS en un mensaje legible. */
export function errorMessage(status: number, body: unknown): string {
  const message = (body as { message?: unknown } | null)?.message;
  if (Array.isArray(message)) return message.join('. ');
  if (typeof message === 'string' && message) return message;
  if (status === 401) return 'Tu sesión terminó. Vuelve a entrar.';
  if (status >= 500) return 'Algo falló en el servidor. Intenta de nuevo en un momento.';
  return 'No se pudo completar la acción.';
}

/** Se llama cuando el token deja de ser válido (lo conecta la sesión). */
let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (fn: () => void) => {
  onUnauthorized = fn;
};

type Body = Record<string, unknown> | FormData | undefined;

export async function api<T>(
  path: string,
  { method = 'GET', body }: { method?: string; body?: Body } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload: BodyInit | undefined;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, { method, headers, body: payload });
  } catch {
    throw new ApiError(0, 'Sin conexión. Revisa tu internet e intenta de nuevo.');
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const data = text ? JSON.parse(text) : undefined;

  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(res.status, errorMessage(res.status, data));
  }
  return data as T;
}
