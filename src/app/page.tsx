import Chat from "./Chat";

/**
 * Server component entry. The chat UI uses React hooks and the agent-client
 * SDK, so it lives in a `'use client'` child (`Chat`) mounted here.
 */
export default function Page() {
  return <Chat />;
}
