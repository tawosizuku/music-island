import type {
  SpotifyArtist,
  RecentlyPlayedItem,
  IslandArtistData,
  TimeRange,
} from "@/types/spotify";

const SPOTIFY_API_BASE = "https://api.spotify.com/v1";

/**
 * ユーザーのトップアーティストを取得する
 */
export async function getTopArtists(
  accessToken: string,
  timeRange: TimeRange
): Promise<SpotifyArtist[]> {
  const url = `${SPOTIFY_API_BASE}/me/top/artists?time_range=${timeRange}&limit=20`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Spotify API error: ${res.status} ${res.statusText}`);
  }

  const data = await res.json() as { items: SpotifyArtist[] };
  return data.items;
}

/**
 * 最近再生したトラックを取得する
 */
export async function getRecentlyPlayed(
  accessToken: string
): Promise<RecentlyPlayedItem[]> {
  const url = `${SPOTIFY_API_BASE}/me/player/recently-played?limit=50`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Spotify API error: ${res.status} ${res.statusText}`);
  }

  const data = await res.json() as { items: RecentlyPlayedItem[] };
  return data.items;
}

/**
 * アーティスト一覧と再生履歴から島の描画データを構築する
 * - アーティストごとに再生回数を集計
 * - playCountの降順で上位10件を返す
 */
export function buildIslandData(
  artists: SpotifyArtist[],
  recentlyPlayed: RecentlyPlayedItem[]
): IslandArtistData[] {
  // アーティストIDごとの再生回数を集計
  const playCountMap = new Map<string, number>();
  for (const item of recentlyPlayed) {
    for (const artist of item.track.artists) {
      playCountMap.set(artist.id, (playCountMap.get(artist.id) ?? 0) + 1);
    }
  }

  const islandData: IslandArtistData[] = artists.map((artist) => ({
    id: artist.id,
    name: artist.name,
    genre: artist.genres[0] ?? "default",
    playCount: playCountMap.get(artist.id) ?? 0,
    popularity: artist.popularity,
  }));

  return islandData
    .sort((a, b) => b.playCount - a.playCount)
    .slice(0, 10);
}

export const TIME_RANGE_LABELS: Record<TimeRange, string> = {
  short_term: "直近4週間",
  medium_term: "6ヶ月",
  long_term: "1年間",
};

export const TIME_RANGE_OPTIONS: TimeRange[] = ["short_term", "medium_term", "long_term"];

/**
 * 開発用モックデータ（期間によって異なるデータを返す）
 */
export function getMockIslandData(timeRange: TimeRange = "medium_term"): IslandArtistData[] {
  const datasets: Record<TimeRange, IslandArtistData[]> = {
    short_term: [
      { id: "1", name: "Billie Eilish",  genre: "pop",        playCount: 180, popularity: 88 },
      { id: "2", name: "Arctic Monkeys", genre: "rock",       playCount: 140, popularity: 82 },
      { id: "3", name: "Daft Punk",      genre: "electronic", playCount: 100, popularity: 85 },
      { id: "4", name: "Nujabes",        genre: "jazz",       playCount: 70,  popularity: 72 },
      { id: "5", name: "Radiohead",      genre: "rock",       playCount: 60,  popularity: 78 },
    ],
    medium_term: [
      { id: "1", name: "Taylor Swift",   genre: "pop",        playCount: 200, popularity: 95 },
      { id: "2", name: "Arctic Monkeys", genre: "rock",       playCount: 150, popularity: 82 },
      { id: "3", name: "Miles Davis",    genre: "jazz",       playCount: 80,  popularity: 70 },
      { id: "4", name: "Daft Punk",      genre: "electronic", playCount: 120, popularity: 85 },
      { id: "5", name: "Billie Eilish",  genre: "pop",        playCount: 170, popularity: 88 },
      { id: "6", name: "Radiohead",      genre: "rock",       playCount: 90,  popularity: 78 },
      { id: "7", name: "Nujabes",        genre: "jazz",       playCount: 60,  popularity: 72 },
    ],
    long_term: [
      { id: "1", name: "Taylor Swift",   genre: "pop",        playCount: 350, popularity: 95 },
      { id: "2", name: "Arctic Monkeys", genre: "rock",       playCount: 280, popularity: 82 },
      { id: "3", name: "Miles Davis",    genre: "jazz",       playCount: 200, popularity: 70 },
      { id: "4", name: "Daft Punk",      genre: "electronic", playCount: 240, popularity: 85 },
      { id: "5", name: "Billie Eilish",  genre: "pop",        playCount: 220, popularity: 88 },
      { id: "6", name: "Radiohead",      genre: "rock",       playCount: 190, popularity: 78 },
      { id: "7", name: "Nujabes",        genre: "jazz",       playCount: 160, popularity: 72 },
      { id: "8", name: "Kendrick Lamar", genre: "hip-hop",    playCount: 130, popularity: 90 },
    ],
  };
  return datasets[timeRange];
}
