import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Entry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ leaderboard: Entry[] }>('/api/leaderboard')
      .then((data) => setEntries(data.leaderboard))
      .catch((cause: Error) => setError(cause.message))
      .finally(() => setLoading(false));
  }, []);

  return <CapabilityCard title="Leaderboard" description="Compare team point totals.">
    {loading && <p role="status">Loading leaderboard...</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !error && entries.length === 0 && <p>No leaderboard rankings available.</p>}
    {!loading && !error && entries.map((entry) => (
      <p key={entry.rank}>{entry.rank}. {entry.teamName}: {entry.totalPoints}</p>
    ))}
  </CapabilityCard>;
}
