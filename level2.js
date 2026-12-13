import {buildMapRoom} from './projector-engine.js?v=113';
export const INSTRUCTIONS='Wähle aus 15 Waldtafeln links und drei Jokern rechts. Sammle 700 Punkte. Sieben Volltreffer reichen, Teilpunkte aus weiteren Wäldern zählen mit. Schild zum Versetzen anklicken. Enter prüft alle gesetzten Tafeln.';
export const PLACEHOLDER=false;
export function buildLevel(engine){
  buildMapRoom(engine,{
    title:'Wälder',task:INSTRUCTIONS,isQuiz:true,theme:2,
    allowed:[0, 1, 3, 5, 9],layers:[0, 3, 9],tolerance:150,
    layout:'./assets/maps/layout.csv?v=113',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
