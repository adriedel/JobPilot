import React, {
  useState,
  useEffect,
  useCallback,
  useLayoutEffect,
  useRef,
} from "react";
import { useTranslation } from "react-i18next";
import "./App.css";
import Header from "./components/Header/header";
import StatCards from "./components/StatCards/StatCards";
import SearchBar from "./components/SearchBar/SearchBar";
import BewerbungsCard from "./components/BewerbungsCard/BewerbungsCard";
import BewerbungsModal from "./components/BewerbungsModal/BewerbungsModal";
import VerlaufPanel from "./components/VerlaufPanel/VerlaufPanel";
import MissionSwitcher from "./components/Missionen/MissionSwitcher";
import MissionHero from "./components/Missionen/MissionHero";
import MissionModal from "./components/Missionen/MissionModal";
import MissionAbschlussModal from "./components/Missionen/MissionAbschlussModal";
import { STATUS, STATUS_ORDER, DEMO_MODE } from "./utils/constants";
import { subscribeToBewerbungenChanges } from "./utils/syncBus";

import {
  getAll,
  create,
  update,
  deleteBewerbung,
  getStats,
} from "./services/api";
import {
  closeMission,
  createMission,
  deleteMission,
  getMissionen,
  setMissionStatus,
  updateMission,
} from "./services/missionen";
import {
  bewerbungenOf,
  countByStatus,
  isAbgeschlossen,
  readSelectedMissionId,
  storeSelectedMissionId,
} from "./utils/missionen";
import { getCurrentUser } from "./services/auth";

// Abstand der gewählten Karte zum oberen Rand – wie top des Verlauf-Panels
const CARD_TOP_GAP = 16;
// Etwas Luft unter der gewählten Karte, wenn sie ins Bild gescrollt wird
const CARD_BOTTOM_GAP = 24;
// Ab hier steht das Panel neben den Karten (siehe App.css)
const SIDE_PANEL_QUERY = "(min-width: 1000px)";

