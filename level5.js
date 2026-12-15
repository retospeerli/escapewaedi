import {buildMapRoom} from './projector-engine.js?v=118';
export const INSTRUCTIONS='Setze die zehn Gemeindenamen. Ab 60 % startest du mit dem Buzzer die Wappenrunde. Ordne dort mindestens sechs von zehn Wappen richtig zu. Links findest du die Tafeln, rechts drei freiwillige Joker für neue, richtig geschriebene Namen.';
export const PLACEHOLDER=false;
export function buildLevel(engine){
  buildMapRoom(engine,{
    title:'Nachbargemeinden',task:INSTRUCTIONS,isQuiz:true,theme:5,
    allowed:[0, 3, 5],layers:[0, 3, 5],tolerance:150,
    layout:'./assets/maps/nord.csv?v=118',
    sources:['./assets/reliefs/nord.json']
  });
}
