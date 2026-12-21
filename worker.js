import app from "./.open-next/worker.js";
import { pruneExpiredLimits } from "./src/server/retention";

export * from "./.open-next/worker.js";

const worker = {
  ...app,
  async scheduled(event, env) {
    if (event.cron !== "43 19 * * *") return;
    const removed = await pruneExpiredLimits(env.DB, event.scheduledTime);
    console.info("Expired rate limits removed", { removed });
  },
};

export default worker;
