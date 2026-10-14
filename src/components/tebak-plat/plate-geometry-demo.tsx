"use client";
import { useState } from "react";
import { Plate } from "./plate";
import { PlateFrame } from "./plate-frame";
import { worldPlates } from "./data/world-plates";
import type { PlateDimensions } from "./plate-geometry";

const france = worldPlates.find((entry) => entry.id === "FR")!;
const examples = [
  { id: "ID", label: "Indonesia · 430 × 135 mm", text: "B 1459 ZOD", world: undefined, dimensions: undefined, validity: "10 · 29" },
  { id: "EU", label: "EU · 520 × 110 mm", text: "HA-459-ZD", world: france, dimensions: undefined, validity: null },
  { id: "US", label: "US geometry fixture · 305 × 152 mm", text: "ABC 1234", world: undefined, dimensions: [305, 152] as PlateDimensions, validity: null },
];

export function PlateGeometryDemo() {
  const [active, setActive] = useState(0);
  const example = examples[active];
  return (
    <section aria-label="Plate geometry fixtures" style={{ paddingBlock: 24 }}>
      <h2>Plate geometry</h2>
      <p>US is a size fixture, not a country added to the game.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBlock: 16 }}>
        {examples.map((example, i) => <button key={example.id} className="tp-secondary"
          aria-pressed={active === i} onClick={() => setActive(i)}>{example.id}</button>)}
      </div>
      <div style={{ padding: 12 }} data-geometry-transition="true">
        <PlateFrame world={example.world} dimensions={example.dimensions}>
          <Plate text={example.text} world={example.world} dimensions={example.dimensions}
            validity={example.validity} aria-label={example.label} backdrop debug tilt={false} />
        </PlateFrame>
      </div>
      <div style={{ display: "grid", gap: 24, padding: 12 }}>
        {examples.map((example) => <figure key={example.id} data-geometry-example={example.id} style={{ margin: 0 }}>
          <figcaption style={{ marginBlockEnd: 12 }}>{example.label}</figcaption>
          <PlateFrame world={example.world} dimensions={example.dimensions}>
            <Plate text={example.text} world={example.world} dimensions={example.dimensions}
              validity={example.validity} aria-label={example.label} backdrop debug tilt={false} />
          </PlateFrame>
        </figure>)}
      </div>
    </section>
  );
}
