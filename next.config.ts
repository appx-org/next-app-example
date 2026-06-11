import type { NextConfig } from "next";
import path from "node:path";

/**
 * Next.js consumer config for @appx-org/agent-client.
 *
 * 1. `transpilePackages` — the package ships TypeScript *source* (its `exports`
 *    map points at `src/`), so Next must transpile it like first-party code
 *    rather than expecting prebuilt JS.
 *
 * 2. React dedupe under `file:` linking — this example links the package via
 *    `file:../../agent-client`, which installs the package *with its own*
 *    `node_modules/react` (React is a peer dep, but local installs still
 *    materialise the devDependency). Two React copies break hooks
 *    ("invalid hook call"). The Vite-only `resolve.dedupe` advice in the
 *    package README does not apply here; instead we alias React to this app's
 *    single copy. We scope the alias to the **client** bundle (`!isServer`) so
 *    Next's server/RSC React internals are untouched — agent-client components
 *    are all `'use client'`, so that's where the hooks actually run.
 *
 *    When consuming the *published* package from the GitHub Packages registry
 *    (not a `file:` link), React is a plain peer dep resolved once from the app,
 *    so this alias is harmless but unnecessary.
 */
const nextConfig: NextConfig = {
  transpilePackages: ["@appx-org/agent-client"],
  webpack(config, { isServer }) {
    if (!isServer) {
      config.resolve.alias = {
        ...config.resolve.alias,
        react: path.resolve(process.cwd(), "node_modules/react"),
        "react-dom": path.resolve(process.cwd(), "node_modules/react-dom"),
      };
    }
    return config;
  },
};

export default nextConfig;
