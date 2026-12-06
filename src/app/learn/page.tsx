import type { Metadata } from "next";
import { RequireAuth } from "@/features/auth";
import { LearningHome } from "@/features/learning";

export const metadata: Metadata = {
  title: "Tổng quan học tập",
};

export default function LearningHomePage() {
  return (
    <RequireAuth>
      <LearningHome />
    </RequireAuth>
  );
}
