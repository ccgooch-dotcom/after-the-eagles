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

export type CrossingId = 'marne' | 'march';

/** Where the crossings stand: on the map, and on which legs (faced on leaving the first stop). */
export const CROSSINGS: { id: CrossingId; x: number; y: number; from: StopId }[] = [
  { id: 'marne', x: 172, y: 88, from: 'reims' },
  { id: 'march', x: 150, y: 368, from: 'auxerre' },
];

/** The crossing faced on setting out from this stop, whichever road he takes (both roads out of Reims pass the Marne picket). */
export function crossingOn(from: StopId): CrossingId | undefined {
  return CROSSINGS.find((c) => c.from === from)?.id;
}

/** The next crossing on the road ahead of a stop (what "asking about the road" is about). */
export function nextCrossing(stop: StopId): CrossingId | undefined {
  const order: StopId[] = ['soissons', 'reims', 'chalons', 'villa', 'troyes', 'auxerre', 'autun'];
  if (stop === 'autun') return undefined;
  if (order.indexOf(stop) <= order.indexOf('reims')) return 'marne';
  return 'march';
}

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
