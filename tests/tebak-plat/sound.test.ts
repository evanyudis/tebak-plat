import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

const audio = vi.hoisted(() => ({
  play: vi.fn(),
  unlock: vi.fn(),
  stopAll: vi.fn(),
  destroy: vi.fn(),
  setEnabled: vi.fn(),
  setVolume: vi.fn(),
}));
const create = vi.hoisted(() => vi.fn());
vi.mock("uisfx", () => ({ createUISFX: create }));

let saved = new Map<string, string>();
beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  saved = new Map();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
    },
  });
  audio.unlock.mockResolvedValue(true);
  audio.destroy.mockResolvedValue(undefined);
  audio.play.mockReturnValue(null);
  create.mockReturnValue(audio);
});
afterEach(() => vi.unstubAllGlobals());

describe("sound lifecycle and preferences", () => {
  it("never instantiates audio during SSR or a passive mount", async () => {
    vi.stubGlobal("window", undefined);
    const { sound } = await import("../../src/components/tebak-plat/sound");
    sound.retain()();
    expect(sound.play("success")).toBeNull();
    expect(create).not.toHaveBeenCalled();
  });

  it("creates one arcade player, unlocks before play, and accepts null handles", async () => {
    const { sound } = await import("../../src/components/tebak-plat/sound");
    const release = sound.retain();
    expect(create).not.toHaveBeenCalled();
    expect(sound.play("success")).toBeNull();
    sound.play("error");
    expect(create).toHaveBeenCalledExactlyOnceWith({
      pack: "arcade",
      volume: 0.7,
      enabled: true,
    });
    expect(audio.unlock.mock.invocationCallOrder[0]).toBeLessThan(
      audio.play.mock.invocationCallOrder[0],
    );
    expect(audio.play.mock.calls.map(([cue]) => cue)).toEqual([
      "success",
      "error",
    ]);
    release();
    await Promise.resolve();
    expect(audio.destroy).toHaveBeenCalledOnce();
  });

  it("survives Strict Mode's immediate remount without a second player", async () => {
    const { sound } = await import("../../src/components/tebak-plat/sound");
    const release = sound.retain();
    sound.play("open");
    release();
    const releaseAgain = sound.retain();
    await Promise.resolve();
    expect(audio.destroy).not.toHaveBeenCalled();
    sound.play("close");
    expect(create).toHaveBeenCalledOnce();
    releaseAgain();
    await Promise.resolve();
    expect(audio.destroy).toHaveBeenCalledOnce();
    expect(sound.play("success")).toBeNull();
  });

  it("loads and persists mute and volume, stopping sound before disabling", async () => {
    saved.set("tp-sound", JSON.stringify({ enabled: false, volume: 0.35 }));
    const { sound } = await import("../../src/components/tebak-plat/sound");
    const release = sound.retain();
    sound.play("start");
    expect(create).not.toHaveBeenCalled();
    sound.setEnabled(true);
    expect(create).toHaveBeenCalledWith({
      pack: "arcade",
      enabled: true,
      volume: 0.35,
    });
    expect(audio.play).toHaveBeenLastCalledWith("toggle-on");
    sound.setVolume(0.5);
    sound.setEnabled(false);
    expect(audio.setVolume).toHaveBeenCalledWith(0.5);
    expect(audio.stopAll.mock.invocationCallOrder[0]).toBeLessThan(
      audio.setEnabled.mock.invocationCallOrder[0],
    );
    expect(JSON.parse(saved.get("tp-sound")!)).toEqual({
      enabled: false,
      volume: 0.5,
    });
    release();
    await Promise.resolve();
    sound.retain();
    sound.play("success");
    expect(create).toHaveBeenCalledOnce();
  });

  it("suppresses async feedback before unlock and does not replay it later", async () => {
    let unlock!: (ready: boolean) => void;
    audio.unlock.mockImplementation(
      () =>
        new Promise<boolean>((resolve) => {
          unlock = resolve;
        }),
    );
    const { sound } = await import("../../src/components/tebak-plat/sound");
    const release = sound.retain();
    const outcome = sound.outcome();
    outcome("copy");
    expect(audio.play).not.toHaveBeenCalled();
    unlock(true);
    await Promise.resolve();
    expect(audio.play).not.toHaveBeenCalled();
    outcome("copy");
    expect(audio.play).toHaveBeenCalledExactlyOnceWith("copy");
    release();
  });

  it.each(["mute", "navigation", "teardown"])(
    "discards late async outcomes after %s",
    async (exit) => {
      const { sound } = await import("../../src/components/tebak-plat/sound");
      const release = sound.retain();
      const outcome = sound.outcome();
      await Promise.resolve();
      if (exit === "mute") sound.setEnabled(false);
      if (exit === "navigation") sound.stopAll();
      if (exit === "teardown") release();
      outcome("error");
      expect(audio.play).not.toHaveBeenCalled();
      expect(audio.stopAll).toHaveBeenCalled();
      if (exit !== "teardown") release();
    },
  );

  it("keeps game feedback usable when storage is unavailable", async () => {
    vi.stubGlobal("window", {
      get localStorage() {
        throw new Error("denied");
      },
    });
    const { sound } = await import("../../src/components/tebak-plat/sound");
    const release = sound.retain();
    sound.setEnabled(false);
    expect(sound.play("error")).toBeNull();
    sound.setEnabled(true);
    expect(audio.play).toHaveBeenCalledWith("toggle-on");
    release();
  });
});
