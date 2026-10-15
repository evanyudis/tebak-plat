import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { makeRounds } from "../../src/components/tebak-plat/game";

test("mobile daily game, keyboard shortcuts, persisted best, share output and dark theme", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/tebak-plat?d=2026-10-13");
  await page.locator(".tp-app[data-ready=true]").waitFor();
  const rounds = makeRounds("daerah", "2026-10-13");
  await expect(page.getByRole("img", { name: /Plat:/ })).toHaveAttribute(
    "aria-label",
    `Plat: ${rounds[0].plate}. Model putih Indonesia, tulisan hitam, masa berlaku 10 · 29.`,
  );
  for (let i = 0; i < 10; i++) {
    const optionIndex = rounds[i].options.findIndex(
      (o) => o.id === rounds[i].answer,
    );
    await page.keyboard.press(String(optionIndex + 1));
    await expect(
      page.getByRole("button", {
        name: i === 9 ? "Lihat hasil" : "Lanjut",
      }),
    ).toBeEnabled();
    await expect(
      page.getByRole("button", {
        name: i === 9 ? "Lihat hasil" : "Lanjut",
        exact: true,
      }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
  }
  await expect(
    page.getByRole("heading", { name: /^10 dari 10 benar\./ }),
  ).toBeFocused();
  await expect(page.getByLabel("Hasil permainan")).toContainText("10/10");
  await expect(page.locator(".tp-summary-dot[data-correct]")).toHaveCount(10);
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.evaluate(() =>
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: undefined,
    }),
  );
  await page.getByRole("button", { name: "Bagikan", exact: true }).click();
  await expect(page.getByRole("button", { name: "Tersalin", exact: true })).toBeVisible();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain("10/10 🔥10");
  expect(clipboard).toContain("r=1111111111");
  expect(clipboard).toContain("🟩🟩🟩🟩🟩\n🟩🟩🟩🟩🟩");
  await page.getByRole("button", { name: "Ganti tema" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const audit = await new AxeBuilder({ page }).include(".tp-app").analyze();
  expect(audit.violations).toEqual([]);
  await page.reload();
  await page.locator(".tp-app[data-ready=true]").waitFor();
  for (let i = 0; i < 10; i++) {
    const optionIndex = rounds[i].options.findIndex(
      (o) => o.id === rounds[i].answer,
    );
    await page.keyboard.press(String(optionIndex + 1));
    await expect(
      page.getByRole("button", {
        name: i === 9 ? "Lihat hasil" : "Lanjut",
        exact: true,
      }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
  }
  await expect(page.locator(".tp-best dt")).toHaveText("Rekor streak");
  await expect(page.locator(".tp-best dd")).toHaveText("10");
  expect(errors).toEqual([]);
});

test("normalizes lookup, rejects garbage, and honours URL state", async ({
  page,
}) => {
  await page.goto("/tebak-plat?cek=l1234ab");
  await expect(page.locator(".tp-lookup-result")).toContainText("Surabaya");
  await expect(
    page.locator(".tp-lookup-result").getByText("Surabaya", { exact: true }),
  ).toHaveCount(1);
  await expect(page.locator(".tp-lookup-result")).toContainText(
    "Detail huruf belakang belum ada datanya.",
  );
  await page.getByLabel("Nomor plat").fill("B 1 RI");
  await page.getByRole("button", { name: "Cek", exact: true }).click();
  await expect(page.locator(".tp-lookup-result")).toContainText("Jakarta");
  await expect(page).toHaveURL(/cek=B1RI/);
  await page.getByLabel("Nomor plat").fill("garbage!");
  await page.getByRole("button", { name: "Cek", exact: true }).click();
  await expect(page.getByLabel("Nomor plat")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(page.locator(".tp-lookup-result")).toContainText(
    "formatnya belum pas",
  );
  const audit = await new AxeBuilder({ page }).include(".tp-app").analyze();
  expect(audit.violations).toEqual([]);
});

test("country mode, reduced motion, no overflow and source reveal", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tebak-plat?mode=negara&d=2026-10-13");
  const rounds = makeRounds("negara", "2026-10-13");
  await expect(page.getByRole("img", { name: /Plat:/ })).toBeVisible();
  for (let i = 0; i < 10; i++) {
    const answer = rounds[i].options.find((o) => o.id === rounds[i].answer)!;
    await page
      .locator(".tp-options")
      .getByRole("button", { name: answer.name, exact: false })
      .click();
    const card = page.locator(".tp-answer-card");
    await expect(card.getByText(answer.name, { exact: true })).toBeVisible();
    await expect(
      page.locator(".tp-stage").getByRole("img", { name: /Plat:/ }).last(),
    ).toBeVisible();
    const fit = await page.locator(".tp-answer").evaluate((node) => {
      const clip = node.firstElementChild!;
      const box = clip.getBoundingClientRect();
      const link = clip.querySelector("a")!.getBoundingClientRect();
      return {
        clipped: clip.scrollHeight > clip.clientHeight + 1,
        inside: [...clip.querySelectorAll("*")].every((child) => {
          const r = child.getBoundingClientRect();
          return r.left >= box.left - 1 && r.right <= box.right + 1;
        }),
        link: link.height,
      };
    });
    expect(fit).toEqual({ clipped: false, inside: true, link: 44 });
    await expect(card.getByRole("link", { name: "Lihat sumber" })).toHaveAttribute(
      "href",
      answer.source.url,
    );
    await page
      .getByRole("button", {
        name: i === 9 ? "Lihat hasil" : "Lanjut",
      })
      .click();
  }
  await expect(page.locator(".tp-summary")).toContainText("10/10");
  expect(
    await page
      .locator(".tp-summary")
      .evaluate((node) => getComputedStyle(node).animationName),
  ).toBe("tp-summary-fade");
  expect(
    await page
      .locator(".tp-summary-dot")
      .first()
      .evaluate((node) => getComputedStyle(node).animationName),
  ).toBe("none");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("craft components render, interact and copy standalone code", async ({
  page,
}) => {
  await page.goto("/craft");
  await expect(
    page.getByRole("heading", { name: "A little bit of craft." }),
  ).toBeVisible();
  await expect(page.locator("article")).toHaveCount(6);
  await page.getByRole("button", { name: "Flip plate" }).click();
  await expect(
    page.locator("article").nth(1).getByText("Surabaya", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add to streak" }).click();
  await expect(page.getByLabel("Streak 1", { exact: true })).toBeVisible();
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page
    .getByRole("button", { name: "Copy code", exact: true })
    .first()
    .click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "export function PlateDeal",
  );
  const audit = await new AxeBuilder({ page }).include(".tp-app").analyze();
  expect(audit.violations).toEqual([]);
});

test("share metadata and PNG agree with encoded results", async ({
  request,
}) => {
  const page = await request.get(
    "/tebak-plat?mode=negara&d=2026-10-13&r=1101110111",
  );
  expect(page.ok()).toBe(true);
  expect(await page.text()).toContain("Tebak Plat — 8/10. Bisa ngalahin aku?");
  const image = await request.get(
    "/tebak-plat/og?mode=negara&d=2026-10-13&r=1101110111",
  );
  expect(image.ok()).toBe(true);
  expect(image.headers()["content-type"]).toContain("image/png");
});

test("wrong answers reset streak and rapid repeated selection scores once", async ({
  page,
}) => {
  await page.goto("/tebak-plat?d=2026-10-13");
  const rounds = makeRounds("daerah", "2026-10-13");
  await page.locator(".tp-options button").first().waitFor();
  for (let i = 0; i < 3; i++) {
    const id =
      i === 2
        ? rounds[i].options.find((o) => o.id !== rounds[i].answer)!.id
        : rounds[i].answer;
    const name = rounds[i].options.find((o) => o.id === id)!.name;
    await page
      .locator(".tp-options")
      .getByRole("button", { name, exact: false })
      .dblclick();
    await expect(page.locator(".tp-score")).toContainText(
      `${Math.min(i + 1, 2)} benar`,
    );
    if (i === 2) {
      await expect(page.locator(".tp-feedback")).toContainText(
        "Meleset. Yang benar",
      );
      await expect(page.getByLabel("Streak 0", { exact: true })).toBeVisible();
      await expect(page.locator(".tp-answer-text")).toContainText("Jawaban benar");
      await expect.poll(async () => {
        const colors = await page
          .locator('[data-status="correct"], [data-status="wrong"]')
          .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).backgroundColor));
        return colors.length === 2 && colors[0] !== colors[1];
      }).toBe(true);
      await expect(page.locator('[data-status="quiet"]').first()).toHaveCSS("opacity", "0.5");
    }
    await page.getByRole("button", { name: "Lanjut" }).click();
  }
  const audit = await new AxeBuilder({ page }).include(".tp-app").analyze();
  expect(audit.violations).toEqual([]);
});

test("production game reloads offline and keeps lookup browser-local", async ({
  page,
  context,
}) => {
  test.skip(
    !process.env.TEBAK_OFFLINE_TEST,
    "Requires the production build service worker.",
  );
  await page.goto("/tebak-plat?d=2026-10-13");
  await page.locator(".tp-options button").first().waitFor();
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const registration = await navigator.serviceWorker.ready;
          const cache = await caches.open("tebak-plat-v1");
          const urls = performance
            .getEntriesByType("resource")
            .map((entry) => entry.name)
            .filter(
              (url) =>
                new URL(url).origin === location.origin &&
                new URL(url).pathname.startsWith("/_next/static/"),
            );
          if (!registration.active) return -1;
          const cached = await Promise.all(urls.map((url) => cache.match(url)));
          return cached.filter((response) => !response).length;
        }),
      { timeout: 20000 },
    )
    .toBe(0);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".tp-options button")).toHaveCount(4);
  await page.getByRole("button", { name: "Dunia", exact: true }).click();
  await expect(page.locator("svg[data-plate-model]")).toBeVisible();
  await page.getByRole("button", { name: "Cek plat", exact: true }).click();
  await page.getByLabel("Nomor plat").fill("l1234ab");
  await page.getByRole("button", { name: "Cek", exact: true }).click();
  await expect(page.locator(".tp-lookup-result")).toContainText("Surabaya");
  await page.reload();
  await expect(page.locator(".tp-lookup-result")).toContainText("Surabaya");
});

