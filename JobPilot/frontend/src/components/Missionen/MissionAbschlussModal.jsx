import { useState } from "react";
import { useTranslation } from "react-i18next";
import { STATUS } from "../../utils/constants";
import { OFFENE_STATUS } from "../../utils/missionen";
import MissionDialog from "./MissionDialog";
import MissionSelect from "./MissionSelect";

const ZUSAGE_STATUS = [
  STATUS.ANGENOMMEN,
  STATUS.STUFE_WEITER,
  STATUS.BEWORBEN,
  STATUS.UNKLAR,
];

/** `ziele`: andere laufende Missionen, in die offene Bewerbungen umziehen können. */
function MissionAbschlussModal({
  mission,
  bewerbungen,
  ziele,
  onFinish,
  onClose,
}) {
  const { t } = useTranslation();
  const candidates = bewerbungen
    .filter((b) => ZUSAGE_STATUS.includes(b.status))
    .sort(
      (a, b) =>
        ZUSAGE_STATUS.indexOf(a.status) - ZUSAGE_STATUS.indexOf(b.status),
    );
  const accepted = candidates.find((b) => b.status === STATUS.ANGENOMMEN);

  const [ergebnis, setErgebnis] = useState(
    accepted ? "erreicht" : "abgebrochen",
  );
  const [zusage, setZusage] = useState(accepted ? String(accepted.id) : "");
  const [offene, setOffene] = useState("lassen");
  const [ziel, setZiel] = useState(ziele[0] ? String(ziele[0].id) : "");
  const [rueckblick, setRueckblick] = useState(mission.rueckblick || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const zusageId = ergebnis === "erreicht" && zusage ? Number(zusage) : null;
  const openCount = bewerbungen.filter(
    (b) => b.id !== zusageId && OFFENE_STATUS.includes(b.status),
  ).length;
  const openOptions = [
    "lassen",
    "keine_antwort",
    ...(ziele.length > 0 ? ["verschieben"] : []),
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onFinish({
        ergebnis,
        zusage_bewerbung_id: zusageId,
        rueckblick,
        offene: openCount > 0 ? offene : "lassen",
        ziel_mission_id: Number(ziel) || null,
      });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const radio = (name, value, current, onChange, label) => (
    <label key={value} className="mission-check mission-check--box">
      <input
        type="radio"
        name={name}
        value={value}
        checked={current === value}
        onChange={() => onChange(value)}
      />
      {label}
    </label>
  );

  return (
    <MissionDialog title={t("missionen.finishTitle")} onClose={onClose}>
      <form className="modal-form" onSubmit={handleSubmit}>
        <fieldset className="mission-fieldset">
          <legend>
            {t("missionen.finishQuestion", { name: mission.name })}
          </legend>
          {["erreicht", "abgebrochen"].map((value) =>
            radio(
              "ergebnis",
              value,
              ergebnis,
              setErgebnis,
              t(`missionen.results.${value}`),
            ),
          )}
          {ergebnis === "erreicht" && candidates.length > 0 && (
            <div className="form-group">
              <label htmlFor="mission-zusage">{t("missionen.offer")}</label>
              <MissionSelect
                id="mission-zusage"
                value={zusage}
                onChange={(e) => setZusage(e.target.value)}
              >
                <option value="">{t("missionen.noOffer")}</option>
                {candidates.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.firma} – {b.position}
                  </option>
                ))}
              </MissionSelect>
              <p className="mission-hint">{t("missionen.offerHint")}</p>
            </div>
          )}
        </fieldset>

        {openCount > 0 && (
          <fieldset className="mission-fieldset">
            <legend>{t("missionen.openQuestion", { count: openCount })}</legend>
            {openOptions.map((value) =>
              radio(
                "offene",
                value,
                offene,
                setOffene,
                t(`missionen.openOptions.${value}`),
              ),
            )}
            {offene === "verschieben" && (
              <MissionSelect
                aria-label={t("missionen.targetMission")}
                value={ziel}
                onChange={(e) => setZiel(e.target.value)}
              >
                {ziele.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </MissionSelect>
            )}
          </fieldset>
        )}

        <div className="form-group">
          <label htmlFor="mission-rueckblick">{t("missionen.review")}</label>
          <textarea
            id="mission-rueckblick"
            rows={3}
            maxLength={2000}
            value={rueckblick}
            onChange={(e) => setRueckblick(e.target.value)}
            placeholder={t("missionen.reviewPlaceholder")}
          />
        </div>

        {error && (
          <p className="mission-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button type="button" className="btn-cancel" onClick={onClose}>
            {t("modal.cancel")}
          </button>
          <button type="submit" className="btn-submit" disabled={busy}>
            {t("missionen.finish")}
          </button>
        </div>
      </form>
    </MissionDialog>
  );
}

export default MissionAbschlussModal;
