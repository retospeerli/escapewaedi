import {buildMapRoom} from './projector-engine.js?v=116';
export const INSTRUCTIONS='Setze die 15 Tafeln zu den passenden Ortschaften und Fluren. Links findest du die Tafeln, rechts drei freiwillige Joker für neue, richtig geschriebene Namen. Ab 60 % öffnet sich die Tür.';
export const PLACEHOLDER=false;
export function buildLevel(engine){
  buildMapRoom(engine,{
    title:'Orte und Fluren',task:INSTRUCTIONS,isQuiz:true,theme:3,
    allowed:[0, 1, 3, 4, 5, 8, 9],layers:[0, 3, 4, 8, 9],tolerance:150,
    layout:'./assets/maps/layout.csv?v=116',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
