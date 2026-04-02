// アーティスト
export type SpotifyArtist = {
  id: string;
  name: string;
  genres: string[];
  popularity: number; // 0-100
  images: { url: string; width: number; height: number }[];
};

// トラック
export type SpotifyTrack = {
  id: string;
  name: string;
  artists: Pick<SpotifyArtist, "id" | "name">[];
  popularity: number;
  duration_ms: number;
};

// 再生履歴アイテム
export type RecentlyPlayedItem = {
  track: SpotifyTrack;
  played_at: string; // ISO 8601
};

// 期間
export type TimeRange = "short_term" | "medium_term" | "long_term";

// 島の描画に使うデータ（Spotify APIから変換後）
export type IslandArtistData = {
  id: string;
  name: string;
  genre: string; // genres[0] または "default"
  playCount: number; // recently_playedから集計
  popularity: number;
};
