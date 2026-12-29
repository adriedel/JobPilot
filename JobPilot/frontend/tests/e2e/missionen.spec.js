import { test, expect, cards, openNewApplicationModal } from "./fixtures";

/**
 * Missionen im Demo-Modus. Demo-Bewerbungen: SAP (15.03., beworben),
 * adidas (08.03., Stufe weiter), BMW Group (02.04., in Planung).
 */
test.describe("Missionen @demo", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dashboard");
    await expect(cards(page)).toHaveCount(3);
  });

  const switcher = (page) => page.getByRole("region", { name: "Missionen" });
  const hero = (page) => page.locator(".mission-hero");

  async function createMission(page, { name, start, adopt = true }) {
    await switcher(page).getByRole("button", { name: "Neue Mission" }).click();
    const dialog = page.getByRole("dialog", { name: "Neue Mission" });
    await dialog.getByLabel("Name").fill(name);
    await dialog.getByLabel("Von").fill(start);
    if (!adopt) await dialog.getByLabel(/ohne Mission/).uncheck();
    await dialog.getByRole("button", { name: "Mission starten" }).click();
    await expect(dialog).toBeHidden();
    await expect(hero(page).getByRole("heading", { level: 2 })).toHaveText(
      name,
    );
  }

  test("anlegen übernimmt passende Bewerbungen und filtert das Dashboard", async ({
    page,
  }) => {
    await switcher(page).getByRole("button", { name: "Neue Mission" }).click();
    const dialog = page.getByRole("dialog", { name: "Neue Mission" });
    await dialog.getByLabel("Name").fill("Product-Team");
    await dialog.getByLabel("Von").fill("2026-03-10");
    await dialog.getByLabel("Bis (geplant)").fill("2026-03-01");
    await dialog.getByRole("button", { name: "Gehalt" }).click();
    await dialog.getByLabel("Wunschposition").fill("Product Engineer");
    await dialog.getByLabel("Bewerbungen gesamt").fill("10");

    // adidas (08.03.) liegt vor dem Zeitraum
    await dialog.getByLabel("Offenes Ende").check();
    await expect(dialog.getByLabel("2 Bewerbungen ohne Mission")).toBeChecked();
    await dialog.getByRole("button", { name: "Mission starten" }).click();

    await expect(cards(page)).toHaveCount(2);
    await expect(page.locator(".stat-card.gesamt .stat-number")).toHaveText(
      "2",
    );
    await expect(hero(page)).toContainText("Product Engineer");
    await expect(hero(page)).toContainText("1 / 10");
    await expect(hero(page).locator("[aria-current=step]")).toHaveText(
      "Beworben",
    );

    // Auswahl bleibt nach dem Neuladen, „Alle“ zeigt wieder alles
    await page.reload();
    await expect(cards(page)).toHaveCount(2);
    await switcher(page).getByRole("button", { name: /^Alle/ }).click();
    await expect(cards(page)).toHaveCount(3);
    await expect(hero(page)).toHaveCount(0);
  });

  test("Ende vor dem Start wird abgelehnt", async ({ page }) => {
    await switcher(page).getByRole("button", { name: "Neue Mission" }).click();
    const dialog = page.getByRole("dialog", { name: "Neue Mission" });
    await dialog.getByLabel("Name").fill("Falsch");
    await dialog.getByLabel("Von").fill("2026-03-10");
    const end = dialog.getByLabel("Bis (geplant)");
    await end.fill("2026-03-01");
    await dialog.getByRole("button", { name: "Mission starten" }).click();
    expect(await end.evaluate((el) => el.validity.rangeUnderflow)).toBe(true);
    await expect(dialog).toBeVisible();
  });

  test("neue Bewerbung landet in der Mission, der Flieger rückt weiter", async ({
    page,
  }) => {
    await createMission(page, {
      name: "Leer",
      start: "2026-03-01",
      adopt: false,
    });
    await expect(cards(page)).toHaveCount(0);
    await expect(hero(page).locator("[aria-current=step]")).toHaveText("Start");

    await openNewApplicationModal(page);
    await expect(
      page.getByLabel("Mission", { exact: true }).locator("option:checked"),
    ).toHaveText("Leer");
    await page.getByPlaceholder("z.B. SAP").fill("Neu GmbH");
    await page.getByPlaceholder("z.B. Frontend Developer").fill("Entwickler");
    await page.locator(".modal .btn-submit").click();

    await expect(cards(page)).toHaveCount(1);
    await expect(hero(page).locator("[aria-current=step]")).toHaveText(
      "Beworben",
    );
  });

  test("abschließen setzt Zusage und offene Bewerbungen, danach wieder aufnehmen", async ({
    page,
  }) => {
    await createMission(page, { name: "Finale", start: "2026-03-01" });
    await hero(page).getByRole("button", { name: "Abschließen" }).click();
    const dialog = page.getByRole("dialog", { name: "Mission abschließen" });
    await dialog.getByLabel("Ziel erreicht").check();
    await dialog
      .getByLabel("Zusage")
      .selectOption({ label: "adidas – UX Designer" });
    await expect(dialog).toContainText("2 Bewerbungen sind noch offen");
    await dialog.getByLabel(/Keine Antwort/).check();
    await dialog.getByLabel("Rückblick").fill("Lief gut");
    await dialog.getByRole("button", { name: "Abschließen" }).click();

    await expect(dialog).toBeHidden();
    await expect(hero(page)).toContainText("Ziel erreicht");
    await expect(hero(page)).toContainText("Lief gut");
    const stat = (status) => page.locator(`.stat-card.${status} .stat-number`);
    await expect(stat("angenommen")).toHaveText("1");
    await expect(stat("keine_antwort")).toHaveText("1");
    await expect(stat("in_planung")).toHaveText("1");

    await page.getByRole("link", { name: "Alle Missionen" }).click();
    await expect(page).toHaveURL(/\/missionen$/);
    const card = page.locator(".missionen-card");
    await expect(card).toContainText("Ziel erreicht");
    await expect(card).toContainText("adidas");
    await card.getByRole("button", { name: "Finale" }).click();

    await hero(page).getByRole("button", { name: "Wieder aufnehmen" }).click();
    await expect(
      hero(page).getByRole("button", { name: "Pausieren" }),
    ).toBeVisible();
  });

  test("offene Bewerbungen in eine andere Mission verschieben", async ({
    page,
  }) => {
    await createMission(page, { name: "Ziel", start: "2026-04-10" });
    await createMission(page, { name: "Quelle", start: "2026-03-01" });
    await hero(page).getByRole("button", { name: "Abschließen" }).click();
    const dialog = page.getByRole("dialog", { name: "Mission abschließen" });
    await dialog.getByLabel("In eine andere Mission").check();
    await dialog.getByRole("button", { name: "Abschließen" }).click();
    await expect(cards(page)).toHaveCount(0);

    await switcher(page).getByRole("button", { name: /^Ziel/ }).click();
    await expect(cards(page)).toHaveCount(3);
  });

  test("einzelne Bewerbungen beim Anlegen und Bearbeiten auswählen", async ({
    page,
  }) => {
    await createMission(page, { name: "Erste", start: "2026-04-01" });
    await expect(cards(page)).toHaveCount(1);

    await switcher(page).getByRole("button", { name: "Neue Mission" }).click();
    let dialog = page.getByRole("dialog", { name: "Neue Mission" });
    await dialog.getByLabel("Name").fill("Zweite");
    await dialog.getByLabel("Von").fill("2026-03-01");
    await dialog.getByRole("button", { name: "Einzeln auswählen" }).click();

    // SAP und adidas sind vorausgewählt, BMW steckt in „Erste“
    await expect(dialog.getByRole("status")).toHaveText("2 von 3 ausgewählt");
    const bmw = dialog.getByLabel(/BMW Group/);
    await expect(bmw).not.toBeChecked();
    await expect(dialog.getByText("bisher in „Erste“")).toBeVisible();
    await bmw.check();
    await dialog.getByLabel(/^SAP/).uncheck();
    expect(
      await dialog
        .getByLabel(/ohne Mission/)
        .evaluate((el) => el.indeterminate),
    ).toBe(true);

    // Enter in der Suche schickt das Formular nicht ab
    const search = dialog.getByRole("searchbox");
    await search.fill("adidas");
    await search.press("Enter");
    await expect(dialog.locator(".mission-auswahl-box li")).toHaveCount(1);
    await dialog.getByRole("button", { name: "Mission starten" }).click();

    await expect(cards(page)).toHaveCount(2);
    await expect(cards(page).filter({ hasText: "BMW" })).toHaveCount(1);
    await expect(
      switcher(page).getByRole("button", { name: /^Erste/ }),
    ).toContainText("0 Bewerbungen");

    await hero(page).getByRole("button", { name: "Bearbeiten" }).click();
    dialog = page.getByRole("dialog", { name: "Mission bearbeiten" });
    await dialog.getByRole("button", { name: "Einzeln auswählen" }).click();
    await dialog.getByLabel(/BMW Group/).uncheck();
    await dialog.getByLabel(/^adidas/).uncheck();
    await dialog.getByLabel(/^SAP/).check();
    await dialog.getByRole("button", { name: "Speichern" }).click();
    await expect(cards(page)).toHaveCount(1);
    await expect(cards(page)).toContainText("SAP");
  });

  test("löschen behält die Bewerbungen", async ({ page }) => {
    await createMission(page, { name: "Weg damit", start: "2026-03-01" });
    await hero(page).getByRole("button", { name: "Bearbeiten" }).click();
    const dialog = page.getByRole("dialog", { name: "Mission bearbeiten" });
    await dialog.getByRole("button", { name: "Löschen" }).click();
    await expect(dialog).toContainText("Bewerbungen bleiben");
    await dialog.getByRole("button", { name: "Wirklich löschen" }).click();

    await expect(hero(page)).toHaveCount(0);
    await expect(cards(page)).toHaveCount(3);
    await expect(switcher(page)).not.toContainText("Weg damit");
  });
});