function App() {
  const { t, i18n } = useTranslation();
  const [bewerbungen, setBewerbungen] = useState([]);
  const [stats, setStats] = useState({
    beworben: 0,
    stufeWeiter: 0,
    angenommen: 0,
    abgelehnt: 0,
    keineAntwort: 0,
  });

  const [missionen, setMissionen] = useState([]);
  const [selectedMissionId, setSelectedMissionId] = useState(
    readSelectedMissionId,
  );
  // null | "neu" | "bearbeiten" | "abschliessen"
  const [missionDialog, setMissionDialog] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingBewerbung, setEditingBewerbung] = useState(null);
  const [verlaufBewerbungId, setVerlaufBewerbungId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("alle");
  const [sortBy, setSortBy] = useState("datum");
  const [sortDirection, setSortDirection] = useState("desc");
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("darkMode");
    if (saved !== null) {
      return JSON.parse(saved);
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const handleUserUpdate = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem("user", JSON.stringify(updatedUser));
  };

  // Der gespeicherte User kann veraltet sein (z. B. Avatar auf einem anderen
  // Gerät geändert) – einmal frisch vom Server holen. Im Demo-Modus gibt es
  // keinen Server; dort bleibt der lokale User unverändert.
  useEffect(() => {
    if (DEMO_MODE) return;
    getCurrentUser()
      .then((fresh) => {
        setUser(fresh);
        localStorage.setItem("user", JSON.stringify(fresh));
      })
      .catch(() => {});
  }, []);

  const [formData, setFormData] = useState({
    position: "",
    firma: "",
    status: STATUS.BEWORBEN,
    datum: new Date().toISOString().split("T")[0],
    standort: "",
    ansprechpartner: "",
    notizen: "",
    bewerbungsart: "Initiativbewerbung",
    startdatum: "",
    link: "",
    gehalt: "",
    waehrung: "EUR",
  });

  // Dark Mode Effekt
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark-mode");
    } else {
      document.documentElement.classList.remove("dark-mode");
    }
    localStorage.setItem("darkMode", JSON.stringify(darkMode));
  }, [darkMode]);

  const loadBewerbungen = useCallback(async () => {
    try {
      const data = await getAll();
      setBewerbungen(data);
    } catch (error) {
      console.error("Fehler beim Laden der Bewerbungen:", error);
    }
  }, []);

  const loadStats = useCallback(async () => {
    try {
      const data = await getStats();
      setStats(data);
    } catch (error) {
      console.error("Fehler beim Laden der Statistiken:", error);
    }
  }, []);

  const loadMissionen = useCallback(async () => {
    try {
      setMissionen(await getMissionen());
    } catch (error) {
      console.error("Fehler beim Laden der Missionen:", error);
    }
  }, []);

  useEffect(() => {
    getMissionen()
      .then(setMissionen)
      .catch((error) =>
        console.error("Fehler beim Laden der Missionen:", error),
      );
  }, []);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [bewerbungenData, statsData] = await Promise.all([
          getAll(),
          getStats(),
        ]);
        setBewerbungen(bewerbungenData);
        setStats(statsData);
      } catch (error) {
        console.error("Fehler beim initialen Laden:", error);
      }
    };
    fetchInitialData();
  }, []);

  // Automatisch synchronisieren, wenn eine Bewerbung in einem anderen Tab/Fenster
  // hinzugefügt oder geändert wurde (z.B. über das Bookmarklet-Popup) oder wenn
  // dieser Tab wieder in den Fokus rückt (z.B. nach dem Schließen des Popups).
  useEffect(() => {
    const refresh = () => {
      loadBewerbungen();
      loadStats();
      loadMissionen();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refresh();
      }
    };

    const unsubscribe = subscribeToBewerbungenChanges(refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      unsubscribe();
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [loadBewerbungen, loadStats, loadMissionen]);

  // Eine gelöschte Mission (oder die eines anderen Accounts) zählt als „Alle“
  const selectedMission =
    missionen.find((m) => m.id === selectedMissionId) || null;
  const sichtbareBewerbungen = selectedMission
    ? bewerbungenOf(selectedMission, bewerbungen)
    : bewerbungen;

  const selectMission = (id) => {
    closeVerlauf();
    setSelectedMissionId(id);
    storeSelectedMissionId(id);
  };

  const closeMissionDialog = useCallback(() => setMissionDialog(null), []);

  const reloadAfterMissionChange = () =>
    Promise.all([loadMissionen(), loadBewerbungen(), loadStats()]);

  const handleMissionCreate = async (fields) => {
    const { id } = await createMission(fields);
    await reloadAfterMissionChange();
    selectMission(id);
    closeMissionDialog();
  };

  const handleMissionUpdate = async (fields) => {
    await updateMission(selectedMission.id, fields);
    await reloadAfterMissionChange();
    closeMissionDialog();
  };

  const handleMissionDelete = async () => {
    await deleteMission(selectedMission.id);
    selectMission(null);
    closeMissionDialog();
    await reloadAfterMissionChange();
  };

  const handleMissionFinish = async (abschluss) => {
    await closeMission(selectedMission.id, abschluss);
    await reloadAfterMissionChange();
    closeMissionDialog();
  };

  const handleMissionStatus = async (status) => {
    try {
      await setMissionStatus(selectedMission.id, status);
      await loadMissionen();
    } catch (error) {
      console.error("Fehler beim Ändern der Mission:", error);
    }
  };

  const handleSubmit = async () => {
    // Das Auswahlfeld liefert Text, leer heißt „keine Mission“
    const data = {
      ...formData,
      mission_id: Number(formData.mission_id) || null,
    };
    try {
      if (editingBewerbung) {
        await update(editingBewerbung.id, data);
      } else {
        await create(data);
      }
      loadBewerbungen();
      loadStats();
      closeModal();
    } catch (error) {
      console.error("Fehler beim Speichern:", error);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteBewerbung(id);
      loadBewerbungen();
      loadStats();
    } catch (error) {
      console.error("Fehler beim Löschen:", error);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      const bewerbung = bewerbungen.find((b) => b.id === id);
      if (bewerbung) {
        await update(id, { ...bewerbung, status: newStatus });
        loadBewerbungen();
        loadStats();
      }
    } catch (error) {
      console.error("Fehler beim Aktualisieren des Status:", error);
    }
  };

  const openModal = (bewerbung = null) => {
    if (bewerbung) {
      setEditingBewerbung(bewerbung);
      setFormData({
        ...bewerbung,
        gehalt: bewerbung.gehalt || "",
        waehrung: bewerbung.waehrung || "EUR",
      });
    } else {
      setEditingBewerbung(null);
      setFormData({
        position: "",
        firma: "",
        status: STATUS.BEWORBEN,
        datum: new Date().toISOString().split("T")[0],
        standort: "",
        ansprechpartner: "",
        notizen: "",
        bewerbungsart: "Initiativbewerbung",
        startdatum: "",
        link: "",
        gehalt: "",
        waehrung: "EUR",
        mission_id:
          selectedMission && !isAbgeschlossen(selectedMission)
            ? selectedMission.id
            : null,
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingBewerbung(null);
  };

  // Verlauf-Panel: per ID merken, damit es nach dem Neuladen die aktuellen
  // Daten zeigt und sich schließt, falls die Bewerbung gelöscht wurde.
  //
  // Öffnen/Schließen ändert die Breite des Karten-Grids (Panel daneben), die
  // Karten springen dann in andere Spalten/Reihen. Damit die gewählte Karte
  // nicht aus dem Blick rutscht, merken wir uns ihre Position auf dem
  // Bildschirm und scrollen nach dem Umbruch so, dass sie dort bleibt.
  // Beim Öffnen/Wechseln wird sie danach ganz ins Bild geholt:
  // - Desktop (Panel daneben): nur so weit scrollen wie nötig, damit die
  //   Karte mit etwas Abstand unten komplett sichtbar ist.
  // - Kleinere Bildschirme (Panel liegt darüber): oben ausrichten, damit sie
  //   nicht vom Panel verdeckt wird. Ist die Seite dafür zu kurz, bekommt sie
  //   unten vorübergehend so viel Platz wie nötig.
  const verlaufIdRef = useRef(null);
  const scrollAnchorRef = useRef(null);
  const dashboardBodyRef = useRef(null);
  const extraSpaceRef = useRef(0);

  const setExtraSpace = (px) => {
    extraSpaceRef.current = px;
    if (dashboardBodyRef.current) {
      dashboardBodyRef.current.style.paddingBottom = px ? `${px}px` : "";
    }
  };

  const rememberCardPosition = (id, alignTop = false) => {
    const card = document.querySelector(`[data-bewerbung-id="${id}"]`);
    scrollAnchorRef.current = card
      ? { id, top: card.getBoundingClientRect().top, alignTop }
      : null;
  };

  const openVerlauf = useCallback((bewerbung) => {
    rememberCardPosition(bewerbung.id, true);
    verlaufIdRef.current = bewerbung.id;
    setVerlaufBewerbungId(bewerbung.id);
  }, []);
  const closeVerlauf = useCallback(() => {
    if (verlaufIdRef.current !== null) {
      rememberCardPosition(verlaufIdRef.current);
    }
    verlaufIdRef.current = null;
    setVerlaufBewerbungId(null);
  }, []);

  // Läuft nach dem Umbruch, aber vor dem Zeichnen → kein sichtbarer Sprung
  useLayoutEffect(() => {
    const anchor = scrollAnchorRef.current;
    scrollAnchorRef.current = null;
    // Panel auf anderem Weg zu (z. B. Bewerbung gelöscht) → Platz wieder weg
    if (verlaufBewerbungId === null) setExtraSpace(0);
    if (!anchor) return;
    const card = document.querySelector(`[data-bewerbung-id="${anchor.id}"]`);
    if (!card) return;
    const shift = card.getBoundingClientRect().top - anchor.top;
    if (shift) window.scrollBy(0, shift);
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches
      ? "auto"
      : "smooth";
    if (anchor.alignTop && window.matchMedia(SIDE_PANEL_QUERY).matches) {
      setExtraSpace(0);
      const { top, bottom } = card.getBoundingClientRect();
      let delta = Math.max(0, bottom - (window.innerHeight - CARD_BOTTOM_GAP));
      // Höhere Karten als der Bildschirm: lieber den Anfang zeigen
      if (top - delta < CARD_TOP_GAP) delta = top - CARD_TOP_GAP;
      if (delta) window.scrollBy({ top: delta, behavior });
      return;
    }
    if (anchor.alignTop) {
      const target =
        window.scrollY + card.getBoundingClientRect().top - CARD_TOP_GAP;
      const maxScrollWithoutExtra =
        document.documentElement.scrollHeight -
        extraSpaceRef.current -
        window.innerHeight;
      setExtraSpace(Math.max(0, Math.ceil(target - maxScrollWithoutExtra)));
      window.scrollTo({ top: target, behavior });
      return;
    }
    setExtraSpace(0);
    // Ist die Seite dafür zu kurz, zumindest ganz ins Bild holen
    const { top, bottom } = card.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) {
      card.scrollIntoView({ block: "nearest" });
    }
  }, [verlaufBewerbungId]);

  const verlaufBewerbung =
    bewerbungen.find((b) => b.id === verlaufBewerbungId) || null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const toggleDarkMode = () => {
    setDarkMode((prev) => !prev);
  };

  const toggleSortDirection = () => {
    setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
  };

  const handleExportPdf = async () => {
    try {
      const { exportBewerbungenToPdf } = await import("./utils/pdfExport");
      await exportBewerbungenToPdf(bewerbungen, {
        locale: i18n.language,
        t,
        userName: user?.name || user?.email || "",
      });
    } catch (error) {
      console.error("Fehler beim PDF-Export:", error);
    }
  };

  const getFilteredBewerbungen = () => {
    let filtered = sichtbareBewerbungen;

    if (filterStatus !== "alle") {
      filtered = filtered.filter((b) => b.status === filterStatus);
    }

    if (searchQuery) {
      filtered = filtered.filter(
        (b) =>
          b.position.toLowerCase().includes(searchQuery.toLowerCase()) ||
          b.firma.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (b.standort &&
            b.standort.toLowerCase().includes(searchQuery.toLowerCase())),
      );
    }

    const directionFactor = sortDirection === "asc" ? 1 : -1;
    const sorted = [...filtered].sort((a, b) => {
      let comparison = 0;

      if (sortBy === "datum") {
        comparison = new Date(a.datum) - new Date(b.datum);
      } else if (sortBy === "firma") {
        comparison = (a.firma || "").localeCompare(b.firma || "", "de", {
          sensitivity: "base",
        });
      } else if (sortBy === "status") {
        comparison =
          STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status);
      }

      return comparison * directionFactor;
    });

    return sorted;
  };

  return (
    <>
      <section className="app">
        <Header
          darkMode={darkMode}
          toggleDarkMode={toggleDarkMode}
          onNewBewerbung={() => openModal()}
          onExportPdf={handleExportPdf}
          user={user}
          onUserUpdate={handleUserUpdate}
        />
        <MissionSwitcher
          missionen={missionen}
          bewerbungen={bewerbungen}
          selectedId={selectedMission?.id ?? null}
          onSelect={selectMission}
          onCreate={() => setMissionDialog("neu")}
        />
        {selectedMission && (
          <MissionHero
            mission={selectedMission}
            bewerbungen={sichtbareBewerbungen}
            onEdit={() => setMissionDialog("bearbeiten")}
            onClose={() => setMissionDialog("abschliessen")}
            onStatusChange={handleMissionStatus}
          />
        )}
        <div className="stat-cards">
          <StatCards
            stats={
              selectedMission ? countByStatus(sichtbareBewerbungen) : stats
            }
          />
          <SearchBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filterStatus={filterStatus}
            onFilterChange={setFilterStatus}
            sortBy={sortBy}
            onSortByChange={setSortBy}
            sortDirection={sortDirection}
            onToggleSortDirection={toggleSortDirection}
          />
        </div>

        <div
          ref={dashboardBodyRef}
          className={`dashboard-body ${verlaufBewerbung ? "dashboard-body--with-panel" : ""}`}
        >
          <section className="bewerbungen-grid">
            {getFilteredBewerbungen().length === 0 ? (
              <div className="empty-state">
                <h3>Keine Bewerbungen gefunden</h3>
                <p>
                  {selectedMission && sichtbareBewerbungen.length === 0
                    ? t("missionen.noApplications")
                    : "Erstellen Sie Ihre erste Bewerbung, um loszulegen!"}
                </p>
              </div>
            ) : (
              getFilteredBewerbungen().map((bewerbung) => (
                <BewerbungsCard
                  key={bewerbung.id}
                  bewerbung={bewerbung}
                  onEdit={openModal}
                  onDelete={handleDelete}
                  onStatusChange={handleStatusChange}
                  onOpenVerlauf={openVerlauf}
                  onCloseVerlauf={closeVerlauf}
                  isVerlaufOpen={bewerbung.id === verlaufBewerbungId}
                />
              ))
            )}
          </section>

          {verlaufBewerbung && (
            <VerlaufPanel
              bewerbung={verlaufBewerbung}
              onClose={closeVerlauf}
              onChanged={loadBewerbungen}
              onStatusChange={handleStatusChange}
            />
          )}
        </div>

        <BewerbungsModal
          isOpen={showModal}
          onClose={closeModal}
          onSubmit={handleSubmit}
          formData={formData}
          onChange={handleInputChange}
          isEditing={!!editingBewerbung}
          missionen={missionen.filter(
            (m) => !isAbgeschlossen(m) || m.id === editingBewerbung?.mission_id,
          )}
        />

        {missionDialog === "neu" && (
          <MissionModal
            missionen={missionen}
            bewerbungen={bewerbungen}
            onSave={handleMissionCreate}
            onClose={closeMissionDialog}
          />
        )}
        {missionDialog === "bearbeiten" && selectedMission && (
          <MissionModal
            mission={selectedMission}
            missionen={missionen}
            bewerbungen={bewerbungen}
            onSave={handleMissionUpdate}
            onDelete={handleMissionDelete}
            onClose={closeMissionDialog}
          />
        )}
        {missionDialog === "abschliessen" && selectedMission && (
          <MissionAbschlussModal
            mission={selectedMission}
            bewerbungen={sichtbareBewerbungen}
            ziele={missionen.filter(
              (m) => m.id !== selectedMission.id && !isAbgeschlossen(m),
            )}
            onFinish={handleMissionFinish}
            onClose={closeMissionDialog}
          />
        )}
      </section>
    </>
  );
}

export default App;
