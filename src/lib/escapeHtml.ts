// Make driver-typed text safe to drop into an HTML string (Leaflet popups take HTML).
// React escapes JSX for us; anything built as a template string does not get that.
const MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (c) => MAP[c]);
}
