import { useEffect, useState } from "react";
import { api } from "./api";

type Data = { title: string; text: string; highlights: string[] };

export default function Summary() {
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    const load = () => api("/matches/demo/summary").then((d) => setData(d.summary)).catch(() => {});
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, []);

  if (!data) return null;
  return (
    <div className="panel">
      <h2>Last innings</h2>
      <strong>{data.title}</strong>
      <p>{data.text}</p>
      <ul>{data.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
    </div>
  );
}