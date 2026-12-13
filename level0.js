import { buildMapRoom } from './projector-engine.js?v=113';

export const INSTRUCTIONS='Klicke auf die zehn Tasten am Tisch. Die Schummerung bleibt an. Taste 3 schaltet die Gewässer ein und aus. Drücke die Tasten 1 bis 9 und 0 in beliebiger Reihenfolge oder öffne mit M die Kartenliste. Jede Ebene zählt einmal. Beantworte am Schluss die Frage zum grössten See.';
export const PLACEHOLDER=false;
const layers=[
  [1,'Luftbild','Suche die Halbinsel Au am Zürichsee.'],
  [2,'Landeskarte','Vergleiche die Farben für Wald, Wasser und bebaute Gebiete.'],
  [3,'Gewässer','Wie heisst der grösste See? Merke dir seinen Namen für die Tür.'],
  [4,'Verkehrswege','Verfolge die Autobahn parallel zum See.'],
  [5,'Gemeindegrenzen','Wo verläuft eine Gemeindegrenze durch den See?'],
  [6,'Siedlungsflächen','Wo liegen die grössten zusammenhängenden Siedlungen?'],
  [7,'Ortschaften','Finde Wädenswil und die beiden Bergdörfer.'],
  [8,'Bauten','Vergleiche die Gebäudedichte am See und im Hügelland.'],
  [9,'Wald','Wo liegen die grössten Waldflächen?'],
  [0,'Schummerung','Suche das eingeschnittene Tal der Sihl im Süden.']
];

function tutorial(engine,projector,openDoor){
  const seen=new Set(),map=projector.canvas;
  engine.terrain.map=map;
  let combine=true,selected=null;
  const dialog=document.createElement('dialog');
  dialog.className='atlas tour';
  dialog.setAttribute('aria-label','Kartenebenen ausprobieren');
  dialog.innerHTML=`<div class="sheet"></div><aside>
    <b aria-live="polite"></b><progress max="10" value="0"></progress>
    <p class="clue"></p><div class="choices"></div>
    <button class="mix secondary">Ebenen kombinieren</button>
    <button class="finish" disabled>Türfrage</button>
    <button class="back secondary">Zum Relief · M</button></aside>`;
  document.body.append(dialog);projector.bindArea(dialog);
  const ui=q=>dialog.querySelector(q);
  const buttons=layers.map(([id,name])=>{
    const b=document.createElement('button');b.type='button';
    b.innerHTML='<kbd>'+id+'</kbd><span>'+name+'</span><strong></strong>';
    b.onclick=()=>select(id);ui('.choices').append(b);return b;
  });
  const ready=()=>seen.size===layers.length;
  function refresh(){
    projector.syncKeys?.();
    const count=seen.size+' / '+layers.length;
    const item=layers.find(([id])=>id===selected);
    const active=[...projector.active].map(id=>layers.find(l=>l[0]===id)[1]).join(' + ');
    const clue=ready()?'Alle Ebenen entdeckt. Öffne die Türfrage.':item?item[2]:'Wähle eine Kartenebene. Ein Häkchen zeigt, was du schon ausprobiert hast.';
    ui('b').textContent='KARTENEBENEN · '+count;
    ui('progress').value=seen.size;ui('.clue').textContent=clue;
    ui('.mix').textContent=combine?'Zur Einzelansicht':'Ebenen kombinieren';
    ui('.mix').setAttribute('aria-pressed',String(combine));
    ui('.finish').disabled=!ready();
    buttons.forEach((b,i)=>{
      const id=layers[i][0];
      b.setAttribute('aria-pressed',String(projector.active.has(id)));
      b.querySelector('strong').textContent=seen.has(id)?'✓':'';
    });
    engine.setTask(count,(active||'Karten entdecken')+'\n'+(ready()?'Klicke auf das Relief oder drücke Enter für die Türfrage.':clue+'\nNoch offen · '+layers.filter(([id])=>!seen.has(id)).map(([id])=>id).join('  ')+'   ·   M Kartenliste'));
  }
  function select(id){
    if(!combine)projector.active.clear();
    if(id===0)projector.active.add(id);
    else if(combine&&projector.active.has(id))projector.active.delete(id);
    else{
      if(id===1||id===2)projector.active.delete(3-id);
      projector.active.add(id);
    }
    projector.render();
    if(projector.active.has(id)){seen.add(id);selected=id;}
    else selected=null;
    engine.audio.play('click');refresh();
  }
  function close(capture=true){
    if(!dialog.open)return;
    dialog.close();map.remove();if(capture)engine.captureMouse();
  }
  function open(){
    engine.releaseMouse();ui('.sheet').append(map);dialog.showModal();refresh();
  }
  function finish(){
    if(!ready()){if(!dialog.open)open();return;}
    close(false);openDoor();
  }
  ui('.mix').onclick=()=>{
    combine=!combine;
    if(!combine&&projector.active.size>1){
      selected=[...projector.active].pop();projector.active=new Set([selected]);projector.render();
    }
    refresh();
  };
  ui('.back').onclick=()=>close();ui('.finish').onclick=finish;
  dialog.oncancel=e=>{e.preventDefault();close();};
  refresh();
  return {
    select,seen,locked:()=>false,click:finish,
    key(e){
      if(engine.state!=='playing'||engine.dialogOpen||(!dialog.open&&!engine.locked)||e.repeat)return;
      const match=/^(?:Digit|Numpad)([0-9])$/.exec(e.code);
      if(match){e.preventDefault();select(Number(match[1]));}
      if(e.code==='KeyG'){e.preventDefault();projector.toggleArea();return;}
      if(e.code==='KeyM'){e.preventDefault();dialog.open?close():open();}
      if(['Enter','NumpadEnter'].includes(e.code)&&!dialog.open){e.preventDefault();finish();}
    },
    dispose(){close(false);dialog.remove();}
  };
}
export function buildLevel(engine){
  buildMapRoom(engine,{title:'Orientierung',task:INSTRUCTIONS,layers:[0],isQuiz:false,code:'ZUERICHSEE',
    layout:'./assets/maps/layout.csv?v=113',sources:['./assets/reliefs/waedenswil.stl','./assets/reliefs/waedi-v102.json','./assets/reliefs/relief-heightmap.json'],
    tutorial});
}
