"use client";

type Props = {
  message?: string;
};

export default function LoadingScreen({ message = "島を生成中..." }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-b from-sky-400 to-blue-600">
      <p className="text-white text-2xl font-bold animate-pulse tracking-wide">
        {message}
      </p>
    </div>
  );
}
