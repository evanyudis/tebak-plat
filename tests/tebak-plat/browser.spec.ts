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
        name: i === 9 ? "Lihat hasil" : "Plat berikutnya",
      }),
    ).toBeEnabled();
    await page.keyboard.press("Enter");
  }
  await expect(
    page.getByRole("heading", { name: "Wah, anak jalanan sejati." }),
  ).toBeVisible();
  await expect(page.getByLabel("Hasil permainan")).toContainText("10 / 10");
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Salin hasil", exact: true }).click();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain("10/10 🔥10");
  expect(clipboard).toContain("r=1111111111");
  expect(clipboard).toContain("🟩🟩🟩🟩🟩\n🟩🟩🟩🟩🟩");
  await page.getByRole("button", { name: "Ganti tema" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const audit = await new AxeBuilder({ page }).include(".tp-app").analyze();
  expect(audit.violations).toEqual([]);
  await page.reload();
  await expect(page.locator(".tp-stats")).toContainText("Rekor streak10/10");
  expect(errors).toEqual([]);
});

test("normalizes lookup, rejects garbage, and honours URL state", async ({
  page,
}) => {
  await page.goto("/tebak-plat?cek=l1234ab");
  await expect(page.locator(".tp-lookup-result")).toContainText("Surabaya");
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
    await expect(
      page.locator(".tp-answer-paper").getByText(answer.name, { exact: true }),
    ).toBeVisible();
    const transform = await page
      .locator(".tp-plate-size")
      .evaluate(
        (node) =>
          getComputedStyle(node.firstElementChild!.firstElementChild!)
            .transform,
      );
    expect(transform).toBe("none");
    await page
      .getByRole("button", {
        name: i === 9 ? "Lihat hasil" : "Plat berikutnya",
      })
      .click();
  }
  await expect(page.locator(".tp-receipt")).toContainText("10 / 10");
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
    page.locator("article").nth(1).getByText("SURABAYA", { exact: true }),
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
    await expect(page.locator(".tp-stats")).toContainText(
      `Benar${Math.min(i + 1, 2)}/10`,
    );
    if (i === 2) {
      await expect(page.locator(".tp-feedback")).toContainText("Yah, itu");
      await expect(page.getByLabel("Streak 0", { exact: true })).toBeVisible();
    }
    await page.getByRole("button", { name: "Plat berikutnya" }).click();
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
  await page.getByRole("button", { name: "Tebak negara", exact: true }).click();
  await expect(page.locator("svg[data-plate-model]")).toBeVisible();
  await page
    .getByRole("button", { name: "Cek plat kamu", exact: true })
    .click();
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
    name: "Tebak negara",
    exact: true,
  });
  await country.focus();
  await page.keyboard.press("Enter");
  await expect(country).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("svg[data-plate-model]")).toBeVisible();
  await expect(page.locator(".tp-stats")).toContainText("Benar0/10");
  const thumb = page
    .getByRole("group", { name: "Mode permainan" })
    .locator(":scope > span");
  expect(
    await thumb.evaluate((node) => getComputedStyle(node).transitionDuration),
  ).toBe("0s");
  await expect(page).toHaveURL(/mode=negara/);
});

test("pressed plate has fixed geometry, static reduced motion, lookup reuse and a copyable craft entry", async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tebak-plat?cek=B1459ZOD");
  const plate = page.locator(".tp-lookup-plate svg");
  await expect(plate).toHaveAttribute("viewBox", "0 0 430 135");
  await expect(plate).toHaveAttribute("aria-label", /B 1459 ZOD/);
  const box = (await plate.boundingBox())!;
  expect(box.width / box.height).toBeCloseTo(430 / 135, 2);
  await plate.hover();
  await page.mouse.move(box.x + box.width - 5, box.y + 5);
  const still = await plate.evaluate((element) => getComputedStyle(element).transform);
  expect(still === "none" || still === "matrix(1, 0, 0, 1, 0, 0)").toBe(true);
  await page.getByRole("button", { name: "Ganti tema" }).click();
  expect((await new AxeBuilder({ page }).include(".tp-lookup").analyze()).violations).toEqual([]);
  await page.goto("/craft");
  const entry = page.locator("article").filter({ has: page.getByRole("heading", { name: "Pressed aluminium plate" }) });
  await entry.getByLabel("Plate model").selectOption("legacy");
  await expect(entry.locator("svg[data-plate-model]")).toHaveAttribute("data-plate-model", "legacy");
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
    await expect(page.locator(".tp-answer-paper")).toBeVisible();
    const audit = await new AxeBuilder({ page }).include(".tp-answer-paper").withRules(["color-contrast"]).analyze();
    expect(audit.violations).toEqual([]);
  }
});
