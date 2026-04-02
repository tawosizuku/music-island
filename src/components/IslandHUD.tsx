"use client";

const GENRE_ICONS: Record<string, string> = {
  pop:        "🌸",
  rock:       "🎸",
  jazz:       "🎷",
  electronic: "⚡",
  "hip-hop":  "🔥",
  default:    "🎵",
};

const GENRE_LABELS: Record<string, string> = {
  pop:        "Pop",
  rock:       "Rock",
  jazz:       "Jazz",
  electronic: "Electronic",
  "hip-hop":  "Hip-Hop",
  default:    "Mixed",
};


export type GenreStat = { genre: string; percent: number };

type Props = {
  artistCount:  number;
  topGenre:     string;
  isLoading:    boolean;
  genreStats:   GenreStat[];
  description:  string;
};

export default function IslandHUD({ artistCount, topGenre, isLoading, genreStats, description }: Props) {
  const icon  = GENRE_ICONS[topGenre]  ?? GENRE_ICONS.default;
  const label = GENRE_LABELS[topGenre] ?? topGenre;

  return (
    <div className="fixed top-4 left-4 z-50">
      <div className="backdrop-blur-md bg-white/20 border border-white/30 rounded-2xl px-4 py-3 shadow-xl text-white min-w-[190px]">
        {isLoading ? (
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-white/60 border-t-white rounded-full animate-spin" />
            <span className="text-sm">読み込み中...</span>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {/* ヘッダー */}
            <div className="flex items-center gap-1.5">
              <span className="text-lg">{icon}</span>
              <span className="text-sm font-semibold tracking-wide">{label} Island</span>
            </div>

            {/* アーティスト数 */}
            <div className="text-xs opacity-75">{artistCount} アーティストの木が育つ</div>

            {/* ジャンル割合バー */}
            {genreStats.length > 0 && (
              <div className="flex flex-col gap-1 mt-0.5">
                {genreStats.map(({ genre, percent }) => (
                  <div key={genre} className="flex items-center gap-1.5">
                    <span className="text-xs w-14 opacity-70 truncate">
                      {GENRE_LABELS[genre] ?? genre}
                    </span>
                    <div className="flex-1 h-1.5 bg-white/20 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-white/65 rounded-full transition-all duration-700"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="text-xs w-7 text-right opacity-70">{percent}%</span>
                  </div>
                ))}
              </div>
            )}

            {/* 島の説明 */}
            <div className="text-xs opacity-55 border-t border-white/20 pt-1.5 leading-snug">
              {description}
            </div>

            {/* ヒント */}
            <div className="text-xs opacity-40 italic">木をクリックでアーティスト情報</div>
          </div>
        )}
      </div>
    </div>
  );
}
