"use client";

import type { TimeRange } from "@/types/spotify";
import { TIME_RANGE_LABELS, TIME_RANGE_OPTIONS } from "@/lib/spotify";

type Props = {
  value: TimeRange;
  onChange: (value: TimeRange) => void;
};

export default function TimeRangeSelector({ value, onChange }: Props) {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
      <div className="flex gap-1 backdrop-blur-md bg-white/20 border border-white/30 rounded-full px-2 py-2 shadow-lg">
        {TIME_RANGE_OPTIONS.map((option) => (
          <button
            key={option}
            onClick={() => onChange(option)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
              value === option
                ? "bg-white text-black shadow"
                : "bg-transparent text-white/90 hover:bg-white/20"
            }`}
          >
            {TIME_RANGE_LABELS[option]}
          </button>
        ))}
      </div>
    </div>
  );
}
