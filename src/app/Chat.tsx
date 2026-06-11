"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AgentChat,
  AgentChatProvider,
  AgentSettings,
  createAgentClient,
} from "@appx-org/agent-client";

/** Project name to chat under. agent-server's create-project is idempotent on name. */
const PROJECT_NAME = "default";

/**
 * Client-side chat shell. Everything below this `'use client'` boundary can use
 * hooks and the agent-client SDK.
 *
 * The SDK is pointed at the same-origin proxy (`/api/agent` → agent-server
 * `/v1`), so REST calls and the SSE stream stay same-origin and the bearer
 * token never reaches the browser. We ensure a default project exists once on
 * mount, then render the batteries-included `AgentChat`. The `AgentSettings`
 * panel lets you add an LLM API key (needed before the agent can reply).
 */
export default function Chat() {
  const client = useMemo(
    () => createAgentClient({ baseUrl: "/api/agent", pathPrefix: "/v1" }),
    [],
  );

  const [projectId, setProjectId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    let cancelled = false;
    client
      .createProject(PROJECT_NAME)
      .then((project) => {
        if (!cancelled) setProjectId(project.id);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [client]);

  return (
    <AgentChatProvider client={client} labels={{ agentName: "ASSISTANT" }}>
      <div className="app-shell">
        <header className="app-header">
          <span className="app-title">agent-client × Next.js</span>
          <button
            type="button"
            className="app-settings-btn"
            onClick={() => setShowSettings((open) => !open)}
          >
            {showSettings ? "Back to chat" : "Settings"}
          </button>
        </header>

        <main className="app-main">
          {showSettings ? (
            <div className="app-settings">
              <AgentSettings description="Add an LLM provider key, then return to chat." />
            </div>
          ) : error ? (
            <div className="app-error">
              Could not reach agent-server: {error}
            </div>
          ) : projectId ? (
            <AgentChat projectId={projectId} />
          ) : (
            <div className="app-loading">Connecting to agent-server…</div>
          )}
        </main>
      </div>
    </AgentChatProvider>
  );
}
