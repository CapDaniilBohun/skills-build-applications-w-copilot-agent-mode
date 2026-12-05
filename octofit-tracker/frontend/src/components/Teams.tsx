import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; mascot?: string; members?: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch((cause: Error) => setError(cause.message))
      .finally(() => setLoading(false));
  }, []);

  return <CapabilityCard title="Teams" description="Manage teams and members.">
    {loading && <p role="status">Loading teams...</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !error && teams.length === 0 && <p>No teams found.</p>}
    {!loading && !error && teams.map((team, index) => <p key={index}>{team.name}</p>)}
  </CapabilityCard>;
}
