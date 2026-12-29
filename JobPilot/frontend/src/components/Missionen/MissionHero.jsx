import { useTranslation } from "react-i18next";
import {
  isAbgeschlossen,
  missionStats,
  missionTime,
} from "../../utils/missionen";
import { formatShortDate } from "../../utils/verlauf";
import Flugbahn from "./Flugbahn";
import "./Missionen.css";

function Goal({ label, value, goal }) {
  return (
    <div className="mission-goal">
      <div className="mission-goal-row">
        <span>{label}</span>
        <strong>{goal ? `${value} / ${goal}` : value}</strong>
      </div>
      {goal && (
        <div className="mission-bar" aria-hidden="true">
          <div style={{ width: `${Math.min(100, (value / goal) * 100)}%` }} />
        </div>
      )}
    </div>
  );
}

/** Kopfbereich der gewählten Mission mit Intention, Ziel und Fortschritt. */
function MissionHero({
  mission,
  bewerbungen,
  onEdit,
  onClose,
  onStatusChange,
}) {
  const { t, i18n } = useTranslation();
  const closed = isAbgeschlossen(mission);
  const stats = missionStats(bewerbungen);
  const time = missionTime(mission);
  const date = (iso) => formatShortDate(iso, i18n.language);
  const zusage = bewerbungen.find((b) => b.id === mission.zusage_bewerbung_id);

  const goals = [
    ["position", mission.ziel_position],
    ["salary", mission.ziel_gehalt],
    ["region", mission.ziel_region],
    [
      "workModel",
      mission.arbeitsmodell &&
        t(`missionen.workModels.${mission.arbeitsmodell}`),
    ],
  ].filter(([, value]) => value);
  const gruende = mission.gruende || [];
  const hasIntention = Boolean(mission.intention || gruende.length);

  return (
    <section className="mission-hero" aria-labelledby="mission-hero-name">
      <div className="mission-hero-head">
        <div className="mission-hero-title">
          <span className="mission-hero-status">
            {t(
              closed
                ? `missionen.results.${mission.ergebnis}`
                : `missionen.status.${mission.status}`,
            )}
          </span>
          <h2 id="mission-hero-name">{mission.name}</h2>
          <p>
            {date(mission.start_datum)} –{" "}
            {closed
              ? date(mission.abgeschlossen_am)
              : mission.end_datum
                ? date(mission.end_datum)
                : t("missionen.openEnd")}
          </p>
        </div>

        {!closed && (
          <div className="mission-hero-time">
            <p>
              {t(`missionen.time.${time.phase}`, {
                day: time.tag,
                total: time.gesamt,
                count: time.rest ?? time.tage ?? 0,
              })}
            </p>
            {time.prozent !== null && (
              <div className="mission-hero-bar" aria-hidden="true">
                <div style={{ width: `${time.prozent}%` }} />
              </div>
            )}
          </div>
        )}

        <div className="mission-hero-actions">
          <button type="button" onClick={onEdit}>
            {t("missionen.edit")}
          </button>
          {closed ? (
            <button type="button" onClick={() => onStatusChange("aktiv")}>
              {t("missionen.reopen")}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() =>
                  onStatusChange(
                    mission.status === "pausiert" ? "aktiv" : "pausiert",
                  )
                }
              >
                {t(
                  mission.status === "pausiert"
                    ? "missionen.resume"
                    : "missionen.pause",
                )}
              </button>
              <button type="button" className="primary" onClick={onClose}>
                {t("missionen.finish")}
              </button>
            </>
          )}
        </div>
      </div>

      <Flugbahn station={stats.station} />

      <div className="mission-hero-body">
        {hasIntention && (
          <div>
            <h3>{t("missionen.intention")}</h3>
            {mission.intention && (
              <p className="mission-intention">{mission.intention}</p>
            )}
            {gruende.length > 0 && (
              <ul className="mission-tags">
                {gruende.map((grund) => (
                  <li key={grund}>{t(`missionen.reasons.${grund}`)}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        {goals.length > 0 && (
          <div>
            <h3>{t("missionen.goal")}</h3>
            <dl className="mission-goals">
              {goals.map(([key, value]) => (
                <div key={key}>
                  <dt>{t(`missionen.${key}`)}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        {!hasIntention && goals.length === 0 && !closed && (
          <div>
            <h3>{t("missionen.goal")}</h3>
            <p className="mission-hint">{t("missionen.goalHint")}</p>
            <button type="button" className="mission-link" onClick={onEdit}>
              {t("missionen.goalHintAction")}
            </button>
          </div>
        )}
        <div>
          <h3>{t("missionen.progress")}</h3>
          <Goal
            label={t("missionen.sent")}
            value={stats.verschickt}
            goal={mission.ziel_gesamt}
          />
          {!closed && (
            <Goal
              label={t("missionen.thisWeek")}
              value={stats.dieseWoche}
              goal={mission.ziel_pro_woche}
            />
          )}
          <Goal
            label={t("missionen.responseRate")}
            value={
              stats.antwortquote === null ? "–" : `${stats.antwortquote} %`
            }
          />
        </div>
        {(zusage || (closed && mission.rueckblick)) && (
          <div>
            <h3>{t("missionen.result")}</h3>
            {zusage && (
              <p>
                <strong>{zusage.position}</strong> · {zusage.firma}
              </p>
            )}
            {mission.rueckblick && (
              <p className="mission-intention">{mission.rueckblick}</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default MissionHero;
