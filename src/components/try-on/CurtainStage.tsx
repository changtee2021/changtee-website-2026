"use client";

import * as React from "react";
import { compose, loadPhoto, thumb, W, H, type CurtainDesign } from "@/lib/try-on/curtainEngine";
import { Icon } from "./icons";

export type { CurtainDesign };

export function useRoomThumb(design: CurtainDesign, before = false): string {
  const [src, setSrc] = React.useState("");
  const key = JSON.stringify(design) + String(before);
  React.useEffect(() => {
    let live = true;
    const run = async () => {
      if (design.img) {
        try {
          await loadPhoto(design.img);
        } catch {
          /* keep sample if photo fails */
        }
      }
      if (live) setSrc(thumb(design, before));
    };
    void run();
    return () => {
      live = false;
    };
  }, [key, before, design]);
  return src;
}

const QUAD = ["#F3EFE6", "#D8C7B2", "#64748B", "#1E3A5F"] as const;

function QuadCell({ design, hex, label }: { design: CurtainDesign; hex: string; label: string }) {
  const src = useRoomThumb({ ...design, hex });
  return (
    <span className="qt">
      {src ? <img src={src} alt="" /> : null}
      <span className="tag" style={{ ["--c" as string]: hex }}>
        <i />
        {label}
      </span>
    </span>
  );
}

export function CurtainStage({
  design,
  pos,
  onPos,
  mode = "ba",
}: {
  design: CurtainDesign;
  pos: number;
  onPos: (next: number) => void;
  mode?: "ba" | "ab" | "quad";
}) {
  const beforeRef = React.useRef<HTMLCanvasElement>(null);
  const afterRef = React.useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = React.useState(1);
  const key = JSON.stringify(design);

  React.useEffect(() => {
    let live = true;
    const paint = async () => {
      if (design.img) {
        try {
          await loadPhoto(design.img);
        } catch {
          /* photo optional */
        }
      }
      if (!live) return;
      const before = beforeRef.current?.getContext("2d");
      const after = afterRef.current?.getContext("2d");
      if (before) compose(before, design, { before: mode !== "ab", hex: mode === "ab" ? "#F3EFE6" : undefined });
      if (after) compose(after, design, { before: false });
    };
    void paint();
    return () => {
      live = false;
    };
  }, [key, design, mode]);

  function move(clientX: number, box: DOMRect) {
    const next = Math.max(2, Math.min(98, ((clientX - box.left) / box.width) * 100));
    onPos(next);
  }

  if (mode === "quad") {
    return (
      <div className="stage quad">
        <div className="view">
          {QUAD.map((hex, index) => (
            <QuadCell key={hex} design={design} hex={index === 3 ? design.hex : hex} label={index === 3 ? "สีนี้" : `สี ${index + 1}`} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="stage">
      <div className="view" style={{ transform: `scale(${zoom})` }}>
        <canvas ref={beforeRef} width={W} height={H} />
        <canvas ref={afterRef} width={W} height={H} style={{ clipPath: `inset(0 0 0 ${pos}%)` }} />
      </div>
      <span className="tag l">{mode === "ab" ? "สีเทียบ" : "ก่อน"}</span>
      <span className="tag r">{mode === "ab" ? "สีนี้" : "หลัง"}</span>
      <div className="tools">
        <button type="button" aria-label="ย้อนซูม" disabled={zoom === 1} onClick={() => setZoom(1)}>
          <Icon name="undo" />
        </button>
        <button type="button" aria-label="ซูมออก" disabled={zoom === 1} onClick={() => setZoom((value) => Math.max(1, value - 0.25))}>
          <Icon name="minus" />
        </button>
        <button type="button" aria-label="ซูมเข้า" onClick={() => setZoom((value) => Math.min(2.5, value + 0.25))}>
          <Icon name="plus" />
        </button>
        <button type="button" aria-label="ขยายภาพ" onClick={() => setZoom((value) => (value > 1 ? 1 : 1.6))}>
          <Icon name="full" />
        </button>
      </div>
      <div
        className="line"
        role="slider"
        tabIndex={0}
        aria-label="เลื่อนเพื่อเทียบภาพ"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pos)}
        style={{ left: `${pos}%` }}
        onPointerDown={(event) => {
          const stage = event.currentTarget.parentElement;
          if (!stage) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          move(event.clientX, stage.getBoundingClientRect());
        }}
        onPointerMove={(event) => {
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
          const stage = event.currentTarget.parentElement;
          if (!stage) return;
          move(event.clientX, stage.getBoundingClientRect());
        }}
      >
        <i>
          <Icon name="arrow" size={15} />
          <Icon name="arrow" size={15} />
        </i>
      </div>
    </div>
  );
}

export const ROOMS = [
  ["living", "ห้องรับแขก"],
  ["bedroom", "ห้องนอน"],
  ["condo", "คอนโดกระจก"],
] as const;

export const TYPES = [
  { id: "wave", name: "ม่านลอน", tip: "ลอนนุ่มสม่ำเสมอ" },
  { id: "pleat", name: "ม่านจีบ", tip: "คลาสสิก ดูเป็นทางการ" },
  { id: "grommet", name: "ม่านตาไก่", tip: "ถอดซักง่าย โชว์ราง" },
  { id: "roman", name: "ม่านพับ", tip: "หน้าต่างเล็ก เรียบร้อย" },
  { id: "blinds", name: "มู่ลี่ไม้", tip: "ปรับแสงได้ละเอียด" },
  { id: "roller", name: "ม่านม้วน", tip: "เรียบ ประหยัดที่" },
] as const;

export const COLORS = [
  ["#F3EFE6", "ขาวครีม"],
  ["#D8C7B2", "เบจอบอุ่น"],
  ["#CBD5E1", "เทาอ่อน"],
  ["#64748B", "เทาเข้ม"],
  ["#8FA392", "เขียวเสจ"],
  ["#1E3A5F", "กรมท่า"],
  ["#8B6F56", "น้ำตาลมอคค่า"],
  ["#B97A6B", "เทอราคอตตา"],
] as const;

export function defaultDesign(partial?: Partial<CurtainDesign>): CurtainDesign {
  return {
    scene: "living",
    type: "wave",
    hex: "#D8C7B2",
    layers: "double",
    dir: "center",
    black: false,
    open: 46,
    win: { x: 0.2, y: 0.16, w: 0.6, h: 0.5 },
    ...partial,
  };
}
