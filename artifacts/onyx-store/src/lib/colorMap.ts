export const COLOR_MAP: Record<string, string> = {
  Black: "#000000",
  White: "#ffffff",
  Gray: "#9ca3af",
  Charcoal: "#374151",
  Navy: "#1e3a5f",
  Khaki: "#c3b091",
  Red: "#ef4444",
  Blue: "#3b82f6",
  Green: "#22c55e",
  Brown: "#92400e",
  Beige: "#d4b896",
  Orange: "#f97316",
  Purple: "#a855f7",
  Pink: "#ec4899",
  Yellow: "#eab308",
  "Off White": "#f5f0e8",
  "Dark Gray": "#4b5563",
  "Light Gray": "#e5e7eb",
  Sand: "#d6c5a0",
  Olive: "#6b7280",
};

export function getColorHex(colorName: string): string {
  return COLOR_MAP[colorName] || "#000000";
}
