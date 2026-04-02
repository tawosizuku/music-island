"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { SimplexNoise } from "three/addons/math/SimplexNoise.js";
import { Sky } from "three/addons/objects/Sky.js";
import type { TimeRange, IslandArtistData } from "@/types/spotify";

// ─── ジャンル別木の設定 ──────────────────────────────────────────────────────

type TreeShape = "deciduous" | "pine" | "tropical" | "crystal";
type GenreConfig = { leafColor: number; trunkColor: number; shape: TreeShape };

const GENRE_CONFIG: Record<string, GenreConfig> = {
  pop:        { leafColor: 0xcc4466, trunkColor: 0x8a6050, shape: "deciduous" },
  rock:       { leafColor: 0x4a7a5a, trunkColor: 0x5a4030, shape: "pine"      },
  jazz:       { leafColor: 0xc8956c, trunkColor: 0x7a5c40, shape: "tropical"  },
  electronic: { leafColor: 0x20d0e0, trunkColor: 0x203848, shape: "crystal"   },
  "hip-hop":  { leafColor: 0xe29578, trunkColor: 0x8a6040, shape: "tropical"  },
  default:    { leafColor: 0x7a9a7a, trunkColor: 0x6a5040, shape: "deciduous" },
};

// ─── ジャンル別島テーマ ──────────────────────────────────────────────────────
// 再生量トップのジャンルで島全体の色・雰囲気が変わる

type IslandTheme = {
  fogColor:          number;
  seaColor:          number;
  islandColor:       number;
  sandColor:         number;
  mountainBase:      number;
  mountainMid:       number;
  mountainPeak:      number;
  ambientColor:      number;
  ambientIntensity:  number;
  sunColor:          number;
  sunIntensity:      number;
  fillColor:         number;
  fillIntensity:     number;
  // Sky shader params
  skyTurbidity:      number; // 大気の濁り 0〜20
  skyRayleigh:       number; // レイリー散乱（青空の強さ）0〜4
  skyMie:            number; // ミー散乱（霞）0〜0.1
  skyMieG:           number; // ミー散乱の指向性 0〜1
  sunElevation:      number; // 太陽高度（度）
  sunAzimuth:        number; // 太陽方位角（度）
  exposure:          number; // レンダラー露出補正
  // 波パラメーター（ジャンル別）
  waveAmp1:          number; // sin 波1 振幅
  waveAmp2:          number; // sin 波2 振幅
  waveSpeed1:        number; // sin 波1 速度
  waveSpeed2:        number; // sin 波2 速度
};

const ISLAND_THEMES: Record<string, IslandTheme> = {
  // ポップ：パステルピンク、明るく軽やか
  pop: {
    fogColor:         0xffd0ee,
    seaColor:         0x5bc8d6,
    islandColor:      0xe8b4a0,
    sandColor:        0xf5dcc8,
    mountainBase:     0xb85898,
    mountainMid:      0xd880b8,
    mountainPeak:     0xffd0e8,
    ambientColor:     0xffd0e0,
    ambientIntensity: 0.65,
    sunColor:         0xffe4d0,
    sunIntensity:     3.2,
    fillColor:        0xb8d8ff,
    fillIntensity:    0.9,
    skyTurbidity:     3.0,
    skyRayleigh:      2.5,
    skyMie:           0.004,
    skyMieG:          0.72,
    sunElevation:     35,
    sunAzimuth:       130,
    exposure:         0.45,
    waveAmp1:         0.07,  waveAmp2:    0.05,
    waveSpeed1:       1.2,   waveSpeed2:  0.9,
  },
  // ロック：ダーク、重厚、劇的な影
  rock: {
    fogColor:         0x181828,
    seaColor:         0x1a3050,
    islandColor:      0x484838,
    sandColor:        0x686858,
    mountainBase:     0x201830,
    mountainMid:      0x403858,
    mountainPeak:     0x786880,
    ambientColor:     0x3050a0,
    ambientIntensity: 0.50,
    sunColor:         0xb0c8ff,
    sunIntensity:     3.0,
    fillColor:        0x182858,
    fillIntensity:    0.65,
    skyTurbidity:     14,
    skyRayleigh:      1.2,
    skyMie:           0.05,
    skyMieG:          0.88,
    sunElevation:     14,
    sunAzimuth:       200,
    exposure:         0.42,
    waveAmp1:         0.14,  waveAmp2:    0.10,
    waveSpeed1:       0.9,   waveSpeed2:  0.6,
  },
  // ジャズ：ゴールデンアワー、ウォーム
  jazz: {
    fogColor:         0xf8d880,
    seaColor:         0x806028,
    islandColor:      0xe09858,
    sandColor:        0xf0c880,
    mountainBase:     0x784820,
    mountainMid:      0xb07838,
    mountainPeak:     0xf0c060,
    ambientColor:     0xff9820,
    ambientIntensity: 0.55,
    sunColor:         0xff8818,
    sunIntensity:     3.8,
    fillColor:        0xff5808,
    fillIntensity:    0.55,
    skyTurbidity:     10,
    skyRayleigh:      3.5,
    skyMie:           0.010,
    skyMieG:          0.78,
    sunElevation:     10,
    sunAzimuth:       265,
    exposure:         0.50,
    waveAmp1:         0.06,  waveAmp2:    0.04,
    waveSpeed1:       0.7,   waveSpeed2:  0.5,
  },
  // エレクトロニック：ディープネイビー、ネオンシアン（夜明け前）
  electronic: {
    fogColor:         0x040e18,
    seaColor:         0x084860,
    islandColor:      0x102838,
    sandColor:        0x184858,
    mountainBase:     0x082848,
    mountainMid:      0x0868a0,
    mountainPeak:     0x08d0e8,
    ambientColor:     0x0870c0,
    ambientIntensity: 0.38,
    sunColor:         0x28c8f0,
    sunIntensity:     2.0,
    fillColor:        0x2038a0,
    fillIntensity:    0.7,
    skyTurbidity:     20,
    skyRayleigh:      0.4,
    skyMie:           0.002,
    skyMieG:          0.98,
    sunElevation:     5,
    sunAzimuth:       90,
    exposure:         0.14,
    waveAmp1:         0.04,  waveAmp2:    0.08,
    waveSpeed1:       1.8,   waveSpeed2:  2.2,
  },
  // ヒップホップ：ウォームオレンジ、夕焼け
  "hip-hop": {
    fogColor:         0xe08020,
    seaColor:         0x305878,
    islandColor:      0xc07028,
    sandColor:        0xe8a850,
    mountainBase:     0x784010,
    mountainMid:      0xc06820,
    mountainPeak:     0xf09840,
    ambientColor:     0xff8010,
    ambientIntensity: 0.52,
    sunColor:         0xffa020,
    sunIntensity:     3.5,
    fillColor:        0xe05000,
    fillIntensity:    0.55,
    skyTurbidity:     8,
    skyRayleigh:      4.0,
    skyMie:           0.006,
    skyMieG:          0.82,
    sunElevation:     7,
    sunAzimuth:       258,
    exposure:         0.50,
    waveAmp1:         0.10,  waveAmp2:    0.07,
    waveSpeed1:       0.8,   waveSpeed2:  0.6,
  },
  // デフォルト：Monument Valley スタイル、午後の澄んだ空
  default: {
    fogColor:         0xfde9e2,
    seaColor:         0x218380,
    islandColor:      0xc8956c,
    sandColor:        0xe8c9a0,
    mountainBase:     0x5c4070,
    mountainMid:      0x7a5c8a,
    mountainPeak:     0xf5f0e8,
    ambientColor:     0xb5c5d8,
    ambientIntensity: 0.4,
    sunColor:         0xffe4c4,
    sunIntensity:     3.5,
    fillColor:        0x9ab8ff,
    fillIntensity:    0.8,
    skyTurbidity:     4,
    skyRayleigh:      2.0,
    skyMie:           0.003,
    skyMieG:          0.75,
    sunElevation:     25,
    sunAzimuth:       180,
    exposure:         0.45,
    waveAmp1:         0.05,  waveAmp2:    0.04,
    waveSpeed1:       1.1,   waveSpeed2:  0.8,
  },
};

