import type { Metadata } from "next";
import { FeedbackInbox } from "@/components/feedback/FeedbackInbox";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Feedback Inbox",
  robots: { index: false, follow: false, noarchive: true, nocache: true },
};

export default function FeedbackInboxPage() {
  return <FeedbackInbox />;
}
