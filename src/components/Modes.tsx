import { TrackedLink } from "./TrackedLink";
import { createTrial } from "@/lib/studio";

export function Modes({ active }: { active: "Transcript" | "Research" | "Create" }) {
  return (
    <nav
      aria-label="Workspace"
      className="mx-auto mb-4 flex w-fit max-w-full rounded-xl border border-line bg-canvas/90 p-1 text-sm"
    >
      {Object.entries({
        Transcript: "/",
        Research: "/batch",
        ...(createTrial ? { Create: "/create" } : {}),
      }).map(([name, path]) =>
        name === active ? (
          <span
            key={name}
            aria-current="page"
            className="flex min-h-11 items-center rounded-lg bg-iris/20 px-3 font-semibold text-irislight sm:px-6"
          >
            {name}
          </span>
        ) : (
          <TrackedLink
            key={name}
            href={path}
            eventName="workflow_path_click"
            eventProps={{ destination: path, placement: active }}
            className="flex min-h-11 items-center rounded-lg px-3 text-body hover:bg-surface sm:px-6"
          >
            {name}
          </TrackedLink>
        ),
      )}
    </nav>
  );
}
