import { test, expect, type Page } from "@playwright/test";
import type { CueName } from "uisfx";
import { makeRounds } from "../../src/components/tebak-plat/game";

declare global {
  interface Window {
    audioProbe: {
      contexts: number;
      starts: { duration: number; sampleRate: number }[];
    };
    resolveShare: () => void;
  }
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    window.audioProbe = { contexts: 0, starts: [] };
    const NativeContext = window.AudioContext;
    window.AudioContext = class extends NativeContext {
      constructor(options?: AudioContextOptions) {
        super(options);
        window.audioProbe.contexts++;
      }
      createBufferSource() {
        const node = super.createBufferSource();
        const start = node.start.bind(node);
        node.start = (...args) => {
          if (node.buffer)
            window.audioProbe.starts.push({
              duration: node.buffer.duration,
              sampleRate: node.buffer.sampleRate,
            });
          start(...args);
        };
        return node;
      }
    };
  });
});

async function expectCues(page: Page, cues: CueName[]) {
  const { createRecipe, renderRecipe } = await import("uisfx");
  await expect
    .poll(() => page.evaluate(() => window.audioProbe.starts.length))
    .toBe(cues.length);
  const starts = await page.evaluate(() => window.audioProbe.starts);
  starts.forEach((played, index) => {
    expect(played.duration).toBeCloseTo(
      renderRecipe(createRecipe("arcade", cues[index]), played.sampleRate)
        .duration,
      5,
    );
  });
}

async function finishGame(page: Page) {
  await page.goto("/tebak-plat?d=2026-10-13");
  await page.locator(".tp-app[data-ready=true]").waitFor();
  const rounds = makeRounds("daerah", "2026-10-13");
  for (const round of rounds) {
    await page.keyboard.press(
      String(round.options.findIndex((o) => o.id === round.answer) + 1),
    );
    await page
      .getByRole("button", { name: /^(Lanjut|Lihat hasil)$/ })
      .press("Enter");
  }
  await expect(page.getByLabel("Hasil permainan")).toBeVisible();
  await page.evaluate(() => {
    window.audioProbe.starts = [];
  });
}

test("one semantic cue per answer, keyboard/pointer activation, streak and completion", async ({
  page,
}) => {
  await page.goto("/tebak-plat?d=2026-10-13");
  await page.locator(".tp-app[data-ready=true]").waitFor();
  expect(await page.evaluate(() => window.audioProbe.contexts)).toBe(0);
  const rounds = makeRounds("daerah", "2026-10-13");
  const cues: CueName[] = [];
  for (let i = 0; i < rounds.length; i++) {
    const round = rounds[i];
    const option = round.options.findIndex((o) => o.id === round.answer);
    if (i % 2) await page.locator(".tp-options button").nth(option).click();
    else await page.keyboard.press(String(option + 1));
    cues.push((i + 1) % 3 === 0 ? "streak" : "success");
    // A second activation of an already answered round is silent.
    await page.keyboard.press(String(option + 1));
    await expectCues(page, cues);
    await page
      .getByRole("button", {
        name: i === 9 ? "Lihat hasil" : "Lanjut",
        exact: true,
      })
      .press("Enter");
    cues.push(i === 9 ? "complete" : "forward");
    await expectCues(page, cues);
  }
  expect(await page.evaluate(() => window.audioProbe.contexts)).toBe(1);
  await page.getByRole("button", { name: "Main lagi" }).click();
  cues.push("start");
  await expectCues(page, cues);
  expect(await page.evaluate(() => window.audioProbe.contexts)).toBe(1);
  // Use the new URL's deterministic seed to choose a known wrong answer.
  const params = new URL(page.url()).searchParams;
  const seed = params.get("d") ?? params.get("seed")!;
  const next = makeRounds("daerah", seed)[0];
  const wrong = next.options.findIndex((o) => o.id !== next.answer);
  await page.locator(".tp-options button").nth(wrong).click();
  cues.push("error");
  await expectCues(page, cues);
});

