export const jobLabels = {
  checking: "Checking your request",
  resolving: "Getting the media",
  validatingUpload: "Checking uploaded audio",
  uploading: "Uploading your audio",
  submitting: "Submitting audio for transcription",
  queued: "Waiting for transcription",
  recognizing: "Transcribing speech",
  preparing: "Preparing your transcript",
  translating: "Translating your transcript",
  checkingReceipt: "Checking your previous request",
} as const;
export type JobStage = keyof typeof jobLabels;
export type ReportStage = (stage: JobStage) => void;
export const PROGRESS_FORMAT = "application/x-ndjson";

export async function readJob(response: Response, report: ReportStage): Promise<Response> {
  if (!response.headers.get("content-type")?.startsWith(PROGRESS_FORMAT)) return response;
  if (!response.body) throw new Error("Missing stream");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) throw new Error("Missing result");
      buffer += decoder.decode(part.value, { stream: true });
      let end: number;
      while ((end = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 1);
        if (!line) continue;
        const frame = JSON.parse(line);
        if (Object.prototype.hasOwnProperty.call(jobLabels, frame.phase)) report(frame.phase);
        if (Number.isInteger(frame.status) && frame.body)
          return Response.json(frame.body, { status: frame.status });
      }
    }
  } finally {
    reader.releaseLock();
  }
}

// Back off to one lane after an upstream throttle or an ambiguous failure.
export async function runGroup(indices: number[], pro: boolean, work: (i: number) => Promise<boolean>) {
  let cursor = 0;
  let serial = false;
  async function lane() {
    while (cursor < indices.length && !serial) {
      if (!await work(indices[cursor++])) serial = true;
    }
  }
  await Promise.all(pro ? [lane(), lane()] : [lane()]);
  while (cursor < indices.length) await work(indices[cursor++]);
}
