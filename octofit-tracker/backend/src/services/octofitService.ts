import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  const input = _input as { userId?: unknown; teamId?: unknown; type?: unknown; minutes?: unknown };
  if (!input || typeof input !== 'object') throw httpError(400, 'Invalid activity');
  if (typeof input.userId !== 'string' || typeof input.teamId !== 'string') throw httpError(400, 'Valid userId and teamId are required');
  if (!mongoose.isValidObjectId(input.userId) || !mongoose.isValidObjectId(input.teamId)) throw httpError(400, 'Valid userId and teamId are required');
  if (typeof input.type !== 'string' || !input.type.trim()) throw httpError(400, 'Activity type is required');
  if (typeof input.minutes !== 'number' || !Number.isFinite(input.minutes) || input.minutes <= 0) throw httpError(400, 'Minutes must be a positive number');

  const [user, team] = await Promise.all([
    User.findById(input.userId),
    Team.findById(input.teamId),
  ]);
  if (!user || !team) throw httpError(404, 'User or team not found');

  return Activity.create({
    user: user._id,
    team: team._id,
    type: input.type.trim(),
    minutes: input.minutes,
    points: input.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  const input = _input as { name?: unknown; mascot?: unknown; members?: unknown };
  if (!input || typeof input !== 'object') throw httpError(400, 'Invalid team');
  if (typeof input.name !== 'string' || !input.name.trim()) throw httpError(400, 'Team name is required');
  if (typeof input.mascot !== 'string' || !input.mascot.trim()) throw httpError(400, 'Team mascot is required');

  const members = Array.isArray(input.members) ? input.members : [];
  if (members.some((member) => typeof member !== 'string' || !mongoose.isValidObjectId(member))) {
    throw httpError(400, 'Team members must be valid user IDs');
  }
  if (members.length > 0) {
    const count = await User.countDocuments({ _id: { $in: members } });
    if (count !== new Set(members).size) throw httpError(404, 'One or more team members were not found');
  }
  return Team.create({ name: input.name.trim(), mascot: input.mascot.trim(), members });
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const totals = new Map<string, number>();
  const activities = await Activity.find().lean();
  for (const activity of activities) {
    const teamId = activity.team.toString();
    totals.set(teamId, (totals.get(teamId) ?? 0) + activity.points);
  }
  return teams
    .map((team) => ({ teamName: team.name, totalPoints: totals.get(team._id.toString()) ?? 0, rank: 0 }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(_userEmail: string) {
  const user = await User.findOne({ email: _userEmail });
  if (!user) throw httpError(404, 'User not found');

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const activityFocus = recentActivity?.type === 'strength' ? 'strength'
    : recentActivity?.type === 'run' || recentActivity?.type === 'cycle' ? 'endurance'
    : undefined;
  const focus = activityFocus ?? user.fitnessGoal;
  const workouts = await Workout.find(focus ? { focus } : {}).lean();
  return workouts.slice(0, 1).map((workout) => ({
    ...workout,
    reason: recentActivity
      ? `Build on your recent ${recentActivity.type} activity and ${focus} goal`
      : `Matches your ${focus} fitness goal`,
  }));
}

export { User };
