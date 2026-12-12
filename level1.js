import { buildMapRoom } from './projector-engine.js?v=103';

export const INSTRUCTIONS = 'Markiere eine beliebige Stelle auf dem gesuchten Gewässer. Der gesamte Verlauf im Ausschnitt zählt. Klicke aufs Relief. Gehe mit WASD und setze per Klick eine Nadel. Enter prüft, R bringt dich zurück. Du brauchst 240 von 400 Punkten.';
export const PLACEHOLDER = false;
export function buildLevel(engine) {
  buildMapRoom(engine, {
    title:'Gewässer', task:INSTRUCTIONS, isQuiz:true,
    layers:[9], answerLayers:[9, 3],
    minimum:240, tolerance:500,
    targets:[{"name": "Sihl"}, {"name": "Meilibach"}, {"name": "Reidbach"}, {"name": "Aabach"}],
    layout:'./assets/maps/layout.csv?v=103',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
