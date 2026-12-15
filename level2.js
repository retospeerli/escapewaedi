import {buildMapRoom} from './projector-engine.js?v=118';
export const INSTRUCTIONS='Wähle mindestens sieben Waldtafeln und setze sie in die passenden Waldstücke. Links findest du die Tafeln, rechts drei freiwillige Joker für neue, richtig geschriebene Namen. Ab 60 % öffnet sich die Tür.';
export const PLACEHOLDER=false;
export function buildLevel(engine){
  buildMapRoom(engine,{
    title:'Wälder',task:INSTRUCTIONS,isQuiz:true,theme:2,
    allowed:[0, 1, 3, 5, 9],layers:[0, 3, 9],tolerance:150,
    layout:'./assets/maps/layout.csv?v=118',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
