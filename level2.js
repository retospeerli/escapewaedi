import { buildMapRoom } from './projector-engine.js?v=102';

export const INSTRUCTIONS = 'Folge der Autobahn A3. Vergleiche mit Taste 1 das Luftbild mit der Landeskarte.';
export const PLACEHOLDER = true;

export function buildLevel(engine) {
  buildMapRoom(engine, {
    title: 'Verkehr', task: INSTRUCTIONS, layers: [2],
    testDoor: PLACEHOLDER, code: 'ZUERICHSEE',
    layout: './assets/maps/layout.csv?v=102',
    sources: ['./assets/reliefs/waedi-v102.json','./assets/reliefs/relief-heightmap.json']
  });
}
