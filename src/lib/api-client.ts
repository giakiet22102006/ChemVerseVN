import { getErrorMessage } from "./text-utils";

export interface ApiFetchOptions extends RequestInit {
  /** Optional request timeout in milliseconds. Combined with any caller-provided signal. */
  timeoutMs?: number;
}

export interface ApiFetchResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
  aborted?: boolean;
}

function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === "AbortError") ||
    (err instanceof Error && err.name === "AbortError")
  );
}

/**
 * Lightweight typed fetch wrapper with automatic JSON parsing,
 * safe error message extraction, and AbortController timeout support.
 */
export async function apiFetch<T = Record<string, unknown>>(
  url: string,
  options: ApiFetchOptions = {},
): Promise<ApiFetchResult<T>> {
  const { timeoutMs, signal: externalSignal, headers, ...rest } = options;

  let controller: AbortController | null = null;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const onExternalAbort = () => {
    controller?.abort();
  };

  if (timeoutMs && timeoutMs > 0) {
    controller = new AbortController();
    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort();
      } else {
        externalSignal.addEventListener("abort", onExternalAbort, { once: true });
      }
    }
    timeoutId = setTimeout(() => controller?.abort(), timeoutMs);
  }

  try {
    const res = await fetch(url, {
      cache: "no-store",
      ...rest,
      headers,
      signal: controller ? controller.signal : externalSignal,
    });

    const contentType = res.headers.get("content-type") ?? "";
    let data: T | null = null;
    if (contentType.includes("application/json")) {
      data = (await res.json().catch(() => null)) as T | null;
    }

    const record = data as Record<string, unknown> | null;
    const serverError =
      record && typeof record.error === "string" ? record.error : undefined;

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data,
        error: serverError ?? `HTTP ${res.status}`,
      };
    }

    return {
      ok: true,
      status: res.status,
      data,
      error: serverError,
    };
  } catch (err: unknown) {
    if (isAbortError(err)) {
      return {
        ok: false,
        status: 0,
        data: null,
        aborted: true,
      };
    }
    return {
      ok: false,
      status: 0,
      data: null,
      error: getErrorMessage(err, "Lỗi kết nối máy chủ."),
    };
  } finally {
    if (timeoutId !== null) clearTimeout(timeoutId);
    if (externalSignal && controller) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}