test("keyboard mode switch resets the game and skips thumb animation", async ({
  page,
}) => {
  await page.goto("/tebak-plat?d=2026-10-13");
  await page.locator(".tp-app[data-ready=true]").waitFor();
  await page.keyboard.press("1");
  await expect(page.locator(".tp-feedback")).not.toContainText("Pakai tombol");
  const country = page.getByRole("button", {
    name: "Dunia",
    exact: true,
  });
  await country.focus();
  await page.keyboard.press("Enter");
  await expect(country).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("svg[data-plate-model]")).toBeVisible();
  await expect(page.locator(".tp-score")).toContainText("0 benar");
  const thumb = page
    .getByRole("group", { name: "Mode permainan" })
    .locator(":scope > span");
  expect(
    await thumb.evaluate((node) => getComputedStyle(node).transitionDuration),
  ).toBe("0s");
  await expect(page).toHaveURL(/mode=negara/);
});

test("one control row, one primary action and the first plate above the fold", async ({
  page,
}) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/tebak-plat?seed=layout-audit");
    await page.locator(".tp-app[data-ready=true]").waitFor();
    const header = page.locator(".tp-header");
    await expect(
      header.getByRole("heading", { level: 1, name: "Tebak Plat" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /evanyudis/i })).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: /Di balik interaksinya/ }),
    ).toHaveCount(0);
    const title = await header.locator("h1").boundingBox();
    const toggle = await header
      .getByRole("button", { name: "Ganti tema" })
      .boundingBox();
    expect(toggle!.width).toBeGreaterThanOrEqual(44);
    expect(toggle!.height).toBeGreaterThanOrEqual(44);
    expect(toggle!.x - (title!.x + title!.width)).toBeLessThan(8);
    await expect(page.locator("main .tp-primary")).toHaveCount(1);
    await expect(page.locator(".tp-game-toolbar")).toHaveCount(1);
    await expect(
      page.locator(".tp-tabs,.tp-stage-label,.tp-mode-label,.tp-stats"),
    ).toHaveCount(0);
    const row = await page
      .locator(".tp-game-toolbar > *")
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const rect = node.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom };
        }),
      );
    expect(Math.max(...row.map((r) => r.top))).toBeLessThan(
      Math.min(...row.map((r) => r.bottom)),
    );
    const plate = await page.getByRole("img", { name: /Plat:/ }).boundingBox();
    expect(plate).not.toBeNull();
    expect(plate!.y).toBeGreaterThan(0);
    expect(plate!.y + plate!.height).toBeLessThan(viewport.height);
    const next = await page.locator(".tp-next").boundingBox();
    expect(next!.y + next!.height).toBeLessThanOrEqual(viewport.height);
    const optionStyle = await page
      .locator(".tp-options button")
      .first()
      .evaluate((node) => ({
        size: parseFloat(getComputedStyle(node).fontSize),
        height: node.getBoundingClientRect().height,
      }));
    expect(optionStyle.size).toBeGreaterThanOrEqual(17);
    expect(optionStyle.height).toBeGreaterThanOrEqual(44);
    await page.getByRole("button", { name: "Cek plat", exact: true }).click();
    await expect(page.locator("main .tp-primary")).toHaveCount(1);
    await expect(page.getByLabel("Nomor plat")).toBeVisible();
  }
});

