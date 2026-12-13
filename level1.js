import {buildMapRoom} from './projector-engine.js?v=113';
export const INSTRUCTIONS='Setze alle 13 Schilder. Bei Bächen gilt der ganze Lauf, bei Seen die Wasserfläche. Mit M öffnest du die Karte. Enter wechselt zum nächsten Schild. Erst am Schluss wird alles geprüft. Du brauchst 60 %.';
export const PLACEHOLDER=false;
export function buildLevel(engine){
  buildMapRoom(engine,{
    title:'Gewässer',task:INSTRUCTIONS,isQuiz:true,theme:1,
    allowed:[0, 3, 1, 7, 9],layers:[0, 3, 7, 9],tolerance:500,
    layout:'./assets/maps/layout.csv?v=113',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
