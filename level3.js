import {buildMapRoom} from './projector-engine.js?v=113';
export const INSTRUCTIONS='Setze alle 15 Orts- und Flurnamen. Die Zielgebiete bleiben unsichtbar. Hole die Schilder einzeln am linken Wandtisch. M öffnet die Karte. Erst am Schluss wird alles geprüft. Du brauchst 60 %.';
export const PLACEHOLDER=false;
export function buildLevel(engine){
  buildMapRoom(engine,{
    title:'Orte und Fluren',task:INSTRUCTIONS,isQuiz:true,theme:3,
    allowed:[0, 1, 3, 4, 5, 8, 9],layers:[0, 3, 4, 8, 9],tolerance:500,
    layout:'./assets/maps/layout.csv?v=113',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
