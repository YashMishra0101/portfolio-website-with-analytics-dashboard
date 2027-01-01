import { auth } from "../firebase";

export async function requestPortfolioMedia({ ids, signal, previewId, cursor } = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in to manage images");
  const token = await user.getIdToken();
  if (auth.currentUser !== user) throw new Error("Dashboard session changed");
  const query = new URLSearchParams();
  if (previewId) query.set("id", previewId);
  if (cursor) query.set("cursor", cursor);
  const url = `/api/portfolio-images${query.size ? `?${query}` : ""}`;
  const headers = { Authorization: `Bearer ${token}` };
  if (ids) headers["Content-Type"] = "application/json";
  const response = await fetch(url, {
    headers, signal, cache: "no-store", redirect: "error",
    method: ids ? "POST" : "GET",
    body: ids ? JSON.stringify({ ids }) : undefined,
  });
  if (auth.currentUser !== user) throw new Error("Dashboard session changed");
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.error || "Image request failed. Please retry.");
  }
  return previewId ? response.blob() : response.json();
}
