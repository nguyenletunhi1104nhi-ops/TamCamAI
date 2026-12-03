import { normalizeMemoryText } from "./memoryPolicy.js";

const WEEKDAY_ALIASES = [
  { token: "thu 2", day: "monday" },
  { token: "thu hai", day: "monday" },
  { token: "thu 3", day: "tuesday" },
  { token: "thu ba", day: "tuesday" },
  { token: "thu 4", day: "wednesday" },
  { token: "thu tu", day: "wednesday" },
  { token: "thu 5", day: "thursday" },
  { token: "thu nam", day: "thursday" },
  { token: "thu 6", day: "friday" },
  { token: "thu sau", day: "friday" },
  { token: "thu 7", day: "saturday" },
  { token: "thu bay", day: "saturday" },
  { token: "chu nhat", day: "sunday" },
  { token: "cn", day: "sunday" },
];

function parseTime(raw) {
  const value = normalizeMemoryText(raw);
  const match = value.match(/\b([01]?\d|2[0-3])(?:h|:)([0-5]\d)?\b/);

  if (!match) return "";

  return `${match[1].padStart(2, "0")}:${(match[2] || "00").padStart(2, "0")}`;
}

function parseWeekdays(normalized) {
  if (normalized.includes("thu 2 den thu 6") || normalized.includes("thu hai den thu sau")) {
    return ["monday", "tuesday", "wednesday", "thursday", "friday"];
  }

  if (normalized.includes("thu 2 den thu 7") || normalized.includes("thu hai den thu bay")) {
    return ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  }

  const days = WEEKDAY_ALIASES.filter(({ token }) => normalized.includes(token)).map(
    ({ day }) => day
  );

  return [...new Set(days)];
}

function extractWorkRoutine(message, normalized) {
  if (!/\b(di lam|lam viec|gio lam|ca lam)\b/.test(normalized)) {
    return null;
  }

  const rangeMatch = normalized.match(
    /\b(?:tu|từ)?\s*([01]?\d|2[0-3])(?:h|:)([0-5]\d)?\s*(?:den|toi|đến|-)\s*([01]?\d|2[0-3])(?:h|:)([0-5]\d)?\b/
  );
  const days = parseWeekdays(normalized);

  if (!rangeMatch && days.length === 0) {
    return null;
  }

  const startTime = rangeMatch
    ? `${rangeMatch[1].padStart(2, "0")}:${(rangeMatch[2] || "00").padStart(2, "0")}`
    : "08:00";
  const endTime = rangeMatch
    ? `${rangeMatch[3].padStart(2, "0")}:${(rangeMatch[4] || "00").padStart(2, "0")}`
    : "17:00";
  const workDays = days.length > 0 ? days : ["monday", "tuesday", "wednesday", "thursday", "friday"];

  return {
    type: "routine",
    key: "work_schedule",
    value: {
      days: workDays,
      startTime,
      endTime,
      raw: message,
    },
    summary: `Người dùng thường đi làm ${workDays.join(", ")} từ ${startTime} đến ${endTime}.`,
    source: "user_explicit",
    confidence: 0.98,
    importance: 5,
  };
}

function extractStudyPreference(message, normalized) {
  if (!/\b(thich hoc|muon hoc|uu tien hoc|hoc tot|tap trung tot)\b/.test(normalized)) {
    return null;
  }

  const preferredTime = normalized.includes("buoi sang")
    ? "morning"
    : normalized.includes("buoi chieu")
      ? "afternoon"
      : normalized.includes("buoi toi") || normalized.includes("moi toi")
        ? "evening"
        : "";

  if (!preferredTime) return null;

  return {
    type: "preference",
    key: "study_time_preference",
    value: {
      preferredTime,
      raw: message,
    },
    summary: `Người dùng ưu tiên học vào ${preferredTime === "morning" ? "buổi sáng" : preferredTime === "afternoon" ? "buổi chiều" : "buổi tối"}.`,
    source: "user_explicit",
    confidence: 0.95,
    importance: 4,
  };
}

