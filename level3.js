import { buildMapRoom } from './projector-engine.js?v=107';

export const INSTRUCTIONS = 'Finde den Hirzelpass, die Hüttner Brugg und eine der Fahrbahnen der A3. Klicke aufs Relief oder auf die Karte (M), um das Namensschild zu setzen. Mit T betrittst du das Gelände. Enter prüft, R bringt dich zurück. Du brauchst 180 von 300 Punkten.';
export const PLACEHOLDER = false;
export function buildLevel(engine) {
  buildMapRoom(engine, {
    title:'Verkehr', task:INSTRUCTIONS, isQuiz:true,
    theme:3, clues:["Suche den Pass im Westen auf der Strasse zwischen dem Zürichsee und dem Sihltal.", "Suche die Sihlquerung unmittelbar südlich von Hütten.", "Die Autobahn zieht sich als doppelte Linie ungefähr parallel zum Zürichsee durch das Gelände."],
    allowed:[0,3,1,4,6,7,8,9], layers:[0,3,4,7,9], answerLayers:[0,3,4,7],
    minimum:180, tolerance:500,
    targets:[{"name": "Hirzel", "label": "Hirzelpass"}, {"name": "Hüttner Brugg"}, {"name": "Autobahn A3", "axis": "A3"}],
    layout:'./assets/maps/layout.csv?v=107',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
