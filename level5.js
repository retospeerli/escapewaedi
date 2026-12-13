import {buildMapRoom} from './projector-engine.js?v=113';
export const INSTRUCTIONS='Setze die Namen der sechs Landnachbarn und der vier Orte am Nordufer. Ordne danach die Wappen den vorgesteckten Schildern zu. Links stehen die Pflichtschilder, rechts drei freiwillige Joker. Beschrifte Joker mit einem neuen Namen. Schreibweise zählt. Du brauchst 60 %.';
export const PLACEHOLDER=false;
export function buildLevel(engine){
  buildMapRoom(engine,{
    title:'Nachbargemeinden',task:INSTRUCTIONS,isQuiz:true,theme:5,
    allowed:[0, 3, 5],layers:[0, 3, 5],tolerance:150,
    layout:'./assets/maps/nord.csv?v=113',
    sources:['./assets/reliefs/nord.json']
  });
}
