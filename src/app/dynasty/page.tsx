import type { Metadata } from "next";
import { DynastyApp } from "@/components/DynastyApp";

export const metadata: Metadata = {
  title: "Dynasty desk",
  description: "CFB 27 dynasty board for the week in front of you.",
};

export default function DynastyPage() {
  return (
    <main>
      <DynastyApp />
    </main>
  );
}
