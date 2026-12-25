import { useState } from "react";

function GitHubCard({ label, src, profileUrl, className = "" }) {
  const [status, setStatus] = useState(src ? "loading" : "unavailable");

  return (
    <div className={`group relative bg-zinc-50 dark:bg-zinc-900/50 rounded-xl p-2 border border-zinc-200 dark:border-zinc-800 hover:border-accent dark:hover:border-accent transition-all duration-300 flex items-center justify-center overflow-hidden h-[190px] ${className}`}>
      {status === "loading" && (
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-zinc-200 via-zinc-100 to-zinc-200 dark:from-zinc-800 dark:via-zinc-700 dark:to-zinc-800 animate-pulse" />
      )}
      {status === "unavailable" ? (
        <div className="text-center text-sm text-sub">
          <p>{label} is currently unavailable.</p>
          {profileUrl && (
            <a
              className="text-accent underline"
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              View GitHub profile
            </a>
          )}
        </div>
      ) : (
        <img
          src={src}
          alt={label}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain transition-all duration-500 group-hover:scale-105 relative z-10"
          onLoad={() => setStatus("loaded")}
          onError={() => setStatus("unavailable")}
        />
      )}
    </div>
  );
}

export default function GitHubStatsCards({ username }) {
  const validUsername = /^[a-z0-9][a-z0-9-]{0,38}$/.test(username);
  const profileUrl = validUsername ? `https://github.com/${username}#github-stats` : null;
  // The profile repository's scheduled workflow refreshes these SVGs in place.
  const assetBase = validUsername ? `https://raw.githubusercontent.com/${username}/${username}/HEAD/profile` : null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <GitHubCard label="GitHub Stats" src={assetBase && `${assetBase}/stats.svg`} profileUrl={profileUrl} />
      <GitHubCard label="Most Used Languages" src={assetBase && `${assetBase}/top-langs.svg`} profileUrl={profileUrl} />
      <GitHubCard label="GitHub Streak" src={assetBase && `${assetBase}/streak.svg`} profileUrl={profileUrl} className="sm:col-span-2" />
    </div>
  );
}