/** 再生量加重でドミナントジャンルを決定 */
function getDominantGenre(artists: IslandArtistData[]): string {
  const counts = new Map<string, number>();
  for (const a of artists) {
    counts.set(a.genre, (counts.get(a.genre) ?? 0) + a.playCount);
  }
  let best = "default";
  let max  = 0;
  for (const [g, c] of counts) {
    if (c > max && g in ISLAND_THEMES) { max = c; best = g; }
  }
  return best;
}

const GY = 0.6; // 島の地表 Y

type Props = { timeRange: TimeRange; artists: IslandArtistData[] };

// ─── ユーティリティ ──────────────────────────────────────────────────────────

function jitter(geo: THREE.BufferGeometry, amt: number): THREE.BufferGeometry {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  let maxY = -Infinity;
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y > maxY) maxY = y; }
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(pos.getY(i) - maxY) < 0.01) continue;
    pos.setXYZ(i,
      pos.getX(i) + Math.sin(i * 13.7 + 1.2) * amt,
      pos.getY(i) + Math.cos(i *  9.1 + 3.4) * amt * 0.4,
      pos.getZ(i) + Math.cos(i *  7.3 + 2.5) * amt,
    );
  }
  geo.computeVertexNormals();
  return geo;
}

function shadow(mesh: THREE.Mesh, cast = true, recv = false): THREE.Mesh {
  mesh.castShadow    = cast;
  mesh.receiveShadow = recv;
  return mesh;
}

function hexToRGB(h: number): [number, number, number] {
  return [(h >> 16 & 0xFF) / 255, (h >> 8 & 0xFF) / 255, (h & 0xFF) / 255];
}

// ─── 山（FBM ノイズ＋テーマ頂点カラー） ─────────────────────────────────────

function buildMountain(theme: IslandTheme): THREE.Group {
  const g     = new THREE.Group();
  const noise = new SimplexNoise();

  const RINGS  = 60;
  const SEGS   = 90;
  const MAX_R  = 6.8;
  const BASE_H = 9.5; // 地表からの高さ（以前14.0→比率を自然に修正）

  const baseRGB = hexToRGB(theme.mountainBase);
  const midRGB  = hexToRGB(theme.mountainMid);
  const peakRGB = hexToRGB(theme.mountainPeak);

  /** 高さ 0〜1 をテーマの 3 色でグラデーション */
  function mvCol(t: number): [number, number, number] {
    t = Math.max(0, Math.min(1, t));
    if (t < 0.5) {
      const f = t / 0.5;
      return [
        baseRGB[0] + f * (midRGB[0] - baseRGB[0]),
        baseRGB[1] + f * (midRGB[1] - baseRGB[1]),
        baseRGB[2] + f * (midRGB[2] - baseRGB[2]),
      ];
    } else {
      const f = (t - 0.5) / 0.5;
      return [
        midRGB[0] + f * (peakRGB[0] - midRGB[0]),
        midRGB[1] + f * (peakRGB[1] - midRGB[1]),
        midRGB[2] + f * (peakRGB[2] - midRGB[2]),
      ];
    }
  }

  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];

  // 頂点（ピーク）
  pos.push(0, GY + BASE_H, 0);
  col.push(...mvCol(1.0));

  for (let r = 0; r < RINGS; r++) {
    const t      = (r + 1) / RINGS;
    const radius = Math.pow(t, 0.78) * MAX_R;

    for (let s = 0; s <= SEGS; s++) {
      const angle = (s / SEGS) * Math.PI * 2;
      const cx = Math.cos(angle);
      const cz = Math.sin(angle);

      // FBM: 4 オクターブで自然な山肌
      const nx = cx * radius * 0.18;
      const nz = cz * radius * 0.18;
      const n  =
        noise.noise(nx,       nz      ) * 1.000 +
        noise.noise(nx * 2.3, nz * 2.3) * 0.500 +
        noise.noise(nx * 4.9, nz * 4.9) * 0.250 +
        noise.noise(nx * 9.7, nz * 9.7) * 0.125;
      const nNorm = n / 1.875;

      const coneH    = Math.pow(1 - t, 1.15) * BASE_H; // 少し緩やかなプロファイル
      const noiseAmt = (1 - t * 0.6) * 1.6;           // ノイズ量をBASE_H縮小に合わせて調整
      const y        = GY + coneH + nNorm * noiseAmt;

      pos.push(cx * radius, y, cz * radius);
      col.push(...mvCol(Math.max(0, (y - GY) / BASE_H)));
    }
  }

  // 中心ファン
  for (let s = 0; s < SEGS; s++) idx.push(0, 1 + s, 2 + s);
  // リング間クワッド
  const vpr = SEGS + 1;
  for (let r = 0; r < RINGS - 1; r++) {
    const base = 1 + r       * vpr;
    const next = 1 + (r + 1) * vpr;
    for (let s = 0; s < SEGS; s++) {
      idx.push(base + s, next + s, base + s + 1);
      idx.push(base + s + 1, next + s, next + s + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("color",    new THREE.BufferAttribute(new Float32Array(col), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  g.add(shadow(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness:    0.88,
    metalness:    0.0,
  })), true, true));

  // 裾の岩塊（MeshStandardMaterial で物理ベースに統一）
  const boulderMat = new THREE.MeshStandardMaterial({ color: 0x8a7060, roughness: 0.95, metalness: 0.02, flatShading: true });
  for (const [bx, bz, bs] of [
    [3.5, 2.0, 0.6], [-3.0, 2.5, 0.5], [2.0, -3.5, 0.55],
    [-3.8, -1.5, 0.45], [4.2, -2.8, 0.4], [-1.5, 4.0, 0.5],
  ] as [number, number, number][]) {
    const b = shadow(new THREE.Mesh(
      jitter(new THREE.IcosahedronGeometry(bs, 1).toNonIndexed(), 0.10),
      boulderMat,
    ));
    b.position.set(bx, GY + bs * 0.6, bz);
    b.rotation.y = bx;
    g.add(b);
  }

  return g;
}

// ─── 木（再帰的枝分かれ） ────────────────────────────────────────────────────

/**
 * 再帰的に枝を生成する。
 * origin から dir 方向に長さ length・半径 radius の枝を作り、
 * depth > 0 なら先端から子枝を展開、depth = 0 なら葉クラスターを置く。
 */
function addBranch(
  g: THREE.Group,
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  radius: number,
  depth: number,
  trunkMat: THREE.Material,
  leafMat: THREE.Material,
  seed: number,
): void {
  const nDir = dir.clone().normalize();

  // シリンダーを dir 方向に向ける
  const cyl  = new THREE.CylinderGeometry(radius * 0.65, radius, length, 6);
  const mesh = shadow(new THREE.Mesh(cyl, trunkMat));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nDir);
  mesh.position.copy(origin).addScaledVector(nDir, length * 0.5);
  g.add(mesh);

  const tip = origin.clone().addScaledVector(nDir, length);
  // シード固定の疑似乱数
  const rnd = (n: number) => Math.abs(Math.sin(seed * 127.1 + n * 311.7)) ;

  if (depth <= 0) {
    // 葉クラスター — 5〜7個の重なり合う楕円体（上広・下平の樹冠シルエット）
    const lr    = 0.28 + radius * 3.5;
    const count = 5 + Math.floor(rnd(10) * 3); // 5〜7個
    for (let k = 0; k < count; k++) {
      const r2   = lr * (0.55 + rnd(k * 3 + 1) * 0.50);
      const leaf = shadow(new THREE.Mesh(
        new THREE.SphereGeometry(r2, 6, 4),
        leafMat,
      ));
      // 横広・縦潰れ（現実の葉叢の非対称）
      leaf.scale.set(1.15 + rnd(k + 7) * 0.35, 0.65 + rnd(k + 8) * 0.28, 1.0 + rnd(k + 9) * 0.30);
      leaf.position.set(
        tip.x + (rnd(k + 1) - 0.5) * lr * 1.4,
        tip.y + (rnd(k + 2) - 0.2) * lr * 0.7, // 少し上方向に偏らせる
        tip.z + (rnd(k + 3) - 0.5) * lr * 1.4,
      );
      g.add(leaf);
    }
    return;
  }

  // 子枝を 2〜3 本展開（da Vinci 則で太さを決定）
  const numChild = rnd(depth * 7 + 1) > 0.52 ? 3 : 2;
  const childLen = length * (0.60 + rnd(2) * 0.12);
  // da Vinci 則: Σ(child_r^2) = parent_r^2 → child_r = parent_r / sqrt(numChild)
  const childR   = radius / Math.sqrt(numChild);

  for (let i = 0; i < numChild; i++) {
    const spread = Math.PI / 6 + rnd(i * 5 + 3) * Math.PI / 7; // 30〜56°
    const rotate = (i / numChild) * Math.PI * 2 + rnd(i * 3 + 5) * 0.8;

    // 現在の枝方向に対して相対的な子枝方向
    const local = new THREE.Vector3(
      Math.cos(rotate) * Math.sin(spread),
      Math.cos(spread),
      Math.sin(rotate) * Math.sin(spread),
    );
    local.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), nDir),
    );

    addBranch(g, tip, local, childLen, childR, depth - 1, trunkMat, leafMat, seed + i * 73 + depth * 31);
  }
}

