import type { Metadata } from "next";
import { RequireAuth } from "@/features/auth";
import { VocabularyPage } from "@/features/vocabulary";

export const metadata: Metadata = {
  title: "Từ vựng",
};

export default function Page() {
  return (
    <RequireAuth>
      <VocabularyPage />
    </RequireAuth>
  );
}
