/**
 * Erzeugt viele realistische Bewerbungen samt Verlauf für einen Seed-Account,
 * damit sich die App wie nach einem halben Jahr Jobsuche testen lässt
 * (Performance, Filter, Sortierung, lange Listen, volle Verläufe).
 *
 * Deterministisch: gleicher Zufalls-Seed → bei jedem Reset dieselben Daten,
 * nur relativ zum heutigen Datum verschoben.
 */

/** Kleiner, deterministischer Zufallsgenerator (mulberry32). */
function createRandom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    chance: (p) => next() < p,
    pick: (list) => list[Math.floor(next() * list.length)],
  };
}

const COMPANIES = [
  { name: "SAP", city: "Walldorf", domain: "sap.com" },
  { name: "Siemens", city: "München", domain: "siemens.com" },
  { name: "Bosch", city: "Stuttgart", domain: "bosch.de" },
  { name: "Allianz", city: "München", domain: "allianz.de" },
  { name: "Deutsche Bahn", city: "Berlin", domain: "db.jobs" },
  { name: "Telekom", city: "Bonn", domain: "telekom.com" },
  { name: "Zalando", city: "Berlin", domain: "zalando.de" },
  { name: "Delivery Hero", city: "Berlin", domain: "deliveryhero.com" },
  { name: "HelloFresh", city: "Berlin", domain: "hellofresh.de" },
  { name: "N26", city: "Berlin", domain: "n26.com" },
  { name: "Trade Republic", city: "Berlin", domain: "traderepublic.com" },
  { name: "Personio", city: "München", domain: "personio.de" },
  { name: "Celonis", city: "München", domain: "celonis.com" },
  { name: "Check24", city: "München", domain: "check24.de" },
  { name: "FlixBus", city: "München", domain: "flix.com" },
  { name: "BMW Group", city: "München", domain: "bmwgroup.jobs" },
  { name: "Mercedes-Benz", city: "Stuttgart", domain: "mercedes-benz.com" },
  { name: "Porsche Digital", city: "Ludwigsburg", domain: "porsche.digital" },
  { name: "Audi", city: "Ingolstadt", domain: "audi.de" },
  { name: "adidas", city: "Herzogenaurach", domain: "adidas-group.com" },
  { name: "Otto Group", city: "Hamburg", domain: "otto.de" },
  { name: "XING / New Work", city: "Hamburg", domain: "new-work.se" },
  { name: "About You", city: "Hamburg", domain: "aboutyou.de" },
  { name: "Hapag-Lloyd", city: "Hamburg", domain: "hapag-lloyd.com" },
  { name: "IONOS", city: "Karlsruhe", domain: "ionos.de" },
  { name: "dm-drogerie markt", city: "Karlsruhe", domain: "dm.de" },
  { name: "Lufthansa Systems", city: "Frankfurt", domain: "lhsystems.com" },
  { name: "Commerzbank", city: "Frankfurt", domain: "commerzbank.de" },
  { name: "DATEV", city: "Nürnberg", domain: "datev.de" },
  { name: "TeamViewer", city: "Göppingen", domain: "teamviewer.com" },
  { name: "Software AG", city: "Darmstadt", domain: "softwareag.com" },
  { name: "Rewe Digital", city: "Köln", domain: "rewe-digital.com" },
  { name: "Trivago", city: "Düsseldorf", domain: "trivago.com" },
  { name: "Henkel", city: "Düsseldorf", domain: "henkel.de" },
  {
    name: "GitLab",
    city: "Remote",
    domain: "about.gitlab.com",
    currency: "USD",
  },
  { name: "Shopify", city: "Remote", domain: "shopify.com", currency: "USD" },
  { name: "Atlassian", city: "Amsterdam / Remote", domain: "atlassian.com" },
  { name: "Booking.com", city: "Amsterdam", domain: "booking.com" },
  { name: "Spotify", city: "Stockholm", domain: "spotify.com" },
  { name: "Google", city: "Zürich", domain: "google.com", currency: "CHF" },
  { name: "Swisscom", city: "Bern", domain: "swisscom.ch", currency: "CHF" },
  { name: "Migros IT", city: "Zürich", domain: "migros.ch", currency: "CHF" },
  { name: "Bitpanda", city: "Wien", domain: "bitpanda.com" },
  { name: "Dynatrace", city: "Linz", domain: "dynatrace.com" },
  { name: "mobile.de", city: "Berlin", domain: "mobile.de" },
  { name: "Ecosia", city: "Berlin", domain: "ecosia.org" },
  { name: "Doctolib", city: "Berlin", domain: "doctolib.de" },
  { name: "Scalable Capital", city: "München", domain: "scalable.capital" },
  { name: "1&1", city: "Montabaur", domain: "1und1.de" },
  { name: "Viessmann", city: "Allendorf", domain: "viessmann.de" },
];

