const PHP_RUNTIME_PR = "https://github.com/vercel-community/php/pull/595";
const PHP_RUNTIME_DETAILS = {
  projectName: "PHP Runtime",
  description: "Fixed a Vercel PHP runtime build failure by updating the import and call from getNodeVersion to getRuntimeNodeVersion in @vercel/build-utils.",
  type: "Bug Fix",
  status: "Merged",
  mergedOn: "2026-01-15",
};

export const CONTRIBUTION_STATUSES = ["Open", "Merged", "Closed"];

function githubPullRequest(link) {
  try {
    const url = new URL(link);
    if (url.origin !== "https://github.com" || url.username || url.password) return null;
    return /^\/([\w.-]+)\/([\w.-]+)\/pull\/([1-9]\d*)\/?$/i.exec(url.pathname);
  } catch {
    return null;
  }
}

export function contributionPullNumber(link) {
  return githubPullRequest(link)?.[3] ?? "";
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value ? value : "";
}

export function normalizeContribution(item) {
  const link = typeof item?.link === "string" ? item.link.trim() : "";
  const match = githubPullRequest(link);
  const pullUrl = match ? `https://github.com/${match[1].toLowerCase()}/${match[2].toLowerCase()}/pull/${match[3]}` : "";
  const defaults = pullUrl === PHP_RUNTIME_PR ? PHP_RUNTIME_DETAILS : {};
  const text = (field) => typeof item?.[field] === "string" ? item[field].trim() : defaults[field] ?? "";
  const status = text("status");

  return {
    companyName: text("companyName"),
    link,
    projectName: text("projectName"),
    description: text("description"),
    type: text("type"),
    status: CONTRIBUTION_STATUSES.includes(status) ? status : "",
    mergedOn: validDate(text("mergedOn")),
  };
}
