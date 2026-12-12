import { buildMapRoom } from './projector-engine.js';

export const INSTRUCTIONS = 'Verfolge den Fluss von der Quelle bis zum See.';
export const PLACEHOLDER = true;

export function buildLevel(engine) {
  buildMapRoom(engine, {
    example: true,
    title: 'Gewässer', task: INSTRUCTIONS, layers: [2, 3, 7],
    testDoor: PLACEHOLDER, code: 'DELTA',
    layout: './assets/maps/layout.csv',
    sources: ['./assets/reliefs/relief-heightmap.json']
  });
}
