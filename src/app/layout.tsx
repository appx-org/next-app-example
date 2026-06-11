import type { Metadata } from "next";
// agent-client ships its theme as a plain stylesheet. Global CSS can only be
// imported from the root layout in the Next App Router, so it lives here.
import "@appx-org/agent-client/styles.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "agent-client × Next.js",
  description: "A minimal LLM chat app built on @appx-org/agent-client and agent-server.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
