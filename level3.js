import { buildMapRoom } from './projector-engine.js?v=102';

export const INSTRUCTIONS = 'Vergleiche den Wald mit den Gemeindegrenzen. Blende mit Taste 6 die Gebäude ein.';
export const PLACEHOLDER = true;

export function buildLevel(engine) {
  buildMapRoom(engine, {
    title: 'Kartenvergleich', task: INSTRUCTIONS, layers: [9, 5, 8],
    testDoor: PLACEHOLDER, code: 'ZUERICHSEE',
    layout: './assets/maps/layout.csv?v=102',
    sources: ['./assets/reliefs/waedi-v102.json','./assets/reliefs/relief-heightmap.json']
  });
}
