import { buildMapRoom } from './projector-engine.js?v=103';

export const INSTRUCTIONS = 'Finde den Hirzelpass, die Hüttner Brugg und eine der Fahrbahnen der A3. Klicke aufs Relief. Gehe mit WASD und setze per Klick eine Nadel. Enter prüft, R bringt dich zurück. Du brauchst 180 von 300 Punkten.';
export const PLACEHOLDER = false;
export function buildLevel(engine) {
  buildMapRoom(engine, {
    title:'Verkehr', task:INSTRUCTIONS, isQuiz:true,
    layers:[9], answerLayers:[9, 4, 7],
    minimum:180, tolerance:500,
    targets:[{"name": "Hirzel", "label": "Hirzelpass"}, {"name": "Hüttner Brugg"}, {"name": "Autobahn A3", "axis": "A3"}],
    layout:'./assets/maps/layout.csv?v=103',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
