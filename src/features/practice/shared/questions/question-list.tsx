import type {
  Material,
  PracticeGroup,
  Question,
} from "../model/practice.model";
import { ExamUnitView } from "./questions";

export function Questions({
  groups,
  questions,
  selected = {},
  disabled,
  onSelect,
  review = false,
}: {
  groups: (PracticeGroup & { reviewMaterials?: Material[] })[];
  questions: Question[];
  selected?: Record<string, string | null>;
  disabled?: boolean;
  onSelect?: (id: string, option: string | null) => void;
  review?: boolean;
}) {
  const grouped = new Map(groups.map((g) => [g.groupSnapshotId, g]));
  const displayed = new Set<string>();
  return (
    <div className="@container grid grid-cols-1 gap-5">
      {questions.map((q) => {
        const group = q.groupSnapshotId
          ? grouped.get(q.groupSnapshotId)
          : undefined;
        if (!group) {
          return (
            <ExamUnitView
              key={q.snapshotId}
              unit={{
                id: q.snapshotId,
                partNumber: q.partNumber,
                questions: [q],
              }}
              selected={selected}
              disabled={disabled}
              onSelect={onSelect}
              review={review}
            />
          );
        }
        if (displayed.has(group.groupSnapshotId)) return null;
        displayed.add(group.groupSnapshotId);
        return (
          <ExamUnitView
            key={group.groupSnapshotId}
            unit={{
              id: group.groupSnapshotId,
              partNumber: group.partNumber,
              group,
              questions: questions.filter(
                (item) => item.groupSnapshotId === group.groupSnapshotId
              ),
            }}
            selected={selected}
            disabled={disabled}
            onSelect={onSelect}
            review={review}
          />
        );
      })}
    </div>
  );
}
