import { API_URL, DEMO_MODE, STATUS } from "../utils/constants";
import { OFFENE_STATUS } from "../utils/missionen";
import { notifyBewerbungenChanged } from "../utils/syncBus";
import { todayIso } from "../utils/verlauf";
import { authFetch } from "./auth";
import {
  addDemoVerlaufEntry,
  getHeaders,
  nextDemoId,
  readDemoData,
  writeDemoData,
} from "./api";

async function request(path, { method = "GET", body } = {}) {
  const response = await authFetch(`${API_URL}/missionen${path}`, {
    method,
    headers: getHeaders(),
    body: body && JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new Error(data?.error || "Server nicht erreichbar");
  }
  if (method !== "GET") notifyBewerbungenChanged();
  return data;
}

// ── Demo-Modus: gleiche Regeln wie backend/missionen.js, im localStorage ──
const DEMO_KEY = "jobpilot-demo-missionen";

function readDemo() {
  try {
    return JSON.parse(localStorage.getItem(DEMO_KEY)) || [];
  } catch {
    return [];
  }
}

function writeDemo(missionen) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(missionen));
}

function updateDemo(id, changes) {
  let updated;
  writeDemo(
    readDemo().map((mission) => {
      if (mission.id !== id) return mission;
      updated = { ...mission, ...changes };
      return updated;
    }),
  );
  return updated;
}

function setDemoStatus(bewerbung, status) {
  if (bewerbung.status === status) return bewerbung;
  addDemoVerlaufEntry(bewerbung.id, {
    typ: "status",
    status_von: bewerbung.status,
    status_nach: status,
  });
  return { ...bewerbung, status };
}

function assignDemo(missionId, add = [], remove = []) {
  writeDemoData(
    readDemoData().map((b) => {
      if (add.includes(b.id)) return { ...b, mission_id: missionId };
      if (remove.includes(b.id)) return { ...b, mission_id: null };
      return b;
    }),
  );
}

/** Alle Missionen, neuester Start zuerst. */
export async function getMissionen() {
  if (DEMO_MODE) {
    return readDemo().sort(
      (a, b) => b.start_datum.localeCompare(a.start_datum) || b.id - a.id,
    );
  }
  return request("");
}

/**
 * `fields` darf neben den Angaben zur Mission auch IDs in
 * bewerbungen_hinzufuegen und bewerbungen_entfernen enthalten.
 */
export async function createMission(fields) {
  if (DEMO_MODE) {
    const { bewerbungen_hinzufuegen, bewerbungen_entfernen, ...data } = fields;
    const mission = { ...data, id: nextDemoId(), status: "aktiv" };
    writeDemo([...readDemo(), mission]);
    assignDemo(mission.id, bewerbungen_hinzufuegen, bewerbungen_entfernen);
    return mission;
  }
  return request("", { method: "POST", body: fields });
}

export async function updateMission(id, fields) {
  if (DEMO_MODE) {
    const { bewerbungen_hinzufuegen, bewerbungen_entfernen, ...data } = fields;
    assignDemo(id, bewerbungen_hinzufuegen, bewerbungen_entfernen);
    return updateDemo(id, data);
  }
  return request(`/${id}`, { method: "PUT", body: fields });
}

/** Pausieren, fortsetzen oder wieder aufnehmen. */
export async function setMissionStatus(id, status) {
  if (DEMO_MODE) {
    return updateDemo(id, {
      status,
      ergebnis: null,
      zusage_bewerbung_id: null,
      abgeschlossen_am: null,
    });
  }
  return request(`/${id}/status`, { method: "PATCH", body: { status } });
}

/** `offene`: "lassen" | "keine_antwort" | "verschieben" (mit ziel_mission_id) */
export async function closeMission(id, abschluss) {
  if (DEMO_MODE) {
    const { ergebnis, zusage_bewerbung_id, rueckblick, offene } = abschluss;
    writeDemoData(
      readDemoData().map((b) => {
        if (b.mission_id !== id) return b;
        if (b.id === zusage_bewerbung_id) {
          return setDemoStatus(b, STATUS.ANGENOMMEN);
        }
        if (!OFFENE_STATUS.includes(b.status)) return b;
        if (offene === "verschieben") {
          return { ...b, mission_id: abschluss.ziel_mission_id };
        }
        if (offene === "keine_antwort" && b.status !== STATUS.IN_PLANUNG) {
          return setDemoStatus(b, STATUS.KEINE_ANTWORT);
        }
        return b;
      }),
    );
    return updateDemo(id, {
      status: "abgeschlossen",
      ergebnis,
      zusage_bewerbung_id,
      rueckblick,
      abgeschlossen_am: todayIso(),
    });
  }
  return request(`/${id}/abschluss`, { method: "POST", body: abschluss });
}

/** Die Bewerbungen bleiben erhalten, nur ohne Mission. */
export async function deleteMission(id) {
  if (DEMO_MODE) {
    writeDemo(readDemo().filter((mission) => mission.id !== id));
    writeDemoData(
      readDemoData().map((b) =>
        b.mission_id === id ? { ...b, mission_id: null } : b,
      ),
    );
    return { message: "Demo-Mission gelöscht" };
  }
  return request(`/${id}`, { method: "DELETE" });
}
