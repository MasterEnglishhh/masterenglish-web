import type { Metadata } from "next";
import { RequireAuth } from "@/features/auth";
import { TypingShooterPage } from "@/features/vocabulary";

export const metadata: Metadata = {
  title: "Word Strike — Luyện gõ từ vựng",
};

export default function Page() {
  return (
    <RequireAuth>
      <TypingShooterPage />
    </RequireAuth>
  );
}
