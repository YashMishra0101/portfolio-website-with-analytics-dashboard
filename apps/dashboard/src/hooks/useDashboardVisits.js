import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../firebase";
import { tsToDate } from "../utils/timestamp";
import { filterVisitsByRange } from "../utils/visitTimeRanges";
import { classifyVisit, getVisitTrafficReason } from "../utils/visitTraffic";
import { getDashboardTraffic } from "../utils/visitNetworks";
import useVisitNetworks from "./useVisitNetworks";

export default function useDashboardVisits(timeRange) {
  const [visits, setVisits] = useState([]);
  const [hasSnapshot, setHasSnapshot] = useState(false);
  const [error, setError] = useState(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const visitsQuery = query(collection(db, "visits"), orderBy("timestamp", "desc"));
    return onSnapshot(visitsQuery, (snapshot) => {
      const entries = snapshot.docs.map((doc) => {
        const visit = doc.data();
        const timestamp = tsToDate(visit.timestamp, null);
        return {
          ...visit,
          id: doc.id,
          createdAt: Number.isFinite(timestamp?.getTime()) ? timestamp : null,
          traffic: classifyVisit(visit),
          trafficReason: getVisitTrafficReason(visit),
        };
      });
      entries.sort((a, b) => (b.createdAt?.getTime() ?? -Infinity) - (a.createdAt?.getTime() ?? -Infinity));
      setVisits(entries);
      setNow(new Date());
      setHasSnapshot(true);
      setError(null);
    }, (error) => {
      console.error("Error fetching visits:", error);
      setError(error);
    });
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const rangeTime = timeRange === "Total" ? undefined : now;
  const rangedVisits = useMemo(
    () => filterVisitsByRange(visits, timeRange, rangeTime),
    [visits, timeRange, rangeTime],
  );
  const networks = useVisitNetworks(rangedVisits);
  const visitsInRange = useMemo(() => rangedVisits.map((visit) => {
    const traffic = getDashboardTraffic(visit, networks);
    return traffic === visit.traffic ? visit : { ...visit, traffic };
  }), [rangedVisits, networks]);

  return { visitsInRange, hasSnapshot, error };
}