function extractReminderPreference(message, normalized) {
  if (!/\b(nhac truoc|nhac toi truoc|reminder truoc)\b/.test(normalized)) {
    return null;
  }

  const minuteMatch = normalized.match(/\b(\d{1,3})\s*(phut|p)\b/);
  const hourMatch = normalized.match(/\b(\d{1,2})\s*(gio|h)\b/);
  const minutesBefore = minuteMatch
    ? Number(minuteMatch[1])
    : hourMatch
      ? Number(hourMatch[1]) * 60
      : 30;

  return {
    type: "preference",
    key: "default_reminder_before_deadline",
    value: {
      minutesBefore,
      raw: message,
    },
    summary: `Người dùng muốn được nhắc trước deadline khoảng ${minutesBefore} phút.`,
    source: "user_explicit",
    confidence: 0.92,
    importance: 4,
  };
}

function extractConstraint(message, normalized) {
  if (!/\b(khong xep|dung xep|tranh xep|khong hoc|khong lam)\b/.test(normalized)) {
    return null;
  }

  const time = parseTime(normalized);
  const key = normalized.includes("gio lam") || normalized.includes("di lam")
    ? "avoid_work_hours"
    : time
      ? `avoid_time_${time}`
      : "schedule_constraint";

  return {
    type: "constraint",
    key,
    value: {
      time,
      raw: message,
    },
    summary: `Ràng buộc lịch của người dùng: ${message}`,
    source: "user_explicit",
    confidence: 0.9,
    importance: 5,
  };
}

function extractGoal(message, normalized) {
  if (!/\b(muc tieu|muon dat|dang on|dang hoc|can luyen)\b/.test(normalized)) {
    return null;
  }

  const topic = normalized.includes("ielts")
    ? "ielts"
    : normalized.includes("toeic")
      ? "toeic"
      : normalized.includes("python")
        ? "python"
        : "";

  if (!topic) return null;

  return {
    type: "goal",
    key: `goal_${topic}`,
    value: {
      topic,
      raw: message,
    },
    summary: `Người dùng đang theo đuổi mục tiêu ${topic.toUpperCase()}.`,
    source: "user_explicit",
    confidence: 0.9,
    importance: 4,
  };
}

export function detectForgetMemoryIntent(message) {
  const normalized = normalizeMemoryText(message);
  if (!/\b(quyen|quen|xoa bo nho|xoa tri nho|dung nho|khong nho)\b/.test(normalized)) {
    return null;
  }

  if (normalized.includes("gio lam") || normalized.includes("di lam")) {
    return { keyHint: "work_schedule", typeHint: "routine" };
  }

  if (normalized.includes("hoc") || normalized.includes("buoi toi") || normalized.includes("buoi sang")) {
    return { keyHint: "study_time_preference", typeHint: "preference" };
  }

  return { keyHint: "", typeHint: "" };
}

export function isExplicitMemoryCommand(message) {
  const normalized = normalizeMemoryText(message);

  return /^(nho rang|hay nho|ghi nho|luu y rang|tu gio|tu nay|ke tu gio|ke tu nay)\b/.test(
    normalized
  );
}

export function isMemoryRecallQuestion(message) {
  const normalized = normalizeMemoryText(message);

  return /\b(ban dang nho gi|ban nho gi|tri nho cua toi|bo nho cua toi)\b/.test(normalized);
}

export function detectMemoryCandidates(message) {
  const normalized = normalizeMemoryText(message);
  const candidates = [
    extractWorkRoutine(message, normalized),
    extractStudyPreference(message, normalized),
    extractReminderPreference(message, normalized),
    extractConstraint(message, normalized),
    extractGoal(message, normalized),
  ].filter(Boolean);

  if (!isExplicitMemoryCommand(message) && candidates.length === 0) {
    return [];
  }

  return candidates;
}
