import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ARBEITSMODELLE,
  GRUENDE,
  unassignedInRange,
} from "../../utils/missionen";
import { todayIso } from "../../utils/verlauf";
import BewerbungsAuswahl from "./BewerbungsAuswahl";
import MissionDialog from "./MissionDialog";

function initialForm(mission) {
  return {
    name: mission?.name || "",
    start_datum: mission?.start_datum || todayIso(),
    end_datum: mission?.end_datum || "",
    gruende: mission?.gruende || [],
    intention: mission?.intention || "",
    ziel_position: mission?.ziel_position || "",
    ziel_gehalt: mission?.ziel_gehalt || "",
    ziel_region: mission?.ziel_region || "",
    arbeitsmodell: mission?.arbeitsmodell || "",
    ziel_gesamt: mission?.ziel_gesamt || "",
    ziel_pro_woche: mission?.ziel_pro_woche || "",
  };
}

/**
 * Mission anlegen (ohne `mission`) oder bearbeiten. `onSave` und `onDelete`
 * dürfen werfen – die Meldung erscheint dann im Dialog.
 */
function MissionModal({
  mission,
  missionen,
  bewerbungen,
  onSave,
  onDelete,
  onClose,
}) {
  const { t } = useTranslation();
  const [form, setForm] = useState(() => initialForm(mission));
  const [openEnd, setOpenEnd] = useState(
    Boolean(mission) && !mission.end_datum,
  );
  const [adopt, setAdopt] = useState(true);
  // Von Hand an- oder abgewählt: { [bewerbungId]: boolean }
  const [picked, setPicked] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const endDatum = openEnd ? null : form.end_datum || null;
  const adoptable = mission
    ? []
    : unassignedInRange(bewerbungen, form.start_datum, endDatum);

  const isMember = (b) => Boolean(mission) && b.mission_id === mission.id;
  const isSelected = (b) =>
    picked[b.id] ?? (isMember(b) || (adopt && adoptable.includes(b)));
  const adoptedCount = adoptable.filter(isSelected).length;

  // Gilt für alle aus dem Zeitraum und ersetzt dort die Auswahl von Hand
  const toggleAdopt = (checked) => {
    setAdopt(checked);
    setPicked((prev) => {
      const next = { ...prev };
      adoptable.forEach((b) => delete next[b.id]);
      return next;
    });
  };

  const set = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));
  const field = (name) => ({
    id: `mission-${name}`,
    value: form[name],
    onChange: (e) => set(name, e.target.value),
  });

  const toggleReason = (grund) =>
    set(
      "gruende",
      form.gruende.includes(grund)
        ? form.gruende.filter((g) => g !== grund)
        : [...form.gruende, grund],
    );

  const run = async (action) => {
    setError("");
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError(t("missionen.nameRequired"));
    if (endDatum && endDatum < form.start_datum) {
      return setError(t("missionen.endBeforeStart"));
    }
    run(() =>
      onSave({
        ...form,
        name: form.name.trim(),
        end_datum: endDatum,
        arbeitsmodell: form.arbeitsmodell || null,
        ziel_gesamt: Number(form.ziel_gesamt) || null,
        ziel_pro_woche: Number(form.ziel_pro_woche) || null,
        bewerbungen_hinzufuegen: bewerbungen
          .filter((b) => isSelected(b) && !isMember(b))
          .map((b) => b.id),
        bewerbungen_entfernen: bewerbungen
          .filter((b) => !isSelected(b) && isMember(b))
          .map((b) => b.id),
      }),
    );
  };

  const handleDelete = () => {
    if (!confirmDelete) return setConfirmDelete(true);
    run(onDelete);
  };

  return (
    <MissionDialog
      title={t(mission ? "missionen.editTitle" : "missionen.new")}
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="mission-name">{t("missionen.name")} *</label>
          <input
            {...field("name")}
            type="text"
            maxLength={80}
            placeholder={t("missionen.namePlaceholder")}
            required
            autoFocus
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="mission-start_datum">{t("missionen.from")} *</label>
            <input {...field("start_datum")} type="date" required />
          </div>
          <div className="form-group">
            <label htmlFor="mission-end_datum">{t("missionen.until")}</label>
            <input
              {...field("end_datum")}
              type="date"
              min={form.start_datum}
              disabled={openEnd}
            />
          </div>
        </div>
        <label className="mission-check">
          <input
            type="checkbox"
            checked={openEnd}
            onChange={(e) => setOpenEnd(e.target.checked)}
          />
          {t("missionen.openEndLabel")}
        </label>

        <fieldset className="mission-fieldset">
          <legend>{t("missionen.intention")}</legend>
          <div className="mission-reasons">
            {GRUENDE.map((grund) => (
              <button
                key={grund}
                type="button"
                className="mission-pill"
                aria-pressed={form.gruende.includes(grund)}
                onClick={() => toggleReason(grund)}
              >
                {t(`missionen.reasons.${grund}`)}
              </button>
            ))}
          </div>
          <div className="form-group">
            <label htmlFor="mission-intention">{t("missionen.ownWords")}</label>
            <textarea
              {...field("intention")}
              rows={3}
              maxLength={1000}
              placeholder={t("missionen.intentionPlaceholder")}
            />
          </div>
        </fieldset>

        <fieldset className="mission-fieldset">
          <legend>{t("missionen.goal")}</legend>
          <div className="form-group">
            <label htmlFor="mission-ziel_position">
              {t("missionen.position")}
            </label>
            <input
              {...field("ziel_position")}
              type="text"
              maxLength={120}
              placeholder={t("modal.positionPlaceholder")}
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="mission-ziel_gehalt">
                {t("missionen.salary")}
              </label>
              <input
                {...field("ziel_gehalt")}
                type="text"
                maxLength={60}
                placeholder={t("missionen.salaryPlaceholder")}
              />
            </div>
            <div className="form-group">
              <label htmlFor="mission-ziel_region">
                {t("missionen.region")}
              </label>
              <input
                {...field("ziel_region")}
                type="text"
                maxLength={120}
                placeholder={t("modal.locationPlaceholder")}
              />
            </div>
          </div>
          <div
            className="mission-segments"
            role="group"
            aria-label={t("missionen.workModel")}
          >
            {ARBEITSMODELLE.map((modell) => (
              <button
                key={modell}
                type="button"
                aria-pressed={form.arbeitsmodell === modell}
                onClick={() =>
                  set(
                    "arbeitsmodell",
                    form.arbeitsmodell === modell ? "" : modell,
                  )
                }
              >
                {t(`missionen.workModels.${modell}`)}
              </button>
            ))}
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="mission-ziel_gesamt">
                {t("missionen.goalTotal")}
              </label>
              <input
                {...field("ziel_gesamt")}
                type="number"
                min={1}
                max={9999}
                step={1}
              />
            </div>
            <div className="form-group">
              <label htmlFor="mission-ziel_pro_woche">
                {t("missionen.goalWeek")}
              </label>
              <input
                {...field("ziel_pro_woche")}
                type="number"
                min={1}
                max={9999}
                step={1}
              />
            </div>
          </div>
        </fieldset>

        {bewerbungen.length > 0 && (
          <fieldset className="mission-fieldset">
            <legend>{t("missionen.applications")}</legend>
            {adoptable.length > 0 && (
              <label className="mission-check">
                <input
                  type="checkbox"
                  checked={adoptedCount === adoptable.length}
                  ref={(el) => {
                    if (el) {
                      el.indeterminate =
                        adoptedCount > 0 && adoptedCount < adoptable.length;
                    }
                  }}
                  onChange={(e) => toggleAdopt(e.target.checked)}
                />
                {t("missionen.adopt", { count: adoptable.length })}
              </label>
            )}
            <BewerbungsAuswahl
              bewerbungen={bewerbungen}
              missionen={missionen}
              missionId={mission?.id}
              isSelected={isSelected}
              onToggle={(id, checked) =>
                setPicked((prev) => ({ ...prev, [id]: checked }))
              }
            />
          </fieldset>
        )}

        {confirmDelete && (
          <p className="mission-hint">{t("missionen.deleteHint")}</p>
        )}
        {error && (
          <p className="mission-error" role="alert">
            {error}
          </p>
        )}

        <div className="form-actions">
          {mission && (
            <button
              type="button"
              className="mission-delete"
              onClick={handleDelete}
              disabled={busy}
            >
              {t(
                confirmDelete ? "missionen.deleteConfirm" : "missionen.delete",
              )}
            </button>
          )}
          <button type="button" className="btn-cancel" onClick={onClose}>
            {t("modal.cancel")}
          </button>
          <button type="submit" className="btn-submit" disabled={busy}>
            {t(mission ? "modal.save" : "missionen.start")}
          </button>
        </div>
      </form>
    </MissionDialog>
  );
}

export default MissionModal;
