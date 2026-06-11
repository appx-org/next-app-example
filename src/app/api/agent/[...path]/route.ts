import type { NextRequest } from "next/server";

/**
 * Same-origin reverse proxy for the agent-server `/v1` contract.
 *
 * The browser only ever talks to this Next route (`/api/agent/...`); the
 * agent-server origin and its optional bearer token stay server-side. This is
 * the pattern the agent-client README recommends: configure the SDK with
 * `baseUrl: '/api/agent'` + `pathPrefix: '/v1'` so REST calls and the SSE
 * `EventSource` are same-origin, and credentials never reach the client.
 *
 * Runs on the Node runtime and streams the upstream body unbuffered so the
 * long-lived `text/event-stream` session feed is forwarded in real time.
 *
 * NOTE: this example forwards the contract 1:1 for a single local user. A
 * multi-tenant deployment should add authn/authz and a project allow-list here
 * (see appx's mirror handler for a hardened reference).
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const AGENT_SERVER_URL = (process.env.AGENT_SERVER_URL ?? "http://127.0.0.1:4001").replace(/\/$/, "");
const AGENT_SERVER_TOKEN = process.env.AGENT_SERVER_TOKEN ?? "";

/** Response headers worth forwarding from agent-server back to the browser. */
const PASSTHROUGH_RESPONSE_HEADERS = ["content-type", "cache-control"];

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }): Promise<Response> {
  const { path } = await context.params;
  const upstreamUrl = `${AGENT_SERVER_URL}/${path.join("/")}${request.nextUrl.search}`;

  const upstreamHeaders = new Headers();
  const contentType = request.headers.get("content-type");
  if (contentType) upstreamHeaders.set("content-type", contentType);
  const accept = request.headers.get("accept");
  if (accept) upstreamHeaders.set("accept", accept);
  // The token is injected here, server-side — it is never sent to the browser.
  if (AGENT_SERVER_TOKEN) upstreamHeaders.set("authorization", `Bearer ${AGENT_SERVER_TOKEN}`);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const body = hasBody ? await request.arrayBuffer() : undefined;

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      method: request.method,
      headers: upstreamHeaders,
      body,
      redirect: "manual",
    });
  } catch {
    return new Response(JSON.stringify({ error: "agent-server unavailable" }), {
      status: 502,
      headers: { "content-type": "application/json" },
    });
  }

  const responseHeaders = new Headers();
  for (const header of PASSTHROUGH_RESPONSE_HEADERS) {
    const value = upstream.headers.get(header);
    if (value) responseHeaders.set(header, value);
  }
  if (responseHeaders.get("content-type")?.includes("text/event-stream")) {
    responseHeaders.set("cache-control", "no-cache, no-transform");
    responseHeaders.set("connection", "keep-alive");
  }

  // Forward the upstream body as a stream so SSE is not buffered.
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
