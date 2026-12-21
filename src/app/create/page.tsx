import { notFound } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Modes } from "@/components/Modes";
import { createTrial } from "@/lib/studio";
import { Studio } from "./Studio";
export const metadata = {
  title: "Write a short video script",
  robots: { index: false, follow: false },
  alternates: { canonical: "/create" },
};
export default function CreatePage() {
  if (!createTrial) notFound();
  return (
    <>
      <Header />
      <main className="mx-auto max-w-4xl px-4 py-12">
        <Modes active="Create" />
        <h1 className="text-center text-3xl font-bold text-ink sm:text-4xl">
          Write your next shooting script
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-body">
          Start with a topic or your own voiceover. Plan each shot and take the spoken lines with you. This
          free editor uses no minutes.
        </p>
        <Studio />
      </main>
      <Footer />
    </>
  );
}
