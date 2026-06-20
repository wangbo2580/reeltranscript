import type { Metadata } from "next";
import { SuccessClient } from "./SuccessClient";

export const metadata: Metadata = {
  title: "Payment Confirmation",
  robots: { index: false, follow: false },
};

export default function ProSuccessPage() {
  return <SuccessClient />;
}
