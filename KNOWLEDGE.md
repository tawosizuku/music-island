# KNOWLEDGE.md — music-island ハマりポイント集

## Three.js

### computeVertexNormals は毎フレーム呼ぶと重い
- PlaneGeometry(140,140,60,60) = 3,721頂点 → 毎フレームは重い
- `frameCount % 3 === 0` で3フレームに1回で十分（視覚的差異なし）
- MeshPhysicalMaterial の reflectivity を活かすために必要だが省略も可

### MeshPhysicalMaterial.reflectivity は envMap がないと機能しない
- `reflectivity: 0.85` を設定しても envMap が null だと効果ゼロ
- `WebGLCubeRenderTarget(128)` + `CubeCamera` で環境マップを動的生成
- CubeCamera 更新時は `sea.visible = false` にしてから `cubeCam.update(renderer, scene)` すること（自己参照を防ぐ）

### Shadow がボケる → shadow camera の範囲が広すぎる
- shadow.camera の left/right/top/bottom を島のサイズに絞り込む
- 今回の島: 半径13, 山の高さ約9.5 → ±18 で十分
- `shadow.normalBias = 0.02` が self-shadow acne 対策に効果大

### Sky シェーダーから envMap を直接取り出すのは難しい
- Sky は ShaderMaterial で equirectangularTexture として直接 export できない
- 代わりに CubeCamera + WebGLCubeRenderTarget を使う（128px で品質・性能バランス可）

### TubeGeometry + CatmullRomCurve3 で幹を曲げる
- `CylinderGeometry` は直線のみ。自然な幹の曲がりには `TubeGeometry` が必要
- radialSegments=8 以上にしないと断面が多角形に見える
- 幹の半径は `TubeGeometry` の `radius` パラメーターで設定（radiusTop/Bottom ではない）

### QuadraticBezierCurve3 でヤシの葉のアーチ
- P0=根元, P1=制御点（上方向）, P2=先端（垂れた位置）
- 先端の垂れ量は `h - leafLen * 0.35〜0.4` が自然（`0.08` だと水平に近い）
- 各点の接線は `curve.getTangent(u)` で取得し `quaternion.setFromUnitVectors` で葉片を合わせる

### da Vinci の枝太さ則
- 子枝本数 n の場合: `childRadius = parentRadius / sqrt(n)`
- 2本分岐: 0.707倍、3本分岐: 0.577倍
- 固定値 `* 0.60` より自然に見える

### 針葉樹の下層drooping
- 全層水平配置は「プラスチックの造花」感の原因
- `droopAngle = THREE.MathUtils.lerp(-0.87, 0.17, tf)` で下層-50°、頂点+10°
- `tf = t / (tiers - 1)` で 0(底層)→1(頂点) に正規化

### THREE.Timer の使い方
- `clock.getElapsed()` （THREE.Timer の場合）
- THREE.Clock の場合は `clock.getElapsedTime()`
- Three.js r155 以降で THREE.Timer が追加

### Raycaster で回転グループ内のメッシュを当たり判定
- `ig.rotation.y` で島グループが回転していても `intersectObjects(scene.children, true)` はワールド座標で動作するので問題なし
- ヒットしたオブジェクトを `meshArtistMap.get(hit.object.uuid)` で引けば OK

### ホイールズームは passive: false が必要
- `addEventListener("wheel", handler, { passive: false })` にしないと `e.preventDefault()` が効かない
- ページスクロールが走ってしまう

### MeshLambertMaterial は Sky シェーダーに馴染まない
- Lambert は Phong 近似で IBL/envMap 非対応 → Sky shader の環境光を受けない
- 雲・鳥・島本体・岩など全素材を MeshStandardMaterial に統一する
- 雲: roughness 0.95, envMapIntensity 0.18 / 鳥: roughness 0.72, metalness 0.02

### 風揺れは純サイン波だと機械的
- `group.rotation.z = sin(t*0.9) * 0.012` → 完全周期的で現実感なし
- ガスト包絡線 `gust = sin(t*0.15 + phase)*0.5 + 0.8` を周波数に乗算
- 速度ダンピング `vel += (target - current)*0.18; vel *= 0.94` で有機的な揺れ

