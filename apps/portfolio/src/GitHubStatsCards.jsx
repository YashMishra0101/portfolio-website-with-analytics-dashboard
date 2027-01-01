import { useState } from "react";

function GitHubCard({ label, src, profileUrl, aspectClass, className = "" }) {
  const [status, setStatus] = useState(src ? "loading" : "unavailable");

  return (
    <div className={`relative flex items-center justify-center overflow-hidden rounded-2xl border border-border bg-card p-2 ${className}`}>
      <div className={`relative w-full overflow-hidden rounded-lg ${aspectClass}`}>
        {status === "loading" && (
          <div aria-hidden="true" className="github-card-loading absolute inset-0 motion-safe:animate-pulse" />
        )}
        {status === "unavailable" ? (
          <div className="flex size-full flex-col items-center justify-center p-4 text-center text-sm text-sub">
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
            className="relative block size-full object-contain"
            onLoad={() => setStatus("loaded")}
            onError={() => setStatus("unavailable")}
          />
        )}
      </div>
    </div>
  );
}

export default function GitHubStatsCards({ username }) {
  const validUsername = /^[a-z0-9][a-z0-9-]{0,38}$/.test(username);
  const profileUrl = validUsername ? `https://github.com/${username}#github-stats` : null;
  // The profile repository's scheduled workflow refreshes these SVGs in place.
  const assetBase = validUsername ? `https://raw.githubusercontent.com/${username}/${username}/HEAD/profile` : null;

  return (
    <div className="mx-auto grid max-w-[60rem] grid-cols-1 gap-4 md:grid-cols-2">
      <GitHubCard label="GitHub Stats" src={assetBase && `${assetBase}/stats.svg`} profileUrl={profileUrl} aspectClass="aspect-[467/195]" />
      <GitHubCard label="Most Used Languages" src={assetBase && `${assetBase}/top-langs.svg`} profileUrl={profileUrl} aspectClass="aspect-[467/195]" />
      <GitHubCard label="GitHub Streak" src={assetBase && `${assetBase}/streak.svg`} profileUrl={profileUrl} aspectClass="aspect-[495/195]" className="md:col-span-2 md:mx-auto md:w-full md:max-w-[31.25rem]" />
    </div>
  );
}
