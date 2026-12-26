import { PROGRESS_FORMAT, type ReportStage } from "@/lib/job-progress";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export function jobStream(run: (report: ReportStage) => Promise<Response>) {
  const encoder = new TextEncoder();
  let open = true;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (frame: object) => {
        if (open) controller.enqueue(encoder.encode(JSON.stringify(frame) + "\n"));
      };
      const pending = (async () => {
        try {
          send({ phase: "checking" });
          let last = "checking";
          const response = await run((phase) => {
            if (phase !== last) send({ phase });
            last = phase;
          });
          send({ status: response.status, body: await response.json() });
        } catch {
          send({ status: 503, body: { error: "Result unavailable. Check your previous request before trying again." } });
        } finally {
          if (open) controller.close();
        }
      })();
      // A disconnected Worker has a limited lifetime.
      try { getCloudflareContext().ctx.waitUntil(pending); } catch { /* Local Next server. */ }
    },
    cancel() { open = false; },
  });
  return new Response(stream, {
    headers: { "content-type": PROGRESS_FORMAT, "cache-control": "private, no-store, no-transform" },
  });
}