test("answer tags and changing rounds keep the layout stable", async ({
  page,
}) => {
  await page.goto("/tebak-plat?seed=long-region-audit");
  await page.locator(".tp-app[data-ready=true]").waitFor();
  const bounds = () =>
    page
      .locator(".tp-stage,.tp-question,.tp-options,.tp-next")
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const r = node.getBoundingClientRect();
          return [r.y, r.width, r.height];
        }),
      );
  const baseline = await bounds();
  for (let i = 0; i < 10; i++) {
    await page.locator(".tp-options button").first().click();
    // The answer card takes the question's slot under the plate, so nothing moves.
    await expect(page.locator(".tp-prompt[data-answered]")).toHaveCount(1);
    expect(await bounds()).toEqual(baseline);
    const tags = await page
      .locator(".tp-option-result")
      .evaluateAll((nodes) =>
        nodes
          .filter((node) => node.textContent?.trim())
          .map((node) => parseFloat(getComputedStyle(node).fontSize)),
      );
    expect(tags.every((size) => size >= 15)).toBe(true);
    await page
      .getByRole("button", {
        name: i === 9 ? "Lihat hasil" : "Lanjut",
        exact: true,
      })
      .click();
    if (i < 9) await expect.poll(bounds).toEqual(baseline);
  }
  await expect(page.locator("main .tp-primary")).toHaveText("Main lagi");
  await expect(
    page.locator(".tp-result-actions .tp-secondary"),
  ).toHaveText("Bagikan");
  for (const box of await page
    .locator(".tp-result-actions button")
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().toJSON()),
    )) {
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.bottom).toBeLessThanOrEqual(844);
  }
  await expect(page.locator(".tp-share-fallback")).toHaveCount(0);
});

