import { buildMapRoom } from './projector-engine.js';

export const INSTRUCTIONS = 'Blende mit Taste 3 die Gewässer ein. Lies das Wort am Fluss und klicke auf das Relief.';
export const PLACEHOLDER = false;

export function buildLevel(engine) {
  buildMapRoom(engine, {
    example: true,
    title: 'Orientierung', task: INSTRUCTIONS, layers: [2],
    testDoor: PLACEHOLDER, code: 'DELTA',
    layout: './assets/maps/layout.csv',
    sources: ['./assets/reliefs/relief-heightmap.json']
  });
}
