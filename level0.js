import {buildMapRoom} from './projector-engine.js?v=118';
import {THREE as T} from './engine.js?v=118';
export const INSTRUCTIONS='Laufe mit WASD oder den Pfeiltasten und schau dich mit der Maus um. Springe per Rechtsklick aufs Relief, gehe ein paar Schritte und springe mit der Leertaste zurück. Teste die Kartentasten 1 bis 9. Versetze die falsch gesteckte Tafel Wädenswil und setze zwei weitere Tafeln deiner Wahl. Links stehen Gewässer und Wälder, rechts Orte und Verkehr, hinten Gemeinden.';

function questionButton(engine,ask){
  const group=new T.Group();
  group.name='Türfrage';group.position.set(1.89,1.65,-8.06);
  const rim=new T.Mesh(new T.CylinderGeometry(.31,.33,.17,48),new T.MeshStandardMaterial({color:0x243949}));
  rim.rotation.x=Math.PI/2;group.add(rim);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const c=canvas.getContext('2d');
  c.fillStyle='#ffe360';c.fillRect(0,0,256,256);
  c.font='bold 225px sans-serif';c.textAlign='center';c.fillStyle='#142632';c.fillText('?',128,208);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const face=new T.Mesh(new T.CircleGeometry(.277,64),new T.MeshBasicMaterial({map}));
  face.position.z=.092;group.add(face);
  const ring=new T.Mesh(new T.TorusGeometry(.313,.024,12,64),new T.MeshBasicMaterial({color:0xffbe16}));
  ring.position.z=.083;group.add(ring);
  group.visible=false;
  engine.register(group,{interactive:true,solid:false,onClick:()=>{if(group.visible)ask();}});
  return {
    show(){group.visible=true;},
    tick(now){
      if(!group.visible)return;
      const pulse=(1+Math.sin(now*.005))/2;
      face.material.color.setScalar(.48+.52*pulse);
      ring.material.color.setScalar(.15+.85*pulse);
    }
  };
}
export const PLACEHOLDER=false;
export function buildLevel(engine){
  buildMapRoom(engine,{
    title:'Orientierung',task:INSTRUCTIONS,isQuiz:true,theme:0,questionButton,code:'ZUERICHSEE',
    allowed:[0,1,2,3,4,5,6,7,8,9],layers:[0],tolerance:150,
    layout:'./assets/maps/nord.csv?v=118',sources:['./assets/reliefs/nord.json']
  });
}
