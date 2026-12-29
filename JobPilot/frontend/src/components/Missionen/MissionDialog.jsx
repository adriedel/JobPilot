import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import "../BewerbungsModal/BewerbungsModal.css";
import "./Missionen.css";

/**
 * Rahmen für die Missions-Dialoge. Ein Klick daneben schließt bewusst nicht –
 * sonst wären Intention oder Rückblick mit einem Fehlklick weg.
 */
function MissionDialog({ title, onClose, children }) {
  const { t } = useTranslation();

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return createPortal(
    <div className="modal-overlay">
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label={t("modal.close")}
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export default MissionDialog;
