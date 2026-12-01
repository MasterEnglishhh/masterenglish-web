import type { Material, PracticeGroup, Question } from "../types/practice";

export type ExamGroup = PracticeGroup & { reviewMaterials?: Material[] };

export type ExamUnit = {
  id: string;
  partNumber: number | null;
  group?: ExamGroup;
  questions: Question[];
};

export type PartSummary = {
  partNumber: number;
  label: string;
  total: number;
  answered: number;
  firstUnitIndex: number;
};

export function buildExamUnits(
  groups: ExamGroup[],
  questions: Question[]
): ExamUnit[] {
  const groupMap = new Map(groups.map((g) => [g.groupSnapshotId, g]));
  const questionsByGroup = new Map<string, Question[]>();
  for (const q of questions) {
    if (!q.groupSnapshotId) continue;
    const list = questionsByGroup.get(q.groupSnapshotId);
    if (list) list.push(q);
    else questionsByGroup.set(q.groupSnapshotId, [q]);
  }

  const seenGroups = new Set<string>();
  const units: ExamUnit[] = [];

  for (const q of questions) {
    const group = q.groupSnapshotId
      ? groupMap.get(q.groupSnapshotId)
      : undefined;
    if (!group) {
      units.push({
        id: `q-${q.snapshotId}`,
        partNumber: q.partNumber,
        questions: [q],
      });
      continue;
    }
    if (seenGroups.has(group.groupSnapshotId)) continue;
    seenGroups.add(group.groupSnapshotId);
    const groupQuestions = questionsByGroup.get(group.groupSnapshotId) ?? [];
    units.push({
      id: `g-${group.groupSnapshotId}`,
      partNumber: group.partNumber ?? groupQuestions[0]?.partNumber ?? null,
      group,
      questions: groupQuestions,
    });
  }

  return units;
}

export function buildPartSummaries(
  units: ExamUnit[],
  selected: Record<string, string | null>
): PartSummary[] {
  const map = new Map<number, PartSummary>();
  units.forEach((unit, idx) => {
    if (unit.partNumber === null) return;
    let entry = map.get(unit.partNumber);
    if (!entry) {
      entry = {
        partNumber: unit.partNumber,
        label: `Part ${unit.partNumber}`,
        total: 0,
        answered: 0,
        firstUnitIndex: idx,
      };
      map.set(unit.partNumber, entry);
    }
    for (const q of unit.questions) {
      entry.total += 1;
      if (selected[q.snapshotId]) entry.answered += 1;
    }
  });
  return Array.from(map.values()).sort((a, b) => a.partNumber - b.partNumber);
}

export function findUnitIndexForQuestion(
  units: ExamUnit[],
  snapshotId: string
): number {
  return units.findIndex((u) =>
    u.questions.some((q) => q.snapshotId === snapshotId)
  );
}