const POSITIONS = [
  { title: "Frontend Developer", salary: [48, 65] },
  { title: "Junior Frontend Developer", salary: [42, 50] },
  { title: "React Developer", salary: [50, 68] },
  { title: "Full-Stack Developer", salary: [52, 72] },
  { title: "Junior Full-Stack Developer", salary: [44, 52] },
  { title: "Software Engineer", salary: [55, 75] },
  { title: "Backend Developer (Node.js)", salary: [52, 70] },
  { title: "Web Developer", salary: [45, 58] },
  { title: "JavaScript Developer", salary: [48, 62] },
  { title: "TypeScript Engineer", salary: [55, 72] },
  { title: "UI Engineer", salary: [50, 66] },
  { title: "UX/UI Designer", salary: [45, 60] },
  { title: "DevOps Engineer", salary: [58, 78] },
  { title: "Cloud Engineer", salary: [58, 80] },
  { title: "QA Engineer / Testautomatisierung", salary: [48, 62] },
  { title: "Mobile Developer (React Native)", salary: [52, 70] },
  { title: "Werkstudent Softwareentwicklung", salary: null },
  { title: "Trainee IT", salary: [40, 46] },
  { title: "IT-Consultant", salary: [50, 65] },
  { title: "Technical Product Owner", salary: [62, 82] },
];

const CONTACTS = [
  "Lisa Müller",
  "Jonas Schneider",
  "Sarah Fischer",
  "Lukas Weber",
  "Anna Meyer",
  "Felix Wagner",
  "Laura Becker",
  "David Hoffmann",
  "Julia Schulz",
  "Tim Koch",
  "Sophie Richter",
  "Leon Klein",
  "Marie Wolf",
  "Paul Neumann",
  "Hannah Schwarz",
  "Elias Zimmermann",
];

const INITIAL_NOTES = [
  "Stelle über LinkedIn gefunden.",
  "Anschreiben auf Barrierefreiheit-Projekt zugeschnitten.",
  "Tech-Stack: React, TypeScript, GraphQL – passt gut.",
  "Hybrid, 2 Tage Büro pro Woche.",
  "Kununu-Bewertungen ok, Team wirkt jung.",
  "Über Karriere-Messe kennengelernt.",
  "Gehaltsvorstellung im Formular angegeben.",
  "Portfolio-Link und GitHub mitgeschickt.",
  "Bewerbung über das Karriereportal, Lebenslauf neu hochgeladen.",
  "Remote möglich, Firmensitz egal.",
  "Viel Legacy-Code laut Stellenbeschreibung – mal schauen.",
  "Empfehlung von ehemaligem Kommilitonen.",
];

const PLANNING_NOTES = [
  "Anschreiben noch anpassen.",
  "Deadline Ende des Monats.",
  "Erst Portfolio-Projekt fertig machen.",
  "Referenz von Praktikum anfragen.",
];

const CUSTOM_STEPS = [
  {
    label: "Coding Challenge",
    text: "Take-Home-Aufgabe abgegeben (ca. 4 Std.).",
  },
  {
    label: "Fachgespräch",
    text: "Live-Coding mit zwei Entwicklern, lief solide.",
  },
  { label: "Probearbeiten", text: "Halber Tag im Team mitgearbeitet." },
  { label: "Assessment Center", text: "Gruppenübung und Präsentation." },
  { label: "Online-Test", text: "Logik- und Englischtest online absolviert." },
];

