"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { trackEvent, type EventProps } from "@/lib/analytics";

type Props = {
  href: string;
  eventName: string;
  eventProps?: EventProps;
  className?: string;
  children: ReactNode;
};

export function TrackedLink({
  href,
  eventName,
  eventProps,
  className,
  children,
}: Props) {
  return (
    <Link
      href={href}
      onClick={() => trackEvent(eventName, eventProps)}
      className={className}
    >
      {children}
    </Link>
  );
}
