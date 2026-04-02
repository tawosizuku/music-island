# SPEC.md — music-island 仕様・方針まとめ

## アーキテクチャ方針

### レンダリング
- **WebGLRenderer**: antialias, preserveDrawingBuffer（ShareButton の toDataURL 用）
- **ToneMapping**: ACESFilmicToneMapping（映画的な明暗）
- **ColorSpace**: SRGBColorSpace
- **Shadow**: PCFSoftShadowMap, mapSize 2048×2048

### マテリアル統一方針
- 全オブジェクト **MeshStandardMaterial** に統一（MeshLambertMaterial 禁止）
  - Lambert は IBL・envMap 非対応 → Sky shader の環境光を受けられない
- 海面のみ **MeshPhysicalMaterial**（roughness 0.06, reflectivity 1.0, envMap）
- crystal 木のみ **MeshStandardMaterial** + emissive + transparent: true

### ライティング構成
| ライト | 目的 | 設定 |
|--------|------|------|
| AmbientLight | 環境光 | color/intensity はジャンルテーマで変わる |
| DirectionalLight（太陽） | 主光源・影 | Sky shader の sunDir に合わせる |
| DirectionalLight（フィル） | 影面補助 | position(-15, 8, -15) |
| PointLight | Electronic 木の発光 | color 0x20d0e0, intensity 0.6, dist 4.5 |

### Sky シェーダー
- `three/addons/objects/Sky.js` を使用
- sunPosition は `THREE.MathUtils.degToRad` で spherical coords から計算
- **CubeCamera(128)** を別途用意して Sky の反射を envMap として使う
  - 更新: `frameCount % 180 === 1`（約3秒に1回）
  - 更新前に `sea.visible = false`（自己参照防止）

---

## ジャンルテーマシステム

### 決定ロジック
`getDominantGenre(artists)`: 再生数加重で最多ジャンルを選ぶ

### テーマ一覧
| ジャンル | 雰囲気 | sunElevation | exposure |
|---------|--------|-------------|---------|
| pop | パステルピンク、明るい | 35° | 0.45 |
| rock | ダーク、重厚 | 14° | 0.42 |
| jazz | ゴールデンアワー | 10° | 0.50 |
| electronic | 深夜ネオン | 5° | 0.14 |
| hip-hop | 夕焼けオレンジ | 7° | 0.50 |
| default | Monument Valley 午後 | 25° | 0.45 |

### テーマが制御するパラメーター
fogColor / seaColor / islandColor / sandColor / mountainBase/Mid/Peak /
ambientColor/Intensity / sunColor/Intensity / fillColor/Intensity /
skyTurbidity / skyRayleigh / skyMie / skyMieG /
sunElevation / sunAzimuth / exposure /
waveAmp1/2 / waveSpeed1/2

---

## 木の生成仕様

### 4種類の形状
| shape | 特徴 | ジャンル |
|-------|------|---------|
| deciduous | 広葉樹。CatmullRomCurve3 幹 + da Vinci 枝分かれ + 楕円体葉クラスター | pop, default |
| pine | 針葉樹。droopAngle lerp(-0.87, 0.17) + 葉コーン | rock |
| tropical | ヤシ。CatmullRomCurve3 幹 + QuadraticBezierCurve3 葉アーチ | jazz, hip-hop |
| crystal | 電子結晶。OctahedronGeometry + emissive | electronic |

### 木の配置
- 半径 7.5〜10.6 の範囲（山の外側のみ）
- **黄金角フィボナッチ配置**: `angle = i * 2.399963 + sin(i*7.3)*0.4`
  - 均一分布、疑似クラスタが生じない
- 高さ: `1.0 + (playCount / maxPC) * 2.5`（再生数比例）

### 木の風揺れ
- ガスト包絡線: `gust = sin(t*0.15 + phase)*0.5 + 0.8`（0.3〜1.3倍）
- 速度ダンピング: `vel += (target - current)*0.18; vel *= 0.94`

---

## 島の構成要素

```
scene
├── Sky（ShaderMaterial 全天球）
├── CubeCamera（envMap 生成用）
├── sea（PlaneGeometry 140×140、60×60細分）
│   └── MeshPhysicalMaterial + 3方向異方性波アニメ
├── foamRings × 3（TorusGeometry、パルスアニメ）
├── ig（島グループ、回転アニメ）
│   ├── 島本体（CylinderGeometry 32seg + jitter(0.8)）
│   ├── 砂浜リング（CylinderGeometry 32seg + jitter(0.5)）
│   ├── 山（buildMountain: FBM 4oct, RINGS=60, BASE_H=9.5）
│   ├── 岩群（IcosahedronGeometry + jitter）
│   ├── addFoliageBelt（低木3種 × 20本）
│   ├── buildTrees（アーティスト数分の木）
│   ├── ヤシの木 × 4（グループで傾き管理）
│   ├── 草むら（CylinderGeometry 12パッチ）
│   ├── シダ（15箇所）
│   └── 花（8箇所）
├── clouds × 6（y方向浮遊アニメ + MeshStandard + envMap）
├── birds × 4（個別フラップ周波数）
├── boat（波に合わせて揺れる）
└── particles（ジャンル別 PointsMaterial）
```

---

## インタラクション仕様

| 操作 | 動作 |
|------|------|
| ドラッグ | 島を回転（targetRotY に差分加算、lerp 0.08） |
| ホイール | ズーム（targetZoom 0.45〜2.2、`{ passive: false }` 必須） |
| クリック | Raycaster で木を判定 → アーティスト情報ツールチップ |
| 自動回転 | 非ドラッグ時に `targetRotY += 0.002` |

### カメライントロ（5秒）
- `camStart(10,9,22)` → `camEnd(2,24,34)` へ ease-out cubic
- `sin(p*PI)*5` の X オフセットで弧を描く
- 5秒後はホイールズーム有効化

---

## パフォーマンス最適化

| 項目 | 対策 |
|------|------|
| sea normals | `frameCount % 3 === 0` で3フレームに1回 |
| CubeCamera | `frameCount % 180 === 1` で3秒に1回 |
| 影マップ | 2048×2048（±18 の tight な shadow camera） |
| パーティクル | TypedArray 直アクセス（`arr[base]` 形式） |
| 木の葉 | SphereGeometry(r, 6, 4) — 低ポリで十分 |

---

## データフロー（現在はモック）

```
getMockIslandData(timeRange)
  → IslandArtistData[] { name, genre, playCount }
  → getDominantGenre() → IslandTheme
  → buildTrees() → 木の高さ・形状・色
  → getIslandStats() → HUD の genreStats / description
```

### 将来の Spotify API 連携後
```
Spotify /me/top/artists?time_range={timeRange}
  → 同じ IslandArtistData 形式に変換して差し替えるだけ
```
