import Link from "next/link";
import { gameInter } from "@/components/tebak-plat/font";
import { PlateGeometryDemo } from "@/components/tebak-plat/plate-geometry-demo";
import "@/components/tebak-plat/tebak-plat.css";

export const metadata = { title: "Plate geometry", robots: { index: false } };

export default function PlateGeometryPage() {
  return (
    <div className={`${gameInter.variable} tp-app`}>
      <main className="tp-measure" style={{ paddingBlock: 24 }}>
        <Link className="tp-back" href="/craft">← Craft</Link>
        <PlateGeometryDemo />
      </main>
    </div>
  );
}
