// Berechnungen und feste Werte rund um Missionen (Dashboard + /missionen)
import { STATUS, STATUS_ORDER } from "./constants";
import { todayIso } from "./verlauf";

export const GRUENDE = [
  "berufseinstieg",
  "gehalt",
  "weiterentwicklung",
  "mehr_verantwortung",
  "work_life_balance",
  "umzug",
  "branchenwechsel",
  "unzufrieden",
  "nebenjob",
];

export const ARBEITSMODELLE = ["vor_ort", "hybrid", "remote"];

/** Noch nicht entschieden – gleiche Liste wie im Backend (missionen.js). */
export const OFFENE_STATUS = [
  STATUS.IN_PLANUNG,
  STATUS.BEWORBEN,
  STATUS.STUFE_WEITER,
  STATUS.UNKLAR,
];

const BEANTWORTET = [STATUS.STUFE_WEITER, STATUS.ANGENOMMEN, STATUS.ABGELEHNT];

/** Stationen der Flugbahn, von links nach rechts. */
export const FLUG_STATIONEN = [
  "start",
  STATUS.BEWORBEN,
  STATUS.STUFE_WEITER,
  STATUS.ANGENOMMEN,
];

const SELECTED_KEY = "jobpilot-mission";

/** Zuletzt im Dashboard gewählte Mission (null = alle Bewerbungen). */
export function readSelectedMissionId() {
  return Number(localStorage.getItem(SELECTED_KEY)) || null;
}

export function storeSelectedMissionId(id) {
  if (id) localStorage.setItem(SELECTED_KEY, String(id));
  else localStorage.removeItem(SELECTED_KEY);
}

export function isAbgeschlossen(mission) {
  return mission.status === "abgeschlossen";
}

export function bewerbungenOf(mission, bewerbungen) {
  return bewerbungen.filter((b) => b.mission_id === mission.id);
}

export function countByStatus(bewerbungen) {
  const counts = Object.fromEntries(STATUS_ORDER.map((status) => [status, 0]));
  bewerbungen.forEach((b) => {
    counts[b.status] = (counts[b.status] || 0) + 1;
  });
  return { ...counts, gesamt: bewerbungen.length };
}

function dayNumber(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / 86_400_000;
}

export function daysBetween(fromIso, toIso) {
  return dayNumber(toIso) - dayNumber(fromIso);
}

function mondayOf(iso) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

/** Kennzahlen einer Mission; geplante Bewerbungen zählen nicht als verschickt. */
export function missionStats(bewerbungen, today = todayIso()) {
  const verschickt = bewerbungen.filter((b) => b.status !== STATUS.IN_PLANUNG);
  const beantwortet = verschickt.filter((b) => BEANTWORTET.includes(b.status));
  const monday = mondayOf(today);
  const has = (status) => bewerbungen.some((b) => b.status === status);

  let station = 0;
  if (verschickt.length > 0) station = 1;
  if (has(STATUS.STUFE_WEITER)) station = 2;
  if (has(STATUS.ANGENOMMEN)) station = 3;

  return {
    verschickt: verschickt.length,
    dieseWoche: verschickt.filter((b) => b.datum >= monday && b.datum <= today)
      .length,
    antwortquote:
      verschickt.length > 0
        ? Math.round((beantwortet.length / verschickt.length) * 100)
        : null,
    station,
  };
}

/** Wo steht die Mission im Zeitraum? `prozent` ist null bei offenem Ende. */
export function missionTime(mission, today = todayIso()) {
  const { start_datum: start, end_datum: ende } = mission;
  const gesamt = ende ? daysBetween(start, ende) + 1 : null;
  if (today < start) {
    return { phase: "geplant", tage: daysBetween(today, start), prozent: 0 };
  }
  const tag = daysBetween(start, today) + 1;
  if (!ende) return { phase: "offen", tag, prozent: null };
  if (today > ende) {
    return { phase: "vorbei", tage: daysBetween(ende, today), prozent: 100 };
  }
  return {
    phase: "laeuft",
    tag,
    gesamt,
    rest: daysBetween(today, ende),
    prozent: Math.round((tag / gesamt) * 100),
  };
}

/** Bewerbungen ohne Mission, die in den Zeitraum fallen. */
export function unassignedInRange(bewerbungen, start, ende) {
  if (!start) return [];
  return bewerbungen.filter(
    (b) => !b.mission_id && b.datum >= start && (!ende || b.datum <= ende),
  );
}

/** Letzter Tag, den die Zeitleiste für eine Mission zeigt. */
function timelineEnd(mission, today) {
  const ende = mission.abgeschlossen_am || mission.end_datum || today;
  return ende < mission.start_datum ? mission.start_datum : ende;
}

/**
 * Missionen auf Zeilen verteilen, sodass sich gleichzeitige nicht überdecken.
 * Positionen in Prozent der Gesamtspanne.
 */
export function buildTimeline(missionen, today = todayIso()) {
  if (missionen.length === 0) return null;
  const items = missionen
    .map((mission) => ({
      mission,
      start: mission.start_datum,
      ende: timelineEnd(mission, today),
    }))
    .sort((a, b) => a.start.localeCompare(b.start));

  const first = items[0].start;
  const last = items.reduce((max, i) => (i.ende > max ? i.ende : max), today);
  const span = Math.max(1, daysBetween(first, last) + 1);
  const position = (iso) => (daysBetween(first, iso) / span) * 100;

  const rowEnds = [];
  const bars = items.map((item) => {
    let row = rowEnds.findIndex((end) => end < item.start);
    if (row === -1) row = rowEnds.length;
    rowEnds[row] = item.ende;
    return {
      mission: item.mission,
      row,
      left: position(item.start),
      width: ((daysBetween(item.start, item.ende) + 1) / span) * 100,
    };
  });

  const years = [];
  for (
    let y = Number(first.slice(0, 4)) + 1;
    y <= Number(last.slice(0, 4));
    y++
  ) {
    years.push({ year: y, left: position(`${y}-01-01`) });
  }
  return {
    bars,
    rows: rowEnds.length,
    years,
    first,
    last,
    today: today >= first ? position(today) : null,
  };
}
