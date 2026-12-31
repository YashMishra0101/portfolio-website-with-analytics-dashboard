import { useEffect, useState } from "react";
import { auth } from "../firebase";
import { fetchVisitNetworks, getLookupIp, NETWORK_BATCH_SIZE } from "../utils/visitNetworks";

const sessions = new WeakMap();
const empty = new Map();
const COOLDOWN_MS = 60_000;

export default function useVisitNetworks(visits) {
  const user = auth?.currentUser;
  const [snapshot, setSnapshot] = useState(() => ({
    user,
    networks: new Map(sessions.get(user)?.networks),
  }));

  useEffect(() => {
    if (!user || !visits.length) return;
    let session = sessions.get(user);
    if (!session) {
      session = { networks: new Map(), retryAfter: 0 };
      sessions.set(user, session);
    }
    if (Date.now() < session.retryAfter) return;

    const controller = new AbortController();
    const { signal } = controller;
    const candidates = new Set();
    for (const visit of visits) {
      if (visit.traffic === "bot" || visit.traffic === "localhost") continue;
      const ip = getLookupIp(visit.ip);
      if (ip && !session.networks.has(ip)) candidates.add(ip);
    }
    const ips = [...candidates];

    async function run() {
      for (let index = 0; index < ips.length; index += NETWORK_BATCH_SIZE) {
        const batch = ips.slice(index, index + NETWORK_BATCH_SIZE);
        try {
          const { types, deferred } = await fetchVisitNetworks(batch, signal);
          if (signal.aborted) return;
          const networks = new Map(session.networks);
          batch.forEach((ip, position) => {
            const type = types[position];
            networks.set(ip, type);
            if (!deferred || type !== "unknown") session.networks.set(ip, type);
          });
          setSnapshot({ user, networks });
          if (deferred) {
            session.retryAfter = Date.now() + COOLDOWN_MS;
            return;
          }
        } catch {
          if (signal.aborted || auth?.currentUser !== user) return;
          session.retryAfter = Date.now() + COOLDOWN_MS;
          const networks = new Map(session.networks);
          batch.forEach((ip) => networks.set(ip, "unknown"));
          setSnapshot({ user, networks });
          return;
        }
      }
    }

    // Let the visitor list or charts paint before starting the first lookup.
    const timer = setTimeout(run, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [user, visits]);

  return snapshot.user === user ? snapshot.networks : empty;
}
