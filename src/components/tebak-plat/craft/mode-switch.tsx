"use client";
import { useId, useRef, type CSSProperties } from "react";

export function ModeSwitch<T extends string>({
  options,
  value,
  onChange,
  label,
  instant = false,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T, keyboard?: boolean) => void;
  label: string;
  instant?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const thumb = useRef<HTMLSpanElement>(null);
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const scope = `segment-${id}`;
  return (
    <div
      className={scope}
      role="group"
      aria-label={label}
      style={{
        position: "relative",
        display: "flex",
        borderRadius: 999,
        padding: 4,
        background:
          "color-mix(in oklab, var(--home-ink, #141414) 6%, var(--home-bg, #fafafa))",
        isolation: "isolate",
      }}
    >
      <span
        ref={thumb}
        aria-hidden
        style={
          {
            position: "absolute",
            top: 4,
            bottom: 4,
            left: 4,
            width: `calc((100% - 8px) / ${options.length})`,
            transform: `translateX(${index * 100}%)`,
            borderRadius: 999,
            background: "var(--home-bg, #fafafa)",
            transition: instant
              ? "none"
              : "transform var(--tp-segment-duration, 220ms) var(--tp-segment-ease, cubic-bezier(0.32, 0.72, 0, 1))",
            zIndex: -1,
          } as CSSProperties
        }
      />
      {options.map((option) => (
        <button
          type="button"
          key={option.value}
          aria-pressed={value === option.value}
          onClick={(event) => {
            const keyboard = event.detail === 0;
            if (thumb.current)
              thumb.current.style.transition =
                keyboard || instant
                  ? "none"
                  : "transform var(--tp-segment-duration, 220ms) var(--tp-segment-ease, cubic-bezier(0.32, 0.72, 0, 1))";
            onChange(option.value, keyboard);
          }}
          style={{
            flex: 1,
            border: 0,
            minWidth: 44,
            minHeight: 44,
            padding: "0 10px",
            background: "transparent",
            borderRadius: 999,
            font: "inherit",
            fontSize: "var(--tp-secondary, 15px)",
            fontWeight: 500,
            color:
              value === option.value
                ? "var(--home-ink, #141414)"
                : "var(--home-muted, #555)",
            cursor: "pointer",
          }}
        >
          {option.label}
        </button>
      ))}
      <style>{`.${scope} button:focus-visible{outline:2px solid var(--home-focus,#7a818a);outline-offset:2px}@media(prefers-reduced-motion:reduce){.${scope} span{transition:none!important}}`}</style>
    </div>
  );
}
