import {buildMapRoom} from './projector-engine.js?v=113';
export const INSTRUCTIONS='Probiere alle zehn Schalter am Tisch aus. Wähle drei verschiedene Namen von den Wandtischen. Setze die Tafeln auf das Relief und versetze sie bei Bedarf per Klick. Links findest du Gewässer und Wälder, rechts Orte und Verkehr, hinten Gemeinden. Nach drei Volltreffern folgt die Türfrage.';
export const PLACEHOLDER=false;
export function buildLevel(engine){
  buildMapRoom(engine,{
    title:'Orientierung',task:INSTRUCTIONS,isQuiz:true,theme:0,code:'ZUERICHSEE',
    allowed:[0,1,2,3,4,5,6,7,8,9],layers:[0],tolerance:150,
    layout:'./assets/maps/nord.csv?v=113',sources:['./assets/reliefs/nord.json']
  });
}
