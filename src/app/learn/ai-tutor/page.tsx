import type { Metadata } from "next";
import { RequireAuth } from "@/features/auth";
import { AiTutorPreview } from "@/features/learning";

export const metadata: Metadata = {
  title: "AI Tutor",
};

export default function AiTutorPage() {
  return (
    <RequireAuth>
      <AiTutorPreview />
    </RequireAuth>
  );
}
