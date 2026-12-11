// Routable twin of src/app/api/_site/events/route.ts.
//
// The App Router never registers underscore-prefixed folders, so the handler
// under src/app/api/_site/events stays inert and the live POST
// /api/_site/events answers 404. This file re-exports the exact same
// handlers — nothing is copied or re-implemented — and src/middleware.ts
// rewrites the public URL /api/_site/events (the one src/lib/site-events.ts
// beacons to and run_qa_checks probes) onto this routable path, so method,
// body, headers, query, and response semantics are preserved exactly.
// Route segment config is declared literally here because Next's static
// analysis does not follow re-exports; the values match the original.

export const dynamic = "force-dynamic";
// Node.js runtime, same as the original handler: the Worker runs route
// handlers with nodejs_compat, and this endpoint must never be built for
// the edge runtime.
export const runtime = "nodejs";

export { GET, POST } from "@/app/api/_site/events/route";
