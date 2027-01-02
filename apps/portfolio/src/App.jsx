import { useState, useEffect, useRef } from "react";
import GitHubStatsCards from "./GitHubStatsCards";
import { TECH_STACK } from "./techStack";
import { contributionPullNumber, normalizeContribution } from "../../../shared/openSourceContributions.mjs";
import {
  ArrowDownRight, ArrowUp, ArrowUpRight, BriefcaseBusiness, Check, ChevronDown,
  Clock3, Code2, Copy, FileDown, FlaskConical, GitBranch, GitPullRequest, Laptop,
  Layers, Mail, MapPin, Menu, ShieldCheck, Sparkles, X,
} from "lucide-react";

function TechMark({ color, mark, path }) {
  if (!path) return <span className="tech-mark-text" style={{ "--mark-color": color }} aria-hidden="true">{mark}</span>;
  return (
    <svg className="tech-mark" style={{ "--mark-color": color }} aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
      <path d={path} />
    </svg>
  );
}

function XLogo({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M14.2 10.5 22.8 1h-2.1l-7.5 8.2L7.3 1H.5l9 12.4L.5 23h2.1l7.9-8.5 6.2 8.5h6.8l-9.3-12.5Zm-2.8 3-1-1.4L3.2 2.6h3.1l5.8 7.8 1 1.4 7.6 9.8h-3.1l-6.2-8.1Z" />
    </svg>
  );
}

function GithubLogo({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M12 .5C5.7.5.6 5.6.6 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 .1.8 1.8 3.3 1.3.1-.8.4-1.3.8-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.6.1-3.2 0 0 1-.3 3.2 1.2.9-.3 1.9-.4 2.9-.4s2 .1 2.9.4c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6 4.6-1.5 7.9-5.8 7.9-10.9C23.4 5.6 18.3.5 12 .5Z" />
    </svg>
  );
}

function LinkedinLogo({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M4.98 3.5A2.5 2.5 0 1 1 0 3.5a2.5 2.5 0 0 1 4.98 0ZM.44 8.25h4.08V24H.44V8.25Zm7.15 0h3.91v2.15h.06c.54-1.03 1.88-2.12 3.87-2.12 4.14 0 4.9 2.73 4.9 6.27V24h-4.08v-8.38c0-2-.04-4.57-2.78-4.57-2.79 0-3.22 2.18-3.22 4.43V24H7.59V8.25Z" />
    </svg>
  );
}

// --- Fallback / default config (used until Firebase loads) ---
const DEFAULT_CONFIG = {
  name: "Yash.RK.Mishra",
  specialization: "Full Stack Developer",
  location: "Based in India",
  bio: "Full Stack Developer ready to build scalable web applications using TypeScript and MERN-PERN Stack.",
  status: "Actively seeking new job opportunities",
  resumeUrl: "/resume.pdf",
  resumeAvailable: false,
  profilePhotoUrl: "",
  githubUsername: "YashMishra0101",
  tagline: "Learning · Building · Improving",
  githubStatsSubtitle: "Proof I am a Developer",
  bioHighlightKeywords: "TypeScript,MERN-PERN Stack",
  // All UI labels — fully controllable from dashboard
  labels: {
    resumeCardTitle: "Resume",
    resumeCardSubtitle: "Download CV",
    resumeNotAvailable: "Not Available",
    viewProjectBtn: "View Project",
    viewProfileBtn: "View Profile",
    connectSectionTitle: "Connect With Me",
    techStackSectionTitle: "Tech Stack",
    experienceSectionTitle: "Experience",
    githubStatsSectionTitle: "GitHub Stats",
    projectsSectionTitle: "Projects",
  },
  sections: {
    showTechStack: true,
    showExperience: true,
    showGithubStats: true,
    showProjects: true,
    showConnect: true,
  },
  socials: {
    github: "https://github.com/YashMishra0101",
    linkedin: "https://www.linkedin.com/in/yash-mishra-356280223/",
    twitter: "https://x.com/YashRKMishra1",
    email: "yashrkm0011@gmail.com",
  },
  experience: [
    { role: "Full Stack Intern", company: "Sky Mentor Technology", location: "Nagpur, India", duration: "3 months", type: "In Office", experienceType: "Internship" },
    { role: "Full Stack Intern", company: "Coladco", location: "Delhi, Faridabad, India", duration: "3 months", type: "Remote", experienceType: "Internship" },
    { role: "Freelancer", company: "Self-Employed", location: "Work From Home, India", duration: "3 months", type: "Remote", experienceType: "Freelancing" },
  ],
  projects: [
    { title: "Major Project in Progress", status: "In Development", description: "", tech: [], link: null },
  ],
  openSourceContributions: [],
};

