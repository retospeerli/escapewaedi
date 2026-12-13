import {buildMapRoom} from './projector-engine.js?v=113';
export const INSTRUCTIONS='Nimm die acht grünen Schilder einzeln vom linken Wandtisch. Klicke auf einen Wald und gib seinen Namen ein. Sind alle acht beschriftet, öffnet Enter die Tür.';
export const PLACEHOLDER=false;
export function buildLevel(engine){
  buildMapRoom(engine,{
    title:'Wälder',task:INSTRUCTIONS,isQuiz:true,theme:2,
    allowed:[0, 1, 3, 5, 9],layers:[0, 3, 9],tolerance:500,
    layout:'./assets/maps/layout.csv?v=113',
    sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json']
  });
}
