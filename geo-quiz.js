// LV95 in Metern. Das lokale Relief ist um X/Z zentriert, Norden liegt bei -Z.
export function mapping(root,{width,depth},[w,s,e,n]){
  if(![width,depth,w,s,e,n].every(Number.isFinite)||width<=0||depth<=0||w>=e||s>=n)
    throw RangeError('Ungültiger LV95-Ausschnitt');
  return {
    toLV95(world){
      const {x,z}=root.worldToLocal(world.clone());
      return [w+(x/width+.5)*(e-w),n-(z/depth+.5)*(n-s)];
    },
    toLocal([E,N]){return {x:((E-w)/(e-w)-.5)*width,z:((n-N)/(n-s)-.5)*depth};}
  };
}

export function nearestSegment([x,y],[a,b],[c,d]){
  const u=c-a,v=d-b,q=u*u+v*v;
  const t=q===0?0:Math.min(1,Math.max(0,((x-a)*u+(y-b)*v)/q));
  const point=[a+t*u,b+t*v];
  return {point,distance:Math.hypot(x-point[0],y-point[1])};
}
function inside([x,y],ring){
  let odd=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[j],[c,d]=ring[i];
    if((b>y)!==(d>y)&&x<a+(c-a)*(y-b)/(d-b))odd=!odd;
  }
  return odd;
}
export function nearest(p,g){
  let best={distance:Infinity};
  function accept(hit){if(hit.distance<best.distance)best=hit;}
  function line(points){
    for(let i=1;i<points.length;i++)accept(nearestSegment(p,points[i-1],points[i]));
  }
  function polygon(rings){
    if(inside(p,rings[0])&&!rings.slice(1).some(r=>inside(p,r)))accept({point:p,distance:0});
    else rings.forEach(line);
  }
  function visit({type,coordinates:c,features,geometry}){
    switch(type){
      case 'FeatureCollection':return features.forEach(visit);
      case 'Feature':return visit(geometry);
      case 'Point':return accept(nearestSegment(p,c,c));
      case 'MultiPoint':return c.forEach(q=>accept(nearestSegment(p,q,q)));
      case 'LineString':return line(c);
      case 'MultiLineString':return c.forEach(line);
      case 'Polygon':return polygon(c);
      case 'MultiPolygon':return c.forEach(polygon);
      default:throw TypeError('Unbekannte Geometrie '+type);
    }
  }
  visit(g);
  if(!Number.isFinite(best.distance))throw Error('Keine gültige Zielgeometrie');
  return best;
}
export function score(pin,target,tolerance=150,radius=0){
  const hit=nearest(pin,target);
  const distance=Math.max(0,hit.distance-radius);
  const point=distance?pin.map((v,i)=>v+(hit.point[i]-v)*distance/hit.distance):pin;
  const points=Math.min(100,Math.max(0,100*(tolerance-distance)/(tolerance-50)));
  return {distance,point,points};
}
export function jokerScore(pin,input,catalog,duplicate=false){
  const name=input.trim().normalize('NFC');
  // Ein unbekannter Name erhält die nächstgelegene Lösung als Lernhilfe.
  const target=catalog.find(t=>t.name===name);
  let best;
  for(const t of target?[target]:catalog){
    const r=score(pin,t.geometry,150,t.radius||0);
    if(!best||r.distance<best.distance)best={...r,target:t};
  }
  return {...best,duplicate,spelling:!!target,points:target&&!duplicate?best.points:0};
}

// Pflichtbegriffe bleiben reserviert. Bei Jokern zählt die Reihenfolge der Beschriftung.
export function duplicateJokers(tasks,placed){
  const key=t=>t.name.trim().normalize('NFC');
  const used=new Set(tasks.filter(t=>!t.blank).map(key));
  const duplicates=new Set();
  const indices=tasks.map((_,i)=>i).filter(i=>tasks[i].blank&&placed[i]);
  indices.sort((a,b)=>placed[a].order-placed[b].order);
  for(const i of indices){
    const name=key(tasks[i]);
    if(used.has(name))duplicates.add(i);
    used.add(name);
  }
  return duplicates;
}

// Varianten bezeichnen genau ein Waldgebiet. Orthografie des Stamms bleibt verbindlich.
export function forestName(input,catalog){
  const name=input.trim().normalize('NFC');
  if(catalog.some(t=>t.name===name))return name;
  const stem=s=>s.replace(/(?:holz|wald)$/u,'');
  if(!/(?:holz|wald)$/.test(name))return name;
  return catalog.find(t=>stem(t.name)===stem(name))?.name??name;
}

// Einheitliche Rückmeldung für Tafel, Kartenmarkierung und Auswahlfeld.
const bands=[[0,98,76],[156,219,94],[255,224,76],[255,171,55],[244,119,28]];
export function feedbackStyle(result){
  const green={color:'#00624c',ink:'#ffffff'},red={color:'#b42332',ink:'#ffffff'};
  const d=result.distance;
  if(result.duplicate||result.spelling===false||!Number.isFinite(d))
    return result.points===100?green:red;
  if(d<=50)return green;
  if(d>150)return red;
  const x=(d-50)/25,i=Math.min(3,Math.floor(x));
  const rgb=bands[i].map((v,j)=>Math.round(v+(bands[i+1][j]-v)*(x-i)));
  const color='#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
  const linear=rgb.map(v=>v<=10?v/3294.6:((v/255+.055)/1.055)**2.4);
  const light=.2126*linear[0]+.7152*linear[1]+.0722*linear[2];
  return {color,ink:light>.179?'#000000':'#ffffff'};
}

// DBK: Die ungerundete Punktzahl entscheidet über das Bestehen.
export function evaluateRound(points, count){
  const max=count*100;
  if(!Number.isInteger(count)||count<1||!Number.isFinite(points)||points<0||points>max)throw RangeError('Ungültiges Ergebnis');
  const passed=points>=60*count;
  const percent=100*points/max;
  const grade=1+5*points/max;
  // Direkt unter der Grenze darf die Anzeige nicht auf 60 % oder 4,0 aufrunden.
  const show=(v,d=1)=>v.toLocaleString('de-CH',{minimumFractionDigits:d,maximumFractionDigits:d});
  const label=[show(points)+' / '+max+' Punkte',!passed&&percent>=59.95?'< 60 %':show(percent)+' %',
    !passed&&grade>=3.95?'Note < 4.0':'Note '+show(grade)].join(' · ');
  return {max,passed,percent,grade,label};
}
