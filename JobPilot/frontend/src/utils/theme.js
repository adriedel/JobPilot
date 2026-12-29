/** Gespeicherte Wahl, sonst die Systemeinstellung. */
export function readDarkMode() {
  try {
    const saved = localStorage.getItem("darkMode");
    if (saved !== null) return JSON.parse(saved);
  } catch {
    // ignorieren, Systemeinstellung verwenden
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Theme auf die Seite anwenden (die CSS-Variablen hängen an .dark-mode). */
export function applyDarkMode(darkMode) {
  document.documentElement.classList.toggle("dark-mode", Boolean(darkMode));
}