function buildTree(h: number, cfg: GenreConfig, seed = 42): THREE.Group {
  const g        = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: cfg.trunkColor, roughness: 0.90, metalness: 0, flatShading: true });
  // transparent: true で逆光時の透過感（葉の生命感）を表現
  const leafMat  = new THREE.MeshStandardMaterial({ color: cfg.leafColor, roughness: 0.82, flatShading: true, transparent: true, opacity: 0.84 });
  const rnd      = (n: number) => Math.abs(Math.sin(seed * 43.7 + n * 127.1));

  if (cfg.shape === "deciduous") {
    // ── 広葉樹: 曲がった幹 + バットレス + 再帰枝分かれ ──────────────────────
    const trunkH = h * 0.44;
    const trunkR = 0.11 + h * 0.022;

    // 幹を CatmullRomCurve3 で微妙に曲げる（自然な育ち方）
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0,            0,              0),
      new THREE.Vector3(rnd(1) * 0.06 - 0.03, trunkH * 0.35, rnd(2) * 0.06 - 0.03),
      new THREE.Vector3(rnd(3) * 0.09 - 0.045, trunkH * 0.70, rnd(4) * 0.09 - 0.045),
      new THREE.Vector3(0,            trunkH,         0),
    ]);
    const trunk = shadow(new THREE.Mesh(
      new THREE.TubeGeometry(trunkCurve, 8, trunkR * 0.88, 8, false),
      trunkMat,
    ));
    g.add(trunk);

    // 根元の広がり（バットレス）
    const buttress = shadow(new THREE.Mesh(
      new THREE.CylinderGeometry(trunkR * 1.05, trunkR * 1.85, trunkH * 0.10, 8),
      trunkMat,
    ));
    buttress.position.y = trunkH * 0.05;
    g.add(buttress);

    // 幹の上部から 3〜4 本の主枝（再帰深度 2）
    const numMain = 3 + (rnd(0) > 0.55 ? 1 : 0);
    for (let i = 0; i < numMain; i++) {
      const spread = Math.PI / 6 + rnd(i + 1) * Math.PI / 8;
      const rotate = (i / numMain) * Math.PI * 2 + rnd(i + 2) * 0.6;
      const bDir   = new THREE.Vector3(
        Math.cos(rotate) * Math.sin(spread),
        Math.cos(spread),
        Math.sin(rotate) * Math.sin(spread),
      ).normalize();
      addBranch(
        g,
        new THREE.Vector3(0, trunkH * (0.85 + rnd(i + 3) * 0.12), 0),
        bDir,
        h * (0.28 + rnd(i + 4) * 0.14),
        trunkR * (0.40 + rnd(i + 5) * 0.12),
        2,
        trunkMat, leafMat,
        seed + i * 97,
      );
    }

  } else if (cfg.shape === "pine") {
    // ── 針葉樹: 幹 + 層ごとの水平枝 + 葉コーン ────────────────────────────
    const trunkR = 0.05 + h * 0.014;
    const trunk  = shadow(new THREE.Mesh(
      new THREE.CylinderGeometry(trunkR * 0.45, trunkR, h, 7),
      trunkMat,
    ));
    trunk.position.y = h / 2;
    g.add(trunk);

    const tiers = 5 + Math.round(h * 0.6);
    for (let t = 0; t < tiers; t++) {
      const tf   = t / (tiers - 1);               // 0=下、1=上
      const ty   = h * (0.15 + tf * 0.75);
      const len  = (1 - tf * 0.72) * (0.65 + h * 0.13);
      const numB = 6 - Math.floor(tf * 2);         // 下ほど枝が多い

      for (let b = 0; b < numB; b++) {
        const ang  = (b / numB) * Math.PI * 2 + tf * 0.7;
        // 下層ほど垂れる: 底-50°(−0.87rad)、頂点付近+10°(+0.17rad)
        const droopY = THREE.MathUtils.lerp(-0.87, 0.17, tf);
        const bDir   = new THREE.Vector3(Math.cos(ang), droopY, Math.sin(ang)).normalize();
        const bOrig  = new THREE.Vector3(0, ty, 0);
        const bR     = trunkR * (0.25 + (1 - tf) * 0.14);

        // 枝シリンダー
        const cyl = shadow(new THREE.Mesh(new THREE.CylinderGeometry(bR * 0.5, bR, len, 5), trunkMat));
        cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bDir);
        cyl.position.copy(bOrig).addScaledVector(bDir, len * 0.5);
        g.add(cyl);

        // 枝先の葉コーン（下層は大きく広がる）
        const coneR = len * (0.40 + (1 - tf) * 0.20);
        const lc = shadow(new THREE.Mesh(new THREE.ConeGeometry(coneR, len * 0.8, 7), leafMat));
        lc.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bDir.clone().negate());
        lc.position.copy(bOrig).addScaledVector(bDir, len * 0.65);
        g.add(lc);
      }
    }
    // 頂点コーン（細く短く、最上段枝より上）
    const tip = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.09, h * 0.14, 6), leafMat));
    tip.position.y = h * 0.94;
    g.add(tip);

  } else if (cfg.shape === "tropical") {
    // ── 熱帯樹: 傾いた幹 + Bezier アーチ状のヤシ葉 ─────────────────────────
    const trunkR = 0.07 + h * 0.016;
    // 幹を CatmullRomCurve3 で微妙に曲げる
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0,       0,       0),
      new THREE.Vector3(0.04,   h * 0.4, 0.02),
      new THREE.Vector3(0.08,   h * 0.7, 0.04),
      new THREE.Vector3(0.06,   h,       0.02),
    ]);
    const trunk = shadow(new THREE.Mesh(
      new THREE.TubeGeometry(trunkCurve, 8, trunkR, 7, false),
      trunkMat,
    ));
    g.add(trunk);

    // 葉の数（大きい木ほど多め）
    const numLeaves = 8 + Math.round(h * 0.8);
    const leafLen   = 0.9 + h * 0.30;
    for (let l = 0; l < numLeaves; l++) {
      const ang = (l / numLeaves) * Math.PI * 2;
      const cx  = Math.cos(ang);
      const cz  = Math.sin(ang);

      // QuadraticBezierCurve3 で「上に出てから垂れる」アーチ形状
      const leafCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(cx * 0.08, h,          cz * 0.08),          // 根元（幹頂点）
        new THREE.Vector3(cx * leafLen * 0.42, h + leafLen * 0.44, cz * leafLen * 0.42), // 制御点（上に膨らむ）
        new THREE.Vector3(cx * leafLen,        h - leafLen * 0.38, cz * leafLen),        // 先端（しっかり垂れる）
      );

      const tube = shadow(new THREE.Mesh(
        new THREE.TubeGeometry(leafCurve, 10, 0.028 + h * 0.006, 4, false),
        leafMat,
      ));
      g.add(tube);

      // 葉軸に沿って羽状複葉（接線方向に合わせて配置）
      const divisions = 7;
      for (let p = 1; p < divisions - 1; p++) {
        const u    = p / divisions;
        const pt   = leafCurve.getPoint(u);
        const tan  = leafCurve.getTangent(u).normalize();
        const pf   = u;
        const wid  = leafLen * 0.15 * (1 - pf * 0.55);
        const perpQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
        for (const side of [-1, 1]) {
          const lf = shadow(new THREE.Mesh(
            new THREE.ConeGeometry(wid * 0.28, wid, 4),
            leafMat,
          ));
          // 接線に垂直な方向に展開
          const sideVec = new THREE.Vector3(side, 0, 0).applyQuaternion(perpQ);
          lf.position.copy(pt).addScaledVector(sideVec, wid * 0.5);
          lf.quaternion.copy(perpQ);
          lf.rotateZ(side * 1.1); // 横に広げる
          g.add(lf);
        }
      }
    }

  } else {
    // ── crystal: 幹 + 縦長主結晶 + 周囲の斜め小結晶クラスター ──────────────
    const cm = new THREE.MeshStandardMaterial({
      color: cfg.leafColor, transparent: true, opacity: 0.82, flatShading: true,
      emissive: new THREE.Color(cfg.leafColor), emissiveIntensity: 0.42,
    });
    const trunk = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.10, h, 6), trunkMat));
    trunk.position.y = h / 2;
    g.add(trunk);

    // 中央主結晶（縦長に stretch して尖らせる）
    const mainSz = 0.52 + h * 0.10;
    const main   = shadow(new THREE.Mesh(new THREE.OctahedronGeometry(mainSz), cm));
    main.scale.set(0.55, 1.55, 0.55); // 縦長化
    main.position.y = h + mainSz * 0.9;
    main.rotation.y = rnd(99) * Math.PI;
    g.add(main);

    // 周囲4本の斜め小結晶
    for (let k = 0; k < 4; k++) {
      const ang  = (k / 4) * Math.PI * 2 + rnd(k * 7) * 0.4;
      const subSz = mainSz * (0.38 + rnd(k * 5 + 1) * 0.20);
      const sub  = shadow(new THREE.Mesh(new THREE.OctahedronGeometry(subSz), cm));
      sub.scale.set(0.5, 1.6 + rnd(k * 3) * 0.5, 0.5);
      sub.position.set(
        Math.cos(ang) * mainSz * 0.72,
        h + mainSz * 0.35 + rnd(k + 2) * mainSz * 0.4,
        Math.sin(ang) * mainSz * 0.72,
      );
      sub.rotation.set(0.45 + rnd(k + 3) * 0.3, ang, 0.25 + rnd(k + 4) * 0.2);
      g.add(sub);
    }
  }

  return g;
}

