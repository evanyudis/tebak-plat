"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import {
  LazyMotion,
  domAnimation,
  m,
  useAnimationControls,
  useReducedMotion,
} from "motion/react";
import { X } from "lucide-react";

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const controls = useAnimationControls();
  const reduced = useReducedMotion();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const style = getComputedStyle(dialog);
    let cancelled = false;
    if (open) {
      if (!dialog.open) {
        controls.set({ opacity: 0, y: reduced ? 0 : 28 });
        dialog.showModal();
      }
      controls.start({
        opacity: 1,
        y: 0,
        transition: reduced
          ? { duration: 0.2, ease: "easeOut" }
          : {
              type: "spring",
              duration: Number(style.getPropertyValue("--tp-sheet-enter")),
              bounce: 0,
            },
      });
    } else if (dialog.open) {
      controls
        .start({
          opacity: 0,
          y: reduced ? 0 : 16,
          transition: {
            duration: reduced
              ? 0.15
              : Number(style.getPropertyValue("--tp-sheet-exit")),
            ease: [0.32, 0.72, 0, 1],
          },
        })
        .then(() => {
          if (!cancelled) dialog.close();
        });
    }
    return () => {
      cancelled = true;
      controls.stop();
    };
  }, [open, controls, reduced]);
  return (
    <LazyMotion features={domAnimation}>
      <m.dialog
        ref={ref}
        className="tp-sheet"
        aria-labelledby={id}
        initial={false}
        animate={controls}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const controls = event.currentTarget.querySelectorAll<HTMLElement>(
            "button:not(:disabled), a[href], input:not(:disabled)",
          );
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
        onCancel={(event) => {
          event.preventDefault();
          onClose();
        }}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const box = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < box.left ||
            event.clientX > box.right ||
            event.clientY < box.top ||
            event.clientY > box.bottom
          )
            onClose();
        }}
      >
        <div className="tp-sheet-grip" aria-hidden />
        <header className="tp-sheet-header">
          <h2 id={id}>{title}</h2>
          <button
            className="tp-icon-button"
            aria-label="Tutup"
            onClick={onClose}
          >
            <X size={20} aria-hidden />
          </button>
        </header>
        {children}
      </m.dialog>
    </LazyMotion>
  );
}
