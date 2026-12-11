import type { Metadata } from "next";
import { RequireAuth } from "@/features/auth";
import { LearningShell } from "@/features/learning";
import "@/components/study.css";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function LearningLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LearningShell>
      <RequireAuth>{children}</RequireAuth>
    </LearningShell>
  );
}