### 3方向異方性波で海面リアリティ向上
- 2方向（+X, −Z）では単純な格子縞が見える
- 3方向目（45°斜め、振幅0.45倍・速度1.35倍）を加えることで干渉縞が生まれる
- sBX/sBZ に cos(45°)/sin(45°) = 0.7071 を掛けた合成でOK

### CylinderGeometry は 12 セグメントだと角張る
- 島本体 12 → 32 セグメントに増やして `jitter(geo, 0.8)` で有機的な海岸線に
- 砂浜リングも同様に 32 セグメント + `jitter(geo, 0.5)`

### パーティクル更新は TypedArray 直アクセスが速い
- `posAttr.getX(i)` は毎回型変換が入る → `arr[base]` で直接読み書きする
- `const arr = posAttr.array as Float32Array; const base = i*3;`

### 黄金角配置（フィボナッチ螺旋）で木が均一に分布
- `angle = i * 2.399963` の等差数列で擬似クラスタが生じない
- 従来の `(i / N) * 2π` は対称点が出やすい
- `+ Math.sin(i*7.3)*0.4` で僅かにランダム感を加える

## React / Next.js

### dynamic import + ssr: false は Three.js に必須
- Three.js は `window` を参照するので SSR では動かない
- `const IslandCanvas = dynamic(() => import(...), { ssr: false })` で回避

### preserveDrawingBuffer: true はスクショ用に必要
- `WebGLRenderer` のデフォルトは `false`（フレーム外でバッファが消える）
- `ShareButton` の `toDataURL` が動くために `true` が必要
- パフォーマンスはわずかに落ちる

### タイムレンジ切り替えのフェード演出
- IslandCanvas は `timeRange` 変化で `useEffect` 全体が再実行される
- canvas DOM は再マウントされないので、canvas の上に overlay div を重ねて CSS `transition: opacity 380ms` で暗転させると映画的

## Tailwind

### opacity スケールは5刻みが安全
- デフォルトは 5 刻み（5, 10, 15, 20, 25...）
- JIT モードでは `/18`, `/28` なども動くが `bg-white/20`, `border-white/30` に統一が無難

## 樹木造形のルール（現実の木）

### 広葉樹の樹冠
- IcosahedronGeometry 3球は「ぶどうの房」に見える
- 5〜7個の SphereGeometry を `scale.set(1.15, 0.65, 1.0)` で楕円体化して重ね合わせる
- 上方向に少し偏らせる（`position.y` に `+ (rnd() - 0.2) * lr * 0.7`）

### ヤシの葉の「垂れ」
- `rotation.x/z` で一軸に倒すだけでは「棒を斜めにした」だけ
- `QuadraticBezierCurve3` + `TubeGeometry` でアーチを作るのが正解
- 先端の垂れ: 葉の長さの 35〜40% 下に落とす

### 山の比率
- 島本体径 ~24 ユニット（直径）に対して BASE_H=9.5 が自然な比率
- 以前の BASE_H=14.0 は「急峻な火山」すぎた
- noiseAmt は BASE_H に比例して調整（noiseAmt ≈ BASE_H * 0.17）

## UX

### 「最初の5秒」の演出が体験品質に直結
- ページロード直後は `camStart(10, 9, 22)` → `camEnd(2, 24, 34)` へ ease-out cubic で引く
- 弧を描く（`sin(p*PI)*5` のオフセット）で「島の全体が現れる瞬間」を演出
- これだけで体験品質が大幅に向上する

### 木のクリックでパーソナライズ感を高める
- Raycaster でヒットしたメッシュの UUID → アーティスト情報を Map で引く
- ツールチップは `position: fixed` の div + `backdropFilter: blur` でグラスモーフィズム

### IKEA効果（パーソナライズの心理）
- 「自分のデータで生成された」ことが明示されると愛着が増す
- 木 1 本 = アーティスト 1 人の対応がわかるだけで十分
