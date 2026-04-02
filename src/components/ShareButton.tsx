"use client";

import type { CSSProperties } from "react";

type Props = {
  timeRangeLabel: string;
};

const buttonStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "0.4rem",
  padding: "0.5rem 1rem",
  background: "rgba(255,255,255,0.15)",
  backdropFilter: "blur(8px)",
  WebkitBackdropFilter: "blur(8px)",
  border: "1px solid rgba(255,255,255,0.3)",
  borderRadius: "0.75rem",
  color: "#fff",
  fontWeight: 600,
  fontSize: "0.9rem",
  cursor: "pointer",
  boxShadow: "0 2px 12px rgba(0,0,0,0.2)",
};

function captureCanvas(): string | null {
  const canvas = document.querySelector("canvas");
  if (!canvas) return null;
  // preserveDrawingBuffer: true で初期化済みのため toDataURL は有効
  return canvas.toDataURL("image/png");
}

export default function ShareButton({ timeRangeLabel }: Props) {
  function handleSave() {
    const dataUrl = captureCanvas();
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `music-island-${Date.now()}.png`;
    a.click();
  }

  function handleShare() {
    const text = encodeURIComponent(`私の音楽島（${timeRangeLabel}）🏝️ #music-island`);
    window.open(`https://twitter.com/intent/tweet?text=${text}`, "_blank");
  }

  return (
    <div
      style={{
        position: "fixed",
        bottom: "1.5rem",
        right: "1.5rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
        zIndex: 50,
      }}
    >
      <button onClick={handleSave} style={buttonStyle}>
        <span>📷</span>
        <span>保存</span>
      </button>

      <button onClick={handleShare} style={buttonStyle}>
        <span style={{ fontFamily: "serif", fontWeight: 700 }}>𝕏</span>
        <span>シェア</span>
      </button>
    </div>
  );
}
