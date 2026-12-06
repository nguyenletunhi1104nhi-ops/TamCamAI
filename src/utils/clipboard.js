export async function copyPlainText(text) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(String(text));
  const element = document.createElement("textarea");
  element.value = String(text); element.style.position = "fixed"; element.style.opacity = "0";
  document.body.append(element); element.select();
  const copied = document.execCommand("copy"); element.remove();
  if (!copied) throw new Error("clipboard-unavailable");
}
