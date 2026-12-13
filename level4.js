import {buildMapRoom} from './projector-engine.js?v=113';
export const INSTRUCTIONS='Setze alle 11 Schilder auf die gesuchten Strassen und Bahnlinien. Links stehen die Pflichtschilder, rechts drei freiwillige Joker. Beschrifte Joker mit einem neuen Namen. Schreibweise zählt. Du brauchst 60 %.';
export const PLACEHOLDER=false;
export function buildLevel(engine){
  buildMapRoom(engine,{
    title:'Verkehr',task:INSTRUCTIONS,isQuiz:true,theme:4,
    allowed:[0, 1, 3, 4, 6, 7, 8, 9],layers:[0, 3, 4, 7, 9],tolerance:150,
    layout:'./assets/maps/layout.csv?v=113',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