test("About sheet traps focus, suppresses game shortcuts and restores its trigger", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tebak-plat?seed=sheet-audit");
  const trigger = page.getByRole("button", {
    name: "Tentang & sumber data",
    exact: true,
  });
  await trigger.click();
  const sheet = page.getByRole("dialog", { name: "Tentang & sumber data" });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Tutup" })).toBeFocused();
  await page.keyboard.press("1");
  await expect(
    page.getByRole("button", { name: "Lanjut", exact: true }),
  ).toBeDisabled();
  await page.keyboard.press("Shift+Tab");
  await expect(sheet.getByRole("link").last()).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(sheet.getByRole("button", { name: "Tutup" })).toBeFocused();
  await expect(sheet).toHaveCSS("opacity", "1");
  const audit = await new AxeBuilder({ page }).include(".tp-sheet").analyze();
  expect(audit.violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(sheet).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test("share falls back to clipboard after native failure and reveals manual text only after both fail", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async () => {
        throw new Error("Share unavailable");
      },
    });
  });
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/tebak-plat?d=2026-10-13");
  await page.locator(".tp-app[data-ready=true]").waitFor();
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("1");
    await expect(
      page.getByRole("button", {
        name: i === 9 ? "Lihat hasil" : "Lanjut",
        exact: true,
      }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
  }
  await page.getByRole("button", { name: "Bagikan", exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "r=",
  );
  await expect(page.locator(".tp-share-fallback")).toHaveCount(0);
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async () => {
          throw new Error("Clipboard unavailable");
        },
      },
    }),
  );
  await page.getByRole("button", { name: "Tersalin", exact: true }).click();
  await expect(page.locator(".tp-share-fallback")).toBeVisible();
  await expect(page.locator(".tp-share-fallback a")).toHaveAttribute(
    "href",
    /r=/,
  );
  await page.evaluate(() =>
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async () => {
        throw new DOMException("Cancelled", "AbortError");
      },
    }),
  );
  await page.getByRole("button", { name: "Bagikan", exact: true }).click();
  await expect(page.locator(".tp-share-fallback")).toHaveCount(0);
});

