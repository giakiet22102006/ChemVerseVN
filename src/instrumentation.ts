import {
  captureServerException,
  logStructuredEvent,
  scrubSensitiveData,
} from "@/lib/observability";

export interface InstrumentationRequestInfo {
  path: string;
  method: string;
  headers: Record<string, string | string[] | undefined>;
}

export interface InstrumentationErrorContext {
  routerKind: "Pages Router" | "App Router";
  routePath: string;
  routeType: "render" | "route" | "action" | "middleware";
  renderSource?:
    | "react-server-components"
    | "react-server-components-payload"
    | "server-rendering";
  revalidateReason?: "on-demand" | "stale" | undefined;
}

export function register(): void {
  logStructuredEvent("info", "nextjs_instrumentation_registered", {
    runtime: process.env.NEXT_RUNTIME || "nodejs",
    nodeEnv: process.env.NODE_ENV || "development",
  });
}

export async function onRequestError(
  err: unknown,
  request: Readonly<InstrumentationRequestInfo>,
  context: Readonly<InstrumentationErrorContext>
): Promise<void> {
  const scrubbedRequest = scrubSensitiveData({
    path: request?.path,
    method: request?.method,
    headers: request?.headers,
  }) as Record<string, unknown>;

  await captureServerException(err, {
    path: scrubbedRequest.path,
    method: scrubbedRequest.method,
    headers: scrubbedRequest.headers,
    routePath: context?.routePath,
    routerKind: context?.routerKind,
    routeType: context?.routeType,
    renderSource: context?.renderSource,
  });
}
