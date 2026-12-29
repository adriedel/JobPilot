import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "../App.css";
import "./MissionenPage.css";
import MissionModal from "../components/Missionen/MissionModal";
import { getAll } from "../services/api";
import { createMission, getMissionen } from "../services/missionen";
import { STATUS_ORDER } from "../utils/constants";
import {
  bewerbungenOf,
  buildTimeline,
  countByStatus,
  isAbgeschlossen,
  missionStats,
  storeSelectedMissionId,
} from "../utils/missionen";
import { formatShortDate } from "../utils/verlauf";

function Timeline({ missionen, onOpen }) {
  const { t, i18n } = useTranslation();
  const timeline = buildTimeline(missionen);
  if (!timeline) return null;

  return (
    <section className="missionen-panel" aria-label={t("missionen.timeline")}>
      <h2>{t("missionen.timeline")}</h2>
      <div className="missionen-timeline" style={{ "--rows": timeline.rows }}>
        {timeline.years.map(({ year, left }) => (
          <span
            key={year}
            className="missionen-timeline-year"
            style={{ left: `${left}%` }}
          >
            {year}
          </span>
        ))}
        {timeline.today !== null && (
          <span
            className="missionen-timeline-today"
            style={{ left: `${timeline.today}%` }}
          />
        )}
        {timeline.bars.map(({ mission, row, left, width }) => (
          <button
            key={mission.id}
            type="button"
            className={`missionen-timeline-bar missionen-timeline-bar--${mission.ergebnis || mission.status}`}
            style={{ left: `${left}%`, width: `${width}%`, "--row": row }}
            onClick={() => onOpen(mission.id)}
            title={mission.name}
          >
            {mission.name}
          </button>
        ))}
      </div>
      <div className="missionen-timeline-range">
        <span>{formatShortDate(timeline.first, i18n.language)}</span>
        <span>{formatShortDate(timeline.last, i18n.language)}</span>
      </div>
    </section>
  );
}

function MissionCard({ mission, bewerbungen, onOpen }) {
  const { t, i18n } = useTranslation();
  const counts = countByStatus(bewerbungen);
  const { antwortquote } = missionStats(bewerbungen);
  const closed = isAbgeschlossen(mission);
  const zusage = bewerbungen.find((b) => b.id === mission.zusage_bewerbung_id);
  const present = STATUS_ORDER.filter((status) => counts[status] > 0);
  const ende = closed ? mission.abgeschlossen_am : mission.end_datum;

  return (
    <li className="missionen-panel missionen-card">
      <div>
        <p className="missionen-card-meta">
          <span
            className={`missionen-badge missionen-badge--${closed ? mission.ergebnis : mission.status}`}
          >
            {t(
              closed
                ? `missionen.results.${mission.ergebnis}`
                : `missionen.status.${mission.status}`,
            )}
          </span>
          {formatShortDate(mission.start_datum, i18n.language)} –{" "}
          {ende ? formatShortDate(ende, i18n.language) : t("missionen.openEnd")}
        </p>
        <h3>
          <button type="button" onClick={() => onOpen(mission.id)}>
            {mission.name}
          </button>
        </h3>
        {mission.intention && <p>{mission.intention}</p>}
      </div>

      <div>
        <p className="missionen-card-numbers">
          <span>
            {t("missionen.applicationCount", { count: bewerbungen.length })}
          </span>
          {antwortquote !== null && (
            <span>
              {t("missionen.responseRate")}: {antwortquote} %
            </span>
          )}
        </p>
        {present.length > 0 && (
          <>
            <div className="missionen-stack" aria-hidden="true">
              {present.map((status) => (
                <span
                  key={status}
                  className={`missionen-fill--${status}`}
                  style={{ flexGrow: counts[status] }}
                />
              ))}
            </div>
            <ul className="missionen-legend">
              {present.map((status) => (
                <li key={status}>
                  <span
                    className={`missionen-dot missionen-fill--${status}`}
                    aria-hidden="true"
                  />
                  {t(`status.${status}`)} {counts[status]}
                </li>
              ))}
            </ul>
          </>
        )}
        {zusage && (
          <p className="missionen-offer">
            {t("missionen.offer")}: <strong>{zusage.position}</strong> ·{" "}
            {zusage.firma}
          </p>
        )}
        {closed && mission.rueckblick && <p>{mission.rueckblick}</p>}
      </div>
    </li>
  );
}

function MissionenPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    Promise.all([getMissionen(), getAll()])
      .then(([missionen, bewerbungen]) => setData({ missionen, bewerbungen }))
      .catch((err) => setError(err.message));
  }, []);

  const open = (id) => {
    storeSelectedMissionId(id);
    navigate("/dashboard");
  };

  return (
    <main className="missionen-page">
      <header className="missionen-header">
        <button
          type="button"
          className="btn-cancel"
          onClick={() => navigate("/dashboard")}
        >
          ← Dashboard
        </button>
        <div>
          <h1>{t("missionen.overviewLink")}</h1>
          <p>{t("missionen.subtitle")}</p>
        </div>
        {data && (
          <button
            type="button"
            className="btn-submit"
            onClick={() => setCreating(true)}
          >
            + {t("missionen.new")}
          </button>
        )}
      </header>

      {error && (
        <p className="mission-error" role="alert">
          {error}
        </p>
      )}
      {!data && !error && <p>{t("messages.loading")}</p>}
      {data?.missionen.length === 0 && (
        <div className="missionen-panel missionen-empty">
          <h2>{t("missionen.emptyTitle")}</h2>
          <p>{t("missionen.emptyText")}</p>
        </div>
      )}
      {data?.missionen.length > 0 && (
        <>
          <Timeline missionen={data.missionen} onOpen={open} />
          <ul className="missionen-list">
            {data.missionen.map((mission) => (
              <MissionCard
                key={mission.id}
                mission={mission}
                bewerbungen={bewerbungenOf(mission, data.bewerbungen)}
                onOpen={open}
              />
            ))}
          </ul>
        </>
      )}

      {creating && (
        <MissionModal
          missionen={data.missionen}
          bewerbungen={data.bewerbungen}
          onSave={async (fields) => open((await createMission(fields)).id)}
          onClose={() => setCreating(false)}
        />
      )}
    </main>
  );
}

export default MissionenPage;