test("pressed plate has fixed geometry, static reduced motion, lookup reuse and a copyable craft entry", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tebak-plat?cek=B1459ZOD");
  const plate = page.locator(".tp-lookup-plate svg");
  await expect(plate).toHaveAttribute("viewBox", "0 0 430 135");
  await expect(plate).toHaveAttribute("aria-label", /B 1459 ZOD/);
  const box = (await plate.boundingBox())!;
  expect(box.width / box.height).toBeCloseTo(430 / 135, 2);
  await plate.hover();
  await page.mouse.move(box.x + box.width - 5, box.y + 5);
  const still = await plate.evaluate(
    (element) => getComputedStyle(element).transform,
  );
  expect(still === "none" || still === "matrix(1, 0, 0, 1, 0, 0)").toBe(true);
  await page.getByRole("button", { name: "Ganti tema" }).click();
  expect(
    (await new AxeBuilder({ page }).include(".tp-lookup").analyze()).violations,
  ).toEqual([]);
  await page.goto("/craft");
  const entry = page
    .locator("article")
    .filter({
      has: page.getByRole("heading", { name: "Pressed aluminium plate" }),
    });
  await entry.getByLabel("Plate model").selectOption("legacy");
  await expect(entry.locator("svg[data-plate-model]")).toHaveAttribute(
    "data-plate-model",
    "legacy",
  );
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await entry.getByRole("button", { name: "Copy code", exact: true }).click();
  const code = await page.evaluate(() => navigator.clipboard.readText());
  expect(code).toContain("export function Plate(");
  expect(code).toContain("feSpecularLighting");
  expect(code).toContain("SIL OPEN FONT LICENSE");
  expect(code).toContain("File: plate-glyphs.ts");
});

test("revealed answer text passes AA in both themes", async ({ page }) => {
  for (const dark of [false, true]) {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/tebak-plat?d=2026-10-14");
    if (dark) await page.getByRole("button", { name: "Ganti tema" }).click();
    await page.locator(".tp-options button").first().click();
    await expect(page.locator(".tp-answer-card")).toBeVisible();
    await expect(page.locator(".tp-answer-card").locator("..")).toHaveCSS(
      "opacity",
      "1",
    );
    const audit = await new AxeBuilder({ page })
      .include(".tp-answer-card")
      .withRules(["color-contrast"])
      .analyze();
    expect(audit.violations).toEqual([]);
  }
});

