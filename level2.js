import {buildMapRoom} from './projector-engine.js?v=113';
export const INSTRUCTIONS='Erkunde die Wälder mit Taste 9. Die Aufgaben folgen später. Enter öffnet die Tür.';
export const PLACEHOLDER=true;
export function buildLevel(engine){
  buildMapRoom(engine,{
    title:'Wälder',task:INSTRUCTIONS,isQuiz:true,theme:2,
    allowed:[0, 1, 3, 5, 9],layers:[0, 3, 9],tolerance:500,
    layout:'./assets/maps/layout.csv?v=113',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