/** 山裾（半径6.9〜7.4）に低木を配置して植生帯を作る */
function addFoliageBelt(ig: THREE.Group, theme: IslandTheme): void {
  const NUM = 20;
  // islandColor と mountainBase を混ぜて自然な低木色にする
  const [ir, ig2, ib] = hexToRGB(theme.islandColor);
  const [mr, mg, mb]  = hexToRGB(theme.mountainBase);
  const blendHex = (
    (Math.round((ir * 0.55 + mr * 0.45) * 255) << 16) |
    (Math.round((ig2 * 0.55 + mg * 0.45) * 255) << 8)  |
    Math.round((ib * 0.55 + mb * 0.45) * 255)
  );
  // 3種類の低木（A: 丸型、B: 細長型、C: クランプ型）で植生の多様性を演出
  const shrubMatA = new THREE.MeshStandardMaterial({ color: blendHex, roughness: 0.85, metalness: 0, flatShading: true });
  const shrubMatB = new THREE.MeshStandardMaterial({ color: 0x6a8a5a, roughness: 0.80, metalness: 0, flatShading: true });
  const shrubMatC = new THREE.MeshStandardMaterial({ color: 0x5a7a5a, roughness: 0.88, metalness: 0, flatShading: true });
  for (let i = 0; i < NUM; i++) {
    const s    = Math.abs(Math.sin(i * 127.1 + 3.7));
    const ang  = (i / NUM) * Math.PI * 2 + i * 0.41;
    const r    = 6.9 + s * 0.55;
    const type = i % 10 < 4 ? "A" : i % 10 < 7 ? "B" : "C"; // 40% A, 30% B, 30% C

    if (type === "A") {
      // 丸型（現行）
      const h = 0.22 + Math.abs(Math.sin(i * 311.7)) * 0.32;
      const shrub = shadow(new THREE.Mesh(new THREE.SphereGeometry(h * 0.95, 5, 4), shrubMatA), true, false);
      shrub.scale.set(1.25 + s * 0.2, 0.75, 1.1 + s * 0.15);
      shrub.position.set(Math.cos(ang) * r, GY + h * 0.45, Math.sin(ang) * r);
      ig.add(shrub);
    } else if (type === "B") {
      // 細長型（セージ/針葉低木）
      const h = 0.5 + s * 0.30;
      const shrub = shadow(new THREE.Mesh(new THREE.ConeGeometry(h * 0.38, h, 5), shrubMatB), true, false);
      shrub.position.set(Math.cos(ang) * r, GY + h * 0.5, Math.sin(ang) * r);
      ig.add(shrub);
    } else {
      // クランプ型（這性植物・密生低木）— 3〜4個の小球をまとめて配置
      const clumpAng = Math.cos(ang) * r;
      const clumpZ   = Math.sin(ang) * r;
      const numPods  = 3 + Math.floor(s * 1.5);
      for (let k = 0; k < numPods; k++) {
        const kOff = k * 2.77;
        const h = 0.10 + Math.abs(Math.sin(i * 311.7 + kOff)) * 0.08;
        const pod = shadow(new THREE.Mesh(new THREE.SphereGeometry(h, 4, 3), shrubMatC), true, false);
        pod.scale.set(1.3, 0.65, 1.2);
        pod.position.set(
          clumpAng + Math.cos(kOff) * 0.14,
          GY + h * 0.4,
          clumpZ + Math.sin(kOff) * 0.14,
        );
        ig.add(pod);
      }
    }
  }
}

type TreeEntry = {
  group: THREE.Group; artist: IslandArtistData; windOffset: number;
  windVelZ: number; windVelX: number; windPhase: number; // 風揺れ速度・ガスト位相
};

/** 山の外側（半径 > 7.2）にのみ木を配置。アーティスト情報・風揺れオフセット付きで返す */
function buildTrees(ig: THREE.Group, artists: IslandArtistData[]): TreeEntry[] {
  const entries: TreeEntry[] = [];
  const maxPC = Math.max(...artists.map(a => a.playCount));
  artists.forEach((artist, i) => {
    // フィボナッチ黄金角配置：均等かつ螺旋的に分布（偽クラスタ防止）
    const angle  = i * 2.399963 + Math.sin(i * 7.3) * 0.4;
    const radius = 7.5 + (i % 5) * 0.62;
    const x      = Math.cos(angle) * radius;
    const z      = Math.sin(angle) * radius;
    const h      = 1.0 + (artist.playCount / maxPC) * 2.5;
    const cfg    = GENRE_CONFIG[artist.genre] ?? GENRE_CONFIG.default;
    const tree   = buildTree(h, cfg, i * 137 + 42);
    tree.position.set(x, GY, z);
    ig.add(tree);
    entries.push({ group: tree, artist, windOffset: i * 2.309, windVelZ: 0, windVelX: 0, windPhase: i * 1.732 });
  });
  return entries;
}

