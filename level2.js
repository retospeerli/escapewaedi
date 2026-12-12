import { buildMapRoom } from './projector-engine.js?v=107';

export const INSTRUCTIONS = 'Finde die Siedlungen Wädenswil, Schönenberg und Hütten. Überall innerhalb der richtigen Ortsfläche erhältst du 100 Punkte. Klicke aufs Relief oder auf die Karte (M), um das Namensschild zu setzen. Mit T betrittst du das Gelände. Enter prüft, R bringt dich zurück. Du brauchst 180 von 300 Punkten.';
export const PLACEHOLDER = false;
export function buildLevel(engine) {
  buildMapRoom(engine, {
    title:'Ortschaften', task:INSTRUCTIONS, isQuiz:true,
    theme:2, clues:["Die grösste zusammenhängende Siedlung liegt direkt am Zürichsee.", "Suche das Dorf im Hügelland südwestlich der Stadt und nördlich der Sihl.", "Das südlichste der drei Dörfer liegt zwischen Hüttnersee und Sihl."],
    allowed:[0,3,1,4,5,6,8,9], layers:[0,3,6,8,9], answerLayers:[0,3,6],
    minimum:180, tolerance:500,
    targets:[{"name": "Wädenswil"}, {"name": "Schönenberg ZH"}, {"name": "Hütten"}],
    layout:'./assets/maps/layout.csv?v=107',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
