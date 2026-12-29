import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { bewerbungenOf, isAbgeschlossen } from "../../utils/missionen";
import "./Missionen.css";

/** Auswahl oben im Dashboard: alle Bewerbungen oder eine Mission. */
function MissionSwitcher({
  missionen,
  bewerbungen,
  selectedId,
  onSelect,
  onCreate,
}) {
  const { t } = useTranslation();
  // Abgeschlossene stehen unter „Alle Missionen“ – außer man schaut sie gerade an
  const visible = missionen.filter(
    (m) => !isAbgeschlossen(m) || m.id === selectedId,
  );

  const option = (id, name, count, status) => (
    <button
      key={id ?? "alle"}
      type="button"
      className="mission-chip"
      aria-pressed={selectedId === id}
      onClick={() => onSelect(id)}
    >
      <span className="mission-chip-name">{name}</span>
      <span className="mission-chip-meta">
        {status &&
          status !== "aktiv" &&
          `${t(`missionen.status.${status}`)} · `}
        {t("missionen.applicationCount", { count })}
      </span>
    </button>
  );

  return (
    <section className="mission-switcher" aria-label={t("missionen.title")}>
      <div className="mission-switcher-list">
        {option(null, t("missionen.all"), bewerbungen.length)}
        {visible.map((m) =>
          option(m.id, m.name, bewerbungenOf(m, bewerbungen).length, m.status),
        )}
        <button
          type="button"
          className="mission-chip mission-chip--new"
          onClick={onCreate}
        >
          + {t("missionen.new")}
        </button>
      </div>
      {missionen.length > 0 && (
        <Link className="mission-switcher-link" to="/missionen">
          {t("missionen.overviewLink")}
        </Link>
      )}
    </section>
  );
}

export default MissionSwitcher;
