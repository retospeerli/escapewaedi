import {buildMapRoom} from './projector-engine.js?v=113';
export const INSTRUCTIONS='Hole rechts drei Joker. Markiere drei verschiedene Wälder und schreibe ihre Namen genau wie auf der Karte. M öffnet die Karte. Enter prüft alle. Du brauchst 60 %.';
export const PLACEHOLDER=false;
export function buildLevel(engine){
  buildMapRoom(engine,{
    title:'Wälder',task:INSTRUCTIONS,isQuiz:true,theme:2,
    allowed:[0, 1, 3, 5, 9],layers:[0, 3, 9],tolerance:150,
    layout:'./assets/maps/layout.csv?v=113',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
