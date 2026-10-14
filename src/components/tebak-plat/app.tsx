"use client";
import {
  useCallback,
  useMemo,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Globe2,
  Info,
  Moon,
  RotateCcw,
  Search,
  Share2,
  Sun,
  X,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { receiptFont } from "./font";
import { worldPlates } from "./data/world-plates";
import { idPlates } from "./data/id-plates";
import { Plate } from "./plate";
import { PlateFrame } from "./plate-frame";
import { matchCountryOptions } from "./plate-choices";
import { plateExamples } from "./plate-examples";
import { PlateDeal } from "./craft/plate-deal";
import { PlateReveal } from "./craft/plate-reveal";
import { StreakCounter } from "./craft/streak-counter";
import { ModeSwitch } from "./craft/mode-switch";
import { ResultReceipt } from "./craft/result-receipt";
import {
  dateLabel,
  gameUrl,
  isDate,
  jakartaDay,
  lookupPlate,
  makeRounds,
  parseResults,
  shareText,
  stats,
  type Mode,
} from "./game";

export type Config = {
  mode: Mode;
  seed: string;
  day?: string;
  lookup: string;
  friend: boolean[] | null;
  navigation?: number;
};
const MODES = [
  { value: "daerah", label: "Tebak daerah" },
  { value: "negara", label: "Tebak negara" },
] as const;
function randomSeed() {
  return crypto.getRandomValues(new Uint32Array(2)).join("-");
}
function readConfig(fallbackSeed?: string): Config {
  const p = new URLSearchParams(window.location.search);
  const day = p.get("d") ?? undefined;
  return {
    mode: p.get("mode") === "negara" ? "negara" : "daerah",
    seed: isDate(day)
      ? day
      : p.get("seed")?.slice(0, 100) || fallbackSeed || randomSeed(),
    day: isDate(day) ? day : undefined,
    lookup: p.get("cek")?.slice(0, 30) ?? "",
    friend: parseResults(p.get("r") ?? undefined),
  };
}

export function TebakPlatApp({ initialConfig }: { initialConfig: Config }) {
  const [config, setConfig] = useState(initialConfig);
  const [ready, setReady] = useState(false);
  const navigationRevision = useRef(0);
  useEffect(() => {
    // Offline navigation may return the cached shell for a different URL.
    const browserConfig = readConfig(initialConfig.seed);
    /* eslint-disable react-hooks/set-state-in-effect -- sync an offline cached shell with its external browser URL */
    if (JSON.stringify(browserConfig) !== JSON.stringify(initialConfig))
      setConfig(browserConfig);
    // Signal that global shortcut handlers can run.
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    const pop = () =>
      setConfig({ ...readConfig(), navigation: ++navigationRevision.current });
    window.addEventListener("popstate", pop);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/tebak-plat-sw.js", { scope: "/tebak-plat" })
        .then(async (registration) => {
          await navigator.serviceWorker.ready;
          const worker = registration.active;
          const cacheAssets = () =>
            worker?.postMessage({
              type: "CACHE_GAME_ASSETS",
              urls: performance
                .getEntriesByType("resource")
                .map((entry) => entry.name),
            });
          cacheAssets();
          if (document.readyState !== "complete")
            window.addEventListener("load", cacheAssets, { once: true });
          document.fonts.ready.then(cacheAssets);
        })
        .catch(() => {});
    }
    return () => window.removeEventListener("popstate", pop);
  }, [initialConfig]);
  return (
    <div
      className="tp-app"
      lang="id"
      data-ready={ready || undefined}
      aria-busy={!ready}
    >
      <div className="tp-measure">
        <Game
          key={`${config.seed}:${config.lookup}:${config.navigation ?? 0}`}
          initial={config}
          ready={ready}
          onConfig={setConfig}
        />
      </div>
    </div>
  );
}
function Game({
  initial,
  ready,
  onConfig,
}: {
  initial: Config;
  ready: boolean;
  onConfig: (config: Config) => void;
}) {
  const rounds = useMemo(
    () => makeRounds(initial.mode, initial.seed).map((round) =>
      initial.mode === "negara" ? matchCountryOptions(round) : round,
    ),
    [initial.mode, initial.seed],
  );
  const [results, setResults] = useState<boolean[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [best, setBest] = useState(0);
  const [tab, setTab] = useState<"game" | "lookup">(
    initial.lookup ? "lookup" : "game",
  );
  const [lookup, setLookup] = useState(initial.lookup);
  const [lookupResult, setLookupResult] = useState<ReturnType<
    typeof lookupPlate
  > | null>(initial.lookup ? lookupPlate(initial.lookup) : null);
  const [notice, setNotice] = useState("");
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [instant, setInstant] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const lock = useRef(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const firstOption = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const { applyColorMode } = useTheme();
  const done = index === rounds.length;
  const round = rounds[Math.min(index, rounds.length - 1)];
  const answer = round.options.find((p) => p.id === round.answer)!;
  const world =
    initial.mode === "negara"
      ? worldPlates.find((p) => p.id === round.answer)
      : undefined;
  const current = stats(results);
  const reduced = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (!ready) return;
    const url = new URL(
      gameUrl(window.location.origin, initial.mode, initial.seed, initial.day),
    );
    if (initial.lookup) url.searchParams.set("cek", initial.lookup);
    if (initial.friend)
      url.searchParams.set(
        "r",
        initial.friend.map((v) => (v ? "1" : "0")).join(""),
      );
    window.history.replaceState(null, "", url);
    try {
      const saved = Number(localStorage.getItem(`tp-best-${initial.mode}`));
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setBest(Number.isFinite(saved) && saved >= 0 && saved <= 10 ? saved : 0);
    } catch {
      /* Storage is optional. */
    }
  }, [initial, ready]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const choose = useCallback(
    (id: string, keyboard = false) => {
      if (lock.current || done || selected) return;
      lock.current = true;
      setInstant(keyboard);
      const correct = id === round.answer;
      const next = [...results, correct];
      setSelected(id);
      setResults(next);
      const newBest = Math.max(best, stats(next).best);
      setBest(newBest);
      try {
        localStorage.setItem(`tp-best-${initial.mode}`, String(newBest));
      } catch {
        /* In-memory game still works. */
      }
      if (correct && !keyboard && !reduced()) navigator.vibrate?.(8);
      if (keyboard) requestAnimationFrame(() => nextRef.current?.focus());
    },
    [best, done, initial.mode, results, round.answer, selected],
  );
  const advance = useCallback(
    (keyboard = false) => {
      if (!selected || done) return;
      setInstant(keyboard);
      lock.current = false;
      setSelected(null);
      setIndex((i) => i + 1);
      if (keyboard)
        requestAnimationFrame(() =>
          index === 9
            ? resultRef.current?.focus()
            : firstOption.current?.focus(),
        );
    },
    [done, index, selected],
  );
  useEffect(() => {
    function handle(event: KeyboardEvent) {
      if (
        event.repeat ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        tab !== "game" ||
        sourcesOpen ||
        done
      )
        return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, select, [contenteditable]")
      )
        return;
      if (/^[1-4]$/.test(event.key)) {
        event.preventDefault();
        choose(round.options[Number(event.key) - 1].id, true);
      }
      // Focused controls keep native Enter behavior; global Enter works from the game stage.
      if (
        event.key === "Enter" &&
        selected &&
        !(
          event.target instanceof HTMLElement &&
          event.target.closest("button,a")
        )
      ) {
        event.preventDefault();
        advance(true);
      }
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [advance, choose, done, round.options, selected, sourcesOpen, tab]);
  function changeMode(mode: Mode, keyboard = false) {
    setInstant(keyboard);
    setResults([]);
    setSelected(null);
    setIndex(0);
    lock.current = false;
    onConfig({ ...initial, mode, lookup: "", friend: null });
  }
  function fresh(daily = false) {
    const day = daily ? jakartaDay() : undefined;
    const seed = day ?? randomSeed();
    if (seed === initial.seed) {
      setResults([]);
      setSelected(null);
      setIndex(0);
      lock.current = false;
      setNotice("Tantangan yang sama, mulai lagi.");
    } else onConfig({ ...initial, day, seed, lookup: "", friend: null });
  }
  function updateTab(next: "game" | "lookup") {
    setTab(next);
    const url = new URL(window.location.href);
    if (next === "game") url.searchParams.delete("cek");
    window.history.replaceState(null, "", url);
  }
  function checkPlate(event: FormEvent) {
    event.preventDefault();
    const result = lookupPlate(lookup);
    setLookupResult(result);
    const url = new URL(window.location.href);
    url.searchParams.set(
      "cek",
      result.ok ? result.normalized.replaceAll(" ", "") : lookup.slice(0, 30),
    );
    window.history.replaceState(null, "", url);
  }
  async function copy(text: string, confirm: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(confirm);
      setCopied(true);
    } catch {
      setNotice("Salin manual lewat teks hasil di bawah, ya.");
    }
  }
  const shareLink =
    typeof window === "undefined"
      ? ""
      : gameUrl(
          window.location.origin,
          initial.mode,
          initial.seed,
          initial.day,
          results,
        );
  async function share() {
    if (shareBusy) return;
    setShareBusy(true);
    try {
      if (navigator.share)
        await navigator.share({
          title: "Tebak Plat",
          text: shareText(initial.mode, initial.day ?? "", results),
          url: shareLink,
        });
      else await copy(shareLink, "Link tantangan disalin.");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        setNotice("Belum bisa dibagikan. Coba salin link.");
    } finally {
      setShareBusy(false);
    }
  }
  return (
    <>
      <header className="tp-header">
        <Link
          prefetch={false}
          href="https://www.evanyudis.com"
          className="tp-back"
        >
          <ArrowLeft size={16} /> evanyudis
        </Link>
        <button
          className="tp-icon-button"
          aria-label="Ganti tema"
          onClick={() =>
            applyColorMode(
              document.documentElement.dataset.theme === "dark"
                ? "light"
                : "dark",
            )
          }
        >
          <Sun className="tp-light-icon" size={18} />
          <Moon className="tp-dark-icon" size={18} />
        </button>
      </header>
      <main id="tp-main">
        <div className="tp-intro">
          <span className="tp-wordmark" aria-hidden>
            <span>TP</span>
            <i />
          </span>
          <p className="tp-eyebrow">Permainan kecil di perjalanan</p>
          <h1>
            Tebak Plat<span className="tp-title-dot">.</span>
          </h1>
          <p>
            <span className="tp-intro-desktop">
              Dulu main di jalan. Sekarang di sini.
              <br />
            </span>
            Sepuluh plat, seberapa jauh kamu tahu?
          </p>
        </div>
        <nav className="tp-tabs" aria-label="Main atau cek plat">
          <button
            className={tab === "game" ? "tp-tab-active" : ""}
            aria-pressed={tab === "game"}
            onClick={() => updateTab("game")}
          >
            <Globe2 size={16} /> Main tebak-tebakan
          </button>
          <button
            className={tab === "lookup" ? "tp-tab-active" : ""}
            aria-pressed={tab === "lookup"}
            onClick={() => updateTab("lookup")}
          >
            <Search size={16} /> Cek plat kamu
          </button>
        </nav>
        {tab === "game" ? (
          <>
            <div className="tp-game-toolbar">
              <ModeSwitch
                options={MODES}
                value={initial.mode}
                onChange={changeMode}
                label="Mode permainan"
                instant={instant}
              />
              <button
                className="tp-daily"
                onClick={() => fresh(!initial.day)}
                title={
                  initial.day
                    ? "Beralih ke main bebas"
                    : "Main tantangan hari ini"
                }
              >
                {initial.day
                  ? `◷ ${dateLabel(initial.day)}`
                  : "◷ Tantangan harian"}
              </button>
            </div>
            {initial.friend && !done && (
              <p className="tp-friend">
                Temanmu dapat {stats(initial.friend).score}/10. Giliran kamu!
              </p>
            )}
            {!done ? (
              <section
                className="tp-game"
                aria-label={`Soal ${index + 1} dari 10`}
              >
                <div className="tp-game-meta">
                  <span>
                    Soal <strong>{String(index + 1).padStart(2, "0")}</strong>{" "}
                    <span className="tp-faint">/ 10</span>
                  </span>
                  <span className="tp-mode-label">
                    {initial.mode === "daerah" ? "INDONESIA" : "DUNIA"}
                  </span>
                </div>
                <div
                  className="tp-round-progress"
                  role="img"
                  aria-label={`${index} soal selesai`}
                >
                  {Array.from({ length: 10 }, (_, i) => (
                    <span
                      key={i}
                      className={
                        i < index
                          ? "tp-progress-done"
                          : i === index
                            ? "tp-progress-current"
                            : ""
                      }
                    />
                  ))}
                </div>
                <div className="tp-stage" data-instant={instant || undefined}>
                  <span className="tp-stage-label">
                    {initial.mode === "daerah"
                      ? "DARI DAERAH MANA?"
                      : "DARI NEGARA MANA?"}
                  </span>
                  <PlateFrame className="tp-deck" world={world} instant={instant}>
                    <PlateDeal
                      dealKey={`${initial.mode}-${index}`}
                      instant={instant || index === 0}
                    >
                      <div className="tp-plate-size">
                        <PlateReveal
                          revealed={!!selected}
                          instant={instant}
                          front={<Plate text={round.plate} world={world} backdrop />}
                          back={
                            <div className="tp-answer-paper">
                              <span>
                                {selected === round.answer
                                  ? "✓ BENAR!"
                                  : "× BELUM TEPAT"}
                              </span>
                              <strong>{answer.name}</strong>
                              <span>
                                {initial.mode === "daerah"
                                  ? `KODE ${answer.id} · ${answer.group.toUpperCase()}`
                                  : world?.series}
                              </span>
                            </div>
                          }
                        />
                      </div>
                    </PlateDeal>
                  </PlateFrame>
                  <span className="tp-stage-note">
                    {initial.mode === "daerah"
                      ? "Model putih · nomor contoh"
                      : "Ilustrasi sederhana · nomor contoh"}
                  </span>
                </div>
                <div className="tp-question">
                  <h2>
                    {initial.mode === "daerah"
                      ? "Plat ini dari mana?"
                      : "Negara mana yang pakai plat ini?"}
                  </h2>
                  <p>Pilih satu. Feeling juga boleh.</p>
                </div>
                <div
                  className="tp-options"
                  role="group"
                  aria-label="Pilihan jawaban"
                >
                  {round.options.map((option, i) => (
                    <button
                      key={option.id}
                      ref={i === 0 ? firstOption : undefined}
                      aria-pressed={selected === option.id}
                      aria-disabled={!!selected}
                      data-status={
                        selected
                          ? option.id === round.answer
                            ? "correct"
                            : option.id === selected
                              ? "wrong"
                              : "quiet"
                          : undefined
                      }
                      data-instant={instant || undefined}
                      onClick={(e) => choose(option.id, e.detail === 0)}
                    >
                      <span className="tp-option-number" aria-hidden>
                        {selected && option.id === round.answer ? (
                          <Check size={16} />
                        ) : selected && option.id === selected ? (
                          <X size={16} />
                        ) : (
                          i + 1
                        )}
                      </span>
                      <span>{option.name}</span>
                      {selected && option.id === round.answer && (
                        <span className="tp-option-result">Benar</span>
                      )}
                      {selected &&
                        option.id === selected &&
                        option.id !== round.answer && (
                          <span className="tp-option-result">Pilihanmu</span>
                        )}
                    </button>
                  ))}
                </div>
                <div
                  className="tp-feedback"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {selected ? (
                    <>
                      <p>
                        <strong>
                          {selected === round.answer
                            ? `Benar! ${answer.name}.`
                            : `Yah, itu ${answer.name} 😅`}
                        </strong>{" "}
                        {current.streak > 1 ? `Streak ${current.streak}!` : ""}
                      </p>
                      <a
                        href={answer.source.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Lihat sumber <ArrowRight size={12} />
                      </a>
                    </>
                  ) : (
                    <span className="tp-keyboard-hint">
                      Pakai tombol <kbd>1</kbd>–<kbd>4</kbd> untuk memilih
                    </span>
                  )}
                </div>
                <button
                  className="tp-primary tp-next"
                  ref={nextRef}
                  disabled={!selected}
                  onClick={(e) => advance(e.detail === 0)}
                >
                  {index === 9 ? "Lihat hasil" : "Plat berikutnya"}
                  <ArrowRight size={16} />
                </button>
                <div className="tp-stats">
                  <div>
                    <span>Benar</span>
                    <strong>
                      {current.score}
                      <small>/10</small>
                    </strong>
                  </div>
                  <div>
                    <span>Streak</span>
                    <strong>
                      <StreakCounter value={current.streak} instant={instant} />
                    </strong>
                  </div>
                  <div>
                    <span>Rekor streak</span>
                    <strong>
                      {best}
                      <small>/10</small>
                    </strong>
                  </div>
                </div>
              </section>
            ) : (
              <section className="tp-result" aria-label="Hasil permainan">
                <h2 ref={resultRef} tabIndex={-1}>
                  {current.score >= 8
                    ? "Wah, anak jalanan sejati."
                    : current.score >= 5
                      ? "Lumayan, nggak cuma nebak."
                      : "Yang penting sampai tujuan."}
                </h2>
                <p>Sepuluh plat selesai. Ajak temanmu coba?</p>
                <div className={receiptFont.className}>
                  <ResultReceipt
                    results={results}
                    title={`Tebak Plat · ${initial.mode === "daerah" ? "Indonesia" : "Dunia"}`}
                    subtitle={dateLabel(initial.day ?? "")}
                    instant={instant}
                  />
                </div>
                <div className="tp-result-actions">
                  <button
                    className="tp-primary"
                    onClick={() =>
                      copy(
                        `${shareText(initial.mode, initial.day ?? "", results)}\n${shareLink}`,
                        "Hasil disalin. Ajak temanmu main!",
                      )
                    }
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    {copied ? "Tersalin" : "Salin hasil"}
                  </button>
                  <button
                    className="tp-outline"
                    disabled={shareBusy}
                    onClick={share}
                  >
                    <Share2 size={16} />
                    Bagikan
                  </button>
                </div>
                <button
                  className="tp-text-button"
                  onClick={() => fresh(!!initial.day)}
                >
                  <RotateCcw size={15} />
                  {initial.day ? "Ulangi tantangan" : "Main lagi"}
                </button>
                <details className="tp-share-fallback">
                  <summary>Teks hasil & link</summary>
                  <pre>
                    {shareText(initial.mode, initial.day ?? "", results)}
                  </pre>
                  <a href={shareLink}>{shareLink}</a>
                  <button
                    className="tp-outline"
                    onClick={() => copy(shareLink, "Link tantangan disalin.")}
                  >
                    Salin link
                  </button>
                </details>
              </section>
            )}
          </>
        ) : (
          <section className="tp-lookup">
            <div className="tp-lookup-heading">
              <span className="tp-lookup-icon">
                <Search size={24} />
              </span>
              <h2>Cek plat kamu</h2>
              <p>
                Huruf depan cerita asalnya.
                <br />
                Masukkan plat, cari tahu daerahnya.
              </p>
            </div>
            <form onSubmit={checkPlate}>
              <label htmlFor="plate-input">Nomor plat</label>
              <div className="tp-input-row">
                <input
                  id="plate-input"
                  type="text"
                  value={lookup}
                  onChange={(e) => {
                    setLookup(e.target.value);
                    if (lookupResult && !lookupResult.ok) setLookupResult(null);
                  }}
                  placeholder="L 1234 AB"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={30}
                  aria-describedby="lookup-help"
                  aria-invalid={
                    lookupResult && !lookupResult.ok ? true : undefined
                  }
                />
                <button className="tp-primary" type="submit">
                  Cek <ArrowRight size={16} />
                </button>
              </div>
              <p id="lookup-help" className="tp-input-help">
                Spasi dan huruf kecil aman. Coba l1234ab.
              </p>
            </form>
            <div className="tp-lookup-result" aria-live="polite">
              {lookupResult &&
                (lookupResult.ok ? (
                  <>
                    <div className="tp-lookup-plate">
                      <Plate text={lookupResult.normalized} />
                    </div>
                    <p className="tp-eyebrow">{lookupResult.normalized}</p>
                    <h3>{lookupResult.entry.name}</h3>
                    <p>{lookupResult.entry.scope.join(" · ")}</p>
                    <p className="tp-muted">{lookupResult.message}</p>
                    <a
                      href={lookupResult.entry.source.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Sumber kode wilayah ↗
                    </a>
                  </>
                ) : (
                  <p>
                    <X size={16} /> {lookupResult.message}
                  </p>
                ))}
            </div>
            <p className="tp-privacy">
              <Info size={15} /> Cuma kode wilayah. Data kendaraan dan pemilik
              tidak dicari.
            </p>
          </section>
        )}
        <div className="tp-bottom-note">
          <p>
            Game yang nggak penting.
            <br />
            <span>Tapi seru kalau kamu menang.</span>
          </p>
          <button
            className="tp-text-button"
            aria-expanded={sourcesOpen}
            onClick={() => setSourcesOpen((v) => !v)}
          >
            <Info size={14} /> Tentang & sumber data
          </button>
        </div>
        {sourcesOpen && (
          <section className="tp-sources">
            <h2>Asalnya jelas, tebakannya boleh ngawur.</h2>
            <p>
              {idPlates.length} kode daerah dan {worldPlates.length} negara.
              Sumber dicek 13–14 Oktober 2026. Nomor plat dibuat untuk permainan
              dan bukan data kendaraan.
            </p>
            <p>
              Daerah mengikuti wilayah registrasi. Huruf belakang belum
              dipetakan. Ilustrasi luar negeri memakai warna dan pola bersumber,
              dengan font pengganti dan tanpa lambang resmi.
            </p>
            <p>
              Ilustrasi pelat Indonesia menggunakan model putih dengan tulisan
              hitam untuk kendaraan pribadi.
            </p>
            <div className="tp-source-links">
              <a href={idPlates[0].source.url} target="_blank" rel="noreferrer">
                Perpol 7/2021 · lampiran kode wilayah ↗
              </a>
              <a
                href="https://korlantas.polri.go.id/plat-nomor-kendaraan-pribadi-bakal-berubah-warna-dasar-putih-tulisan-hitam-ini-penjelasannya/"
                target="_blank"
                rel="noreferrer"
              >
                Korlantas · perubahan warna ↗
              </a>
              {plateExamples.map((p) => (
                <a
                  key={p.id}
                  href={p.source.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {p.name} · {p.source.document} ↗
                </a>
              ))}
            </div>
          </section>
        )}
      </main>
      <footer className="tp-footer">
        <span>
          Dibikin oleh{" "}
          <Link prefetch={false} href="https://www.evanyudis.com">
            Evan Yudistira
          </Link>
        </span>
        <Link prefetch={false} href="/craft">
          Di balik interaksinya <ArrowRight size={13} />
        </Link>
      </footer>
      {notice && (
        <div className="tp-toast" role="status">
          {notice}
        </div>
      )}
    </>
  );
}
