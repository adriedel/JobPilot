const express = require("express");
const pool = require("./database");
const authenticateToken = require("./authMiddleware");

/**
 * Missionen bündeln Bewerbungen zu einer Jobsuche mit Zeitraum, Intention
 * und Ziel. Alle Abfragen sind auf den eingeloggten User beschränkt.
 */
const router = express.Router();
router.use(authenticateToken);

const ARBEITSMODELLE = ["vor_ort", "hybrid", "remote"];
const GRUENDE = [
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
// Noch nicht entschieden → beim Abschließen fragt die App, was damit passiert
const OFFENE_STATUS = ["in_planung", "beworben", "stufe_weiter", "unklar"];

const SELECT_FIELDS = `id, name,
  to_char(start_datum, 'YYYY-MM-DD') AS start_datum,
  to_char(end_datum, 'YYYY-MM-DD') AS end_datum,
  gruende, intention, ziel_position, ziel_gehalt, ziel_region, arbeitsmodell,
  ziel_gesamt, ziel_pro_woche, status, ergebnis, zusage_bewerbung_id, rueckblick,
  to_char(abgeschlossen_am, 'YYYY-MM-DD') AS abgeschlossen_am, created_at`;

/** Fehler, dessen Meldung direkt an den Client geht. */
class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
}

function isIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  // Der Vergleich fängt Daten wie den 31. Februar ab
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function optionalText(value, label, maxLength) {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") {
    throw new RequestError(400, `${label} ist ungültig`);
  }
  const text = value.trim();
  if (text.length > maxLength) {
    throw new RequestError(
      400,
      `${label} darf höchstens ${maxLength} Zeichen lang sein`,
    );
  }
  return text || null;
}

function optionalGoal(value) {
  if (value === undefined || value === null || value === "") return null;
  const goal = Number(value);
  if (!Number.isInteger(goal) || goal < 1 || goal > 9999) {
    throw new RequestError(
      400,
      "Bewerbungsziele müssen ganze Zahlen zwischen 1 und 9999 sein",
    );
  }
  return goal;
}

/** Prüft die Eingaben und liefert die Werte in der Reihenfolge von FIELDS. */
const FIELDS = [
  "name",
  "start_datum",
  "end_datum",
  "gruende",
  "intention",
  "ziel_position",
  "ziel_gehalt",
  "ziel_region",
  "arbeitsmodell",
  "ziel_gesamt",
  "ziel_pro_woche",
];

function parseMission(body) {
  const input = body ?? {};
  const name = optionalText(input.name, "Der Name", 80);
  if (!name) throw new RequestError(400, "Bitte gib der Mission einen Namen");
  if (!isIsoDate(input.start_datum)) {
    throw new RequestError(400, "Bitte gib ein gültiges Startdatum ein");
  }
  const endDatum = input.end_datum || null;
  if (endDatum && !isIsoDate(endDatum)) {
    throw new RequestError(400, "Bitte gib ein gültiges Enddatum ein");
  }
  if (endDatum && endDatum < input.start_datum) {
    throw new RequestError(400, "Das Ende darf nicht vor dem Start liegen");
  }
  const gruende = input.gruende ?? [];
  if (!Array.isArray(gruende) || !gruende.every((g) => GRUENDE.includes(g))) {
    throw new RequestError(400, "Ungültiger Grund");
  }
  const arbeitsmodell = input.arbeitsmodell || null;
  if (arbeitsmodell && !ARBEITSMODELLE.includes(arbeitsmodell)) {
    throw new RequestError(400, "Ungültiges Arbeitsmodell");
  }

  return {
    name,
    start_datum: input.start_datum,
    end_datum: endDatum,
    gruende: [...new Set(gruende)],
    intention: optionalText(input.intention, "Die Intention", 1000),
    ziel_position: optionalText(input.ziel_position, "Die Wunschposition", 120),
    ziel_gehalt: optionalText(input.ziel_gehalt, "Das Gehaltsziel", 60),
    ziel_region: optionalText(input.ziel_region, "Die Region", 120),
    arbeitsmodell,
    ziel_gesamt: optionalGoal(input.ziel_gesamt),
    ziel_pro_woche: optionalGoal(input.ziel_pro_woche),
  };
}

/** Führt `work` in einer Transaktion aus. */
async function inTransaction(work) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

async function findOwnMission(client, id, userId) {
  const missionId = parseId(id);
  const result = missionId
    ? await client.query(
        `SELECT ${SELECT_FIELDS} FROM missionen
         WHERE id = $1 AND user_id = $2 FOR UPDATE`,
        [missionId, userId],
      )
    : { rows: [] };
  if (!result.rows[0]) throw new RequestError(404, "Mission nicht gefunden");
  return result.rows[0];
}

