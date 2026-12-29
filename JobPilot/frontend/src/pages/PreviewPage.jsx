import { useEffect, useState } from "react";
import i18n from "../i18n";
import DashboardPreview from "../components/AppPreview/DashboardPreview";
import { applyDarkMode, readDarkMode } from "../utils/theme";
import "./PreviewPage.css";

/**
 * Eigenständige Seite für die Dashboard-Vorschau der Landing Page (/preview).
 * Läuft in einem iframe mit eigener Breite, damit die Komponenten ihr
 * Desktop-Layout zeigen, auch wenn das Gerät schmaler ist.
 * Dark Mode und Sprache folgen der Landing Page über localStorage-Events.
 */
function PreviewPage() {
  const [darkMode, setDarkMode] = useState(readDarkMode);

  useEffect(() => {
    applyDarkMode(darkMode);
  }, [darkMode]);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === "darkMode") setDarkMode(readDarkMode());
      if (event.key === "language" && event.newValue) {
        i18n.changeLanguage(event.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return (
    <div className="preview-page" inert>
      <DashboardPreview darkMode={darkMode} />
    </div>
  );
}

export default PreviewPage;