/** Validate an external http(s) URL; returns trimmed URL or null. */
function isValidHttpUrl(value) {
  if (typeof value !== "string") return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function safeExternalUrl(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return isValidHttpUrl(trimmed) ? trimmed : null;
}

function safePortfolioImagePath(value) {
  if (typeof value !== "string") return null;
  const url = value.trim();
  return /^\/api\/portfolio-image\?id=[a-f0-9]{32}$/.test(url) ? url : null;
}

/** Allow single-slash relative paths (not protocol-relative //) or http(s) URLs. */
function safeRelativeOrHttpUrl(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("\\")) {
    return trimmed;
  }
  return isValidHttpUrl(trimmed) ? trimmed : null;
}

/** Allow only plain email addresses (blocks mailto: header/query injection). */
function safeEmail(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 254) return null;
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(trimmed) ? trimmed : null;
}

/** Safely merge Firestore data with defaults so no field is ever undefined */
function mergeConfig(firebaseData) {
  const rawSocials = { ...DEFAULT_CONFIG.socials, ...(firebaseData.socials || {}) };

  return {
    ...DEFAULT_CONFIG,
    ...firebaseData,
    profilePhotoUrl: safePortfolioImagePath(firebaseData.profilePhotoUrl) || "",
    resumeUrl: safeRelativeOrHttpUrl(firebaseData.resumeUrl ?? DEFAULT_CONFIG.resumeUrl) || "",
    labels: { ...DEFAULT_CONFIG.labels, ...(firebaseData.labels || {}) },
    socials: {
      github: safeExternalUrl(rawSocials.github) || "",
      linkedin: safeExternalUrl(rawSocials.linkedin) || "",
      twitter: safeExternalUrl(rawSocials.twitter) || "",
      email: safeEmail(rawSocials.email) || "",
    },
    sections: { ...DEFAULT_CONFIG.sections, ...(firebaseData.sections || {}) },
    experience: Array.isArray(firebaseData.experience)
      ? firebaseData.experience.map((item) => ({
        role: item?.role || "",
        company: item?.company || "",
        location: item?.location || "",
        duration: item?.duration || "",
        type: item?.type || "Remote",
        experienceType: item?.experienceType || "Job",
      }))
      : DEFAULT_CONFIG.experience,
    projects: Array.isArray(firebaseData.projects)
      ? firebaseData.projects.map((p) => ({
        ...p,
        link: safeExternalUrl(p?.link),
        imageUrl: safePortfolioImagePath(p?.imageUrl),
        tech: Array.isArray(p?.tech) ? p.tech.filter((tag) => typeof tag === "string" && tag.trim()) : [],
      }))
      : DEFAULT_CONFIG.projects,
    openSourceContributions: Array.isArray(firebaseData.openSourceContributions)
      ? firebaseData.openSourceContributions
        .map(normalizeContribution)
        .filter((item) => item.companyName !== "")
        .map((item) => ({
          ...item,
          link: safeExternalUrl(item.link) || "",
        }))
      : DEFAULT_CONFIG.openSourceContributions,
  };
}

const CONFIG_CACHE_KEY = `portfolio:published-config:${import.meta.env.VITE_FIREBASE_PROJECT_ID ?? ""}`;
const CONFIG_CACHE_MS = 60_000;

function readCachedConfig() {
  try {
    const cached = JSON.parse(sessionStorage.getItem(CONFIG_CACHE_KEY));
    const age = Date.now() - cached?.savedAt;
    if (age >= 0 && age < CONFIG_CACHE_MS && cached.data && typeof cached.data === "object" && !Array.isArray(cached.data)) {
      return mergeConfig(cached.data);
    }
  } catch {
    // Storage may be unavailable or contain an invalid snapshot.
  }
  return null;
}

function cachePublishedConfig(data) {
  try {
    if (data) sessionStorage.setItem(CONFIG_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data }));
    else sessionStorage.removeItem(CONFIG_CACHE_KEY);
  } catch {
    // Live updates remain available without session storage.
  }
}

const contributionDate = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