/**
 * mission_id einer Bewerbung prüfen: null = keine Mission, sonst muss sie dem
 * User gehören. Wirft einen RequestError, den der Aufrufer beantwortet.
 */
async function resolveMissionId(client, value, userId) {
  if (value === undefined || value === null || value === "") return null;
  const missionId = parseId(value);
  if (missionId) {
    // FOR KEY SHARE: Die Mission kann bis zum Speichern nicht gelöscht werden
    const result = await client.query(
      "SELECT id FROM missionen WHERE id = $1 AND user_id = $2 FOR KEY SHARE",
      [missionId, userId],
    );
    if (result.rows[0]) return missionId;
  }
  throw new RequestError(400, "Diese Mission gibt es nicht");
}

function parseIdList(value) {
  if (value === undefined || value === null) return [];
  const ids = Array.isArray(value) ? value.map(parseId) : [null];
  if (ids.includes(null)) {
    throw new RequestError(400, "Ungültige Auswahl der Bewerbungen");
  }
  return ids;
}

/**
 * Bewerbungen zuordnen bzw. herausnehmen. Fremde oder inzwischen gelöschte
 * IDs werden übergangen.
 */
async function assignBewerbungen(client, missionId, userId, body) {
  const add = parseIdList(body.bewerbungen_hinzufuegen);
  const remove = parseIdList(body.bewerbungen_entfernen);
  await client.query(
    `UPDATE bewerbungen SET mission_id = NULL
     WHERE id = ANY($1::int[]) AND user_id = $2 AND mission_id = $3`,
    [remove, userId, missionId],
  );
  await client.query(
    `UPDATE bewerbungen SET mission_id = $3
     WHERE id = ANY($1::int[]) AND user_id = $2`,
    [add, userId, missionId],
  );
  // Eine Zusage, die nicht mehr zu ihrer Mission gehört, dort austragen
  await client.query(
    `UPDATE missionen m SET zusage_bewerbung_id = NULL
     FROM bewerbungen b
     WHERE m.user_id = $1 AND b.id = m.zusage_bewerbung_id
       AND b.mission_id IS DISTINCT FROM m.id`,
    [userId],
  );
}

/** Status mehrerer Bewerbungen ändern und wie üblich im Verlauf festhalten. */
async function setStatusWithHistory(client, bewerbungIds, status) {
  if (bewerbungIds.length === 0) return;
  await client.query(
    `INSERT INTO bewerbung_updates (bewerbung_id, typ, status_von, status_nach)
     SELECT id, 'status', status, $2 FROM bewerbungen
     WHERE id = ANY($1::int[]) AND status <> $2`,
    [bewerbungIds, status],
  );
  await client.query(
    `UPDATE bewerbungen SET status = $2, updated_at = CURRENT_TIMESTAMP
     WHERE id = ANY($1::int[]) AND status <> $2`,
    [bewerbungIds, status],
  );
}

/** Fachliche Fehler direkt beantworten, alles andere an die zentrale Fehlerbehandlung. */
function handle(action) {
  return async (req, res, next) => {
    try {
      await action(req, res);
    } catch (err) {
      if (err instanceof RequestError) {
        return res.status(err.status).json({ error: err.message });
      }
      next(err);
    }
  };
}

router.get(
  "/",
  handle(async (req, res) => {
    const result = await pool.query(
      `SELECT ${SELECT_FIELDS} FROM missionen
       WHERE user_id = $1 ORDER BY start_datum DESC, id DESC`,
      [req.userId],
    );
    res.json(result.rows);
  }),
);

router.post(
  "/",
  handle(async (req, res) => {
    const mission = parseMission(req.body);
    const created = await inTransaction(async (client) => {
      const result = await client.query(
        `INSERT INTO missionen (user_id, ${FIELDS.join(", ")})
         VALUES ($1, ${FIELDS.map((_, i) => `$${i + 2}`).join(", ")})
         RETURNING ${SELECT_FIELDS}`,
        [req.userId, ...FIELDS.map((field) => mission[field])],
      );
      await assignBewerbungen(client, result.rows[0].id, req.userId, req.body);
      return result.rows[0];
    });
    res.status(201).json(created);
  }),
);

