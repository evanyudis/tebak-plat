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
  ArrowUpRight,
  CalendarDays,
  CalendarCheck2,
  Check,
  Moon,
  RotateCcw,
  Share2,
  Sun,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { worldPlates } from "./data/world-plates";
import { idPlates } from "./data/id-plates";
import { Plate } from "./plate";
import { completeDaily, useDailyCompletion } from "./daily-completion";
import { PlateFrame } from "./plate-frame";
import { matchCountryOptions } from "./plate-choices";
import { plateExamples } from "./plate-examples";
import { PlateDeal } from "./craft/plate-deal";
import { StreakCounter } from "./craft/streak-counter";
import { ModeSwitch } from "./craft/mode-switch";
import { Sheet } from "./sheet";
import { sound, useSoundPreferences } from "./sound";
import { ResultSummary } from "./craft/result-summary";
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
/** The craft notes now live in the portfolio Playground; `/craft` stays routable but unlinked. */
const SHOW_CRAFT_LINK = false;
const MODES = [
  { value: "daerah", label: "Indonesia" },
  { value: "negara", label: "Dunia" },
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
  useEffect(() => sound.retain(), []);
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
    const pop = () => {
      sound.stopAll();
      setConfig({ ...readConfig(), navigation: ++navigationRevision.current });
    };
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
      <div className="tp-measure tp-screen">
        <Game
          key={`${config.seed}:${config.day ?? ""}:${config.lookup}:${config.navigation ?? 0}`}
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
    () =>
      makeRounds(initial.mode, initial.seed).map((round) =>
        initial.mode === "negara" ? matchCountryOptions(round) : round,
      ),
    [initial.mode, initial.seed],
  );
  const [results, setResults] = useState<boolean[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [dealing, setDealing] = useState(false);
  const [answered, setAnswered] = useState<{
    index: number;
    choice: string;
  } | null>(null);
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
  const [manualShare, setManualShare] = useState(false);
  const lock = useRef(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const firstOption = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const lookupHeading = useRef<HTMLHeadingElement>(null);
  const { applyColorMode } = useTheme();
  const dailyCompleted = useDailyCompletion(initial.mode);
  const soundPreferences = useSoundPreferences();
  const done = index === rounds.length;
  const round = rounds[Math.min(index, rounds.length - 1)];
  const answer = round.options.find((p) => p.id === round.answer)!;
  const worldOf = (id: string) =>
    initial.mode === "negara"
      ? worldPlates.find((p) => p.id === id)
      : undefined;
  const world = worldOf(round.answer);
  const frameWorld =
    dealing && index > 0 ? worldOf(rounds[index - 1].answer) : world;
  const shownRound = answered ? rounds[answered.index] : null;
  const shownAnswer = shownRound?.options.find(
    (p) => p.id === shownRound.answer,
  );
  const shownCorrect = answered?.choice === shownRound?.answer;
  const current = stats(results);
  const lookupScope = lookupResult?.ok
    ? lookupResult.entry.scope
        .filter((region) => region !== lookupResult.entry.name)
        .join(" · ")
    : "";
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
      setAnswered({ index, choice: id });
      setResults(next);
      if (initial.day && next.length === rounds.length)
        completeDaily(initial.mode, initial.day);
      sound.play(
        correct ? (stats(next).streak % 3 === 0 ? "streak" : "success") : "error",
      );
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
    [
      best, done, index, initial.mode, initial.day, rounds.length,
      results, round.answer, selected,
    ],
  );
  const advance = useCallback(
    (keyboard = false) => {
      if (!selected || done) return;
      setInstant(keyboard);
      lock.current = false;
      setSelected(null);
      setDealing(index < rounds.length - 1);
      setIndex((i) => i + 1);
      sound.play(index === rounds.length - 1 ? "complete" : "forward");
      if (keyboard)
        requestAnimationFrame(() =>
          index === 9
            ? resultRef.current?.focus()
            : firstOption.current?.focus(),
        );
    },
    [done, index, rounds.length, selected],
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
        event.target.closest(
          "input, textarea, select, [contenteditable], dialog",
        )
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
    if (mode === initial.mode) return;
    sound.stopAll();
    setInstant(keyboard);
    setResults([]);
    setSelected(null);
    setIndex(0);
    lock.current = false;
    onConfig({ ...initial, mode, lookup: "", friend: null });
    sound.play("select");
  }
  function fresh(daily = false) {
    if (daily && dailyCompleted) return;
    sound.stopAll();
    const day = daily ? jakartaDay() : undefined;
    const seed = day ?? randomSeed();
    if (seed === initial.seed && day === initial.day) {
      setResults([]);
      setSelected(null);
      setIndex(0);
      lock.current = false;
      setNotice("Tantangannya sama. Mulai lagi dari awal, ya.");
    } else onConfig({ ...initial, day, seed, lookup: "", friend: null });
    sound.play("start");
  }
  function updateTab(next: "game" | "lookup", keyboard = false) {
    if (next === tab) return;
    sound.stopAll();
    setTab(next);
    sound.play(next === "lookup" ? "open" : "back");
    const url = new URL(window.location.href);
    if (next === "game") url.searchParams.delete("cek");
    window.history.replaceState(null, "", url);
    if (keyboard)
      requestAnimationFrame(() => {
        if (next === "lookup") lookupHeading.current?.focus();
        else if (done) resultRef.current?.focus();
        else firstOption.current?.focus();
      });
  }
  function checkPlate(event: FormEvent) {
    event.preventDefault();
    const result = lookupPlate(lookup);
    setLookupResult(result);
    sound.play(result.ok ? "success" : "error");
    const url = new URL(window.location.href);
    url.searchParams.set(
      "cek",
      result.ok ? result.normalized.replaceAll(" ", "") : lookup.slice(0, 30),
    );
    window.history.replaceState(null, "", url);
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
    const outcome = sound.outcome();
    setShareBusy(true);
    setManualShare(false);
    const text = shareText(initial.mode, initial.day ?? "", results);
    try {
      if (navigator.share) {
        try {
          await navigator.share({ title: "Tebak Plat", text, url: shareLink });
          outcome("send");
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError")
            return;
        }
      }
      try {
        await navigator.clipboard.writeText(`${text}\n${shareLink}`);
        setCopied(true);
        setNotice("Hasil dan link udah disalin.");
        outcome("copy");
      } catch {
        setManualShare(true);
        setNotice("Gagal nyalin otomatis. Salin manual dari bawah, ya.");
        outcome("error");
      }
    } finally {
      setShareBusy(false);
    }
  }
  return (
    <>
      <header className="tp-header">
        <div className="tp-header-title">
          <h1>Tebak Plat</h1>
          <button
            className="tp-icon-button tp-theme-toggle"
            aria-label="Ganti tema"
            onClick={() => {
              const dark = document.documentElement.dataset.theme !== "dark";
              applyColorMode(dark ? "dark" : "light");
              sound.play(dark ? "toggle-on" : "toggle-off");
            }}
          >
            <Sun className="tp-light-icon" size={18} aria-hidden />
            <Moon className="tp-dark-icon" size={18} aria-hidden />
          </button>
          <button
            className="tp-icon-button tp-sound-toggle"
            aria-label="Suara permainan"
            aria-pressed={soundPreferences.enabled}
            title={soundPreferences.enabled ? "Matikan suara" : "Nyalakan suara"}
            onClick={() => sound.setEnabled(!soundPreferences.enabled)}
          >
            {soundPreferences.enabled ? (
              <Volume2 size={18} aria-hidden />
            ) : (
              <VolumeX size={18} aria-hidden />
            )}
          </button>
        </div>
        {tab === "game" && (
          <button
            className="tp-secondary tp-compact-control tp-header-action"
            onClick={(event) => updateTab("lookup", event.detail === 0)}
          >
            Cek plat
          </button>
        )}
      </header>
      <main id="tp-main">
        <div className="tp-body">
        <p className="tp-intro">Sepuluh plat. Bisa tebak asalnya?</p>
        {tab === "game" ? (
          <>
            {!done && (
              <nav className="tp-game-toolbar" aria-label="Kontrol permainan">
                <ModeSwitch
                  options={MODES}
                  value={initial.mode}
                  onChange={changeMode}
                  label="Mode permainan"
                  instant={instant}
                />
                <button
                  className="tp-secondary tp-compact-control tp-daily"
                  aria-pressed={!!initial.day}
                  disabled={!ready || dailyCompleted}
                  onClick={(event) => {
                    fresh(!initial.day);
                    if (event.detail === 0)
                      requestAnimationFrame(() =>
                        document.querySelector<HTMLButtonElement>(".tp-daily")?.focus(),
                      );
                  }}
                  title={
                    dailyCompleted
                      ? "Tantangan harian sudah selesai. Coba lagi besok."
                      : initial.day
                        ? "Beralih ke main bebas"
                        : "Main tantangan hari ini"
                  }
                >
                  {dailyCompleted ? (
                    <CalendarCheck2 size={18} aria-hidden />
                  ) : (
                    <CalendarDays size={18} aria-hidden />
                  )}
                  Harian
                </button>
              </nav>
            )}
            {!done ? (
              <section
                className="tp-game"
                aria-label={`Soal ${index + 1} dari 10`}
              >
                <div className="tp-game-status">
                  <div className="tp-progress-summary">
                    <div
                      className="tp-round-progress"
                      role="img"
                      aria-label={`Soal ${index + 1} dari 10. ${current.score} benar.`}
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
                    <span className="tp-score">
                      {current.score} benar
                      {initial.day ? ` · ${dateLabel(initial.day)}` : ""}
                      {initial.day && dailyCompleted ? " · Selesai" : ""}
                    </span>
                  </div>
                  <div className="tp-streak">
                    <span>Streak</span>
                    <StreakCounter value={current.streak} instant={instant} />
                  </div>
                </div>
                {initial.friend && (
                  <p className="tp-friend">
                    Temanmu dapat {stats(initial.friend).score}/10. Sekarang
                    giliranmu.
                  </p>
                )}
                <div className="tp-stage" data-instant={instant || undefined}>
                  <PlateFrame
                    className="tp-deck"
                    world={frameWorld}
                    instant={instant}
                  >
                    <PlateDeal
                      dealKey={`${initial.mode}-${index}`}
                      instant={instant}
                      onExitComplete={() => setDealing(false)}
                    >
                      <div className="tp-plate-size">
                        <Plate text={round.plate} world={world} backdrop />
                      </div>
                    </PlateDeal>
                  </PlateFrame>
                </div>
                <div
                  className="tp-prompt"
                  data-answered={!!selected || undefined}
                  data-instant={instant || undefined}
                >
                  <h2 className="tp-question">
                    {initial.mode === "daerah"
                      ? "Plat ini dari mana?"
                      : "Ini plat negara mana?"}
                  </h2>
                  <div
                    className="tp-answer"
                    aria-hidden={!selected}
                    inert={!selected}
                  >
                    {shownRound && shownAnswer && (
                      <div className="tp-answer-card">
                        <div className="tp-answer-text">
                          <strong>
                            {shownAnswer.name}
                          </strong>
                          <span>
                            {shownCorrect ? "Betul" : "Jawaban benar"}
                            {initial.mode === "daerah"
                              ? ` · Kode ${shownAnswer.id}`
                              : ""}
                          </span>
                        </div>
                        <a
                          className="tp-text-button tp-answer-source"
                          href={shownAnswer.source.url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <span className="tp-label-long">Lihat sumber</span>
                          <span className="tp-label-short" aria-hidden>
                            Sumber
                          </span>
                          <ArrowUpRight size={16} aria-hidden />
                        </a>
                      </div>
                    )}
                  </div>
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
                      <span className="tp-option-name">{option.name}</span>
                      <span className="tp-option-result">
                        {selected && option.id === round.answer ? (
                          <>
                            <Check size={16} aria-hidden /> Benar
                          </>
                        ) : selected && option.id === selected ? (
                          <>
                            <X size={16} aria-hidden /> Pilihanmu
                          </>
                        ) : (
                          <span className="tp-option-number" aria-hidden>
                            {i + 1}
                          </span>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
                <div
                  className="tp-feedback"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {selected ? (
                    <p className="tp-sr-only">
                      {selected === round.answer
                        ? `Betul, ini ${answer.name}.`
                        : `Meleset. Yang benar ${answer.name}.`}
                    </p>
                  ) : index === 0 ? (
                    <span className="tp-keyboard-hint">
                      Bisa juga pakai tombol <kbd>1</kbd>–<kbd>4</kbd>
                    </span>
                  ) : null}
                </div>
              </section>
            ) : (
              <section className="tp-result" aria-label="Hasil permainan">
                <ResultSummary
                  results={results}
                  context={`${initial.mode === "daerah" ? "Indonesia" : "Dunia"} · ${initial.day ? `Harian ${dateLabel(initial.day)}` : "Main bebas"}`}
                  stats={[
                    { label: "Streak terbaik", value: current.best },
                    { label: "Rekor streak", value: best, className: "tp-best" },
                    ...(initial.friend
                      ? [
                          {
                            label: "Skor temanmu",
                            value: `${stats(initial.friend).score}/10`,
                          },
                        ]
                      : []),
                  ]}
                  headingRef={resultRef}
                  instant={instant}
                />
                {manualShare && (
                  <details className="tp-share-fallback" open>
                    <summary>Salin manual</summary>
                    <pre>
                      {shareText(initial.mode, initial.day ?? "", results)}
                    </pre>
                    <a href={shareLink}>{shareLink}</a>
                  </details>
                )}
              </section>
            )}
          </>
        ) : (
          <section className="tp-lookup" aria-label="Cek plat">
            <button
              className="tp-secondary tp-compact-control tp-lookup-back"
              onClick={(event) => updateTab("game", event.detail === 0)}
            >
              <ArrowLeft size={16} aria-hidden />
              Balik main
            </button>
            <div className="tp-lookup-heading">
              <h2 ref={lookupHeading} tabIndex={-1}>
                Cek plat kamu
              </h2>
            </div>
            <form onSubmit={checkPlate}>
              <label htmlFor="plate-input">Nomor plat</label>
              <input
                className="tp-lookup-input"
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
                enterKeyHint="search"
                spellCheck={false}
                maxLength={30}
                aria-describedby={
                  lookupResult && !lookupResult.ok ? "lookup-error" : undefined
                }
                aria-invalid={
                  lookupResult && !lookupResult.ok ? true : undefined
                }
              />
              <button className="tp-primary" type="submit">
                Cek
                <ArrowRight size={16} aria-hidden />
              </button>
            </form>
            <div
              className="tp-lookup-result"
              aria-live="polite"
              aria-atomic="true"
            >
              {lookupResult &&
                (lookupResult.ok ? (
                  <>
                    <div className="tp-lookup-plate">
                      <Plate text={lookupResult.normalized} />
                    </div>
                    <h3>{lookupResult.entry.name}</h3>
                    {lookupScope && <p>{lookupScope}</p>}
                    <p className="tp-muted">{lookupResult.message}</p>
                    <a
                      href={lookupResult.entry.source.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Sumber kode wilayah
                    </a>
                  </>
                ) : (
                  <p id="lookup-error">
                    <X size={18} aria-hidden />
                    {lookupResult.message}
                  </p>
                ))}
            </div>
            <p className="tp-privacy">
              Cuma baca kode wilayah. Data kendaraan dan pemiliknya nggak
              dicari.
            </p>
          </section>
        )}
        </div>
        {tab === "game" && (
          <div className="tp-bottom-bar">
            {!done ? (
              <button
                className="tp-primary tp-next"
                ref={nextRef}
                disabled={!selected}
                onClick={(e) => advance(e.detail === 0)}
              >
                {index === 9 ? "Lihat hasil" : "Lanjut"}
                <ArrowRight size={16} aria-hidden />
              </button>
            ) : (
              <div
                className="tp-result-actions"
                data-instant={instant || undefined}
              >
                <button
                  className="tp-primary"
                  onClick={() => fresh()}
                >
                  <RotateCcw size={18} aria-hidden />
                  Main lagi
                </button>
                <button
                  className="tp-secondary"
                  disabled={shareBusy}
                  onClick={share}
                >
                  {copied ? (
                    <Check size={18} aria-hidden />
                  ) : (
                    <Share2 size={18} aria-hidden />
                  )}
                  {shareBusy ? "Sebentar…" : copied ? "Tersalin" : "Bagikan"}
                </button>
              </div>
            )}
          </div>
        )}
        <Sheet
          open={sourcesOpen}
          onClose={() => {
            setSourcesOpen(false);
            sound.play("close");
          }}
          title="Tentang & sumber data"
        >
          <div className="tp-sources">
            <div className="tp-sound-settings">
              <label htmlFor="sound-volume">Volume suara permainan</label>
              <output htmlFor="sound-volume">
                {Math.round(soundPreferences.volume * 100)}%
              </output>
              <input
                id="sound-volume"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={soundPreferences.volume}
                aria-valuetext={`${Math.round(soundPreferences.volume * 100)} persen`}
                onChange={(event) => sound.setVolume(Number(event.target.value))}
              />
            </div>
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
              Ilustrasi pelat Indonesia memakai model putih dengan tulisan hitam
              untuk kendaraan pribadi.
            </p>
            <div className="tp-source-links">
              <a href={idPlates[0].source.url} target="_blank" rel="noreferrer">
                Perpol 7/2021 · lampiran kode wilayah
              </a>
              <a
                href="https://korlantas.polri.go.id/plat-nomor-kendaraan-pribadi-bakal-berubah-warna-dasar-putih-tulisan-hitam-ini-penjelasannya/"
                target="_blank"
                rel="noreferrer"
              >
                Korlantas · perubahan warna
              </a>
              {plateExamples.map((p) => (
                <a
                  key={p.id}
                  href={p.source.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {p.name} · {p.source.document}
                </a>
              ))}
            </div>
          </div>
        </Sheet>
      </main>
      <footer className="tp-footer">
        <button
          className="tp-text-button"
          aria-haspopup="dialog"
          aria-expanded={sourcesOpen}
          onClick={() => {
            setSourcesOpen(true);
            sound.play("open");
          }}
        >
          Tentang & sumber data
        </button>
        <span aria-hidden>·</span>
        <span>
          Dibikin{" "}
          <Link prefetch={false} href="https://www.evanyudis.com">
            Evan Yudistira
          </Link>
        </span>
        {SHOW_CRAFT_LINK && (
          <>
            <span aria-hidden>·</span>
            <Link prefetch={false} href="/craft">
              Di balik interaksinya
              <ArrowRight size={16} aria-hidden />
            </Link>
          </>
        )}
      </footer>
      <div className="tp-toast" role="status" aria-live="polite">
        {notice}
      </div>
    </>
  );
}