const STATUS_PLAN = [
  ["in_planung", 6],
  ["beworben", 16],
  ["keine_antwort", 18],
  ["abgelehnt", 30],
  ["stufe_weiter", 8],
  ["angenommen", 1],
  ["unklar", 6],
];

function formatSalary(rnd, range) {
  const low = rnd.int(range[0], range[1]);
  if (rnd.chance(0.4)) {
    const high = low + rnd.pick([5, 8, 10]);
    return `${low}.000 - ${high}.000`;
  }
  return `${low}.000`;
}

/**
 * Baut den Verlauf einer Bewerbung als Liste von Einträgen mit daysAgo.
 * Einträge sind zeitlich aufsteigend und liegen nie in der Zukunft.
 */
function buildHistory(rnd, status, applied, contact) {
  const events = [];
  // Hilfsfunktion: Tag zwischen zwei Zeitpunkten (in "Tagen her")
  const between = (from, to) => rnd.int(Math.min(from, to), Math.max(from, to));
  const add = (daysAgo, entry) =>
    events.push({ daysAgo: Math.max(0, daysAgo), ...entry });
  const statusChange = (daysAgo, von, nach) =>
    add(daysAgo, { typ: "status", status_von: von, status_nach: nach });
  const person = contact || "der Recruiterin";

  let current = "beworben";
  // Ein Teil der Bewerbungen wurde erst geplant und dann abgeschickt
  if (status !== "in_planung" && rnd.chance(0.3)) {
    statusChange(applied, "in_planung", "beworben");
  }
  if (status !== "in_planung" && rnd.chance(0.45)) {
    add(applied - rnd.int(0, 2), {
      typ: "mail",
      text: "Automatische Eingangsbestätigung erhalten.",
    });
  }

  const interviewRound = (start) => {
    let day = start;
    statusChange(day, current, "stufe_weiter");
    current = "stufe_weiter";
    add(day, {
      typ: "mail",
      text: `Einladung zum Kennenlerngespräch von ${person}.`,
    });
    day -= rnd.int(2, 6);
    add(day, {
      typ: "gespraech",
      text: rnd.pick([
        "Telefoninterview mit HR (30 min): Motivation, Gehalt, Startdatum.",
        "Video-Call mit Teamlead, Fragen zu React und Testing.",
        "Erstes Gespräch per Teams, sehr angenehm. Feedback in einer Woche.",
      ]),
    });
    if (rnd.chance(0.6)) {
      const step = rnd.pick(CUSTOM_STEPS);
      day -= rnd.int(3, 7);
      add(day, { typ: "custom", typ_label: step.label, text: step.text });
    }
    return day;
  };

  switch (status) {
    case "in_planung":
      break;
    case "beworben":
      if (applied > 10 && rnd.chance(0.3)) {
        add(applied - rnd.int(7, 10), {
          typ: "notiz",
          text: "Noch keine Rückmeldung, nächste Woche nachfassen.",
        });
      }
      break;
    case "keine_antwort": {
      if (rnd.chance(0.5)) {
        add(applied - rnd.int(12, 20), {
          typ: "mail",
          text: "Freundlich per Mail nachgefasst.",
        });
      }
      statusChange(applied - rnd.int(28, 35), "beworben", "keine_antwort");
      break;
    }
    case "abgelehnt": {
      let day = applied - rnd.int(4, 12);
      if (rnd.chance(0.35)) day = interviewRound(day);
      day = between(day - 4, Math.max(day - 25, 0));
      add(day, {
        typ: "mail",
        text: rnd.pick([
          "Standardabsage erhalten.",
          "Absage: Sie haben sich für eine:n Kandidat:in mit mehr Erfahrung entschieden.",
          "Absage nach dem Gespräch, aber gutes Feedback zum Portfolio.",
          "Stelle wurde intern besetzt.",
          "Absage, Bewerbung bleibt aber für 6 Monate im Talentpool.",
        ]),
      });
      statusChange(day, current, "abgelehnt");
      break;
    }
    case "stufe_weiter": {
      const day = interviewRound(applied - rnd.int(3, 8));
      if (rnd.chance(0.5)) {
        add(Math.max(day - rnd.int(1, 4), 0), {
          typ: "notiz",
          text: "Zweites Gespräch mit dem Team ist angefragt – Termin steht noch aus.",
        });
      }
      break;
    }
    case "angenommen": {
      let day = interviewRound(applied - rnd.int(3, 6));
      day -= rnd.int(4, 8);
      add(day, {
        typ: "gespraech",
        text: "Finale Runde vor Ort mit Abteilungsleitung.",
      });
      day -= rnd.int(2, 5);
      add(day, {
        typ: "custom",
        typ_label: "Vertragsangebot",
        text: "Angebot per Mail, Gehalt wie gewünscht. Zugesagt!",
      });
      statusChange(day, current, "angenommen");
      break;
    }
    case "unklar": {
      add(applied - rnd.int(10, 20), {
        typ: rnd.pick(["gespraech", "mail"]),
        text: rnd.pick([
          "Recruiter meinte, die Stelle wird evtl. neu ausgeschrieben.",
          "Einstellungsstopp angekündigt, Prozess pausiert.",
          "Ansprechpartnerin hat das Unternehmen verlassen.",
        ]),
      });
      statusChange(applied - rnd.int(21, 26), "beworben", "unklar");
      break;
    }
  }

  return events
    .filter((event) => event.daysAgo <= applied)
    .sort((a, b) => b.daysAgo - a.daysAgo);
}

