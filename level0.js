import { buildMapRoom } from './projector-engine.js?v=102';

export const INSTRUCTIONS = 'Drücke 3 für Gewässer. Wie heisst der grösste See? Mit M vergrösserst du die Karte. Klicke danach aufs Relief.';
export const PLACEHOLDER = false;

export function buildLevel(engine) {
  buildMapRoom(engine, {
    title: 'Orientierung', task: INSTRUCTIONS, layers: [1],
    testDoor: PLACEHOLDER, code: 'ZUERICHSEE',
    layout: './assets/maps/layout.csv?v=102',
    sources: ['./assets/reliefs/waedi-v102.json','./assets/reliefs/relief-heightmap.json']
  });
}
