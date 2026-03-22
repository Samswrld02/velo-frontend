/**
 * Deterministic color palette for collaborative cursors.
 * Given a user id, always returns the same HSL color.
 */

const CURSOR_COLORS = [
  "#E57373", // red
  "#81C784", // green
  "#64B5F6", // blue
  "#FFB74D", // orange
  "#BA68C8", // purple
  "#4DD0E1", // cyan
  "#FF8A65", // deep orange
  "#AED581", // light green
  "#7986CB", // indigo
  "#F06292", // pink
] as const;

/**
 * Returns a deterministic cursor color based on the user id string.
 */
export function getUserColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) | 0;
  }
  return CURSOR_COLORS[Math.abs(hash) % CURSOR_COLORS.length];
}