test("plate geometry stays concentric at three widths and two pixel densities", async ({
  browser,
}) => {
  for (const width of [320, 768, 1280])
    for (const deviceScaleFactor of [1, 2]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        deviceScaleFactor,
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      await page.goto("/craft/plate-geometry?debug=1");
      await page.evaluate(() => document.fonts.ready);
      const measurements = await page
        .locator("[data-geometry-example] svg")
        .evaluateAll((elements) =>
          elements.map((element) => {
            const svg = element as SVGSVGElement;
            const { width, height } = svg.viewBox.baseVal;
            const rim = svg.querySelector<SVGRectElement>("[data-plate-rim]")!;
            const stroke = Number(rim.getAttribute("stroke-width"));
            const registration = svg.querySelector<SVGTextElement>(
              '[data-plate-row="registration"]',
            )!;
            const validity = svg.querySelector<SVGTextElement>(
              '[data-plate-row="validity"]',
            );
            const bands = [
              ...svg.querySelectorAll<SVGRectElement>("[data-plate-band]"),
            ];
            const rivets = [
              ...svg.querySelectorAll<SVGCircleElement>("[data-plate-rivet]"),
            ];
            const inset = rim.x.baseVal.value - stroke / 2;
            const faceTop = rim.y.baseVal.value + stroke / 2;
            const faceBottom =
              rim.y.baseVal.value + rim.height.baseVal.value - stroke / 2;
            const backing = svg.querySelector<SVGRectElement>(
              "[data-plate-backdrop]",
            )!;
            const box = svg.getBoundingClientRect();
            return {
              width,
              height,
              insets: [
                inset,
                rim.y.baseVal.value - stroke / 2,
                width -
                  rim.x.baseVal.value -
                  rim.width.baseVal.value -
                  stroke / 2,
                height -
                  rim.y.baseVal.value -
                  rim.height.baseVal.value -
                  stroke / 2,
              ],
              bandClear: bands.every(
                (band) =>
                  band.y.baseVal.value >= faceTop &&
                  band.y.baseVal.value + band.height.baseVal.value <=
                    faceBottom &&
                  band.x.baseVal.value >= rim.x.baseVal.value + stroke / 2 &&
                  band.x.baseVal.value + band.width.baseVal.value <=
                    rim.x.baseVal.value + rim.width.baseVal.value - stroke / 2,
              ),
              rivetClear: rivets.every(
                (rivet) =>
                  rivet.cy.baseVal.value - rivet.r.baseVal.value > faceTop,
              ),
              rivetSymmetry:
                rivets.length === 0 ||
                Math.abs(
                  rivets[0].cx.baseVal.value +
                    rivets[1].cx.baseVal.value -
                    width,
                ) < 0.01,
              anchor: registration.getAttribute("text-anchor"),
              baseline: registration.getAttribute("dominant-baseline"),
              centre: registration.x.baseVal.getItem(0).value,
              expectedCentre:
                (6 +
                  (bands.some((band) => band.dataset.plateBand === "left")
                    ? 45
                    : 0) +
                  width -
                  6 -
                  (bands.some((band) => band.dataset.plateBand === "right")
                    ? 45
                    : 0)) /
                2,
              validityBottomGap: validity
                ? faceBottom - (validity.y.baseVal.getItem(0).value + 8.5)
                : null,
              backingRatio:
                backing.width.baseVal.value / backing.height.baseVal.value,
              renderRatio: box.width / box.height,
              debug: !!svg.querySelector("[data-plate-debug]"),
              explicitFilters: [...svg.querySelectorAll("filter")].every(
                (filter) =>
                  filter.getAttribute("filterUnits") === "userSpaceOnUse" &&
                  Number(filter.getAttribute("width")) === width &&
                  Number(filter.getAttribute("height")) === height,
              ),
            };
          }),
        );
      expect(measurements.map(({ width, height }) => [width, height])).toEqual([
        [430, 135],
        [520, 110],
        [305, 152],
      ]);
      for (const geometry of measurements) {
        expect(geometry.insets).toEqual([4, 4, 4, 4]);
        expect(geometry.bandClear).toBe(true);
        expect(geometry.rivetClear && geometry.rivetSymmetry).toBe(true);
        expect(geometry.anchor).toBe("middle");
        expect(geometry.baseline).toBe("central");
        expect(geometry.centre).toBe(geometry.expectedCentre);
        if (geometry.validityBottomGap !== null)
          expect(geometry.validityBottomGap).toBeGreaterThan(6);
        expect(geometry.backingRatio).toBeCloseTo(
          geometry.width / geometry.height,
          5,
        );
        expect(geometry.renderRatio).toBeCloseTo(
          geometry.width / geometry.height,
          2,
        );
        expect(geometry.debug && geometry.explicitFilters).toBe(true);
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await context.close();
    }
});

test("active backdrop morphs with the plate and reduced motion switches instantly", async ({
  page,
}) => {
  await page.goto("/craft/plate-geometry?debug=1");
  const frame = page.locator("[data-geometry-transition] [data-plate-frame]");
  const before = (await frame.boundingBox())!;
  await page.getByRole("button", { name: "EU", exact: true }).click();
  await expect(frame).toHaveAttribute("data-plate-frame", "520 110");
  const during = (await frame.boundingBox())!;
  expect(during.height).toBeGreaterThan((before.width * 110) / 520);
  await expect
    .poll(async () => (await frame.boundingBox())!.height)
    .toBeCloseTo((before.width * 110) / 520, 0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "US", exact: true }).click();
  await expect(frame).toHaveAttribute("data-plate-frame", "305 152");
  expect((await frame.boundingBox())!.height).toBeCloseTo(
    (before.width * 152) / 305,
    0,
  );
  await expect(frame.locator("[data-plate-backdrop]")).toHaveAttribute(
    "width",
    "305",
  );
  await expect(frame.locator("[data-plate-backdrop]")).toHaveAttribute(
    "height",
    "152",
  );
});

