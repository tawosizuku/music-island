"use client";

import { useSession, signIn, signOut } from "next-auth/react";

export default function Home() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return <div className="flex items-center justify-center min-h-screen">読み込み中...</div>;
  }

  if (session) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <p className="text-lg">ログイン中: {session.user?.name}</p>
        {process.env.NODE_ENV === "development" && (
          <p className="text-sm text-gray-500">AccessToken: {session.accessToken?.slice(0, 20)}...</p>
        )}
        <button
          onClick={() => signOut()}
          className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
        >
          ログアウト
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4">
      <h1 className="text-2xl font-bold">music-island</h1>
      <button
        onClick={() => signIn("spotify")}
        className="px-6 py-3 bg-green-500 text-white rounded-full hover:bg-green-600 font-semibold"
      >
        Spotifyでログイン
      </button>
    </div>
  );
}
