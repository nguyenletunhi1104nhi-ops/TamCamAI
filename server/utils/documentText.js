// Shared pure text normalization; no parser, database or provider dependency.
export function normalizeText(text) {
  return String(text || "")
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

export function toSearchText(text) {
  return normalizeText(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/đ/g, "d")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

export function splitSentences(text) {
  return normalizeText(text)
    .split(/(?<=[.!?])\s+|\n+|;+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length >= 5);
}

