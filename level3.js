import { buildMapRoom } from './projector-engine.js';

export const INSTRUCTIONS = 'Vergleiche Gemeindegrenzen, Wald und Siedlungen. Kombiniere die Kartenebenen.';
export const PLACEHOLDER = true;

export function buildLevel(engine) {
  buildMapRoom(engine, {
    example: true,
    title: 'Kartenvergleich', task: INSTRUCTIONS, layers: [1, 3, 5, 7, 8],
    testDoor: PLACEHOLDER, code: 'DELTA',
    layout: './assets/maps/layout.csv',
    sources: ['./assets/reliefs/relief-heightmap.json']
  });
}
