import { buildMapRoom } from './projector-engine.js?v=102';

export const INSTRUCTIONS = 'Vergleiche Zürichsee und Hüttnersee. Mit M öffnest du die grosse Karte.';
export const PLACEHOLDER = true;

export function buildLevel(engine) {
  buildMapRoom(engine, {
    title: 'Gewässer', task: INSTRUCTIONS, layers: [9, 3],
    testDoor: PLACEHOLDER, code: 'ZUERICHSEE',
    layout: './assets/maps/layout.csv?v=102',
    sources: ['./assets/reliefs/waedi-v102.json','./assets/reliefs/relief-heightmap.json']
  });
}