test("the old plate leaves with its own content before the next one enters", async ({
  page,
}) => {
  const rounds = makeRounds("daerah", "2026-10-13");
  const deals = () =>
    page
      .locator("[data-deal]")
      .evaluateAll((nodes) =>
        nodes.map((node) => [
          node.getAttribute("data-deal"),
          node.querySelector("[role=img]")?.getAttribute("aria-label") ?? "",
        ]),
      );
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/tebak-plat?d=2026-10-13");
    await page.locator(".tp-app[data-ready=true]").waitFor();
    await page.locator(".tp-options button").first().click();
    await page.locator(".tp-next").click();
    const during = await deals();
    expect(during[0][0]).toBe("daerah-0");
    expect(during[0][1]).toContain(rounds[0].plate);
    // Full motion waits for the exit; reduced motion overlaps both plates for a cross-fade.
    expect(during.length).toBe(reducedMotion === "reduce" ? 2 : 1);
    await expect.poll(deals).toEqual([
      ["daerah-1", expect.stringContaining(rounds[1].plate)],
    ]);
  }
});

test("game and result fit one fixed viewport with the CTA and footer pinned to the bottom", async ({
  page,
}) => {
  const layout = () =>
    page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const box = (selector: string) =>
        document.querySelector(selector)!.getBoundingClientRect();
      const body = document.querySelector(".tp-body")!;
      return {
        pageScroll: document.scrollingElement!.scrollHeight - innerHeight,
        bodyOverflow: body.scrollHeight - body.clientHeight,
        header: Math.round(box(".tp-header").top),
        footer: Math.round(box(".tp-footer").bottom),
        ctaAboveFooter:
          box(".tp-bottom-bar").bottom <= box(".tp-footer").top + 0.5,
        height: innerHeight,
        stage: document.querySelector(".tp-stage")
          ? Math.round(box(".tp-stage").height)
          : null,
      };
    });
  // The stage grows into spare height; these floors are the frame sizes the fixed screen leaves room for.
  const stageFloor: Record<string, number> = {
    "375x667": 120,
    "390x844": 170,
    "1280x800": 180,
  };
  // 320x568 already scrolls internally; a larger frame must never add to it.
  const overflowCeiling: Record<string, number> = { daerah: 62, negara: 26 };
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 375, height: 667 },
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ])
    for (const mode of ["daerah", "negara"]) {
      const size = `${viewport.width}x${viewport.height}`;
      await page.setViewportSize(viewport);
      await page.goto(`/tebak-plat?d=2026-10-13&mode=${mode}`);
      await page.locator(".tp-app[data-ready=true]").waitFor();
      const states = [await layout()];
      await page.locator(".tp-options button").nth(1).click();
      states.push(await layout());
      // Answering never changes how much the middle area needs, or the frame size.
      expect(states[1].bodyOverflow).toBe(states[0].bodyOverflow);
      expect(states[1].stage).toBe(states[0].stage);
      if (stageFloor[size]) {
        expect(states[0].stage).toBeGreaterThanOrEqual(stageFloor[size]);
        await page.locator(".tp-next").click();
        await expect
          .poll(async () => (await layout()).stage)
          .toBe(states[0].stage);
      } else {
        expect(states[0].bodyOverflow).toBeLessThanOrEqual(
          overflowCeiling[mode],
        );
      }
      for (let i = stageFloor[size] ? 1 : 0; i < 10; i++) {
        if (i) await page.locator(".tp-options button").first().click();
        await page.locator(".tp-next").click();
      }
      await expect(page.locator(".tp-summary")).toBeVisible();
      states.push(await layout());
      for (const state of states) {
        expect(state.pageScroll).toBe(0);
        expect(state.header).toBe(0);
        expect(state.footer).toBe(state.height);
        expect(state.ctaAboveFooter).toBe(true);
        // Only the smallest supported phone may scroll, and only inside the middle area.
        if (viewport.height > 568) expect(state.bodyOverflow).toBe(0);
      }
    }
});

