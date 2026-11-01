/**
 * A short haptic tap on touch devices, for presses that commit something (a toggle, a snap, a delete). Android and
 * other browsers with the Vibration API take `pattern` (ms, or an on/off list). iOS Safari has no vibration API but
 * plays its system tap when a native switch toggles, so on iOS a hidden switch is toggled instead; the pattern is
 * ignored there. Does nothing on devices with a fine pointer, and never throws.
 */
export function haptic(pattern: number | number[] = 50) {
  if (typeof window === "undefined" || !window.matchMedia("(pointer: coarse)").matches) return;
  try {
    if ("vibrate" in navigator) {
      navigator.vibrate(pattern);
      return;
    }
    const label = document.createElement("label");
    label.ariaHidden = "true";
    label.style.display = "none";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("switch", "");
    label.append(input);
    document.head.append(label);
    try {
      label.click();
    } finally {
      label.remove();
    }
  } catch {
    // Feedback is a courtesy: a browser that refuses it must not break the action that asked for it.
  }
}
