const configuredApiUrl = new URL(
  import.meta.env.VITE_API_URL ?? "http://127.0.0.1:5000/api",
);
const localHosts = new Set(["127.0.0.1", "localhost"]);

if (
  typeof window !== "undefined" &&
  localHosts.has(configuredApiUrl.hostname) &&
  localHosts.has(window.location.hostname)
) {
  configuredApiUrl.hostname = window.location.hostname;
}

export const apiUrl = configuredApiUrl.toString().replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  const body =
    options.body === undefined ? undefined : JSON.stringify(options.body);
  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers,
    body,
    credentials: "include",
  });
  if (response.status === 204) {
    return undefined as T;
  }

  const payload = (await response.json().catch(() => ({}))) as {
    error?: string;
  } & T;
  if (!response.ok) {
    throw new ApiError(
      payload.error ?? `Request failed with HTTP ${response.status}.`,
      response.status,
    );
  }
  return payload;
}
