import { buildMapRoom } from './projector-engine.js?v=103';

export const INSTRUCTIONS = 'Suche die Ortszentren von Wädenswil, Schönenberg und Hütten. Gewertet wird der amtliche Ortspunkt. Klicke aufs Relief. Gehe mit WASD und setze per Klick eine Nadel. Enter prüft, R bringt dich zurück. Du brauchst 180 von 300 Punkten.';
export const PLACEHOLDER = false;
export function buildLevel(engine) {
  buildMapRoom(engine, {
    title:'Ortschaften', task:INSTRUCTIONS, isQuiz:true,
    layers:[9], answerLayers:[9, 6, 7],
    minimum:180, tolerance:500,
    targets:[{"name": "Wädenswil"}, {"name": "Schönenberg ZH"}, {"name": "Hütten"}],
    layout:'./assets/maps/layout.csv?v=103',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
