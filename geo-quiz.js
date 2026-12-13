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
export function score(pin,target,tolerance=500,radius=0){
  if(!(tolerance>20&&Number.isFinite(tolerance)&&radius>=0))throw RangeError('Ungültige Toleranz');
  const hit=nearest(pin,target);
  const distance=Math.max(0,hit.distance-radius);
  const points=distance<20?100:Math.min(99.9,Math.max(0,100*(tolerance-distance)/(tolerance-20)));
  return {...hit,distance,points};
}
