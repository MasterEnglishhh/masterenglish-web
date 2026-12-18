const SPEAKER_LABELS: Record<string, string> = {
  "W-Am": "Nữ (Mỹ)",
  "M-Am": "Nam (Mỹ)",
  "W-Br": "Nữ (Anh)",
  "M-Br": "Nam (Anh)",
  "W-Cn": "Nữ (Canada)",
  "M-Cn": "Nam (Canada)",
  "W-Au": "Nữ (Úc)",
  "M-Au": "Nam (Úc)",
};

export function formatSpeakerLabel(speaker: string | null | undefined): string {
  const trimmed = speaker?.trim() ?? "";
  if (!trimmed) return "";
  return SPEAKER_LABELS[trimmed] ?? trimmed;
}

const STRUCTURAL_LINE_START =
  /^(?:[●○]|\([A-D]\)\s|Giải thích:|Phân tích đáp án sai:|Dịch:|Chọn\s|[A-Za-z][A-Za-z0-9'’/-]*(?:\s+[A-Za-z0-9'’/-]+){0,3}:\s)/;

export function formatExplanation(raw: string | null | undefined): string[] {
  const normalized = (raw ?? "").replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  let text = normalized.replace(/^[A-D]\s*\n+\s*\d{1,3}\.\s*/, "");

  // Tách dòng trước các bullet ●/○ kể cả khi dính trên cùng dòng
  text = text.replace(/\s*([●○])\s*/g, "\n$1 ");

  // Tách dòng trước các mốc cấu trúc đầu mục khi đứng đầu dòng hoặc sau dấu kết câu
  text = text.replace(
    /(^|[.?!]\s+)(Giải thích:|Phân tích đáp án sai:|Dịch:|Chọn\s)/g,
    "$1\n$2"
  );

  // Tách dòng trước (A)/(B)/(C)/(D) khi không đứng ngay sau ○
  text = text.replace(/(?<!○ )([^\n○])[ \t]+(\([A-D]\)\s)/g, "$1\n$2");

  const lines = text.split("\n");
  const blocks: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.replace(/[ \t]+/g, " ").trim();
    if (!line) {
      if (blocks.length > 0 && blocks[blocks.length - 1] !== "") {
        blocks.push("");
      }
      continue;
    }

    if (
      blocks.length === 0 ||
      blocks[blocks.length - 1] === "" ||
      STRUCTURAL_LINE_START.test(line)
    ) {
      if (blocks[blocks.length - 1] === "") blocks.pop();
      blocks.push(line);
    } else {
      blocks[blocks.length - 1] = `${blocks[blocks.length - 1]} ${line}`;
    }
  }

  return blocks.filter((b) => b.length > 0);
}