// ─── 帆船 ────────────────────────────────────────────────────────────────────

function buildTriangleSail(verts: Float32Array, color: number): THREE.Mesh {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.60, metalness: 0, side: THREE.DoubleSide }));
}

function buildSailboat(): THREE.Group {
  const g = new THREE.Group();

  const hull = shadow(new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.38, 0.62),
    new THREE.MeshStandardMaterial({ color: 0xcc4466, roughness: 0.72, metalness: 0.05, flatShading: true }),
  ), true);
  hull.position.y = -0.1;
  g.add(hull);

  const keel = shadow(new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.1, 1.6, 5).rotateZ(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x993355, roughness: 0.80, metalness: 0, flatShading: true }),
  ));
  keel.position.y = -0.28;
  g.add(keel);

  const mast = shadow(new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 2.6, 5),
    new THREE.MeshStandardMaterial({ color: 0x5c4070, roughness: 0.85, metalness: 0, flatShading: true }),
  ));
  mast.position.y = 1.39;
  g.add(mast);

  g.add(buildTriangleSail(new Float32Array([0, 0.1, 0.04,  0, 2.5, 0.04,  1.3, 0.1, 0.04]), 0xf5f0e8));
  g.add(buildTriangleSail(new Float32Array([0, 0.1, -0.04, 0, 1.8, -0.04, -0.8, 0.1, -0.04]), 0xe8e4d8));

  return g;
}

// ─── 雲 ──────────────────────────────────────────────────────────────────────

function buildCloud(x: number, y: number, z: number, scale = 1, color = 0xf5f0e8, envMap?: THREE.Texture): THREE.Group {
  const g   = new THREE.Group();
  // MeshStandard で Sky シェーダーと fill ライトを正しく受ける
  const mat = new THREE.MeshStandardMaterial({
    color, roughness: 0.95, metalness: 0,
    envMap: envMap ?? null, envMapIntensity: 0.18,
  });
  for (const [px, py, pz, r] of [
    [0, 0, 0, 1.0], [1.1, 0.1, 0, 0.8], [-1.0, 0.05, 0, 0.72],
    [0.5, 0.6, 0, 0.62], [-0.4, 0.55, 0, 0.55],
  ] as [number, number, number, number][]) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 2), mat);
    m.position.set(px * scale, py * scale, pz * scale);
    g.add(m);
  }
  g.position.set(x, y, z);
  return g;
}

// ─── 鳥 ──────────────────────────────────────────────────────────────────────

type BirdData = {
  group: THREE.Group; wingL: THREE.Mesh; wingR: THREE.Mesh;
  angle: number; radius: number; height: number; speed: number; flapFreq: number;
};

function buildBird(color = 0x333333): Pick<BirdData, "group" | "wingL" | "wingR"> {
  const g       = new THREE.Group();
  const mat     = new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.02 });
  const wingGeo = new THREE.BoxGeometry(0.42, 0.045, 0.13);
  g.add(shadow(new THREE.Mesh(new THREE.SphereGeometry(0.1, 5, 4), mat)));
  const wingL = shadow(new THREE.Mesh(wingGeo, mat));
  wingL.position.set(-0.22, 0, 0); wingL.rotation.z =  0.3; g.add(wingL);
  const wingR = shadow(new THREE.Mesh(wingGeo, mat));
  wingR.position.set( 0.22, 0, 0); wingR.rotation.z = -0.3; g.add(wingR);
  return { group: g, wingL, wingR };
}

// ─── シーン解放 ──────────────────────────────────────────────────────────────

function disposeScene(scene: THREE.Scene): void {
  scene.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.geometry?.dispose();
    if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
    else obj.material?.dispose();
  });
}

// ─── コンポーネント ──────────────────────────────────────────────────────────

