import {buildMapRoom} from './projector-engine.js?v=113';
export const INSTRUCTIONS='Setze die 13 Gewässertafeln. Bei Bächen zählt der gesamte Lauf, bei Seen die ganze Wasserfläche. Links findest du die Tafeln, rechts drei freiwillige Joker für neue, richtig geschriebene Namen. Ab 60 % öffnet sich die Tür.';
export const PLACEHOLDER=false;
export function buildLevel(engine){
  buildMapRoom(engine,{
    title:'Gewässer',task:INSTRUCTIONS,isQuiz:true,theme:1,
    allowed:[0, 3, 1, 7, 9],layers:[0, 3, 7, 9],tolerance:150,
    layout:'./assets/maps/layout.csv?v=113',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
