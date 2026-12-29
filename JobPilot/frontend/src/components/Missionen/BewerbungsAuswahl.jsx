import { useState } from "react";
import { useTranslation } from "react-i18next";
import { formatShortDate } from "../../utils/verlauf";

/**
 * Aufklappbare Liste aller Bewerbungen zum An- und Abwählen.
 * `missionId` ist die gerade bearbeitete Mission (undefined beim Anlegen).
 */
function BewerbungsAuswahl({
  bewerbungen,
  missionen,
  missionId,
  isSelected,
  onToggle,
}) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const query = search.trim().toLowerCase();
  const visible = bewerbungen
    .filter((b) =>
      `${b.firma} ${b.position} ${b.standort || ""}`
        .toLowerCase()
        .includes(query),
    )
    .sort((a, b) => b.datum.localeCompare(a.datum));
  const missionName = (b) =>
    b.mission_id !== missionId &&
    missionen.find((m) => m.id === b.mission_id)?.name;

  return (
    <div className="mission-auswahl">
      <button
        type="button"
        className="mission-link"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        {t(open ? "missionen.pickerClose" : "missionen.pickerOpen")}
      </button>
      <span className="mission-hint" role="status">
        {t("missionen.pickerCount", {
          count: bewerbungen.filter(isSelected).length,
          total: bewerbungen.length,
        })}
      </span>

      {open && (
        <div className="mission-auswahl-box form-group">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            // Enter soll suchen, nicht das ganze Formular abschicken
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            placeholder={t("searchBar.placeholder")}
            aria-label={t("searchBar.placeholder")}
          />
          <ul>
            {visible.map((b) => (
              <li key={b.id}>
                <label className="mission-check">
                  <input
                    type="checkbox"
                    checked={isSelected(b)}
                    onChange={(e) => onToggle(b.id, e.target.checked)}
                  />
                  <span>
                    {b.firma} – {b.position}
                    <small>
                      {formatShortDate(b.datum, i18n.language)} ·{" "}
                      {t(`status.${b.status}`)}
                      {missionName(b) &&
                        ` · ${t("missionen.pickerCurrent", { name: missionName(b) })}`}
                    </small>
                  </span>
                </label>
              </li>
            ))}
            {visible.length === 0 && (
              <li className="mission-hint">{t("messages.noApplications")}</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export default BewerbungsAuswahl;
