"use client";

import { useState, useCallback } from "react";
import dynamic from "next/dynamic";
import TimeRangeSelector from "@/components/TimeRangeSelector";
import IslandHUD from "@/components/IslandHUD";
import type { GenreStat } from "@/components/IslandHUD";
import ShareButton from "@/components/ShareButton";
import { getMockIslandData, TIME_RANGE_LABELS } from "@/lib/spotify";
import type { TimeRange } from "@/types/spotify";

const IslandCanvas = dynamic(() => import("@/components/IslandCanvas"), { ssr: false });

const ISLAND_DESCRIPTIONS: Record<string, string[]> = {
  pop:        ["明るく弾けるポップの島", "キャッチーなメロディが漂う島"],
  rock:       ["重厚なギターが轟く岩の島", "熱い魂が宿る荒々しい島"],
  jazz:       ["黄金色に染まるジャズの島", "即興とグルーヴが溶け合う島"],
  electronic: ["電子の光が瞬くネオン島", "深夜のビートが響く島"],
  "hip-hop":  ["黄昏のライムが流れる島", "ゴールドに輝くグルーヴの島"],
  default:    ["多彩な音楽が息づく島"],
};

function getIslandStats(artists: ReturnType<typeof getMockIslandData>) {
  const playMap = new Map<string, number>();
  for (const a of artists) {
    playMap.set(a.genre, (playMap.get(a.genre) ?? 0) + a.playCount);
  }
  const total = [...playMap.values()].reduce((s, v) => s + v, 0);

  const genreStats: GenreStat[] = [...playMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([genre, plays]) => ({
      genre,
      percent: Math.round((plays / total) * 100),
    }));

  const topGenre   = genreStats[0]?.genre ?? "default";
  const pool       = ISLAND_DESCRIPTIONS[topGenre] ?? ISLAND_DESCRIPTIONS.default;
  const description = `${pool[artists.length % pool.length]}（${artists.length}人）`;

  return { topGenre, genreStats, description };
}

export default function IslandPage() {
  const [timeRange, setTimeRange] = useState<TimeRange>("medium_term");
  const [fading,    setFading]    = useState(false);

  const handleTimeRangeChange = useCallback((next: TimeRange) => {
    setFading(true);
    setTimeout(() => {
      setTimeRange(next);
      setFading(false);
    }, 380);
  }, []);

  const artists   = getMockIslandData(timeRange);
  const { topGenre, genreStats, description } = getIslandStats(artists);

  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <IslandCanvas timeRange={timeRange} artists={artists} />

      {/* タイムレンジ切り替え時の暗転フェード */}
      <div
        style={{
          position: "fixed", inset: 0, background: "#000", zIndex: 40,
          opacity: fading ? 1 : 0,
          pointerEvents: "none",
          transition: "opacity 380ms ease",
        }}
      />

      <IslandHUD
        artistCount={artists.length}
        topGenre={topGenre}
        isLoading={false}
        genreStats={genreStats}
        description={description}
      />
      <TimeRangeSelector value={timeRange} onChange={handleTimeRangeChange} />
      <ShareButton timeRangeLabel={TIME_RANGE_LABELS[timeRange]} />
    </div>
  );
}