function ContributionCard({ item }) {
  const pullNumber = contributionPullNumber(item.link);
  const mergedOn = item.status === "Merged" && item.mergedOn;
  return (
    <li className="contribution">
      <div className="contribution-details">
        <h3><GitPullRequest aria-hidden="true" /><span>{item.companyName}{item.projectName && ` · ${item.projectName}`}</span></h3>
        {(item.status || item.type) && (
          <div className="contribution-tags">
            {item.status && <span data-status={item.status}>{item.status}</span>}
            {item.type && <span>{item.type}</span>}
          </div>
        )}
        {item.description && <p className="contribution-summary">{item.description}</p>}
        {(pullNumber || mergedOn) && (
          <dl className="contribution-meta">
            {pullNumber && <div><dt>Pull request</dt><dd>#{pullNumber}</dd></div>}
            {mergedOn && <div><dt>Merged</dt><dd><time dateTime={mergedOn}>{contributionDate.format(new Date(mergedOn))}</time></dd></div>}
          </dl>
        )}
      </div>
      {item.link && (
        <a href={item.link} target="_blank" rel="noopener noreferrer" className="portfolio-action">
          <span>{pullNumber ? "View Pull Request" : "View Contribution"}</span>
          <ArrowUpRight aria-hidden="true" />
          <span className="sr-only">{` — ${item.companyName}`}</span>
        </a>
      )}
    </li>
  );
}

/** Highlight specific keywords inside bio text */
function HighlightedBio({ text, keywords }) {
  if (!text) return null;

  const words = [
    ...(typeof keywords === "string" ? keywords : "")
      .split(",")
      .map((k) => k.trim())
      .filter((k) => k.length > 0 && k.length <= 60)
      .slice(0, 20),
    "TypeScript",
    "MERN-PERN Stack",
  ].filter((word, index, allWords) =>
    allWords.findIndex((item) => item.toLowerCase() === word.toLowerCase()) === index
  );
  if (words.length === 0) return <>{text}</>;

  const pattern = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  const parts = text.split(pattern);

  return (
    <>
      {parts.map((part, i) =>
        words.some((w) => w.toLowerCase() === part.toLowerCase()) ? (
          <span key={i} className="text-accent font-semibold">
            {part}
          </span>
        ) : (
          part
        )
      )}
    </>
  );
}

const techItemsByName = new Map(
  TECH_STACK.flatMap((group) => group.items).map((item) => [item.name, item])
);

const INNER_ORBIT_ITEMS = ["React", "TypeScript", "Node.js", "PostgreSQL"]
  .map((name) => techItemsByName.get(name))
  .filter(Boolean);

const OUTER_ORBIT_ITEMS = [
  { name: "AI Integration", color: "var(--color-accent)", icon: Sparkles, isDomain: true },
  techItemsByName.get("Firebase"),
  techItemsByName.get("Docker"),
  techItemsByName.get("MongoDB"),
  techItemsByName.get("Redis"),
  techItemsByName.get("Vitest"),
  techItemsByName.get("Grafana k6"),
  { name: "Security", title: "Application Security & Cybersecurity", color: "var(--color-status)", icon: ShieldCheck, isDomain: true },
].filter(Boolean);

const FOCUS_BADGES = [
  { label: "AI Integration", title: "AI-Integrated Applications", icon: Sparkles, color: "var(--color-accent)" },
  { label: "Security", title: "Application Security & Cybersecurity", icon: ShieldCheck, color: "var(--color-status)" },
  { label: "Testing", title: "Automated & Load Testing", icon: FlaskConical, color: "var(--text-sub)" },
];

function OrbitRing({ items, className, dots = [] }) {
  return (
    <div className={`orbit-track ${className}`} aria-hidden="true">
      {dots.map((angle) => (
        <span key={angle} className="orbit-dot-slot" style={{ "--angle": `${angle}deg` }}>
          <span className="orbit-dot" />
        </span>
      ))}
      {items.map((tool, index) => {
        const angle = (index * 360) / items.length;
        const DomainIcon = tool.icon;
        return (
          <span
            key={tool.name}
            className="orbit-slot"
            style={{ "--angle": `${angle}deg`, "--tool-color": tool.color }}
          >
            <span className="orbit-anchor">
              <span className="orbit-unrotate">
                <span className="orbit-badge">
                  <span
                    className={`orbit-chip${tool.isDomain ? " orbit-chip--domain" : ""}`}
                    title={tool.title || tool.name}
                  >
                    {DomainIcon ? (
                      <DomainIcon className="tech-mark" style={{ color: tool.color }} strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <TechMark {...tool} />
                    )}
                  </span>
                </span>
              </span>
            </span>
          </span>
        );
      })}
    </div>
  );
}

function Portrait({ name, src, initials, showTools }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="portrait-stage">
      <div className="portrait">
        <div className="portrait-glow" aria-hidden="true" />
        <div className="orbit-ring orbit-ring--halo" aria-hidden="true" />
        <div className="portrait-frame">
          {src && !failed ? (
            <img
              src={src}
              alt={name}
              fetchPriority="high"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setFailed(true)}
            />
          ) : (
            <span aria-hidden="true">{initials}</span>
          )}
        </div>
        {showTools && (
          <>
            <OrbitRing items={INNER_ORBIT_ITEMS} className="orbit-track--inner" dots={[45]} />
            <OrbitRing items={OUTER_ORBIT_ITEMS} className="orbit-track--outer" dots={[22.5, 202.5]} />
          </>
        )}
      </div>
      {showTools && (
        <ul className="focus-badges" aria-label="Core engineering focus areas">
          {FOCUS_BADGES.map(({ label, title, icon: Icon, color }, index) => (
            <li
              key={label}
              className="focus-badge"
              style={{ "--badge-color": color, "--badge-delay": `${index * -1.5}s` }}
              title={title}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const BRAND_PHRASES = [
  "~/build.ts",
  "~/ai.apps",
  "~/secure",
  "~/testing",
  "~/ship.it",
];

function Navigation({ links, name, activeSection }) {
  const [expanded, setExpanded] = useState(false);
  const menuButton = useRef(null);
  const progressBar = useRef(null);

  useEffect(() => {
    let frame = 0;
    const updateProgress = () => {
      frame = 0;
      const node = progressBar.current;
      if (!node) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      node.style.transform = `scaleX(${progress})`;
    };
    const handleScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  useEffect(() => {
    if (!expanded || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(min-width: 56.01rem)");
    const closeIfDesktop = (event) => {
      if (event.matches) setExpanded(false);
    };
    mq.addEventListener("change", closeIfDesktop);
    return () => mq.removeEventListener("change", closeIfDesktop);
  }, [expanded]);

  function handleKeyDown(event) {
    if (expanded && event.key === "Escape") {
      setExpanded(false);
      menuButton.current?.focus();
    }
  }

  return (
    <header className="site-header" onKeyDown={handleKeyDown}>
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <div className="header-inner">
        <a href="#top" className="header-brand" aria-label={`${name}, back to top`} onClick={() => setExpanded(false)}>
        <span className="brand-emblem" aria-hidden="true">
          <svg viewBox="0 0 24 15" fill="none">
            <defs>
              <linearGradient id="pxScreenGlow" x1="18" y1="8" x2="7" y2="6" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#e07a5f" stopOpacity="0.34" />
                <stop offset="0.55" stopColor="#e07a5f" stopOpacity="0.1" />
                <stop offset="1" stopColor="#e07a5f" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon className="px-beam" points="19,5 9,2.8 9,8.5 16.5,11.2" fill="url(#pxScreenGlow)" />
            <g shapeRendering="crispEdges">
              {/* Floating data sparks rising off the screen */}
              <rect className="px-spark px-spark--1" x="15" y="4" width="1" height="1" fill="#e07a5f" />
              <rect className="px-spark px-spark--2" x="17" y="3" width="1" height="1" fill="#eb9278" />
              <rect className="px-spark px-spark--3" x="19" y="4" width="1" height="1" fill="#7fb593" />

              {/* Chair back */}
              <rect x="2" y="7" width="1" height="6" fill="#2f2f35" />
              <rect x="1" y="7" width="1" height="4" fill="#43434c" />

              {/* Hooded / cozy sweater torso */}
              <g className="px-body">
                <rect x="6" y="8" width="2" height="1" fill="#d49e77" />
                <rect x="4" y="9" width="6" height="4" fill="#2a2a30" />
                <rect x="3" y="10" width="1" height="3" fill="#35353d" />
                <rect x="3" y="9" width="3" height="1" fill="#555561" />
                <rect x="10" y="10" width="1" height="3" fill="#232329" />
                <rect x="10" y="10" width="1" height="2" fill="#e07a5f" fillOpacity="0.4" />
                <rect x="8" y="9" width="2" height="1" fill="#464651" />
              </g>

              {/* Human boy head: dark messy hair, warm skin, glasses, dark eye, subtle beard */}
              <g className="px-head">
                {/* Messy dark hair */}
                <rect x="5" y="1" width="4" height="1" fill="#3f312c" />
                <rect x="4" y="2" width="7" height="1" fill="#211917" />
                <rect x="3" y="3" width="3" height="4" fill="#211917" />
                <rect x="6" y="3" width="5" height="1" fill="#211917" />
                <rect x="4" y="4" width="1" height="2" fill="#3a2d28" />
                {/* Warm skin face & ear */}
                <rect x="6" y="4" width="5" height="3" fill="#f2c49e" />
                <rect x="5" y="5" width="1" height="2" fill="#d49e77" />
                <rect x="6" y="7" width="4" height="1" fill="#e6b28b" />
                {/* Subtle jaw beard (matches Yash!) */}
                <rect x="7" y="7" width="4" height="1" fill="#2c201b" />
                <rect x="10" y="6" width="1" height="1" fill="#2c201b" fillOpacity="0.55" />
                {/* Cheek warmth */}
                <rect x="7" y="6" width="1" height="1" fill="#df9b84" fillOpacity="0.65" />
                {/* Dark real human eye (blinks naturally) */}
                <g className="px-eyes">
                  <rect x="9" y="5" width="1" height="1" fill="#181210" />
                </g>
                {/* Thin glasses rim catching laptop light */}
                <rect x="8" y="4" width="3" height="1" fill="#eb9278" fillOpacity="0.4" />
                <rect x="10" y="5" width="1" height="1" fill="#eb9278" fillOpacity="0.28" />
              </g>

              {/* Hoodie sleeves & warm human skin hands typing */}
              <rect x="8" y="10" width="4" height="1" fill="#43434c" />
              <rect x="11" y="11" width="2" height="1" fill="#5e5e6b" />
              <rect className="px-hand-a" x="13" y="11" width="2" height="1" fill="#f2c49e" />
              <rect className="px-hand-b" x="15" y="11" width="2" height="1" fill="#d8a27a" />

              {/* Slanted pixel laptop & animated code lines */}
              <g className="px-laptop">
                <rect x="19" y="5" width="3" height="1" fill="#e07a5f" />
                <rect x="18" y="6" width="4" height="2" fill="#131316" />
                <rect x="17" y="8" width="4" height="2" fill="#131316" />
                <rect x="17" y="10" width="3" height="1" fill="#636370" />
                <rect x="22" y="6" width="1" height="2" fill="#8b8b99" />
                <rect x="21" y="8" width="1" height="2" fill="#8b8b99" />
                <rect x="20" y="10" width="1" height="1" fill="#636370" />
                {/* Live code bars on screen */}
                <rect className="px-code-1" x="19" y="6" width="2" height="1" fill="#e07a5f" />
                <rect className="px-code-2" x="18" y="7" width="3" height="1" fill="#f3efe8" />
                <rect className="px-code-3" x="18" y="9" width="2" height="1" fill="#7fb593" />
                {/* Lid accent glow pixel */}
                <rect x="22" y="7" width="1" height="1" fill="#e07a5f" fillOpacity="0.9" />
                {/* Keyboard base */}
                <rect x="13" y="12" width="8" height="1" fill="#43434c" />
                <rect x="14" y="12" width="1" height="1" fill="#cbc5b9" />
                <rect x="16" y="12" width="1" height="1" fill="#cbc5b9" />
                <rect x="18" y="12" width="1" height="1" fill="#e07a5f" />
              </g>

              {/* Desk & subtle LED underglow */}
              <rect x="1" y="13" width="22" height="1" fill="#2f2f35" />
              <rect className="px-led" x="4" y="14" width="6" height="1" fill="#cbc5b9" fillOpacity="0.2" />
              <rect className="px-led" x="13" y="14" width="8" height="1" fill="#e07a5f" fillOpacity="0.36" />
            </g>
          </svg>
        </span>
        <span className="brand-ticker" aria-hidden="true">
          <span className="brand-ticker-viewport">
            <span className="brand-ticker-list">
              {[...BRAND_PHRASES, BRAND_PHRASES[0]].map((phrase, index) => (
                <span key={index} className="brand-ticker-item">{phrase}</span>
              ))}
            </span>
          </span>
          <span className="brand-cursor" />
        </span>
      </a>
      {links.length > 0 && (
        <>
          <button
            ref={menuButton}
            type="button"
            className="menu-button"
            aria-controls="section-links"
            aria-expanded={expanded}
            aria-label={expanded ? "Close navigation" : "Open navigation"}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <X /> : <Menu />}
          </button>
          <nav id="section-links" aria-label="Portfolio" className={expanded ? "expanded" : ""}>
            {links.map(({ id, title }) => (
              <a
                key={id}
                href={`#${id}`}
                aria-current={activeSection === id ? "location" : undefined}
                onClick={() => setExpanded(false)}
              >
                {title}
                {id === "contact" && <ArrowDownRight size={16} aria-hidden="true" />}
              </a>
            ))}
          </nav>
        </>
      )}
      </div>
      <div className="scroll-progress" aria-hidden="true">
        <span ref={progressBar} />
      </div>
    </header>
  );
}

function Section({ id, title, icon: Icon, action, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="portfolio-section reveal">
      <div className="section-heading">
        <h2 id={`${id}-title`}>
          <Icon className="size-6 shrink-0" aria-hidden="true" />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function ExperienceTimeline({ entries }) {
  return (
    <ul className="timeline" role="list">
      {entries.map((entry, index) => (
        <li key={index}>
          {index < entries.length - 1 && <ChevronDown className="timeline-arrow" aria-hidden="true" />}
          <article>
            <div className="min-w-0">
              <h3>{entry.role}</h3>
              <div className="job-detail">
                {entry.company && <span className="company">{entry.company}</span>}
                {entry.location && <span><MapPin />{entry.location}</span>}
              </div>
            </div>
            <div className="job-meta">
              <span className="job-kind">{entry.experienceType}</span>
              {entry.type && <span><Laptop />{entry.type}</span>}
              {entry.duration && <span><Clock3 />{entry.duration}</span>}
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}

function ProjectImage({ src, title }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="project-preview">
      {src && !failed ? (
        <img
          src={src}
          alt={`${title} preview`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="project-art" aria-hidden="true">
          <Code2 />
        </div>
      )}
    </div>
  );
}

function ProjectCard({ project, buttonLabel }) {
  return (
    <article className="project-card">
      <ProjectImage key={project.imageUrl} src={project.imageUrl} title={project.title} />
      <div className="project-info">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3>{project.title}</h3>
            {project.status && (
              <span className="project-status" data-status={project.status}>{project.status}</span>
            )}
          </div>
          {project.link && (
            <a className="portfolio-action" href={project.link} target="_blank" rel="noopener noreferrer">
              <span>{buttonLabel}</span>
              <ArrowUpRight aria-hidden="true" />
              <span className="sr-only">{` — ${project.title}`}</span>
            </a>
          )}
        </div>
        {project.description && <p className="text-sm leading-relaxed text-sub">{project.description}</p>}
        {project.tech.length > 0 && (
          <ul className="project-tech" role="list">
            {project.tech.map((tech, index) => <li key={index}>{tech}</li>)}
          </ul>
        )}
      </div>
    </article>
  );
}

function ConnectCard({ label, icon: Icon, href, email }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  async function handleCopy() {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable; user can still use the mailto link.
    }
  }

  if (email) {
    return (
      <div className="contact-card contact-card--email">
        <a href={href} className="contact-card-link">
          <Icon className="size-5 shrink-0" aria-hidden="true" />
          <span>{label}</span>
          <ArrowUpRight className="contact-arrow ml-auto size-4 text-sub" aria-hidden="true" />
        </a>
        <button
          type="button"
          className={`copy-email-btn${copied ? " is-copied" : ""}`}
          onClick={handleCopy}
          aria-label={copied ? "Email copied to clipboard" : `Copy email address ${email}`}
          title={copied ? "Copied!" : `Copy ${email}`}
        >
          {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
        </button>
        <span className="sr-only" aria-live="polite">{copied ? "Email copied to clipboard" : ""}</span>
      </div>
    );
  }

  return (
    <a className="contact-card contact-card-link" href={href} target="_blank" rel="noopener noreferrer">
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
      <ArrowUpRight className="contact-arrow ml-auto size-4 text-sub" aria-hidden="true" />
    </a>
  );
}

function App() {
  const [config, setConfig] = useState(readCachedConfig);
  const [activeSection, setActiveSection] = useState("");
  const restoredAnchor = useRef(false);

  // Allow late snapshots to replace the offline fallback.
  useEffect(() => {
    let disposed = false;
    let unsubscribe;
    const showFallback = () => setConfig((current) => current ?? DEFAULT_CONFIG);
    const fallbackTimer = window.setTimeout(showFallback, 2000);

    const handleSyncError = (error) => {
      if (disposed) return;
      clearTimeout(fallbackTimer);
      showFallback();
      console.error("Firebase sync error:", error);
    };

    import("./utils/analytics")
      .then(({ subscribeToPortfolioConfig, logVisit }) => {
        if (disposed) return;

        unsubscribe = subscribeToPortfolioConfig((data) => {
          if (disposed) return;
          clearTimeout(fallbackTimer);
          cachePublishedConfig(data);
          setConfig(data ? mergeConfig(data) : DEFAULT_CONFIG);
        }, handleSyncError);
        if (!unsubscribe) showFallback();

        logVisit().catch((error) => console.error("Analytics: Failed to log visit", error));
      })
      .catch(handleSyncError);

    return () => {
      disposed = true;
      clearTimeout(fallbackTimer);
      unsubscribe?.();
    };
  }, []);

  // A bookmarked section may only exist after the initial snapshot.
  useEffect(() => {
    if (config && window.location.hash && !restoredAnchor.current) {
      const target = document.getElementById(window.location.hash.slice(1));
      if (!target) return;
      restoredAnchor.current = true;
      target.scrollIntoView({ behavior: "instant" });
    }
  }, [config]);

  useEffect(() => {
    if (!config || typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.removeAttribute("data-reveal-pending");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0 }
    );
    const pending = [...document.querySelectorAll(".portfolio-shell .reveal")]
      .filter((element) => element.getBoundingClientRect().top >= window.innerHeight);
    pending.forEach((element) => {
      element.setAttribute("data-reveal-pending", "");
      observer.observe(element);
    });

    return () => {
      observer.disconnect();
      pending.forEach((element) => element.removeAttribute("data-reveal-pending"));
    };
  }, [config]); // Observe sections added by live dashboard updates.

  useEffect(() => {
    if (!config) return;
    const sectionEls = [...document.querySelectorAll(".portfolio-shell main > section[id]")];
    if (sectionEls.length === 0) return;

    let frame = 0;
    const updateActive = () => {
      frame = 0;
      const scrollY = window.scrollY;
      if (scrollY < 140) {
        setActiveSection("");
        return;
      }
      const atBottom = window.innerHeight + scrollY >= document.documentElement.scrollHeight - 24;
      if (atBottom) {
        setActiveSection(sectionEls.at(-1).id);
        return;
      }
      const probe = window.innerHeight * 0.34;
      let current = sectionEls[0].id;
      for (const el of sectionEls) {
        if (el.getBoundingClientRect().top <= probe) current = el.id;
      }
      setActiveSection(current);
    };
    const handleScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(updateActive);
    };

    updateActive();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [config]);

  if (!config) {
    return (
      <div className="portfolio-shell" role="status">
        <span className="sr-only">Loading portfolio…</span>
        <div className="loading-preview" aria-hidden="true">
          <div className="hero">
            <div className="grid gap-5">
              <span className="h-4 w-1/2" />
              <span className="h-14 w-5/6" />
              <span className="h-7 w-2/5" />
              <span className="h-14" />
              <span className="h-11 w-2/3" />
            </div>
            <div className="portrait" />
          </div>
        </div>
      </div>
    );
  }

  const {
    name, specialization, location, bio, status,
    resumeUrl, resumeAvailable, profilePhotoUrl,
    githubUsername, tagline, githubStatsSubtitle, bioHighlightKeywords,
    labels, socials, sections, experience, projects, openSourceContributions,
  } = config;
  const statsUsername = typeof githubUsername === "string" ? githubUsername.trim().toLowerCase() : "";
  const visibleProjects = projects.filter((project) => typeof project?.title === "string" && project.title.trim());
  const showProjects = sections.showProjects && visibleProjects.length > 0;
  const showExperience = sections.showExperience && experience.length > 0;
  const showConnect = sections.showConnect && Object.values(socials).some(Boolean);
  const canOpenResume = resumeAvailable && Boolean(resumeUrl);

  // Shorthand for labels with fallbacks
  const L = {
    resumeCardTitle: labels?.resumeCardTitle || "Resume",
    resumeCardSubtitle: labels?.resumeCardSubtitle || "Download CV",
    resumeNotAvailable: labels?.resumeNotAvailable || "Not Available",
    viewProjectBtn: labels?.viewProjectBtn || "View Project",
    viewProfileBtn: labels?.viewProfileBtn || "View Profile",
    connectSectionTitle: labels?.connectSectionTitle || "Connect With Me",
    techStackSectionTitle: labels?.techStackSectionTitle || "Tech Stack",
    experienceSectionTitle: labels?.experienceSectionTitle || "Experience",
    githubStatsSectionTitle: labels?.githubStatsSectionTitle || "GitHub Stats",
    projectsSectionTitle: labels?.projectsSectionTitle || "Projects",
  };

  const nameParts = name.trim().split(/[.\s]+/).filter(Boolean);
  const initials = [nameParts[0], nameParts.length > 1 && nameParts.at(-1)]
    .filter(Boolean).map((part) => part[0]).join("").toUpperCase();
  const socialLinks = [
    { label: "Email", icon: Mail, href: socials.email && `mailto:${socials.email}` },
    { label: "LinkedIn", icon: LinkedinLogo, href: socials.linkedin },
    { label: "GitHub", icon: GithubLogo, href: socials.github },
    { label: "X", icon: XLogo, href: socials.twitter },
  ].filter((link) => link.href);

  const links = [
    showExperience && { id: "experience", title: L.experienceSectionTitle },
    showProjects && { id: "projects", title: L.projectsSectionTitle },
    sections.showTechStack && { id: "tech-stack", title: L.techStackSectionTitle },
    openSourceContributions.length > 0 && { id: "open-source", title: "Open Source" },
    sections.showGithubStats && { id: "github", title: L.githubStatsSectionTitle },
    showConnect && { id: "contact", title: L.connectSectionTitle },
  ].filter(Boolean);

  return (
    <div className="portfolio-shell" id="top">
      <Navigation links={links} name={name} activeSection={activeSection} />
      <main id="main-content">
        <div className="hero">
          <div className="hero-content">
            {status && (
              <div className="availability">
                <span className="status">{status}</span>
              </div>
            )}
            <h1>{name}</h1>
            {specialization && <p className="specialization">{specialization}</p>}
            {bio && <p className="bio"><HighlightedBio text={bio} keywords={bioHighlightKeywords} /></p>}
            {location && (
              <p className="hero-location">
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                <span>{location}</span>
              </p>
            )}
            <div className="hero-actions">
              {canOpenResume ? (
                <a className="resume" href={resumeUrl} target="_blank" rel="noopener noreferrer" title={L.resumeCardTitle}>
                  <FileDown size={18} aria-hidden="true" />
                  {L.resumeCardSubtitle}
                </a>
              ) : (
                <span className="text-sm text-sub">{L.resumeCardTitle} · {L.resumeNotAvailable}</span>
              )}
              {socialLinks.length > 0 && (
                <div className="social-links">
                  {socialLinks.map(({ label, icon: Icon, href }) => (
                    <a key={label} href={href} title={label} aria-label={label}
                      target={href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer">
                      <Icon className="size-[19px]" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
          <Portrait key={profilePhotoUrl} name={name} src={profilePhotoUrl ? `${profilePhotoUrl}&size=portrait` : ""} initials={initials} showTools={sections.showTechStack} />
        </div>

        {showExperience && (
          <Section id="experience" title={L.experienceSectionTitle} icon={BriefcaseBusiness}>
            <ExperienceTimeline entries={experience} />
          </Section>
        )}

        {showProjects && (
          <Section id="projects" title={L.projectsSectionTitle} icon={Code2}>
            <div className="grid gap-5 md:grid-cols-2">
              {visibleProjects.map((project, index) => (
                <ProjectCard key={index} project={project} buttonLabel={L.viewProjectBtn} />
              ))}
            </div>
          </Section>
        )}

        {sections.showTechStack && (
          <Section id="tech-stack" title={L.techStackSectionTitle} icon={Layers}>
            <div className="tech-groups">
              {TECH_STACK.map(({ title, items }) => (
                <div key={title} className="tech-group">
                  <h3 className="tech-group-heading">
                    <span>{title}</span>
                    <span className="tech-count" aria-hidden="true">{items.length}</span>
                    <span className="sr-only"> ({items.length} technologies)</span>
                  </h3>
                  <ul className="flex flex-wrap gap-2" role="list">
                    {items.map((item) => (
                      <li key={item.name} className="tech-item">
                        <TechMark {...item} />
                        <span>{item.name}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Section>
        )}

        {openSourceContributions.length > 0 && (
          <Section id="open-source" title="Open Source Contributions" icon={GitBranch}>
            <ul className="grid gap-3" role="list">
              {openSourceContributions.map((item, index) => (
                <ContributionCard key={index} item={item} />
              ))}
            </ul>
          </Section>
        )}

        {sections.showGithubStats && (
          <Section
            id="github"
            title={L.githubStatsSectionTitle}
            icon={GithubLogo}
            action={socials.github && (
              <a href={socials.github} target="_blank" rel="noopener noreferrer" className="portfolio-action">
                <span>{L.viewProfileBtn}</span>
                <ArrowUpRight aria-hidden="true" />
              </a>
            )}
          >
            {githubStatsSubtitle && <p className="mb-4 text-sm text-sub">{githubStatsSubtitle}</p>}
            <GitHubStatsCards key={statsUsername} username={statsUsername} />
          </Section>
        )}

        {showConnect && (
          <Section id="contact" title={L.connectSectionTitle} icon={Mail}>
            <div className="contact-links">
              {socialLinks.map(({ label, icon, href }) => (
                <ConnectCard
                  key={label}
                  label={label}
                  icon={icon}
                  href={href}
                  email={label === "Email" ? socials.email : ""}
                />
              ))}
            </div>
          </Section>
        )}
      </main>

      <footer>
        <p>{tagline}</p>
        <a href="#top" aria-label="Back to top" title="Back to top"><ArrowUp size={18} /></a>
      </footer>
    </div>
  );
}

export default App;