test("daily chip toggles visibly and navigation uses secondary buttons", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-10-14T10:00:00Z"));
  await page.goto("/tebak-plat?seed=2026-10-14");
  const daily = page.getByRole("button", { name: "Harian", exact: true });
  await expect(daily).toBeEnabled();
  await expect(daily).toHaveAttribute("aria-pressed", "false");
  const switchBox = await page.getByRole("group", { name: "Mode permainan" }).boundingBox();
  expect((await daily.boundingBox())!.height).toBe(switchBox!.height);
  const inactive = await daily.evaluate(
    (node) => getComputedStyle(node).backgroundColor,
  );
  await page.locator(".tp-options button").first().click();
  await daily.click();
  await expect(daily).toHaveAttribute("aria-pressed", "true");
  expect(new URL(page.url()).searchParams.get("d")).toBe("2026-10-14");
  await expect(page.locator(".tp-score")).toContainText("0 benar");
  await expect(page.locator(".tp-options button").first()).toHaveAttribute(
    "aria-disabled",
    "false",
  );
  expect(
    await daily.evaluate((node) => getComputedStyle(node).backgroundColor),
  ).not.toBe(inactive);
  await daily.hover();
  expect(
    (await new AxeBuilder({ page }).include(".tp-game-toolbar").analyze())
      .violations,
  ).toEqual([]);
  await daily.focus();
  await page.keyboard.press("Space");
  await expect(daily).toHaveAttribute("aria-pressed", "false");
  await expect(daily).toBeFocused();
  expect(new URL(page.url()).searchParams.has("d")).toBe(false);
  const lookup = page.getByRole("button", { name: "Cek plat", exact: true });
  expect(await lookup.evaluate((node) => getComputedStyle(node).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
  expect((await lookup.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await lookup.click();
  const back = page.getByRole("button", { name: "Balik main", exact: true });
  expect(await back.evaluate((node) => getComputedStyle(node).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
  for (const button of [lookup, back]) {
    if (await button.isVisible()) {
      const box = await button.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  }
  await back.click();
  await expect(page.locator(".tp-game-toolbar")).toBeVisible();
});

test("finishing daily locks its chip after replay and reload, without locking another mode", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-10-14T10:00:00Z"));
  await page.goto("/tebak-plat?seed=daily-completion-test");
  const daily = page.getByRole("button", { name: "Harian", exact: true });
  await expect(daily).toBeEnabled();
  await daily.click();
  await page.locator(".tp-app[data-ready=true]").waitFor();
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("1");
    const next = page.getByRole("button", {
      name: i === 9 ? "Lihat hasil" : "Lanjut",
      exact: true,
    });
    await expect(next).toBeFocused();
    if (i === 9) {
      await expect(daily).toBeDisabled();
      await expect(page.locator(".tp-score")).toContainText("Selesai");
    }
    await page.keyboard.press("Enter");
  }
  await page.getByRole("button", { name: "Main lagi", exact: true }).click();
  expect(new URL(page.url()).searchParams.has("d")).toBe(false);
  await expect(daily).toBeDisabled();
  await page.reload();
  await expect(daily).toBeDisabled();
  await expect(daily).toHaveAttribute("title", /sudah selesai/);
  await page.getByRole("button", { name: "Dunia", exact: true }).click();
  await expect(daily).toBeEnabled();
  await page.getByRole("button", { name: "Indonesia", exact: true }).click();
  await expect(daily).toBeDisabled();
  await page.getByRole("button", { name: "Ganti tema" }).click();
  expect(
    (await new AxeBuilder({ page }).include(".tp-app").analyze()).violations,
  ).toEqual([]);
});

test("daily completion refreshes across tabs and unlocks at Jakarta midnight", async ({
  page,
  context,
}) => {
  await page.clock.install({ time: new Date("2026-10-14T16:00:00Z") });
  await page.clock.pauseAt(new Date("2026-10-14T16:01:00Z"));
  await page.goto("/tebak-plat?seed=daily-midnight-test");
  const daily = page.getByRole("button", { name: "Harian", exact: true });
  await expect(daily).toBeEnabled();
  const other = await context.newPage();
  await other.goto("/tebak-plat?seed=other-tab");
  await other.evaluate(() =>
    localStorage.setItem("tp-daily-completed:2026-10-14:daerah", "1"),
  );
  await expect(daily).toBeDisabled();
  await page.clock.fastForward(60 * 60 * 1000 + 1);
  await expect(daily).toBeEnabled();
  await daily.click();
  expect(new URL(page.url()).searchParams.get("d")).toBe("2026-10-15");
  await other.close();
});