/**
 * @param {(days: number) => string} daysFromNow  Datum relativ zu heute
 * @param {Array<{position: string, firma: string}>} existing  nicht doppelt anlegen
 */
function buildRealisticApplications(daysFromNow, existing = [], seed = 42) {
  const rnd = createRandom(seed);
  const taken = new Set(existing.map((b) => `${b.position}|${b.firma}`));
  const result = [];

  const appliedRange = {
    in_planung: [0, 8],
    beworben: [1, 25],
    keine_antwort: [36, 175],
    abgelehnt: [12, 178],
    stufe_weiter: [10, 35],
    angenommen: [55, 75],
    unklar: [28, 110],
  };

  for (const [status, count] of STATUS_PLAN) {
    for (let i = 0; i < count; i++) {
      let company;
      let position;
      do {
        company = rnd.pick(COMPANIES);
        position = rnd.pick(POSITIONS);
      } while (taken.has(`${position.title}|${company.name}`));
      taken.add(`${position.title}|${company.name}`);

      const applied = rnd.int(...appliedRange[status]);
      const contact = rnd.chance(0.45) ? rnd.pick(CONTACTS) : "";
      const remote =
        company.city !== "Remote" && rnd.chance(0.25)
          ? rnd.pick([" / Remote", " / Hybrid"])
          : "";
      const art = rnd.next();
      const notizen =
        status === "in_planung"
          ? rnd.pick(PLANNING_NOTES)
          : rnd.chance(0.45)
            ? rnd.pick(INITIAL_NOTES)
            : "";

      result.push({
        position: position.title,
        firma: company.name,
        status,
        datum: daysFromNow(-applied),
        standort: company.city + remote,
        ansprechpartner: contact,
        notizen,
        bewerbungsart:
          art < 0.75
            ? "Stellenausschreibung"
            : art < 0.9
              ? "Initiativbewerbung"
              : "Empfehlung",
        startdatum:
          status === "angenommen"
            ? daysFromNow(rnd.int(20, 45))
            : status === "stufe_weiter" && rnd.chance(0.5)
              ? daysFromNow(rnd.int(45, 120))
              : "",
        link: rnd.chance(0.5) ? `https://www.${company.domain}` : "",
        gehalt:
          position.salary && rnd.chance(0.55)
            ? formatSalary(rnd, position.salary)
            : "",
        waehrung: company.currency || "EUR",
        updates: buildHistory(rnd, status, applied, contact).map(
          ({ daysAgo, ...entry }) => ({
            ...entry,
            datum: daysFromNow(-daysAgo),
          }),
        ),
      });
    }
  }

  return result;
}

module.exports = { buildRealisticApplications };
