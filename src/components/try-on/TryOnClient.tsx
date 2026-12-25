"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { PdpaConsentField } from "@/components/forms/PdpaConsentField";
import { isTurnstileEnabled, TurnstileField } from "@/components/forms/TurnstileField";
import { thankYouHref } from "@/lib/leads/quote-no";
import { useI18n } from "@/lib/i18n/use-i18n";
import { COLORS, CurtainStage, defaultDesign, ROOMS, TYPES, useRoomThumb } from "./CurtainStage";
import { Icon, TypeIcon } from "./icons";
import "./try-on.css";

function RoomPick({
  scene,
  label,
  pressed,
  onPick,
}: {
  scene: string;
  label: string;
  pressed: boolean;
  onPick: () => void;
}) {
  const src = useRoomThumb(defaultDesign({ scene }));
  return (
    <button type="button" aria-pressed={pressed} onClick={onPick}>
      {src ? <img src={src} alt="" /> : <span />}
      {label}
    </button>
  );
}

export function TryOnClient() {
  const router = useRouter();
  const { locale } = useI18n();
  const [photo, setPhoto] = useState<string | undefined>();
  const [photoFile, setPhotoFile] = useState<File | undefined>();
  const [style, setStyle] = useState<(typeof TYPES)[number]["id"]>("wave");
  const [color, setColor] = useState<string>(COLORS[1][0]);
  const [scene, setScene] = useState("living");
  const [pos, setPos] = useState(46);
  const [openAmt, setOpenAmt] = useState(46);
  const [mode, setMode] = useState<"ba" | "ab" | "quad">("ba");
  const [requestOpen, setRequestOpen] = useState(false);
  const [survey, setSurvey] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const onTurnstile = useCallback((token: string | null) => {
    setTurnstileToken(token);
  }, []);

  const design = defaultDesign({
    scene,
    type: style,
    hex: color,
    open: openAmt,
    img: photo,
  });
  const typeName = TYPES.find((item) => item.id === style)?.name ?? "ม่านลอน";
  const colorName = COLORS.find(([hex]) => hex.toLowerCase() === color.toLowerCase())?.[1] ?? "สีที่เลือก";
  const roomName = ROOMS.find(([id]) => id === scene)?.[1] ?? "ห้องรับแขก";
  const preview = useRoomThumb(design);

  function onPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  }

  function saveImage() {
    if (!preview) return;
    const link = document.createElement("a");
    link.href = preview;
    link.download = "curtain-try-on.jpg";
    link.click();
    setSaved(true);
  }

  async function onSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    if (isTurnstileEnabled() && !turnstileToken) {
      setError("กรุณายืนยันว่าคุณไม่ใช่บอท");
      setPending(false);
      return;
    }
    const contact = String(formData.get("phone") || "").trim();
    const looksLikePhone = /^[0-9+\-\s()]{9,20}$/.test(contact);
    const extraLine = String(formData.get("lineId") || "").trim();
    const payload = {
      source: "contact" as const,
      tryOn: true as const,
      fullName: String(formData.get("fullName") || ""),
      phone: looksLikePhone ? contact : "",
      lineId: extraLine || (looksLikePhone ? "" : contact),
      email: String(formData.get("email") || ""),
      message: `ลองม่านบนเว็บ ${roomName} ${typeName} ${colorName}${survey ? " ขอนัดวัดหน้างาน" : ""}`,
      productInterest: "ลองม่าน",
      inquiryType: "ลองม่าน",
      pdpaAccepted: formData.get("pdpaAccepted") === "on",
      turnstileToken: turnstileToken || undefined,
    };
    if (!payload.phone) {
      setError("กรุณากรอกเบอร์โทรศัพท์");
      setPending(false);
      return;
    }
    try {
      let res: Response;
      if (photoFile) {
        const body = new FormData();
        body.set("tryOn", "true");
        body.set("fullName", payload.fullName);
        body.set("phone", payload.phone);
        body.set("lineId", payload.lineId);
        body.set("email", payload.email);
        body.set("message", payload.message);
        body.set("productInterest", payload.productInterest);
        body.set("inquiryType", payload.inquiryType);
        if (payload.pdpaAccepted) body.set("pdpaAccepted", "true");
        if (payload.turnstileToken) body.set("turnstileToken", payload.turnstileToken);
        body.set("siteImage", photoFile);
        res = await fetch("/api/leads", { method: "POST", body });
      } else {
        res = await fetch("/api/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      const json = (await res.json()) as { error?: string; quoteNo?: string | null };
      if (!res.ok) throw new Error(json.error || "ส่งข้อมูลไม่สำเร็จ");
      router.push(thankYouHref(json.quoteNo, locale));
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
      setPending(false);
    }
  }

  return (
    <div className="ct-try">
      <div className="customer">
      <header className="top">
        <div className="brand">
          <span className="logo" role="img" aria-label="โลโก้ช่างตี๋ ผ้าม่าน" />
          <div>
            <b>ช่างตี๋ ผ้าม่าน</b>
            <small>ม่านสั่งตัด วัดและติดตั้งถึงบ้าน</small>
          </div>
        </div>
        <button className="btn" type="button" onClick={() => setRequestOpen(true)}>
          นัดวัดหน้างาน
        </button>
      </header>
      <main className="cust">
        <div className="lead">
          <h1>เห็นม่านในห้องคุณก่อนสั่งตัด</h1>
          <p>แตะสีหรือทรง ภาพเปลี่ยนให้ดูกันที่ ฟรี</p>
        </div>
        <div className="left">
          <CurtainStage design={design} pos={pos} onPos={setPos} mode={mode} />
          <div className="stagebar">
            <div className="seg">
              <button type="button" aria-pressed={mode === "ba"} onClick={() => setMode("ba")}>
                ก่อน/หลัง
              </button>
              <button type="button" aria-pressed={mode === "ab"} onClick={() => setMode("ab")}>
                เทียบ 2 สี
              </button>
              <button type="button" aria-pressed={mode === "quad"} onClick={() => setMode("quad")}>
                เทียบ 4 สี
              </button>
            </div>
            <label className="rng">
              <span>เปิดม่าน</span>
              <input type="range" min={0} max={100} value={openAmt} onChange={(e) => setOpenAmt(Number(e.target.value))} />
            </label>
          </div>
        </div>
        <aside className="ctl">
          <section className="s-col">
            <h3>
              สี
              <small>{colorName}, ลองได้ไม่จำกัด</small>
            </h3>
            <div className="sws">
              {COLORS.map(([hex, name]) => (
                <button
                  key={hex}
                  type="button"
                  className="sw"
                  aria-pressed={color === hex}
                  aria-label={name}
                  style={{ ["--c" as string]: hex }}
                  onClick={() => setColor(hex)}
                />
              ))}
              <label className="sw" aria-label="เลือกสีเอง" style={{ ["--c" as string]: color }}>
                <Icon name="plus" />
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
              </label>
            </div>
          </section>
          <section className="s-type">
            <h3>ทรงม่าน</h3>
            <div className="types">
              {TYPES.map((item) => (
                <button key={item.id} type="button" aria-pressed={style === item.id} onClick={() => setStyle(item.id)}>
                  <TypeIcon type={item.id} />
                  <b>{item.name}</b>
                  <small>{item.tip}</small>
                </button>
              ))}
            </div>
          </section>
          <section className="s-room">
            <h3>ห้อง</h3>
            <div className="rooms">
              <label className="up">
                <Icon name="cam" />
                ใช้รูปห้องคุณ
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onPhoto(e.target.files?.[0])} />
              </label>
              {ROOMS.map(([id, label]) => (
                <RoomPick key={id} scene={id} label={label} pressed={scene === id && !photo} onPick={() => { setScene(id); setPhoto(undefined); setPhotoFile(undefined); }} />
              ))}
            </div>
          </section>
          <div className="cta">
            <button className="btn" type="button" onClick={saveImage}>
              <Icon name="down" /> <span>{saved ? "บันทึกแล้ว" : "บันทึก"}</span>
            </button>
            <button className="btn red" type="button" onClick={() => setRequestOpen(true)}>
              ขอใบเสนอราคาฟรี
            </button>
          </div>
        </aside>
      </main>

      {requestOpen ? (
        <div className="veil">
          <form className="sheet" action={onSubmit}>
            <button className="ib x" type="button" aria-label="ปิด" onClick={() => setRequestOpen(false)}>
              <Icon name="x" />
            </button>
            <h2>ขอใบเสนอราคาฟรี</h2>
            <div className="sum">
              {preview ? <img src={preview} alt="" /> : null}
              <div>
                <b>
                  {roomName}, {typeName}, 2 ชั้น
                </b>
                <p>
                  {colorName}
                  <br />
                  {roomName} ภาพนี้จะส่งไปให้อัตโนมัติ
                </p>
              </div>
            </div>
            <label className="fld">
              <span>ชื่อเล่นหรือชื่อที่ให้เรียก</span>
              <input name="fullName" required minLength={2} />
            </label>
            <label className="fld">
              <span>เบอร์โทรศัพท์</span>
              <input name="phone" required inputMode="tel" />
            </label>
            <label className="tog">
              <input type="checkbox" checked={survey} onChange={(e) => setSurvey(e.target.checked)} />
              <i />
              ให้ช่างไปวัดที่บ้าน
            </label>
            <details className="fold">
              <summary>
                รู้เบอร์หรือขนาดแล้ว ใส่ได้ (ไม่บังคับ)
                <Icon name="arrow" size={16} />
              </summary>
              <div>
                <label className="fld">
                  <span>LINE</span>
                  <input name="lineId" />
                </label>
                <label className="fld">
                  <span>อีเมล</span>
                  <input name="email" type="email" />
                </label>
              </div>
            </details>
            {error ? <p className="err">{error}</p> : null}
            <PdpaConsentField />
            <TurnstileField onToken={onTurnstile} />
            <button className="btn red wide" type="submit" disabled={pending}>
              ส่งให้ช่างตี๋
            </button>
            <p className="hint">ใช้เบอร์และที่อยู่เพื่อเสนอราคาและนัดหมายเท่านั้น</p>
          </form>
        </div>
      ) : null}
      </div>
    </div>
  );
}
