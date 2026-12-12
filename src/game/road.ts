// The road from Soissons to Autun: its stops and legs, with the costs from the brief (section 4.2).

export type StopId = 'soissons' | 'reims' | 'chalons' | 'villa' | 'troyes' | 'auxerre' | 'autun';

export interface Stop {
  id: StopId;
  /** Short English name, used in the content files (for example "Reims to Châlons"). */
  name: string;
  /** Position on the map drawing (a 300 by 460 box, north at the top). */
  x: number;
  y: number;
}

export interface Leg {
  from: StopId;
  to: StopId;
  provisions: number;
  days: number;
  /** A few words for the road, shown with the leg. */
  road: string;
}

export const STOPS: Record<StopId, Stop> = {
  soissons: { id: 'soissons', name: 'Soissons', x: 52, y: 40 },
  reims: { id: 'reims', name: 'Reims', x: 172, y: 50 },
  chalons: { id: 'chalons', name: 'Châlons', x: 236, y: 140 },
  villa: { id: 'villa', name: 'the Villa', x: 112, y: 150 },
  troyes: { id: 'troyes', name: 'Troyes', x: 180, y: 232 },
  auxerre: { id: 'auxerre', name: 'Auxerre', x: 92, y: 310 },
  autun: { id: 'autun', name: 'Autun', x: 214, y: 420 },
};

export const STOP_ORDER: StopId[] = ['soissons', 'reims', 'chalons', 'villa', 'troyes', 'auxerre', 'autun'];

export const START: StopId = 'soissons';
export const END: StopId = 'autun';

export const LEGS: Leg[] = [
  { from: 'soissons', to: 'reims', provisions: 1, days: 2, road: 'the old road east' },
  { from: 'reims', to: 'chalons', provisions: 1, days: 2, road: 'the main road' },
  { from: 'reims', to: 'villa', provisions: 2, days: 2, road: 'the back way' },
  { from: 'chalons', to: 'troyes', provisions: 2, days: 3, road: 'the straight road over the plain' },
  { from: 'villa', to: 'troyes', provisions: 2, days: 3, road: 'down through the woods' },
  { from: 'troyes', to: 'auxerre', provisions: 2, days: 3, road: 'the forest road' },
  { from: 'auxerre', to: 'autun', provisions: 2, days: 4, road: 'up into the hills' },
];

/** Where the crossings will stand on the map (they come alive in Milestone 3). */
export const CROSSINGS = [
  { id: 'marne', name: 'The Marne picket', x: 172, y: 88 },
  { id: 'march', name: 'The Burgundian march', x: 150, y: 368 },
] as const;

export function legsFrom(stop: StopId): Leg[] {
  return LEGS.filter((l) => l.from === stop);
}

export function findLeg(from: StopId, to: StopId): Leg | undefined {
  return LEGS.find((l) => l.from === from && l.to === to);
}

export function legName(leg: Leg): string {
  const name = (id: StopId) => STOPS[id].name;
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return `${cap(name(leg.from))} to ${name(leg.to)}`;
}
