import { buildMapRoom } from './projector-engine.js?v=109';

export const INSTRUCTIONS = 'Markiere eine beliebige Stelle auf dem gesuchten Gewässer. Der gesamte Verlauf im Ausschnitt zählt. Klicke aufs Relief oder auf die Karte (M), um das Namensschild zu setzen. Mit T betrittst du das Gelände. Enter prüft, R bringt dich zurück. Du brauchst 240 von 400 Punkten.';
export const PLACEHOLDER = false;
export function buildLevel(engine) {
  buildMapRoom(engine, {
    title:'Gewässer', task:INSTRUCTIONS, isQuiz:true,
    theme:1, clues:["Folge dem gewundenen Fluss im Süden. Er durchquert die Karte von rechts nach links.", "Suche am Zürichsee den kurzen Bach zwischen dem Aabach im Westen und Wädenswil im Osten.", "Der Bach verläuft südöstlich der Stadt Wädenswil in Richtung Zürichsee.", "Suche den langen Bach im Westen. Er mündet am oberen linken Kartenrand in den Zürichsee."],
    allowed:[0,3,1,7,9], layers:[0,3,7,9], answerLayers:[0,3,7],
    minimum:240, tolerance:500,
    targets:[{"name": "Sihl"}, {"name": "Meilibach"}, {"name": "Reidbach"}, {"name": "Aabach"}],
    layout:'./assets/maps/layout.csv?v=109',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
