# PLAN.md — music-island やりたいこと生メモ

## アプリの目的
Spotify の聴取履歴をビジュアライズして「自分だけの音楽島」を生成する Web アプリ。
卒業制作として提出する予定。Three.js で Web ブラウザ上で動作、Blender で高品質静止画も生成できる二刀流構成。

## 今日やったこと（2026-04-02）

### 黒画面バグの修正
- short_term（直近4週間）で Rock ジャンルが dominant になると exposure=0.22 + sunElevation=6 で真っ暗になっていた
- exposure 0.22→0.42、sunElevation 6→14、ambient 0.28→0.50 で解消

### Pro Three.js エージェント + 自然分析エージェントによるレビュー × 2ラウンド

**Round 1（15改善）**
- 全マテリアル Lambert→Standard 統一
- 島本体・砂浜リング 32セグメント + jitter で有機的海岸線
- 木の配置：黄金角フィボナッチ（均一分布）
- ヤシの木：グループで傾き管理（幹と葉が連動して傾く）
- 針葉樹 drooping、ヤシ葉 Bezier アーチ
- 影マップ 4096→2048
- パーティクル TypedArray 直アクセス
- Electronic sunElevation 2→5

**Round 2（7改善）**
- 雲・鳥 MeshStandard + envMap（Sky shader の反射色を受ける）
- 風揺れ：ガスト包絡線 + 速度ダンピング
- 海面：3方向異方性波
- 低木3種化（丸型/細長型/クランプ型）
- 下草シダ追加（15箇所）
- 葉マテリアル transparent: true, opacity: 0.84

## 次回やりたいこと（ブラッシュアップ）

### 高優先
- [ ] Spotify API 実連携（Premium 取得後）
- [ ] モバイル対応・レスポンシブレイアウト
- [ ] ページロード時のスケルトン・ローディングUI

### 中優先
- [ ] 山の slope stratification（標高帯で色・マテリアル分離）
- [ ] 木の樹冠：フィロタクシス（黄金角）配置の葉クラスター
- [ ] 海面の caustics（水面の光の揺らぎ）
- [ ] 影 2-cascade（島中心に高解像度、外周に低解像度）
- [ ] 樹皮の height-based カラーグラデーション

### 低優先（気が向いたら）
- [ ] 霞・大気遠近（far 側の FogExp2 を薄めに 2 層）
- [ ] Vercel デプロイ
- [ ] アプリ名決定

## 技術スタック
- Next.js 16 + TypeScript
- Three.js 0.183（Sky、SimplexNoise from three/addons）
- Tailwind CSS
- NextAuth + Spotify Provider
