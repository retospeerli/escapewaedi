import { buildMapRoom } from './projector-engine.js';

export const INSTRUCTIONS = 'Finde die Brücke und vergleiche die Lage der beiden Dörfer.';
export const PLACEHOLDER = true;

export function buildLevel(engine) {
  buildMapRoom(engine, {
    example: true,
    title: 'Verkehr', task: INSTRUCTIONS, layers: [2, 3, 4, 6],
    testDoor: PLACEHOLDER, code: 'DELTA',
    layout: './assets/maps/layout.csv',
    sources: ['./assets/reliefs/relief-heightmap.json']
  });
}