export default function IslandCanvas({ timeRange, artists }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // ジャンルテーマ決定（再生量加重）
    const dominantGenre = getDominantGenre(artists);
    const theme         = ISLAND_THEMES[dominantGenre] ?? ISLAND_THEMES.default;

    // ── レンダラー ──────────────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled    = true;
    renderer.shadowMap.type       = THREE.PCFSoftShadowMap;
    renderer.toneMapping          = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure  = theme.exposure;
    renderer.outputColorSpace     = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    // ── シーン ──────────────────────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(theme.fogColor, 0.007);

    // ── カメラ（山が見えるよう少し高め・遠め）──────────────────────────────
    const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 300);
    camera.position.set(2, 24, 34);
    camera.lookAt(0, 5, 0);

    // ── Sky シェーダー ───────────────────────────────────────────────────────
    const sky = new Sky();
    sky.scale.setScalar(450);
    scene.add(sky);
    const su = sky.material.uniforms;
    su["turbidity"].value       = theme.skyTurbidity;
    su["rayleigh"].value        = theme.skyRayleigh;
    su["mieCoefficient"].value  = theme.skyMie;
    su["mieDirectionalG"].value = theme.skyMieG;
    const phi   = THREE.MathUtils.degToRad(90 - theme.sunElevation);
    const theta = THREE.MathUtils.degToRad(theme.sunAzimuth);
    const sunDir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
    su["sunPosition"].value.copy(sunDir);

    // ── ライト ──────────────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(theme.ambientColor, theme.ambientIntensity));
    const sun = new THREE.DirectionalLight(theme.sunColor, theme.sunIntensity);
    // 太陽光の方向を Sky シェーダーの sunDir に合わせる
    sun.position.copy(sunDir).multiplyScalar(50);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias       = -0.0008;
    sun.shadow.normalBias = 0.02; // self-shadow acne 対策
    Object.assign(sun.shadow.camera, { near: 1, far: 80, left: -18, right: 18, top: 18, bottom: -18 });
    scene.add(sun);
    const fill = new THREE.DirectionalLight(theme.fillColor, theme.fillIntensity);
    fill.position.set(-15, 8, -15);
    scene.add(fill);

    // ── 海（物理ベース・CubeCamera 環境マップで空を映り込み） ───────────────
    const cubeRT  = new THREE.WebGLCubeRenderTarget(128, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const cubeCam = new THREE.CubeCamera(0.5, 200, cubeRT);
    cubeCam.position.set(0, -0.3, 0);
    scene.add(cubeCam);

    const seaGeo = new THREE.PlaneGeometry(140, 140, 60, 60);
    const seaMat = new THREE.MeshPhysicalMaterial({
      color: theme.seaColor,
      roughness: 0.06,
      metalness: 0.0,
      reflectivity: 1.0,
      envMap: cubeRT.texture,
      envMapIntensity: 0.55,
    });
    const sea = shadow(new THREE.Mesh(seaGeo, seaMat), false, true);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.38;
    scene.add(sea);

    const seaPos = seaGeo.attributes.position as THREE.BufferAttribute;
    const sBX = new Float32Array(seaPos.count);
    const sBY = new Float32Array(seaPos.count);
    const sBZ = new Float32Array(seaPos.count);
    for (let i = 0; i < seaPos.count; i++) {
      sBX[i] = seaPos.getX(i); sBY[i] = seaPos.getY(i); sBZ[i] = seaPos.getZ(i);
    }

    // ── 島グループ ───────────────────────────────────────────────────────────
    const ig = new THREE.Group();
    scene.add(ig);

    // 島本体（テーマ色・32セグメント + jitter で自然な海岸線）
    ig.add(shadow(new THREE.Mesh(
      jitter(new THREE.CylinderGeometry(9.5, 12.0, 1.2, 32, 1).toNonIndexed(), 0.8),
      new THREE.MeshStandardMaterial({ color: theme.islandColor, roughness: 0.90, metalness: 0 }),
    ), true, true));

    // 砂浜リング（テーマ色・32セグメント）
    const sandRing = shadow(new THREE.Mesh(
      jitter(new THREE.CylinderGeometry(11.2, 13.5, 0.45, 32, 1).toNonIndexed(), 0.5),
      new THREE.MeshStandardMaterial({ color: theme.sandColor, roughness: 0.80, metalness: 0 }),
    ), false, true);
    sandRing.position.y = -0.5;
    ig.add(sandRing);

    // ── 山（FBMノイズ、テーマ頂点カラー） ────────────────────────────────────
    ig.add(buildMountain(theme));

    // ── 岩群（山裾〜海岸、テーマ色追従） ────────────────────────────────────
    const rockMat = new THREE.MeshStandardMaterial({ color: theme.mountainBase, roughness: 0.92, metalness: 0, flatShading: true });
    for (const [rx, rz, rs] of [
      [ 5.5,  1.5, 0.50], [-5.0,  2.0, 0.45], [ 3.0, -5.0, 0.55],
      [-4.5, -3.5, 0.40], [ 6.0, -3.0, 0.42], [-2.5,  5.5, 0.48],
      [ 7.0,  2.5, 0.35], [-6.5,  0.5, 0.38], [ 1.0, -6.5, 0.44],
      [ 7.5,  6.0, 0.28], [-8.0,  4.5, 0.25], [ 9.0, -1.0, 0.22],
      [-8.5, -3.5, 0.30], [ 4.0,  8.5, 0.20], [-5.0, -7.5, 0.26],
    ] as [number, number, number][]) {
      const rock = shadow(new THREE.Mesh(
        jitter(new THREE.IcosahedronGeometry(rs, 0).toNonIndexed(), rs * 0.25),
        rockMat,
      ), true, true);
      rock.scale.set(1.3, 0.85, 1.1);
      rock.position.set(rx, GY - 0.05, rz);
      rock.rotation.y = rx * 0.9;
      ig.add(rock);
    }

    // ── 山裾の植生帯（低木でブランクを埋める） ───────────────────────────────
    addFoliageBelt(ig, theme);

    // ── 木（山の外側のみ、ジャンルで形・色が変わる） ──────────────────────────
    const treeEntries = buildTrees(ig, artists);
    // Raycaster 用マップ（メッシュ UUID → アーティスト情報）
    const meshArtistMap = new Map<string, IslandArtistData>();
    for (const { group, artist } of treeEntries) {
      group.traverse(child => {
        if (child instanceof THREE.Mesh) meshArtistMap.set(child.uuid, artist);
      });
      // Electronic ジャンル（crystal 木）は発光 PointLight を追加
      if (artist.genre === "electronic") {
        const pt = new THREE.PointLight(0x20d0e0, 0.6, 4.5);
        pt.position.set(group.position.x, group.position.y + 2.5, group.position.z);
        ig.add(pt);
      }
    }

    // ── ヤシの木（島の縁） ────────────────────────────────────────────────────
    const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0xa07840, roughness: 0.88, metalness: 0 });
    const palmLeafMat  = new THREE.MeshStandardMaterial({ color: 0x5a8a6a, roughness: 0.82, metalness: 0, flatShading: true });
    for (const [px, pz, tiltX, tiltY] of [
      [ 8.5, -3.5,  0.18,  0.08], [ 9.0,  4.0, -0.16,  0.12],
      [-8.0, -5.0,  0.14, -0.10], [-9.2,  2.5,  0.20, -0.07],
    ] as [number, number, number, number][]) {
      const palmH = 3.5;
      // グループで傾きを管理（幹+葉を一緒に傾ける）
      const palmGroup = new THREE.Group();
      palmGroup.position.set(px, GY, pz);
      palmGroup.rotation.x = tiltX;
      palmGroup.rotation.y = tiltY;

      const trunk = shadow(new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.15, palmH, 6), palmTrunkMat,
      ));
      trunk.position.y = palmH / 2;
      palmGroup.add(trunk);

      for (let i = 0; i < 8; i++) {
        const ang   = (i / 8) * Math.PI * 2;
        const droop = 0.78 + (i % 3) * 0.06;
        const leaf  = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.85, 6), palmLeafMat));
        leaf.position.set(Math.cos(ang) * 1.05, palmH + 0.25, Math.sin(ang) * 1.05);
        leaf.rotation.x =  Math.sin(ang) * droop;
        leaf.rotation.y = -Math.cos(ang) * droop;
        palmGroup.add(leaf);
      }
      ig.add(palmGroup);
    }

    // ── 草むら ────────────────────────────────────────────────────────────────
    const grassMats = [0x7a9a6a, 0x5a8a6a, 0x8aaa7a, 0x6a9060].map(
      c => new THREE.MeshLambertMaterial({ color: c, flatShading: true }),
    );
    const grassGeo = new THREE.CylinderGeometry(0.45, 0.55, 0.1, 5);
    for (const [gx, gz, gi] of [
      [3, 5, 0], [6, -1, 2], [-4, 4, 1], [5, 3, 3],
      [7, -4, 0], [-3, -5, 2], [8, 1, 1], [-6, -2, 3],
      [2, 7, 0], [-7, 3, 2], [4, -7, 1], [-5, 6, 3],
    ] as [number, number, number][]) {
      const grass = shadow(new THREE.Mesh(grassGeo, grassMats[gi % grassMats.length]), false, true);
      grass.position.set(gx, GY + 0.04, gz);
      ig.add(grass);
    }

    // ── 下草（シダ類）— 木の下・山裾に点在する下層植生 ───────────────────────
    const fernMat = new THREE.MeshStandardMaterial({ color: 0x5a8a5a, roughness: 0.88, metalness: 0, flatShading: true, transparent: true, opacity: 0.90 });
    for (const [fx, fz] of [
      [4, 3], [-3, 5], [6, -2], [-5, -3], [5, -5],
      [-4, -6], [3, -4], [7, 3], [-6, 4], [2, 6],
      [-7, -1], [8, -3], [-2, -7], [4, 7], [-8, 2],
    ] as [number, number][]) {
      // シダの葉: 扁平な ConeGeometry を横向きに配置
      const leafLen = 0.28 + Math.abs(Math.sin(fx * 17.3 + fz * 11.7)) * 0.22;
      for (let lf = 0; lf < 5; lf++) {
        const fang   = (lf / 5) * Math.PI * 2;
        const fern   = new THREE.Mesh(new THREE.ConeGeometry(leafLen * 0.22, leafLen, 4), fernMat);
        fern.position.set(
          fx + Math.cos(fang) * leafLen * 0.45,
          GY + 0.06,
          fz + Math.sin(fang) * leafLen * 0.45,
        );
        fern.rotation.z = Math.cos(fang) * 1.2; // 横に傾ける
        fern.rotation.x = Math.sin(fang) * 1.2;
        ig.add(fern);
      }
    }

    // ── 花 ───────────────────────────────────────────────────────────────────
    const flowerCols = [0xcc4466, 0xe29578, 0x83c5be, 0x9b7ab5, 0xf5f0e8, 0xc8956c];
    const stemMat    = new THREE.MeshLambertMaterial({ color: 0x6a9a7a });
    for (const [fi, fx, fz] of [
      [0, 5.5, 3.0], [1, 7.0, -2.0], [2, -5.5, 2.5], [3, 3.5, -6.0],
      [4, -7.0, 4.0], [5, 2.0, 7.5], [0, -4.0, -6.5], [2, 8.0, 1.5],
    ] as [number, number, number][]) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.35, 4), stemMat);
      stem.position.set(fx, GY + 0.175, fz);
      const bloom = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.13, 0),
        new THREE.MeshLambertMaterial({ color: flowerCols[fi % flowerCols.length] }),
      );
      bloom.position.set(fx, GY + 0.4, fz);
      ig.add(stem, bloom);
    }

    // ── 雲（テーマカラー追従） ─────────────────────────────────────────────
    // カメラは z=34 にある → z>15 付近は手前に見えてしまうので避ける
    const cloudColor = dominantGenre === "rock"       ? 0x303040
                     : dominantGenre === "electronic" ? 0x081830
                     : dominantGenre === "jazz"       ? 0xfce0a0
                     : dominantGenre === "hip-hop"    ? 0xf0c080
                     : 0xf5f0e8;
    type CloudData = { group: THREE.Group; speed: number; range: number; yBase: number; yPhase: number };
    const cEnv = cubeRT.texture; // 雲に環境マップを渡す（Sky シェーダーの反射色）
    const clouds: CloudData[] = [
      { group: buildCloud(-25, 18, -28, 1.2, cloudColor, cEnv), speed: 0.8,  range: 60, yBase: 18, yPhase: 0.0 },
      { group: buildCloud( 12, 21, -42, 1.0, cloudColor, cEnv), speed: 0.5,  range: 65, yBase: 21, yPhase: 1.1 },
      { group: buildCloud( 35, 16,  -8, 1.4, cloudColor, cEnv), speed: 0.7,  range: 70, yBase: 16, yPhase: 2.3 },
      { group: buildCloud(-42, 19,  10, 1.1, cloudColor, cEnv), speed: 0.6,  range: 75, yBase: 19, yPhase: 0.7 },
      { group: buildCloud(-18, 22, -20, 1.3, cloudColor, cEnv), speed: 0.4,  range: 62, yBase: 22, yPhase: 1.8 },
      { group: buildCloud( 28, 17, -32, 0.9, cloudColor, cEnv), speed: 0.55, range: 68, yBase: 17, yPhase: 3.1 },
    ];
    for (const c of clouds) scene.add(c.group);

    // ── 帆船 ─────────────────────────────────────────────────────────────────
    const boat    = buildSailboat();
    boat.position.set(13, -0.2, 10);
    boat.rotation.y = -0.55;
    scene.add(boat);
    const boatBaseY = boat.position.y;

    // ── 鳥（テーマカラー追従） ─────────────────────────────────────────────
    const birdColor = dominantGenre === "pop"        ? 0x994466
                    : dominantGenre === "electronic" ? 0x10c0d8
                    : dominantGenre === "jazz"       ? 0x8a5820
                    : dominantGenre === "hip-hop"    ? 0xc06818
                    : 0x444444;
    const birds: BirdData[] = [
      { ...buildBird(birdColor), angle: 0,               radius: 14, height: 17, speed: 0.9, flapFreq: 4.2 },
      { ...buildBird(birdColor), angle: Math.PI * 0.65,  radius: 17, height: 19, speed: 0.7, flapFreq: 3.6 },
      { ...buildBird(birdColor), angle: Math.PI * 1.35,  radius: 13, height: 16, speed: 1.1, flapFreq: 5.1 },
      { ...buildBird(birdColor), angle: Math.PI * 1.85,  radius: 16, height: 18, speed: 0.8, flapFreq: 4.7 },
    ];
    for (const b of birds) scene.add(b.group);

    // ── ツールチップ（木クリック でアーティスト情報表示） ────────────────────
    const tooltip = document.createElement("div");
    Object.assign(tooltip.style, {
      position: "fixed", display: "none", pointerEvents: "none",
      background: "rgba(0,0,0,0.72)", color: "#fff",
      padding: "8px 14px", borderRadius: "10px", fontSize: "13px",
      lineHeight: "1.6", backdropFilter: "blur(6px)",
      border: "1px solid rgba(255,255,255,0.18)", zIndex: "100",
      maxWidth: "200px",
    });
    mount.appendChild(tooltip);

    const raycaster = new THREE.Raycaster();
    const onClick = (e: MouseEvent) => {
      if (isDragging) return;
      const rect = mount.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width)  *  2 - 1,
        ((e.clientY - rect.top)  / rect.height) * -2 + 1,
      );
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      const hit  = hits.find(h => meshArtistMap.has(h.object.uuid));
      if (hit) {
        const a = meshArtistMap.get(hit.object.uuid)!;
        tooltip.innerHTML = `<strong>${a.name}</strong><br><span style="opacity:.75">${a.genre} · ${a.playCount.toLocaleString()} 再生</span>`;
        tooltip.style.display = "block";
        tooltip.style.left    = `${e.clientX + 14}px`;
        tooltip.style.top     = `${e.clientY - 14}px`;
      } else {
        tooltip.style.display = "none";
      }
    };

    // ── 波打ち際の泡リング ────────────────────────────────────────────────────
    const foamMat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false,
    });
    const foamRings = [0, 0.18, 0.36].map((offset, i) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(12.4 + i * 0.16, 0.20, 6, 52),
        foamMat.clone(),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.32; // 海面すぐ上
      ring.userData.phase = offset;
      scene.add(ring);
      return ring;
    });

    // ── パーティクルエフェクト（ジャンル別） ──────────────────────────────────
    type PSys = { pts: THREE.Points; posAttr: THREE.BufferAttribute; vels: Float32Array; phases: Float32Array; count: number; heightMax: number; spread: number };
    let pSys: PSys | null = null;

    const pCfgs: Record<string, { count: number; color: number; size: number; spread: number; hMin: number; hMax: number; additive: boolean }> = {
      electronic: { count: 120, color: 0x20d0e0, size: 0.13, spread: 12, hMin: 1,   hMax: 9,  additive: true  },
      jazz:       { count: 80,  color: 0xf0c840, size: 0.10, spread: 10, hMin: 0.5, hMax: 7,  additive: false },
      pop:        { count: 100, color: 0xff88bb, size: 0.16, spread: 11, hMin: 0.5, hMax: 6,  additive: false },
      rock:       { count: 55,  color: 0x888888, size: 0.11, spread: 9,  hMin: 0.5, hMax: 5,  additive: false },
      "hip-hop":  { count: 90,  color: 0xffd700, size: 0.12, spread: 11, hMin: 0.5, hMax: 7,  additive: true  },
    };
    const pCfg = pCfgs[dominantGenre];
    if (pCfg) {
      const { count, color, size, spread, hMin, hMax, additive } = pCfg;
      const positions = new Float32Array(count * 3);
      const vels      = new Float32Array(count * 3);
      const phases    = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const r   = Math.random() * spread;
        positions[i*3]     = Math.cos(ang) * r;
        positions[i*3 + 1] = hMin + Math.random() * (hMax - hMin);
        positions[i*3 + 2] = Math.sin(ang) * r;
        vels[i*3]          = (Math.random() - 0.5) * 0.004;
        vels[i*3 + 1]      = 0.003 + Math.random() * 0.008;
        vels[i*3 + 2]      = (Math.random() - 0.5) * 0.004;
        phases[i]          = Math.random() * Math.PI * 2;
      }
      const geo     = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(positions.slice(), 3);
      geo.setAttribute("position", posAttr);
      const mat     = new THREE.PointsMaterial({
        color, size, transparent: true, opacity: 0.88,
        sizeAttenuation: true, depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const pts = new THREE.Points(geo, mat);
      pts.position.y = GY;
      scene.add(pts);
      pSys = { pts, posAttr, vels, phases, count, heightMax: hMax, spread };
    }

    // ── インタラクション ──────────────────────────────────────────────────────
    let isDragging = false, prevX = 0, targetRotY = 0, currentRotY = 0;
    let targetZoom = 1.0, currentZoom = 1.0;
    const onMouseDown  = (e: MouseEvent) => { isDragging = true;  prevX = e.clientX; };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) { isDragging = true; prevX = e.touches[0].clientX; }
    };
    const onMouseUp    = ()              => { isDragging = false; };
    const onTouchEnd   = ()              => { isDragging = false; };
    const onMouseMove  = (e: MouseEvent) => {
      if (!isDragging) return;
      targetRotY += (e.clientX - prevX) * 0.01;
      prevX = e.clientX;
    };
    const onTouchMove  = (e: TouchEvent) => {
      if (e.touches.length !== 1 || !isDragging) return;
      targetRotY += (e.touches[0].clientX - prevX) * 0.01;
      prevX = e.touches[0].clientX;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetZoom += e.deltaY * 0.0006;
      targetZoom = Math.max(0.45, Math.min(2.2, targetZoom));
    };
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    mount.addEventListener("mousedown",  onMouseDown);
    mount.addEventListener("touchstart", onTouchStart);
    mount.addEventListener("click",      onClick);
    mount.addEventListener("wheel",      onWheel, { passive: false });
    window.addEventListener("mouseup",   onMouseUp);
    window.addEventListener("touchend",  onTouchEnd);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("touchmove", onTouchMove);
    window.addEventListener("resize",    onResize);

    // ── アニメーション ────────────────────────────────────────────────────────
    let animId: number;
    let frameCount = 0;
    const clock = new THREE.Timer();

    // イントロカメラ（最初の 5 秒で引きながらアーク）
    const INTRO_DUR   = 5.0;
    const camStart    = new THREE.Vector3(10, 9, 22);
    const camEnd      = new THREE.Vector3(2, 24, 34);
    const lookTarget  = new THREE.Vector3(0, 5, 0);
    camera.position.copy(camStart);

    const animate = () => {
      animId = requestAnimationFrame(animate);
      clock.update();
      const t = clock.getElapsed();
      frameCount++;

      // イントロ: ease-out cubic でカメラを最終位置へ
      if (t < INTRO_DUR) {
        const p    = t / INTRO_DUR;
        const ease = 1 - Math.pow(1 - p, 3);
        // 弧を描きながら引く
        camera.position.lerpVectors(camStart, camEnd, ease);
        camera.position.x += Math.sin(p * Math.PI) * 5;
        camera.lookAt(lookTarget);
      }

      if (!isDragging) targetRotY += 0.002;
      currentRotY += (targetRotY - currentRotY) * 0.08;
      ig.rotation.y = currentRotY;

      // 木の風揺れ（ガスト包絡線 + 速度ダンピング → 有機的な揺れ）
      for (const entry of treeEntries) {
        const gust   = Math.sin(t * 0.15 + entry.windPhase) * 0.5 + 0.8; // 0.3〜1.3x
        const targZ  = Math.sin(t * 0.9 * gust + entry.windOffset) * 0.012;
        const targX  = Math.sin(t * 0.6 * gust + entry.windOffset * 1.4) * 0.006;
        entry.windVelZ += (targZ - entry.group.rotation.z) * 0.18;
        entry.windVelX += (targX - entry.group.rotation.x) * 0.18;
        entry.windVelZ *= 0.94;
        entry.windVelX *= 0.94;
        entry.group.rotation.z += entry.windVelZ;
        entry.group.rotation.x += entry.windVelX;
      }

      // 波（3方向異方性波 → 干渉縞でリアルな海面）
      const w45  =  0.7071; // cos/sin 45°
      for (let i = 0; i < seaPos.count; i++) {
        const bx = sBX[i], bz = sBZ[i];
        // 波1: +X方向、波2: −Z方向、波3: 45°斜め（振幅0.5倍・少し速め）
        seaPos.setY(i,
          sBY[i]
          + Math.sin(bx * 0.4 + t * theme.waveSpeed1) * theme.waveAmp1
          + Math.sin(bz * 0.3 + t * theme.waveSpeed2) * theme.waveAmp2
          + Math.sin((bx * w45 + bz * w45) * 0.28 + t * theme.waveSpeed1 * 1.35) * theme.waveAmp1 * 0.45,
        );
      }
      seaPos.needsUpdate = true;
      if (frameCount % 3 === 0) seaGeo.computeVertexNormals(); // 3フレームに1回で十分

      // CubeCamera 更新（3秒に1回: 180フレーム @60fps）— 海面への映り込み
      if (frameCount % 180 === 1) {
        sea.visible = false;
        cubeCam.update(renderer, scene);
        sea.visible = true;
      }

      boat.position.y = boatBaseY + Math.sin(t * 0.8) * 0.08;
      boat.rotation.z = Math.sin(t * 0.6) * 0.03;
      boat.rotation.x = Math.cos(t * 0.5) * 0.02;

      for (const c of clouds) {
        c.group.position.x += c.speed * 0.012;
        if (c.group.position.x > c.range / 2) c.group.position.x = -c.range / 2;
        // y 方向の緩やかな上下（雲の浮遊感）
        c.group.position.y = c.yBase + Math.sin(t * 0.22 + c.yPhase) * 0.7;
      }

      for (const b of birds) {
        b.angle += b.speed * 0.006;
        b.group.position.set(
          Math.cos(b.angle) * b.radius,
          b.height + Math.sin(b.angle * 2.5) * 0.5,
          Math.sin(b.angle) * b.radius,
        );
        b.group.rotation.y = -b.angle + Math.PI / 2;
        const flap = 0.38 + Math.sin(t * b.flapFreq + b.angle * 3) * 0.32;
        b.wingL.rotation.z =  flap;
        b.wingR.rotation.z = -flap;
      }

      // 泡リングのパルス
      for (const ring of foamRings) {
        const p = ring.userData.phase as number;
        (ring.material as THREE.MeshBasicMaterial).opacity = 0.25 + Math.sin(t * 1.8 + p) * 0.22;
        const s = 1 + Math.sin(t * 1.3 + p) * 0.018;
        ring.scale.set(s, s, 1);
      }

      // パーティクル更新（TypedArray 直アクセスで GC 圧を削減）
      if (pSys) {
        const arr = pSys.posAttr.array as Float32Array;
        for (let i = 0; i < pSys.count; i++) {
          const base = i * 3;
          let x = arr[base];
          let y = arr[base + 1];
          let z = arr[base + 2];
          x += pSys.vels[i*3]     + Math.sin(t * 0.7 + pSys.phases[i]) * 0.003;
          y += pSys.vels[i*3 + 1];
          z += pSys.vels[i*3 + 2] + Math.cos(t * 0.5 + pSys.phases[i]) * 0.003;
          if (y - GY > pSys.heightMax) {
            const ang = Math.random() * Math.PI * 2;
            const r   = Math.random() * pSys.spread;
            x = Math.cos(ang) * r; y = GY + 0.5; z = Math.sin(ang) * r;
          }
          arr[base]     = x;
          arr[base + 1] = y;
          arr[base + 2] = z;
        }
        pSys.posAttr.needsUpdate = true;
      }

      // ホイールズーム（イントロ終了後）
      if (t >= INTRO_DUR) {
        currentZoom += (targetZoom - currentZoom) * 0.10;
        camera.position.copy(camEnd).multiplyScalar(currentZoom);
        camera.lookAt(lookTarget);
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      mount.removeEventListener("mousedown",  onMouseDown);
      mount.removeEventListener("touchstart", onTouchStart);
      mount.removeEventListener("click",      onClick);
      mount.removeEventListener("wheel",      onWheel);
      window.removeEventListener("mouseup",   onMouseUp);
      window.removeEventListener("touchend",  onTouchEnd);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("resize",    onResize);
      if (mount.contains(tooltip)) mount.removeChild(tooltip);
      if (pSys) {
        pSys.pts.geometry.dispose();
        (pSys.pts.material as THREE.Material).dispose();
      }
      disposeScene(scene);
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
      renderer.dispose();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeRange]);

  return <div ref={mountRef} style={{ width: "100vw", height: "100vh" }} />;
}