router.put(
  "/:id",
  handle(async (req, res) => {
    const mission = parseMission(req.body);
    const updated = await inTransaction(async (client) => {
      const existing = await findOwnMission(client, req.params.id, req.userId);
      await assignBewerbungen(client, existing.id, req.userId, req.body);
      const result = await client.query(
        `UPDATE missionen
         SET ${FIELDS.map((field, i) => `${field} = $${i + 2}`).join(", ")},
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 RETURNING ${SELECT_FIELDS}`,
        [existing.id, ...FIELDS.map((field) => mission[field])],
      );
      return result.rows[0];
    });
    res.json(updated);
  }),
);

// Pausieren, fortsetzen oder eine abgeschlossene Mission wieder aufnehmen
router.patch(
  "/:id/status",
  handle(async (req, res) => {
    const { status } = req.body ?? {};
    if (!["aktiv", "pausiert"].includes(status)) {
      throw new RequestError(400, "Ungültiger Status");
    }
    const updated = await inTransaction(async (client) => {
      const existing = await findOwnMission(client, req.params.id, req.userId);
      const result = await client.query(
        `UPDATE missionen
         SET status = $2, ergebnis = NULL, zusage_bewerbung_id = NULL,
             abgeschlossen_am = NULL, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 RETURNING ${SELECT_FIELDS}`,
        [existing.id, status],
      );
      return result.rows[0];
    });
    res.json(updated);
  }),
);

router.post(
  "/:id/abschluss",
  handle(async (req, res) => {
    const {
      ergebnis,
      zusage_bewerbung_id: zusage,
      offene = "lassen",
      ziel_mission_id: zielMission,
    } = req.body ?? {};
    const rueckblick = optionalText(
      req.body?.rueckblick,
      "Der Rückblick",
      2000,
    );
    if (!["erreicht", "abgebrochen"].includes(ergebnis)) {
      throw new RequestError(400, "Bitte wähle ein Ergebnis");
    }
    if (!["lassen", "keine_antwort", "verschieben"].includes(offene)) {
      throw new RequestError(400, "Ungültige Auswahl für offene Bewerbungen");
    }

    const updated = await inTransaction(async (client) => {
      const mission = await findOwnMission(client, req.params.id, req.userId);
      if (mission.status === "abgeschlossen") {
        throw new RequestError(409, "Diese Mission ist bereits abgeschlossen");
      }

      const bewerbungen = (
        await client.query(
          `SELECT id, status FROM bewerbungen
           WHERE mission_id = $1 AND user_id = $2 FOR UPDATE`,
          [mission.id, req.userId],
        )
      ).rows;

      let zusageId = null;
      if (ergebnis === "erreicht" && zusage) {
        zusageId = parseId(zusage);
        if (!bewerbungen.some((b) => b.id === zusageId)) {
          throw new RequestError(
            400,
            "Die Zusage muss aus dieser Mission stammen",
          );
        }
        await setStatusWithHistory(client, [zusageId], "angenommen");
      }

      const open = bewerbungen.filter(
        (b) => b.id !== zusageId && OFFENE_STATUS.includes(b.status),
      );
      if (offene === "keine_antwort") {
        // Geplante wurden nie verschickt – „Keine Antwort“ wäre falsch
        await setStatusWithHistory(
          client,
          open.filter((b) => b.status !== "in_planung").map((b) => b.id),
          "keine_antwort",
        );
      }
      if (offene === "verschieben") {
        const target = await findOwnMission(client, zielMission, req.userId);
        if (target.id === mission.id || target.status === "abgeschlossen") {
          throw new RequestError(
            400,
            "Bitte wähle eine andere laufende Mission",
          );
        }
        await client.query(
          `UPDATE bewerbungen SET mission_id = $2, updated_at = CURRENT_TIMESTAMP
           WHERE id = ANY($1::int[])`,
          [open.map((b) => b.id), target.id],
        );
      }

      const result = await client.query(
        `UPDATE missionen
         SET status = 'abgeschlossen', ergebnis = $2, zusage_bewerbung_id = $3,
             rueckblick = $4, abgeschlossen_am = CURRENT_DATE,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 RETURNING ${SELECT_FIELDS}`,
        [mission.id, ergebnis, zusageId, rueckblick],
      );
      return result.rows[0];
    });
    res.json(updated);
  }),
);

// Bewerbungen bleiben erhalten (mission_id wird per Fremdschlüssel NULL)
router.delete(
  "/:id",
  handle(async (req, res) => {
    await inTransaction(async (client) => {
      const mission = await findOwnMission(client, req.params.id, req.userId);
      await client.query("DELETE FROM missionen WHERE id = $1", [mission.id]);
    });
    res.json({ message: "Mission gelöscht" });
  }),
);

module.exports = { router, resolveMissionId, RequestError };
