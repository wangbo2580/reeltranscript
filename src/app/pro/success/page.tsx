import type { Metadata } from "next";
import { SuccessClient } from "./SuccessClient";

export const metadata: Metadata = {
  title: "Payment Confirmation",
  alternates: { canonical: "/pro/success" },
  robots: { index: false, follow: false },
};

export default function ProSuccessPage() {
  return <SuccessClient />;
}
