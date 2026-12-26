import { positions, type Position } from "@/features/statistics/presentation";

export type RosterPlayer = {
  slug: string;
  name: string;
  jersey_number: number | null;
  position: Position | null;
  is_active: boolean;
  is_guest: boolean;
  avatar: string | null;
  appearances?: number;
  goals?: number;
  assists?: number;
};

export type RosterGroup = {
  key: string;
  label: string;
  players: RosterPlayer[];
};

export const guestRosterLimit = 5;

export function rosterGroups(players: RosterPlayer[], showAllGuests = false): RosterGroup[] {
  const members = players.filter((player) => !player.is_guest);
  const positionGroups = Object.entries(positions)
    .map(([position, label]) => ({
      key: position,
      label,
      players: members.filter((player) => player.position === position),
    }))
    .filter(({ players: entries }) => entries.length > 0);
  const unassigned = members.filter((player) => player.position === null);
  const guestPlayers = players.filter((player) => player.is_guest)
    .sort((a, b) => (b.appearances ?? 0) - (a.appearances ?? 0) || a.name.localeCompare(b.name, "vi"));

  return [
    ...positionGroups,
    ...(unassigned.length ? [{ key: "unassigned", label: "Chưa xếp vị trí", players: unassigned }] : []),
    ...(guestPlayers.length ? [{ key: "guests", label: "Khách mời", players: showAllGuests ? guestPlayers : guestPlayers.slice(0, guestRosterLimit) }] : []),
  ];
}
