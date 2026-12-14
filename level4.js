import {buildMapRoom} from './projector-engine.js?v=116';
export const INSTRUCTIONS='Ordne die elf Tafeln den Strassen und Bahnlinien zu. Links findest du die Tafeln, rechts drei freiwillige Joker für neue, richtig geschriebene Namen. Ab 60 % öffnet sich die Tür.';
export const PLACEHOLDER=false;
export function buildLevel(engine){
  buildMapRoom(engine,{
    title:'Verkehr',task:INSTRUCTIONS,isQuiz:true,theme:4,
    allowed:[0, 1, 3, 4, 6, 7, 8, 9],layers:[0, 3, 4, 7, 9],tolerance:150,
    layout:'./assets/maps/layout.csv?v=116',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