test("PR 7 daily lock stays silent while enabled challenge controls play once", async ({
  page,
  context,
}) => {
  await page.clock.setFixedTime(new Date("2026-10-14T10:00:00Z"));
  await page.goto("/tebak-plat?seed=daily-sound-check");
  await page.locator(".tp-app[data-ready=true]").waitFor();
  const daily = page.getByRole("button", { name: "Harian", exact: true });
  await expect(daily).toBeEnabled();
  const other = await context.newPage();
  await other.goto("/tebak-plat?seed=other-tab");
  await other.evaluate(() => {
    localStorage.setItem("tp-daily-completed:2026-10-14:daerah", "1");
  });
  await expect(daily).toBeDisabled();
  const box = (await daily.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expectCues(page, []);
  expect(await page.evaluate(() => window.audioProbe.contexts)).toBe(0);
  await page.getByRole("button", { name: "Dunia", exact: true }).click();
  await expect(daily).toBeEnabled();
  await page.getByRole("button", { name: "Dunia", exact: true }).click();
  await daily.click();
  await expect(daily).toHaveAttribute("aria-pressed", "true");
  await expectCues(page, ["select", "start"]);
  expect(await page.evaluate(() => window.audioProbe.contexts)).toBe(1);
  await other.close();
});

test("mute and volume persist; lookup, sheet and theme cues retain visual feedback", async ({
  page,
}) => {
  await page.goto("/tebak-plat?d=2026-10-13");
  await page.locator(".tp-app[data-ready=true]").waitFor();
  const toggle = page.getByRole("button", {
    name: "Suara permainan",
    exact: true,
  });
  await toggle.press("Enter");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Cek plat", exact: true }).click();
  await page.getByLabel("Nomor plat").fill("L1234AB");
  await page.getByRole("button", { name: "Cek", exact: true }).click();
  await expect(page.locator(".tp-lookup-result")).toContainText("Surabaya");
  expect(await page.evaluate(() => window.audioProbe.contexts)).toBe(0);
  await page.reload();
  await page.locator(".tp-app[data-ready=true]").waitFor();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await page.getByLabel("Nomor plat").fill("!");
  await page.getByRole("button", { name: "Cek", exact: true }).click();
  await page.getByLabel("Nomor plat").fill("L1234AB");
  await page.getByRole("button", { name: "Cek", exact: true }).click();
  await page
    .getByRole("button", { name: "Tentang & sumber data", exact: true })
    .click();
  await page.getByLabel("Volume suara permainan").focus();
  await page.keyboard.press("Home");
  for (let i = 0; i < 7; i++) await page.keyboard.press("ArrowRight");
  await page.getByRole("button", { name: "Tutup", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Volume suara permainan")).toBeFocused();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Ganti tema" }).click();
  await expectCues(page, [
    "toggle-on",
    "error",
    "success",
    "open",
    "close",
    "toggle-on",
  ]);
  await page.reload();
  await page.locator(".tp-app[data-ready=true]").waitFor();
  await page
    .getByRole("button", { name: "Tentang & sumber data", exact: true })
    .click();
  await expect(page.getByLabel("Volume suara permainan")).toHaveValue("0.35");
});

test("sharing sounds only after resolution; cancellation is silent and failures keep fallback", async ({
  page,
}) => {
  await finishGame(page);
  await page.evaluate(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: () =>
        new Promise<void>((resolve) => {
          window.resolveShare = resolve;
        }),
    });
  });
  await page.getByRole("button", { name: "Bagikan", exact: true }).click();
  await expectCues(page, []);
  await page.evaluate(() => window.resolveShare());
  await expectCues(page, ["send"]);
  await page.evaluate(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async () => {
        throw new DOMException("cancel", "AbortError");
      },
    });
  });
  await page.getByRole("button", { name: "Bagikan", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Bagikan", exact: true }),
  ).toBeEnabled();
  await expectCues(page, ["send"]);
  await page.evaluate(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(navigator.clipboard, "writeText", {
      configurable: true,
      value: async () => {},
    });
  });
  await page.getByRole("button", { name: "Bagikan", exact: true }).click();
  await expectCues(page, ["send", "copy"]);
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, "writeText", {
      configurable: true,
      value: async () => {
        throw new Error("denied");
      },
    });
  });
  await page.locator(".tp-result-actions .tp-secondary").click();
  await expect(page.getByText("Salin manual", { exact: true })).toBeVisible();
  await expectCues(page, ["send", "copy", "error"]);
});
