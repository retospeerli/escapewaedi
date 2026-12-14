import { MeshBVH, acceleratedRaycast } from './vendor/bvh.js';
import { mapping, score, evaluateRound, feedbackStyle, forestName, jokerScore, duplicateJokers } from './geo-quiz.js?v=116';
import { THREE as T, TABLE, box, packedImage } from './engine.js?v=116';
import { loadRelief } from './relief-loader.js?v=116';

// Private Kapselung der Originalmodule des Kartenprojektors v5.10
const modules = {};
'use strict';
// Pure browser/Node-compatible helpers. No dependencies and no server.
(function(root){
  const PRESETS = {
    luftbild:{label:'Luftbild',layers:['ch.swisstopo.swissimage'],opaque:true},
    gewaesser:{label:'Gewässer (präzise)',layers:['ch.swisstopo.swisstlm3d-gewaessernetz']},
    verkehr:{label:'Verkehrswege',layers:['ch.swisstopo.swisstlm3d-strassen','ch.swisstopo.swisstlm3d-eisenbahnnetz','ch.swisstopo.swisstlm3d-uebrigerverkehr']},
    gemeinden:{label:'Gemeindegrenzen',layers:['ch.swisstopo.swissboundaries3d-gemeinde-flaeche.fill']},
    siedlungen:{label:'Siedlungsflächen',layers:['ch.are.siedlung']},
    orte:{label:'Ortschaften',layers:['ch.swisstopo.vec200-names-namedlocation']},
    bauten:{label:'Bauten',layers:['ch.swisstopo.vec25-gebaeude','ch.swisstopo.vec25-anlagen','ch.swisstopo.vec25-einzelobjekte']},
    uebersicht:{label:'Landeskarte',layers:['ch.swisstopo.swisstlm3d-karte-farbe'],opaque:true},
    wald:{label:'Wald',layers:['ch.swisstopo.swisstlm3d-wald']},
    historisch:{label:'Historische Karte (Zeitreise)',layers:['ch.swisstopo.zeitreihen'],opaque:true}
  };
  // Quoted CSV fields, CRLF, embedded separators, escaped double quotes.
  function csvRows(text, delimiter){
    const rows=[];let row=[],cell='',q=false;
    for(let i=0;i<text.length;i++){
      const ch=text[i];
      if(ch==='"'){if(q&&text[i+1]==='"'){cell+='"';i++;}else q=!q;}
      else if(ch===delimiter&&!q){row.push(cell);cell='';}
      else if((ch==='\n'||ch==='\r')&&!q){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(v=>v.trim()!==''))rows.push(row);row=[];cell='';}
      else cell+=ch;
    }
    if(q)throw Error('CSV enthält ein nicht geschlossenes Anführungszeichen.');
    row.push(cell);if(row.some(v=>v.trim()!==''))rows.push(row);
    return rows;
  }
  function parseLayoutCsv(input){
    if(typeof input!=='string'||!input.trim())throw Error('Bitte eine nichtleere layout.csv wählen.');
    if(input.length>256000)throw Error('layout.csv ist zu gross (maximal 256 KB).');
    const text=input.replace(/^\uFEFF/,'');
    const header=text.split(/\r?\n/,1)[0];
    const delimiter=(header.match(/;/g)||[]).length>=(header.match(/,/g)||[]).length?';':',';
    const data=csvRows(text,delimiter);
    const cols=data.shift()?.map(s=>s.trim())||[];
    const req=['row','col','filename','width_mm','depth_mm','minX_LV95','maxX_LV95','minY_LV95','maxY_LV95'];
    const absent=req.filter(s=>!cols.includes(s));
    if(absent.length)throw Error('CSV-Spalten fehlen: '+absent.join(', '));
    const cells=new Map();let rows=0,columns=0;
    function number(obj,key,line){const s=(obj[key]||'').trim();if(!s||!Number.isFinite(Number(s)))throw Error(`Ungültige Zahl ${key} in CSV-Zeile ${line}.`);return Number(s);}
    data.forEach((arr,index)=>{
      const o=Object.fromEntries(cols.map((key,i)=>[key,arr[i]??'']));const line=index+2;
      const row=number(o,'row',line),col=number(o,'col',line);
      const width=number(o,'width_mm',line),depth=number(o,'depth_mm',line);
      const west=number(o,'minX_LV95',line),east=number(o,'maxX_LV95',line);
      const south=number(o,'minY_LV95',line),north=number(o,'maxY_LV95',line);
      if(!Number.isInteger(row)||!Number.isInteger(col)||row<1||col<1||row>1000||col>1000)throw Error(`Ungültige Rasterposition in Zeile ${line}.`);
      if(width<=0||depth<=0||east<=west||north<=south)throw Error(`Ungültige Segmentabmessung in Zeile ${line}.`);
      const key=`${row}:${col}`;if(cells.has(key))throw Error(`Doppelte Position R${row}/C${col}.`);
      cells.set(key,{row,col,width,depth,west,east,south,north});rows=Math.max(rows,row);columns=Math.max(columns,col);
      if(cells.size>500)throw Error('Maximal 500 Segmente erlaubt.');
    });
    if(!cells.size)throw Error('CSV enthält keine Segmente.');
    const get=(r,c)=>cells.get(`${r}:${c}`);
    if(cells.size!==rows*columns)throw Error('Segmentraster ist unvollständig.');
    for(let r=1;r<=rows;r++)for(let c=1;c<=columns;c++)if(!get(r,c))throw Error(`Segment R${r}/C${c} fehlt.`);
    const close=(a,b,tol)=>Math.abs(a-b)<=tol;
    for(let r=1;r<=rows;r++)for(let c=1;c<=columns;c++){
      const v=get(r,c),rr=get(r,1),cc=get(1,c);
      if(!close(v.south,rr.south,.025)||!close(v.north,rr.north,.025)||!close(v.depth,rr.depth,.05))throw Error(`Uneinheitliche Reihendaten R${r}.`);
      if(!close(v.west,cc.west,.025)||!close(v.east,cc.east,.025)||!close(v.width,cc.width,.05))throw Error(`Uneinheitliche Spaltendaten C${c}.`);
      if(c>1&&!close(v.west,get(r,c-1).east,.025))throw Error(`Lücke/Überlappung bei R${r}/C${c}.`);
      if(r>1&&!close(v.north,get(r-1,c).south,.025))throw Error(`Lücke/Überlappung bei R${r}/C${c}.`);
    }
    const west=get(1,1).west,east=get(1,columns).east,south=get(rows,1).south,north=get(1,1).north;
    if(west<2400000||east>2900000||south<1000000||north>1350000)throw Error('LV95-Koordinaten ausserhalb des plausiblen Schweizer Bereichs.');
    const modelWidth=Array.from({length:columns},(_,i)=>get(1,i+1).width).reduce((a,b)=>a+b,0);
    const modelDepth=Array.from({length:rows},(_,i)=>get(i+1,1).depth).reduce((a,b)=>a+b,0);
    if(Math.abs(((east-west)/(north-south))/(modelWidth/modelDepth)-1)>.02)throw Error('Seitenverhältnis von LV95 und Reliefmassen weicht um über 2 % ab.');
    return {schema:'grossrelief-layout-v1',epsg:2056,bbox_lv95:[west,south,east,north],
      model_width_mm:Math.round(modelWidth*1000)/1000,model_depth_mm:Math.round(modelDepth*1000)/1000,
      rows,columns,segments:cells.size,geo_width_m:Math.round((east-west)*1000)/1000,
      geo_depth_m:Math.round((north-south)*1000)/1000,orientation:'Nord oben; Reihe 1 Nord, Spalte 1 West'};
  }
  function dimensions(layout,maxLong){
    const rw=layout.geo_width_m,rh=layout.geo_depth_m;
    if(!Number.isFinite(maxLong)||maxLong<100||maxLong>4096)throw Error('Ungültige Auflösung.');
    const scale=maxLong/Math.max(rw,rh);
    const w=Math.max(1,Math.round(rw*scale)),h=Math.max(1,Math.round(rh*scale));
    if(w*h>16000000)throw Error('Bildgrösse überschreitet 16 Millionen Pixel.');
    return [w,h];
  }
  function tiles(layout,width,height,tileSize=1024){
    const [west,south,east,north]=layout.bbox_lv95;
    const out=[];
    for(let y=0;y<height;y+=tileSize)for(let x=0;x<width;x+=tileSize){
      const w=Math.min(tileSize,width-x),h=Math.min(tileSize,height-y);
      out.push({x,y,w,h,bbox:[west+(x/width)*(east-west),north-((y+h)/height)*(north-south),west+((x+w)/width)*(east-west),north-(y/height)*(north-south)]});
    }
    return out;
  }
  function wmsUrl(id,tile, options={}){
    if(id==='gewaesser'||id==='gewaesser_alle')throw Error('Gewässer nur aus der expliziten amtlichen Positivliste, niemals per ungefiltertem WMS.');
    if(!Object.hasOwn(PRESETS,id))throw Error('Unbekannte Kartenebene: '+id);
    const layer=PRESETS[id];const p=new URLSearchParams({SERVICE:'WMS',REQUEST:'GetMap',VERSION:'1.3.0',
      LAYERS:layer.layers.join(','),STYLES:'',CRS:'EPSG:2056',BBOX:tile.bbox.map(n=>n.toFixed(5)).join(','),
      WIDTH:String(tile.w),HEIGHT:String(tile.h),FORMAT:'image/png',TRANSPARENT:layer.opaque?'FALSE':'TRUE',LANG:'de'});
    if(id==='historisch'){
      const y=Number(options.year);
      if(!Number.isInteger(y)||y<1844||y>2026)throw Error('Historisches Jahr muss zwischen 1844 und 2026 liegen.');
      p.set('TIME',`${y}-12-31`);
    }
    return 'https://wms.geo.admin.ch/?'+p.toString();
  }
  function solve8(rows,vector){
    const a=rows.map((r,i)=>[...r,vector[i]]);
    for(let k=0;k<8;k++){
      let p=k;for(let i=k+1;i<8;i++)if(Math.abs(a[i][k])>Math.abs(a[p][k]))p=i;
      if(Math.abs(a[p][k])<1e-11)throw Error('Die vier Ecken ergeben kein gültiges Viereck.');
      [a[k],a[p]]=[a[p],a[k]];
      const s=a[k][k];for(let j=k;j<=8;j++)a[k][j]/=s;
      for(let i=0;i<8;i++)if(i!==k){const d=a[i][k];for(let j=k;j<=8;j++)a[i][j]-=d*a[k][j];}
    }
    return a.map(v=>v[8]);
  }
  function homography(corners){
    const from=[[0,0],[1,0],[1,1],[0,1]],a=[],b=[];
    for(let i=0;i<4;i++){
      const [x,y]=from[i],{x:u,y:v}=corners[i];
      a.push([x,y,1,0,0,0,-u*x,-u*y]);b.push(u);
      a.push([0,0,0,x,y,1,-v*x,-v*y]);b.push(v);
    }
    return [...solve8(a,b),1];
  }
  function cssPerspective(corners,sw,sh,vw,vh){
    const H=homography(corners);
    const [a,b,c,d,e,f,g,h]=H;
    const A=vw*a/sw,B=vw*b/sh,C=vw*c,D=vh*d/sw,E=vh*e/sh,F=vh*f,G=g/sw,I=h/sh;
    return `matrix3d(${[A,D,0,G,B,E,0,I,0,0,1,0,C,F,0,1].map(v=>Number(v.toPrecision(14))).join(',')})`;
  }
  // The physical projector is landscape. Rotate the source map 90 degrees
  // clockwise *together with the height geometry*, before four-corner calibration.
  // Source (u,v) is north-up; projector landscape (qX,qY)=(1-v,u).
  // Corners are the LANDSCAPE rectangle: TL, TR, BR, BL.
  function cssPerspectiveLandscape(corners,sw,sh,vw,vh){
    const [a,b,c,d,e,f,g,h]=homography(corners);
    // Homography H composed with clockwise rotation matrix:
    // [ 0 -1 1 ]
    // [ 1  0 0 ]
    // [ 0  0 1 ]
    const A=vw*b/sw, B=-vw*a/sh, C=vw*(a+c);
    const D=vh*e/sw, E=-vh*d/sh, F=vh*(d+f);
    const G=h/sw, I=-g/sh, J=1+g;
    return `matrix3d(${[A,D,0,G,B,E,0,I,0,0,1,0,C,F,0,J].map(v=>Number(v.toPrecision(14))).join(',')})`;
  }
  function crc32(bytes){
    let crc=0xffffffff;
    for(const x of bytes){crc^=x;for(let i=0;i<8;i++)crc=(crc>>>1)^(crc&1?0xedb88320:0);}
    return (crc^0xffffffff)>>>0;
  }
  // ZIP format, STORE (no compression; PNG is compressed already).
  function storeZip(files){
    const enc=new TextEncoder(),out=[],central=[];let offset=0;
    function header(n){return new Uint8Array(n);}
    function write16(v,n,x){v[n]=x&255;v[n+1]=(x>>>8)&255;}
    function write32(v,n,x){write16(v,n,x);write16(v,n+2,x>>>16);}
    function push(bytes){out.push(bytes);offset+=bytes.length;}
    for(const item of files){
      const name=enc.encode(item.name),bytes=item.data instanceof Uint8Array?item.data:enc.encode(item.data);
      const crc=crc32(bytes),at=offset;
      const local=header(30);write32(local,0,0x04034b50);write16(local,4,20);write16(local,6,0x0800);write16(local,8,0);
      write32(local,14,crc);write32(local,18,bytes.length);write32(local,22,bytes.length);write16(local,26,name.length);
      push(local);push(name);push(bytes);
      const cd=header(46);write32(cd,0,0x02014b50);write16(cd,4,20);write16(cd,6,20);write16(cd,8,0x0800);
      write32(cd,16,crc);write32(cd,20,bytes.length);write32(cd,24,bytes.length);write16(cd,28,name.length);write32(cd,42,at);
      central.push(cd,name);
    }
    const centralStart=offset;
    for(const b of central)push(b);
    const end=header(22);write32(end,0,0x06054b50);write16(end,8,files.length);write16(end,10,files.length);
    write32(end,12,offset-centralStart);write32(end,16,centralStart);push(end);
    return new Blob(out,{type:'application/zip'});
  }
  function whiteReliefBackground(ids){
    return !ids.includes('luftbild') && !ids.includes('uebersicht') && !ids.includes('historisch');
  }
  // Render a municipality Polygon/MultiPolygon as an objectBoundingBox SVG clipping path.
  // LV95 coordinates are transformed to north-up normalised image coordinates.
  function geojsonClipPath(geometry,bbox){
    if(!geometry || !['Polygon','MultiPolygon'].includes(geometry.type))throw Error('Gemeindegrenze hat kein Polygonformat.');
    const [west,south,east,north]=bbox;
    const polygons=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;
    let count=0;
    const commands=[];
    for(const poly of polygons){
      for(const ring of poly){
        if(!Array.isArray(ring)||ring.length<4)continue;
        const path=ring.map((point,i)=>{
          if(!Array.isArray(point)||!Number.isFinite(point[0])||!Number.isFinite(point[1]))throw Error('Ungültige LV95-Grenzkoordinate.');
          const x=(point[0]-west)/(east-west), y=(north-point[1])/(north-south);
          return `${i===0?'M':'L'}${x.toFixed(7)} ${y.toFixed(7)}`;
        }).join(' ')+' Z';
        commands.push(path);count++;
      }
    }
    if(!count)throw Error('Die Gemeindegrenze ist leer.');
    return commands.join(' ');
  }
  const exported={version:'5.10',PRESETS,parseLayoutCsv,dimensions,tiles,wmsUrl,homography,cssPerspective,cssPerspectiveLandscape,crc32,storeZip,whiteReliefBackground,geojsonClipPath};
  root.GrossreliefCore=exported;
  if(typeof module!=='undefined'&&module.exports)module.exports=exported;
})(modules);
 'use strict';
/* Offline-ready renderer for width-filtered official swissTLM3D road GeoJSON.
 * Source must be genuine swissTLM3D export in EPSG:2056. Do not invent features.
 */
(function(root){
const VERSION='5.10';
function roadClass(props){
  const entries=Object.entries(props||{});
  const norm=s=>String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
  const fields=entries.filter(([k])=>/objektart|objecttype|strassentyp|streettype|roadclass|breitenklasse|widthclass|klasse|type/.test(norm(k)));
  for(const [,v] of fields){
    const s=norm(v);
    if(/autobahn|motorway/.test(s))return 'autobahn';
    if(/autostrasse|expressway/.test(s))return 'autostrasse';
    const match=s.match(/(10|8|6|4|3|2)mstrasse/)||s.match(/strasse(10|8|6|4|3|2)m/);
    if(match)return Number(match[1]);
  }
  return null;
}
function classify(feature){const kind=roadClass(feature.properties);return kind==='autobahn'||kind==='autostrasse'||(typeof kind==='number'&&kind>=6)?kind:null;}
function lineParts(g){if(!g)return [];if(g.type==='LineString')return [g.coordinates];if(g.type==='MultiLineString')return g.coordinates;return [];}
function isLV95(p){return Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>2400000&&p[0]<2900000&&p[1]>1000000&&p[1]<1350000;}
function read(json){const fs=json?.type==='FeatureCollection'?json.features:json?.type==='Feature'?[json]:null;if(!Array.isArray(fs))throw Error('GeoJSON FeatureCollection erwartet.');let accepted=0,skipped=0,lines=[];for(const f of fs){const category=classify(f);if(category===null){skipped++;continue;}for(const points of lineParts(f.geometry)){if(points.length<2||!points.every(isLV95)){skipped++;continue;}lines.push({points,category});accepted++;}}if(!lines.length)throw Error('Keine klassifizierbaren Strassen ab 6 m gefunden. GeoJSON benötigt swissTLM3D-Objektart und LV95-Koordinaten.');return {lines,accepted,skipped};}
function paint(ctx,data,bbox,w,h){if(!data)return;const [x0,y0,x1,y1]=bbox;const px=p=>[(p[0]-x0)/(x1-x0)*w,(y1-p[1])/(y1-y0)*h];ctx.save();ctx.lineJoin='round';ctx.lineCap='round';for(const item of data.lines){const pts=item.points;if(!pts.some(p=>p[0]>=x0-50&&p[0]<=x1+50&&p[1]>=y0-50&&p[1]<=y1+50))continue;ctx.beginPath();pts.forEach((p,i)=>{const [x,y]=px(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});
// Two-stroke casing, conventional topographic road emphasis. A visual approximation,
// NOT an authenticated reproduction of the swisstopo cartographic style sheet.
const weight=item.category===10?4.7:item.category===8?4.0:3.4;ctx.strokeStyle='#555454';ctx.lineWidth=weight+1.5;ctx.stroke();ctx.strokeStyle='#f4c99a';ctx.lineWidth=weight;ctx.stroke();}
ctx.restore();}
function canvas(data,bbox,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),data,bbox,w,h);return c;}
root.GrossreliefRoads={VERSION,roadClass,classify,read,paint,canvas};
})(modules);
'use strict';
/* Open data of Canton Zurich (GIS-ZH 45). Geometry always comes from official
   LV95 GeoJSON. Rivers / lakes are never sketched, interpolated or guessed. */
(function(root){
  const VERSION='5.10';
  const SOURCE='https://maps.zh.ch/wfs/OGDZHWFS';
  const STREAM_CATALOG=[
    {name:'Zopfbach',aliases:['Zopfbach']},
    {name:'Gulmenbach',aliases:['Gulmenbach']},
    {name:'Töbelibach',aliases:['Töbelibach','Toebelibach']},
    {name:'Untermosenbach',aliases:['Untermosenbach']},
    {name:'Reidbach/Wildbach',aliases:['Reidbach','Riedbach','Wildbach']},
    {name:'Teufenbach',aliases:['Teufenbach']},
    {name:'Sihl',aliases:['Sihl']},
    {name:'Krebsbach',aliases:['Krebsbach']}, // NOT Chrebsbach!
    {name:'Schlossbach',aliases:['Schlossbach']},
    {name:'Sagenbach',aliases:['Sagenbach','Hüttener Sagenbach','Huettener Sagenbach']},
    {name:'Miesbach',aliases:['Miesbach']},
    // Previously supported named watercourses stay available.
    {name:'Aabach',aliases:['Aabach']},
    {name:'Meilibach',aliases:['Meilibach']},
    // Richterswil, Gewaessernummer laut amtlichem Gewaesserraumplan: 2512.
    {name:'Mülibach Richterswil',aliases:['Mülibach','Muelibach','Mühlibach','Muehlibach','Mülibach Richterswil'],ids:['2512']}
  ];
  const POND_CATALOG=[
    {name:'Sternenweiher',aliases:['Sternenweiher','Sternenweier']},
    {name:'Reidbachweiher',aliases:['Reidbachweiher','Riedbachweiher']},
    {name:'Teufenbachweiher',aliases:['Teufenbachweiher','Teufenbachweier']},
    {name:'Aabachweiher',aliases:['Aabachweiher','Aabachweier']}
  ];
  // Vier ausschliesslich vom Nutzer genannte Weiher aus dem 51.1-Datensatz, kein weiterer.
  const NEW_PONDS=new Set(['Teufenbachweiher','Aabachweiher','Sternenweiher','Reidbachweiher']);
  const LAKE_ALIASES={'Zürichsee':['Zürichsee','Zuerichsee','Zurichsee'],'Hüttenersee':['Hüttenersee','Hüttnersee'],'Ausee':['Ausee']};
  const ALLOWED_STREAMS=new Set(STREAM_CATALOG.map(item=>item.name));
  const ALLOWED_PONDS=new Set(POND_CATALOG.map(item=>item.name));
  const ALLOWED_WATERBODIES=new Set(['Zürichsee','Hüttenersee','Ausee',...ALLOWED_PONDS]);
  const DESIRED=STREAM_CATALOG.slice(0,4).map(x=>x.name);
  const OTHER=STREAM_CATALOG.slice(4).map(x=>x.name);
  const clean=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const nameKeys=['gewaessername','gewname','name','name_de','bezeichnung','objektname','gewassername'];
  const idKeys=['gewaessernummer','gewaesser_nr','gewaessernr','gewaessernummer_aktuell','gewaesserid','gwnr'];
  function lookup(p,keys){
    const values=[];
    for(const [key,value] of Object.entries(p||{})){
      if(keys.some(w=>clean(key)===clean(w)) && value!==null && value!==undefined)values.push(value);
    }
    return values;
  }
  function names(f){return lookup(f?.properties,nameKeys).filter(v=>typeof v==='string'&&v.trim());}
  function canonicalId(f){
    const values=lookup(f?.properties,idKeys);
    for(const raw of values){const n=Number(String(raw).replace(',','.'));if(Number.isFinite(n)&&n>0)return String(n);}
    return null;
  }
  function classify(f,catalog){
    for(const raw of names(f)){
      const parts=raw.split(/[,;/]|\s+\(.*?\)\s*/).map(clean).filter(Boolean);
      for(const item of catalog){
        if(item.aliases.some(a=>parts.includes(clean(a))))return item.name;
      }
    }
    return null;
  }
  function nameFor(f){
    const id=canonicalId(f);
    // Unter verschiedenen lokalen Schreibungen derselbe amtliche Bach,
    // aber keine anderen Muelibaeche ausserhalb von Richterswil hinzunehmen.
    if(id==='2512')return 'Mülibach Richterswil';
    const match=classify(f,STREAM_CATALOG);
    if(match==='Mülibach Richterswil' && id!=='2512')return null;
    return match;
  }
  function pondNameFor(f){return classify(f,POND_CATALOG);}
  function lakeNameFor(f){
    for(const v of names(f)){
      const k=clean(v);
      for(const [label,aliases] of Object.entries(LAKE_ALIASES)){
        if(aliases.some(s=>clean(s)===k))return label;
      }
    }
    return null;
  }
  function layerTypes(xml){
    // Explicit 45.x layer names; substring searches previously confused 45.1
    // WB_FLIESSGEWAESSER_L with 45.2 WB_FLIESSGEWAESSER_L_M.
    const doc=new DOMParser().parseFromString(xml,'application/xml');
    if(doc.getElementsByTagName('parsererror').length)throw Error('WFS GetCapabilities liefert kein gültiges XML.');
    const found=[];
    for(const node of doc.getElementsByTagName('*')){
      if(node.localName!=='FeatureType')continue;
      for(const child of node.children){if(child.localName==='Name'){found.push(child.textContent.trim());break;}}
    }
    if(!found.length)throw Error('Der kantonale WFS nennt keine FeatureTypes.');
    // Der reale OGD-ZH-WFS verwendet Namen der Form
    // ms:ogd-0045_giszhpub_wb_gewaesserbezeichnung_l statt bloss WB_... .
    // Exaktes Tabellenende: 45.1 (_L) darf NICHT mit 45.2 (_L_M) verwechselt werden.
    const exact=table=>{
      const tail=clean('giszhpub_'+table);
      return found.find(s=>clean(s.split(':').at(-1)).endsWith(tail))||null;
    };
    return {
      lakes:exact('WB_STEHGEWAESSER_F'),          // 45.10: lake/pond filled geometries
      pondRights:exact('WB_WASSERRECHTE_F'),     // GIS-ZH 51.1: Wasserrechtsweiher (nur Positivliste)
      shore:exact('WB_ZUERICHSEEUFER_L')||exact('WB_ZUERICHSEE_L')||found.find(s=>/zuerichsee.*(ufer|linie)/.test(clean(s)))||null, // 45.13
      streams:exact('WB_GEWAESSERBEZEICHNUNG_L'), // 45.3: naming events
      streamAxes:exact('WB_FLIESSGEWAESSER_L_M'), // 45.2: connected stream routes
      available:found.length
    };
  }
  function firstCoord(g){
    return g.type==='Polygon'?g.coordinates?.[0]?.[0]:g.type==='MultiPolygon'?g.coordinates?.[0]?.[0]?.[0]:g.type==='MultiLineString'?g.coordinates?.[0]?.[0]:g.coordinates?.[0];
  }
  function validLV95(g){
    if(!g||!['Polygon','MultiPolygon','LineString','MultiLineString'].includes(g.type))return false;
    const p=firstCoord(g);return Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>2e6&&p[0]<3.1e6&&p[1]>700000&&p[1]<1.5e6;
  }
  function empty(){return {lakes:[],shores:[],pondShore:[],streams:[],streamAxes:[],found:[],pondsFound:[],totalFeatures:0};}
  function fromGeojson(json,role){
    const features=json?.type==='FeatureCollection'?json.features:json?.type==='Feature'?[json]:Array.isArray(json?.features)?json.features:[];
    if(!Array.isArray(features))throw Error('Ungültiges GeoJSON.');
    const result=empty();result.totalFeatures=features.length;
    for(const f of features){
      const g=f?.geometry;if(!validLV95(g))continue;
      if(g.type==='Polygon'||g.type==='MultiPolygon'){
        const pond=pondNameFor(f);
        // 45.16 contains *all* legally designated water bodies including stream
        // polygons. Accept only the three explicitly requested ponds as extras.
        const approvedName=pond||lakeNameFor(f);
        if((!role||role==='lakes')&&approvedName&&ALLOWED_WATERBODIES.has(approvedName))result.lakes.push({geometry:g,name:approvedName,id:canonicalId(f),source:'45.10'});
        if(role==='pondRights'&&pond&&NEW_PONDS.has(pond))result.lakes.push({geometry:g,name:pond,id:canonicalId(f),source:'51.1'});

      }else if(g.type==='LineString'||g.type==='MultiLineString'){
        if(role==='shore'){
          if(!names(f).length || lakeNameFor(f)==='Zürichsee')result.shores.push(g);
          continue;
        }
        if(role==='pondShore'||(!role&&pondNameFor(f))){
          const name=pondNameFor(f);
          if(name)result.pondShore.push({geometry:g,name,id:canonicalId(f),source:role==='pondShore'?'45.11':'geojson'});
          continue;
        }
        if(!role && names(f).some(n=>clean(n)==='zurichsee'||clean(n)==='zuerichsee')){
          result.shores.push(g);continue;
        }
        if(role==='streamAxes'){
          result.streamAxes.push({geometry:g,id:canonicalId(f),name:nameFor(f)});continue;
        }
        // 45.1 = actual public watercourse axes already carrying the names.
        // 45.3 = potentially incomplete text-labelled sections.
        const name=nameFor(f);
        if(name)result.streams.push({name,geometry:g,id:canonicalId(f),source:role==='publicStreams'?'45.1':'45.3'});
      }
    }
    result.found=STREAM_CATALOG.filter(x=>result.streams.some(s=>s.name===x.name)).map(x=>x.name);
    result.pondsFound=POND_CATALOG.filter(x=>result.lakes.some(l=>l.name===x.name)||result.pondShore.some(l=>l.name===x.name)).map(x=>x.name);
    return result;
  }
  // SICHERHEITSGRENZE: Bachachsen enden an amtlich benannten See-/Weiherflächen.
  // Keine Linien auf/quer durch Zürichsee, Hüttenersee, Ausee oder die drei
  // ausgewählten Weiher. Die Roh-Geometrie wird NICHT neu gezeichnet/verlängert:
  // wir behalten ausschliesslich die vorhandenen Teilstrecken an Land.
  // Dieselbe gekürzte Geometrie wird sowohl als SVG als auch PNG verwendet.
  function equalPoint(a,b,epsilon=0.000001){
    return Math.abs(a[0]-b[0])<=epsilon&&Math.abs(a[1]-b[1])<=epsilon;
  }
  function ringEnvelope(points){
    let xmin=Infinity,ymin=Infinity,xmax=-Infinity,ymax=-Infinity;
    for(const p of points){if(!p||!Number.isFinite(p[0])||!Number.isFinite(p[1]))continue;
      xmin=Math.min(xmin,p[0]);ymin=Math.min(ymin,p[1]);xmax=Math.max(xmax,p[0]);ymax=Math.max(ymax,p[1]);}
    return [xmin,ymin,xmax,ymax];
  }
  function bboxOverlaps(a,b){return a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];}
  function pointOnSegment(p,a,b,tol=0.000001){
    const dx=b[0]-a[0],dy=b[1]-a[1], qx=p[0]-a[0], qy=p[1]-a[1];
    const sq=dx*dx+dy*dy;
    if(!sq)return Math.hypot(qx,qy)<=tol;
    const t=(qx*dx+qy*dy)/sq;
    if(t<0||t>1)return false;
    return Math.hypot(qx-t*dx,qy-t*dy)<=tol;
  }
  function insideRing(p,points){
    let inside=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const a=points[j],b=points[i];
      if(pointOnSegment(p,a,b))return true;
      if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
    }
    return inside;
  }
  function waterPolygons(lakes){
    const out=[];
    for(const item of lakes||[]){
      if(!ALLOWED_WATERBODIES.has(item.name))continue;
      const g=geomOf(item);
      if(!g||!['Polygon','MultiPolygon'].includes(g.type))continue;
      const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;
      for(const poly of polys){
        const rings=poly.filter(r=>Array.isArray(r)&&r.length>=4).map(r=>r.map(p=>[p[0],p[1]]));
        if(!rings.length)continue;
        out.push({rings,bbox:ringEnvelope(rings[0]),edges:rings.flatMap(ring=>{
          const edges=[];
          for(let i=0;i<ring.length;i++){
            const a=ring[i],b=ring[(i+1)%ring.length];
            if(equalPoint(a,b))continue;
            edges.push({a,b,bbox:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])]});
          }
          return edges;
        })});
      }
    }
    return out;
  }
  function pointInWater(point,polygons){
    return polygons.some(poly=>{
      const box=poly.bbox;
      if(point[0]<box[0]||point[0]>box[2]||point[1]<box[1]||point[1]>box[3])return false;
      // An der Wassergrenze gilt der Punkt als Landabschluss. Innere Ringe sind Löcher.
      if(!insideRing(point,poly.rings[0]))return false;
      return !poly.rings.slice(1).some(r=>insideRing(point,r));
    });
  }
  function crossingParameter(a,b,c,d){
    const rx=b[0]-a[0], ry=b[1]-a[1], sx=d[0]-c[0], sy=d[1]-c[1];
    const den=rx*sy-ry*sx;
    if(Math.abs(den)<1e-10)return null; // parallel/kongruent; no invented connector
    const qx=c[0]-a[0], qy=c[1]-a[1];
    const t=(qx*sy-qy*sx)/den,u=(qx*ry-qy*rx)/den;
    return t>=0&&t<=1&&u>=0&&u<=1?t:null;
  }
  function cutLineOutsideWater(coords,polygons){
    if(coords.length<2||!polygons.length)return [coords];
    const parts=[];let current=[];
    function flush(){if(current.length>=2&&current.some(p=>!equalPoint(p,current[0])))parts.push(current);current=[];}
    function append(a,b){
      if(equalPoint(a,b))return;
      if(current.length&&!equalPoint(current.at(-1),a))flush();
      if(!current.length)current.push(a);
      current.push(b);
    }
    for(let i=1;i<coords.length;i++){
      const a=coords[i-1],b=coords[i],segmentBox=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];
      const candidates=polygons.filter(poly=>bboxOverlaps(segmentBox,poly.bbox));
      if(!candidates.length){append(a,b);continue;}
      const ts=[0,1];
      for(const poly of candidates)for(const edge of poly.edges){
        if(!bboxOverlaps(segmentBox,edge.bbox))continue;
        const t=crossingParameter(a,b,edge.a,edge.b);
        if(t!==null)ts.push(t);
      }
      ts.sort((x,y)=>x-y);
      const unique=[];for(const t of ts)if(!unique.length||Math.abs(t-unique.at(-1))>1e-9)unique.push(t);
      function lerp(t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
      for(let j=1;j<unique.length;j++){
        const t0=unique[j-1],t1=unique[j];if(t1-t0<1e-9)continue;
        if(pointInWater(lerp((t0+t1)/2),candidates))flush();
        else append(lerp(t0),lerp(t1));
      }
    }
    flush();return parts;
  }
  function trimStreamGeometry(geom,polygons){
    if(!polygons.length)return geom;
    const lines=geom.type==='LineString'?[geom.coordinates]:geom.type==='MultiLineString'?geom.coordinates:[];
    const kept=[];
    for(const line of lines){kept.push(...cutLineOutsideWater(line,polygons));}
    if(!kept.length)return null;
    if(kept.length===1)return {type:'LineString',coordinates:kept[0]};
    return {type:'MultiLineString',coordinates:kept};
  }
  function trimStreamsAtWater(data){
    const polygons=waterPolygons(data.lakes);
    let trimmed=0;
    data.streams=data.streams.flatMap(item=>{
      const geom=trimStreamGeometry(item.geometry,polygons);
      if(!geom){trimmed++;return [];}
      if(JSON.stringify(geom)!==JSON.stringify(item.geometry))trimmed++;
      return [{...item,geometry:geom}];
    });
    data.lakeClippedStreamPieces=trimmed;
    return data;
  }
  // 45.3 liefert haeufig nur Abschnitte der Namensbezeichnung (Events).
  // 45.2 enthaelt die vollstaendigen Gewaesserachsen. Die offizielle
  // Gewaessernummer ist der einzige zulaessige Join-Schluessel.
  // Keine direkte Punkt-zu-Punkt-Verbindung und KEINE ungepruefte
  // Nachbarschafts- oder Aehnlichkeitssuche entlang fremder Baeche.
  function combine(parts){
    const out=empty(), seen={lakes:new Set(),shores:new Set(),pondShore:new Set(),streams:new Set(),streamAxes:new Set()};
    for(const data of parts){
      if(!data)continue;
      out.totalFeatures+=data.totalFeatures||0;
      for(const key of Object.keys(seen))for(const item of data[key]||[]){
        const geom=key==='shores'?item:item.geometry;
        if(!geom?.coordinates)continue;
        const identity=JSON.stringify([key==='streams'?item.name:'',key==='lakes'||key==='pondShore'?item.name:'',key==='streamAxes'?item.id:'',geom.coordinates]);
        if(seen[key].has(identity))continue;
        seen[key].add(identity);out[key].push(item);
      }
    }
    const namesById=new Map();
    for(const item of out.streams){
      if(item.id && item.name && !namesById.has(item.id))namesById.set(item.id,item.name);
    }
    for(const item of out.streamAxes){
      if(item.id && item.name && !namesById.has(item.id))namesById.set(item.id,item.name);
    }
    // Der amtliche Richterswiler Muelibach wird auch gefunden, wenn seine
    // Bezeichnungsabschnitte fehlen oder anders geschrieben sind.
    namesById.set('2512','Mülibach Richterswil');
    for(const item of STREAM_CATALOG)for(const id of item.ids||[]){
      if(!namesById.has(id))namesById.set(id,item.name);
    }
    const matchedAxes=out.streamAxes.filter(a=>a.id&&namesById.has(a.id));
    const geometryKey=g=>JSON.stringify(g.coordinates);
    const routeGeometries=new Set(matchedAxes.map(a=>geometryKey(a.geometry)));
    // Route-Chunks werden bei vorhandenem ID-Join bevorzugt; unverknuepfbare
    // Namensabschnitte bleiben erhalten (z.B. kantonsuebergreifende Teile).
    const augmented=[];
    const seenFinal=new Set();
    const add=s=>{
      const key=JSON.stringify([s.name,s.geometry.coordinates]);
      if(!seenFinal.has(key)){seenFinal.add(key);augmented.push(s);}
    };
    // Prefer complete 45.2 route geometries where the IDs match, but retain
    // 45.1 public-stream geometry on waterways lacking a matching route ID.
    // 45.3 name events serve as backup, not a reason to omit longer axes.
    for(const s of [...out.streams].sort((a,b)=>({'45.1':0,'45.3':1}[a.source]??2)-({'45.1':0,'45.3':1}[b.source]??2))){
      if(!routeGeometries.has(geometryKey(s.geometry)))add(s);
    }
    for(const a of matchedAxes){
      add({name:namesById.get(a.id),geometry:a.geometry,id:a.id,source:'full-route'});
    }
    // Named but not numbered datasets continue to be usable.
    out.streams=augmented;
    trimStreamsAtWater(out);
    out.routeIds=[...new Set(matchedAxes.map(a=>a.id))];
    out.namedIds=[...new Set(out.streams.filter(s=>s.id).map(s=>s.id))];
    out.fullRoutes=STREAM_CATALOG.filter(item=>out.streams.some(s=>s.name===item.name&&s.source==='full-route')).map(item=>item.name);
    out.muelibachRouteParts=out.streams.filter(s=>s.name==='Mülibach Richterswil'&&s.source==='full-route').length;
    out.muelibachMouth=assessMuelibachMouth(out);
    out.sihlSegments=out.streams.filter(s=>s.name==='Sihl').length;
    out.sihlRouteSegments=out.streams.filter(s=>s.name==='Sihl'&&s.source==='full-route').length;
    out.found=STREAM_CATALOG.filter(item=>out.streams.some(s=>s.name===item.name)).map(item=>item.name);
    // A named 45.11 outline is useful even when 45.10 does not include the
    // water body. Fill it ONLY if the official shoreline is already a closed
    // ring (<= 1 m endpoint difference); never invent a connecting section.
    const outlinesById=new Set(out.lakes.filter(l=>l.id).map(l=>l.id));
    const outlinesByName=new Set(out.lakes.filter(l=>l.name).map(l=>l.name));
    for(const pond of out.pondShore){
      if((pond.id && outlinesById.has(pond.id)) || outlinesByName.has(pond.name))continue;
      const coords=pond.geometry.type==='LineString'?[pond.geometry.coordinates]:pond.geometry.coordinates;
      const rings=coords.filter(line=>line.length>=4&&Math.hypot(line[0][0]-line.at(-1)[0],line[0][1]-line.at(-1)[1])<=1);
      if(rings.length){
        out.lakes.push({name:pond.name,id:pond.id,source:'45.11-closed-shore',geometry:{type:'Polygon',coordinates:[rings[0]]}});
        if(pond.id)outlinesById.add(pond.id);outlinesByName.add(pond.name);
      }
    }
    out.pondsFound=POND_CATALOG.filter(item=>out.lakes.some(l=>l.name===item.name)||out.pondShore.some(l=>l.name===item.name)).map(item=>item.name);
    out.pondsFilled=POND_CATALOG.filter(item=>out.lakes.some(l=>l.name===item.name)).map(item=>item.name);
    out.pondsOutlined=POND_CATALOG.filter(item=>out.pondShore.some(l=>l.name===item.name)).map(item=>item.name);
    out.unresolvedStreams=STREAM_CATALOG.filter(item=>!out.found.includes(item.name)).map(item=>item.name);
    out.unresolvedPonds=POND_CATALOG.filter(item=>!out.pondsFound.includes(item.name)).map(item=>item.name);
    return out;
  }
  // Nur Diagnose – keine kuenstliche Verbindung zum See ziehen.
  // Der groesste stehende Wasserkörper im Reliefausschnitt ist der Zürichsee.
  function assessMuelibachMouth(data, toleranceMetres=60){
    const parts=(data?.streams||[]).filter(s=>s.name==='Mülibach Richterswil'&&s.source==='full-route');
    if(!parts.length)return {state:'missing',parts:0,distanceMetres:null};
    const lakes=(data?.lakes||[]).map(l=>l.geometry||l).filter(g=>['Polygon','MultiPolygon'].includes(g?.type));
    if(!lakes.length)return {state:'unverifiable',parts:parts.length,distanceMetres:null};
    const outerRings=g=>g.type==='Polygon'?[g.coordinates[0]]:g.coordinates.map(poly=>poly[0]);
    function area(ring){let a=0;for(let i=1;i<ring.length;i++)a+=ring[i-1][0]*ring[i][1]-ring[i][0]*ring[i-1][1];return Math.abs(a/2);}
    const lake=lakes.map(g=>({g,area:outerRings(g).reduce((v,r)=>v+area(r),0)})).sort((a,b)=>b.area-a.area)[0].g;
    const rings=outerRings(lake);
    function distanceToSegment(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],dd=dx*dx+dy*dy;const t=dd?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/dd)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);}
    let closest=Infinity;
    for(const item of parts){
      const paths=item.geometry.type==='LineString'?[item.geometry.coordinates]:item.geometry.coordinates;
      for(const line of paths){
        if(!line?.length)continue;
        for(const p of [line[0],line.at(-1)])for(const ring of rings){
          for(let i=1;i<ring.length;i++)closest=Math.min(closest,distanceToSegment(p,ring[i-1],ring[i]));
        }
      }
    }
    return {state:closest<=toleranceMetres?'atLake':'gap',parts:parts.length,distanceMetres:Math.round(closest)};
  }
  async function getText(url,limit=25000000){
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),12000);
    try{
      const res=await fetch(url,{mode:'cors',signal:abort.signal});
      if(!res.ok)throw Error(`HTTP ${res.status}`);
      if(Number(res.headers.get('Content-Length')||0)>limit)throw Error('WFS-Antwort zu gross.');
      const body=await res.text();if(body.length>limit)throw Error('WFS-Antwort zu gross.');return body;
    }finally{clearTimeout(timer);}
  }
  function bboxQuery(bbox){return bbox.map(n=>Number(n.toFixed(2))).join(',')+',EPSG:2056';}
  async function fetchRole(role,type,bbox){
    if(!type)return empty();
    const perPage=1200,maxPages=15,parts=[];
    const options=[
      {VERSION:'2.0.0',TYPENAMES:type,OUTPUTFORMAT:'application/json',COUNT:String(perPage)},
      {VERSION:'2.0.0',TYPENAMES:type,OUTPUTFORMAT:'geojson',COUNT:String(perPage)},
      {VERSION:'1.0.0',TYPENAME:type,OUTPUTFORMAT:'application/json',MAXFEATURES:String(perPage)}
    ];
    let lastError=null;
    for(const choice of options){
      const loaded=[];let previousSignature='';try{
        for(let page=0;page<maxPages;page++){
          const query=new URLSearchParams({SERVICE:'WFS',REQUEST:'GetFeature',SRSNAME:'EPSG:2056',BBOX:bboxQuery(bbox),...choice});
          if(choice.VERSION==='2.0.0')query.set('STARTINDEX',String(page*perPage));
          const raw=await getText(`${SOURCE}?${query.toString()}`);
          const json=JSON.parse(raw);
          if(json.type!=='FeatureCollection'||!Array.isArray(json.features))throw Error('Kein gültiges GeoJSON-FeatureCollection.');
          // Some servers ignore STARTINDEX; stop instead of issuing repeated pages.
          const signature=JSON.stringify([json.features.length,json.features[0]?.id,json.features[0]?.geometry?.coordinates?.[0],json.features.at(-1)?.id]);
          if(page>0 && signature===previousSignature)break;
          previousSignature=signature;
          if(role==='shore')for(const f of json.features){f.properties={...f.properties,__source_layer:'zuerichseeufer'};}
          loaded.push(fromGeojson(json,role));
          const numberMatched=Number(json.numberMatched);
          if(choice.VERSION!=='2.0.0'||json.features.length<perPage||(Number.isFinite(numberMatched)&&(page+1)*perPage>=numberMatched))break;
          if(page===maxPages-1)throw Error(`WFS-Limit ${perPage*maxPages} Objekte für ${role} überschritten.`);
        }
        return combine(loaded);
      }catch(e){lastError=e;}
    }
    throw Error(`${role}: ${lastError?.message||'WFS-Abfrage fehlgeschlagen'}`);
  }
  // Der Krebsbach fliesst vom Hüttnerseeli durch den Kanton Schwyz nach
  // Bäch in den Zürichsee. Ein Zürcher WFS allein kann ihn NICHT vollständig
  // darstellen. Ausschliesslich die EXAKT als Krebsbach bezeichneten Linien
  // werden aus landesweiten Geodaten bzw. dem Schwyzer WFS ausgewählt.
  // Unbenannte Nebenbäche werden nicht angehängt, auch wenn sie nah liegen.
  const KREBS_SWISS_LAYER='ch.swisstopo.swisstlm3d-gewaessernetz';
  const KREBS_SCHWYZ_LAYER='ch.sz.a041b.gewaessernetz.mwert';
  const KREBS_SCHWYZ_WFS='https://wfs.geo.sz.ch/';
  function geometryBbox(g){
    const lines=g?.type==='LineString'?[g.coordinates]:g?.type==='MultiLineString'?g.coordinates:[];
    let minx=Infinity,miny=Infinity,maxx=-Infinity,maxy=-Infinity;
    for(const line of lines)for(const p of line){minx=Math.min(minx,p[0]);miny=Math.min(miny,p[1]);maxx=Math.max(maxx,p[0]);maxy=Math.max(maxy,p[1]);}
    return [minx,miny,maxx,maxy];
  }
  function namedKrebsbachFeatures(data,bbox,source){
    const features=data?.type==='FeatureCollection'?data.features:data?.results||data?.features||[];
    if(!Array.isArray(features))return [];
    const out=[];
    for(const f of features){
      const geom=f?.geometry;
      if(!validLV95(geom)||!['LineString','MultiLineString'].includes(geom.type))continue;
      const props={...(f?.attributes||{}),...(f?.properties||{})};
      // Only the actual stream by EXACT name; in particular not Chrebsbach.
      const vals=lookup(props,[...nameKeys,'bachname','bachnamen','gewaesser','gewaesser_name','gewässer']);
      if(!vals.some(v=>clean(v)==='krebsbach'))continue;
      // swissTLM3D code 6 is a fictional water-body axis, not a real creek.
      const types=lookup(props,['objektart','objecttype']);
      if(types.some(v=>String(v)==='6'||clean(v)==='seeachse'))continue;
      if(!bboxOverlaps(geometryBbox(geom),bbox))continue;
      out.push({name:'Krebsbach',geometry:geom,id:null,source});
    }
    return out;
  }
  async function swissKrebsbach(bbox){
    const query=new URLSearchParams({layer:KREBS_SWISS_LAYER,searchText:'Krebsbach',searchField:'NAME',contains:'false',geometryFormat:'geojson',returnGeometry:'true',sr:'2056'});
    const raw=await getText(`https://api3.geo.admin.ch/rest/services/ech/MapServer/find?${query.toString()}`,5000000);
    return namedKrebsbachFeatures(JSON.parse(raw),bbox,'swisstopo Krebsbach');
  }
  async function schwyzKrebsbach(bbox){
    const q=new URLSearchParams({SERVICE:'WFS',VERSION:'2.0.0',REQUEST:'GetFeature',TYPENAMES:KREBS_SCHWYZ_LAYER,OUTPUTFORMAT:'application/json',SRSNAME:'EPSG:2056',BBOX:bboxQuery(bbox),COUNT:'8000'});
    const raw=await getText(`${KREBS_SCHWYZ_WFS}?${q.toString()}`,20000000);
    return namedKrebsbachFeatures(JSON.parse(raw),bbox,'SZ Krebsbach');
  }
  async function fetchKrebsbachTranscantonal(bbox){
    // Beide unabhängigen amtlichen Quellen auswerten, damit fehlende
    // kantonsübergreifende Teilstücke nicht verschluckt werden.
    const sources=await Promise.allSettled([swissKrebsbach(bbox),schwyzKrebsbach(bbox)]);
    const accepted=[],seen=new Set(),errors=[];
    for(const result of sources){
      if(result.status==='rejected'){errors.push(result.reason?.message||'Quellabfrage fehlgeschlagen');continue;}
      for(const feature of result.value){
        if(feature.name!=='Krebsbach')continue;
        const key=JSON.stringify(feature.geometry.coordinates);
        if(!seen.has(key)){seen.add(key);accepted.push(feature);}
      }
    }
    if(!accepted.length && errors.length)throw Error(errors.join(' / '));
    return accepted;
  }
  async function fetchOfficial(bbox,mapBbox=bbox){
    const capabilities=new URLSearchParams({SERVICE:'WFS',VERSION:'2.0.0',REQUEST:'GetCapabilities'});
    const types=layerTypes(await getText(`${SOURCE}?${capabilities.toString()}`));
    if(!types.lakes&&!types.shore&&!types.streams)throw Error('WFS enthält keine passenden Gewässergeometrien.');
    // Bach-/Seequellen aus v5.9.2 bleiben unveraendert. Zusaetzlich genau
    // GIS-ZH 51.1 fuer die drei benannten Weiher; niemals andere Weiher uebernehmen.
    // Keine 45.1-, 45.11- oder 45.16-Massenabfragen.
    const roles=['lakes','shore','streams','streamAxes','pondRights'];
    const jobs=roles.filter(role=>types[role]).map(async role=>({role,data:await fetchRole(role,types[role],bbox)}));
    const settled=await Promise.allSettled(jobs),data=[],errors=[],loadedRoles=[];
    for(let i=0;i<settled.length;i++){
      const row=settled[i],role=roles.filter(key=>types[key])[i];
      if(row.status==='fulfilled'){data.push(row.value.data);loadedRoles.push(role);}
      else errors.push(`${role}: ${row.reason?.message||'keine WFS-Antwort'}`);
    }
    const combined=combine(data);
    // KRITISCH: Grundkarte (Zürichsee, Sihl, alle bisherigen Gewässer) darf
    // NIEMALS auf die separate Krebsbach-Validierung oder deren Netzabfrage warten.
    // Die Einzelfallprüfung wird erst NACH dem sichtbaren Kartenaufbau durchgeführt.
    combined.errors=errors;combined.types=types;combined.loadedRoles=loadedRoles;
    combined.krebsbachRoute={state:'Separate Prüfung läuft',complete:false,pieces:0};
    certifySihlAcrossMap(combined,mapBbox);
    if(!types.streamAxes)errors.push('Kantonaler Layer der vollständigen Gewässerachsen (45.2) fehlt.');
    if(!combined.lakes.length&&!combined.shores.length&&!combined.streams.length&&!combined.pondShore.length)
      throw Error('Amtliche Gewässergeometrie nicht verfügbar: '+errors.join('; '));
    return combined;
  }
  // Weder der Ausfall noch ein Programmfehler einer Nachlieferung darf die
  // bereits vollständig geladene Grundkarte ersetzen, leeren oder blockieren.
  async function fetchSupplemental(data,bbox,mapBbox=bbox){
    const [w,s,e,n]=mapBbox;
    const sihlSearchBox=[w-2500,s-2500,e+2500,n+2500];
    // Zuerst landesweit nur benannte Sihl-Geometrien abrufen. Sie dienen
    // danach zusätzlich als bestätigte Anker für unbeschriftete SZ-Abschnitte.
    const jobs=await Promise.allSettled([fetchKrebsbachTranscantonal(bbox),
      fetchSwissSihl(mapBbox,data.streams.filter(s=>s.name==='Sihl'))]);
    const errors=[];
    const supplemental=(result,label)=>{
      if(result.status==='fulfilled')return result.value;
      errors.push(`${label}: ${result.reason?.message||'Abfrage fehlgeschlagen'}`);
      return [];
    };
    const krebsExtra=supplemental(jobs[0],'Krebsbach ausserhalb Zürich');
    const nationalSihl=supplemental(jobs[1],'Sihl national');
    // Nur EIN landesweiter swisstopo-Gewässerdatensatz für die Sihl.
    const sihlExtra=nationalSihl;
    const verified=krebsExtra.filter(v=>v.name==='Krebsbach');
    // Prüfung nur auf einem separaten Minimalobjekt. Niemals alle anderen Bäche
    // oder die Seen durch das Zertifizierungsprogramm laufen lassen.
    const candidate={lakes:data.lakes,streams:[...data.streams.filter(v=>v.name==='Krebsbach'),...verified]};
    try{certifyKrebsbachRoute(candidate,mapBbox);}
    catch(e){
      candidate.streams=[];
      candidate.krebsbachRoute={state:'Krebsbach-Prüfung fehlgeschlagen: '+e.message,complete:false,pieces:0};
      errors.push(candidate.krebsbachRoute.state);
    }
    const retained=data.streams.filter(v=>v.name!=='Krebsbach');
    const duplicate=new Set(retained.filter(v=>v.name==='Sihl').map(v=>JSON.stringify(v.geometry.coordinates)));
    let sihlAdded=0;
    for(const feature of sihlExtra){
      if(feature.name!=='Sihl')continue;
      const cleanGeom=trimStreamGeometry(feature.geometry,waterPolygons(data.lakes));
      if(!cleanGeom)continue;
      const key=JSON.stringify(cleanGeom.coordinates);
      if(duplicate.has(key))continue;
      retained.push({...feature,geometry:cleanGeom});duplicate.add(key);sihlAdded++;
    }
    const out={...data,streams:[...retained,...candidate.streams.filter(v=>v.name==='Krebsbach')],
      krebsbachRoute:candidate.krebsbachRoute,
      krebsbachExtra:verified.length,sihlNationalParts:sihlAdded,
      errors:[...(data.errors||[]),...errors]};
    out.found=STREAM_CATALOG.filter(item=>out.streams.some(s=>s.name===item.name)).map(item=>item.name);
    out.unresolvedStreams=STREAM_CATALOG.filter(item=>!out.found.includes(item.name)).map(item=>item.name);
    out.fullRoutes=STREAM_CATALOG.filter(item=>out.streams.some(s=>s.name===item.name&&s.source==='full-route')).map(item=>item.name);
    out.sihlSegments=out.streams.filter(s=>s.name==='Sihl').length;
    out.sihlRouteSegments=out.streams.filter(s=>s.name==='Sihl'&&s.source==='full-route').length;
    certifySihlAcrossMap(out,mapBbox);
    return out;
  }
  // Schweizer Landesdatensatz swissTLM3D: Ein Bach hat eine Gewässernummer
  // (gwl_nr), auch wenn bei einzelnen Segmenten name=null ist. Die Identifikation
  // ist schweizweit und endet NICHT an einer Kantons-/Gemeindegrenze.
  // GeoAdmin MapServer Metadaten: Felder name / gwl_nr, EPSG:2056.
  const NATIONAL_SIHL_LAYER='ch.swisstopo.swisstlm3d-gewaessernetz';
  const NATIONAL_SIHL_SERVER='https://api3.geo.admin.ch/rest/services/ech/MapServer/';
  function swisstopoResultFeatures(json){
    const list=Array.isArray(json?.results)?json.results:
      Array.isArray(json?.features)?json.features:[];
    return list.map(row=>{
      const props={...(row?.attributes||{}),...(row?.properties||{})};
      let geometry=row?.geometry;
      if(geometry?.paths && !geometry.type){geometry={type:'MultiLineString',coordinates:geometry.paths};}
      else if(geometry?.path && !geometry.type){geometry={type:'LineString',coordinates:geometry.path};}
      return {geometry,properties:props,id:row?.featureId??row?.id??null};
    }).filter(f=>validLV95(f.geometry)&&['LineString','MultiLineString'].includes(f.geometry.type));
  }
  function normalizedGwlNumber(f){
    const v=lookup(f?.properties,['gwl_nr']);
    return v.length && v[0]!=null && String(v[0]).trim() ? String(v[0]).trim() : null;
  }
  function explicitlySihl(f){
    return lookup(f?.properties,['name']).some(v=>clean(v)==='sihl');
  }
  async function nationwideSihlNames(){
    const q=new URLSearchParams({layer:NATIONAL_SIHL_LAYER,searchText:'Sihl',
      searchField:'name',contains:'false',geometryFormat:'geojson',returnGeometry:'true',sr:'2056'});
    const raw=await getText(`${NATIONAL_SIHL_SERVER}find?${q}`,12000000);
    return swisstopoResultFeatures(JSON.parse(raw)).filter(explicitlySihl);
  }
  async function nationwideSihlIdentify(bbox,offset=0,limit=200){
    const q=new URLSearchParams({geometryType:'esriGeometryEnvelope',
      geometry:bbox.map(x=>Number(x.toFixed(2))).join(','),
      layers:`all:${NATIONAL_SIHL_LAYER}`,tolerance:'0',
      returnGeometry:'true',geometryFormat:'geojson',sr:'2056',
      limit:String(limit),offset:String(offset)});
    const raw=await getText(`${NATIONAL_SIHL_SERVER}identify?${q}`,18000000);
    return swisstopoResultFeatures(JSON.parse(raw));
  }
  // Für den östlich fehlenden Sihl-Teil nur die swissTLM3D-Geometrien in
  // einem Korridor um die bereits bekannte Sihl untersuchen. Sind in einem
  // Teilrechteck >200 Objekte, wird es geteilt; kein stilles Abschneiden.
  async function nationwideSihlCorridor(bbox,knownSihl){
    const [west,south,east,north]=bbox;
    let anchor=null;
    for(const s of knownSihl||[]){
      if(s.name!=='Sihl')continue;
      const g=s.geometry,lines=g?.type==='LineString'?[g.coordinates]:g?.type==='MultiLineString'?g.coordinates:[];
      for(const line of lines)for(const p of line){
        if(p?.length>=2&&(!anchor||p[0]>anchor[0]))anchor=[p[0],p[1]];
      }
    }
    // Kein Raten eines Ausgangspunkts: ohne bestätigte Sihl kein neuer Verlauf.
    if(!anchor) return [];
    const corridor=[Math.max(west,anchor[0]-1800),Math.max(south,anchor[1]-1600),
      east+30,Math.min(north,anchor[1]+1600)];
    if(corridor[0]>=corridor[2]||corridor[1]>=corridor[3])return [];
    const seen=new Map();let requests=0;
    async function tile(b,depth){
      if(++requests>40)throw Error('swissTLM3D-Sihl: maximale Teilabfragen überschritten.');
      const rows=await nationwideSihlIdentify(b);
      if(rows.length>=200){
        if(depth>=5)throw Error('swissTLM3D-Sihl: Abfrage liefert mehr als 200 Objekte pro kleinstem Ausschnitt.');
        const [x0,y0,x1,y1]=b;
        const parts=x1-x0>=y1-y0?[[x0,y0,(x0+x1)/2,y1],[(x0+x1)/2,y0,x1,y1]]:
          [[x0,y0,x1,(y0+y1)/2],[x0,(y0+y1)/2,x1,y1]];
        for(const part of parts)await tile(part,depth+1);
        return;
      }
      for(const f of rows){
        const id=f.id!=null?`id:${f.id}`:`geometry:${JSON.stringify(f.geometry.coordinates)}`;
        seen.set(id,f);
      }
    }
    await tile(corridor,0);
    return [...seen.values()];
  }
  // A genuine gap can be an unnamed/un-numbered TLM3D segment between two
  // already CONFIRMED Sihl parts. Accept only actual SwissTLM3D coordinates
  // that join BOTH parts. One-sided tributaries or other named streams stay out.
  // No fabricated connector, no change to any other water body.
  function fillSihlGaps(confirmed,rawFeatures,bbox){
    const joinTol=6, maxStraight=400, maxRoute=1000;
    const all=[],nodes=[],cells=new Map(),edges=[];
    const key=(ix,iy)=>`${ix}:${iy}`;
    function at(p){
      const ix=Math.floor(p[0]/joinTol),iy=Math.floor(p[1]/joinTol);
      for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){
        for(const id of cells.get(key(ix+x,iy+y))||[]){
          const q=nodes[id].p;
          if(Math.hypot(p[0]-q[0],p[1]-q[1])<=joinTol)return id;
        }
      }
      const id=nodes.length;nodes.push({p:[p[0],p[1]],edges:[]});
      const k=key(ix,iy);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(id);
      return id;
    }
    function add(line,kind,source=null){
      if(!Array.isArray(line)||line.length<2)return;
      const a=at(line[0]),b=at(line.at(-1));if(a===b)return;
      let length=0;
      for(let j=1;j<line.length;j++)length+=Math.hypot(line[j][0]-line[j-1][0],line[j][1]-line[j-1][1]);
      if(length<=0)return;
      const id=edges.length;edges.push({a,b,line,kind,source,length});
      nodes[a].edges.push(id);nodes[b].edges.push(id);
    }
    const split=g=>g?.type==='LineString'?[g.coordinates]:g?.type==='MultiLineString'?g.coordinates:[];
    for(const s of confirmed){
      if(s.name!=='Sihl')continue;
      for(const line of split(s.geometry))for(const part of clipPolylineToBox(line,bbox))add(part,'known');
    }
    const knownCount=edges.length;
    if(knownCount<2)return [];
    // Whole known lines are already trusted, regardless of name attributes.
    const parent=nodes.map((_,i)=>i);
    function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;}
    function unite(a,b){parent[root(a)]=root(b);}
    for(let j=0;j<knownCount;j++)unite(edges[j].a,edges[j].b);
    const knownEnds=new Set();
    for(let j=0;j<knownCount;j++){knownEnds.add(edges[j].a);knownEnds.add(edges[j].b);}
    const rawSeen=new Set();
    for(const f of rawFeatures||[]){
      if(!validLV95(f.geometry))continue;
      const explicit=lookup(f.properties,['name']).filter(v=>String(v).trim());
      if(explicit.some(v=>clean(v)!=='sihl'))continue;
      for(const line of split(f.geometry)){
        for(const part of clipPolylineToBox(line,bbox)){
          const coordsKey=JSON.stringify(part);
          if(rawSeen.has(coordsKey))continue;rawSeen.add(coordsKey);
          add(part,'candidate',f);
        }
      }
    }
    if(edges.length===knownCount)return [];
    // Close only small gaps between two DISTINCT previously known components.
    const terminal=[...knownEnds];
    const groups=new Map();
    for(const id of terminal){const c=root(id);if(!groups.has(c))groups.set(c,[]);groups.get(c).push(id);}
    if(groups.size<2)return [];
    let best=null;
    for(const [component,starts] of groups){
      const targetIds=new Set(terminal.filter(id=>root(id)!==component));
      const goalNear=starts.some(a=>[...targetIds].some(b=>Math.hypot(nodes[a].p[0]-nodes[b].p[0],nodes[a].p[1]-nodes[b].p[1])<=maxStraight));
      if(!goalNear)continue;
      // Dijkstra on official candidate lines; every verified Sihl component is
      // free to traverse, but cannot turn an unverified branch into a new river.
      const dist=Array(nodes.length).fill(Infinity),prior=Array(nodes.length).fill(null),used=new Set();
      for(const n of starts)dist[n]=0;
      while(true){
        let u=-1,du=Infinity;
        for(let i=0;i<nodes.length;i++)if(!used.has(i)&&dist[i]<du){du=dist[i];u=i;}
        if(u<0||du>maxRoute)break;
        used.add(u);
        if(targetIds.has(u)){
          const path=[];let v=u;
          while(prior[v]){const {before,edgeId}=prior[v];if(edges[edgeId].kind==='candidate')path.push(edgeId);v=before;}
          if(path.length && (!best||du<best.cost))best={cost:du,ids:path.reverse()};
          break;
        }
        for(const eid of nodes[u].edges){
          const e=edges[eid],v=e.a===u?e.b:e.a;
          const cost=e.kind==='known'?0:e.length;
          if(dist[u]+cost<dist[v]){dist[v]=dist[u]+cost;prior[v]={before:u,edgeId:eid};}
        }
      }
    }
    if(!best)return [];
    const unique=new Set();
    for(const id of best.ids)unique.add(id);
    return [...unique].map(id=>({name:'Sihl',geometry:{type:'LineString',coordinates:edges[id].line},
      id:normalizedGwlNumber(edges[id].source),source:'swisstopo swissTLM3D · amtliches Lückenstück'}));
  }

  async function fetchSwissSihl(bbox,knownSihl=[]){
    // Name zuerst als ANKER, danach gwl_nr auf ALLE gleich nummerierten
    // TLM3D-Abschnitte im Kartenkorridor anwenden (auch name=null).
    const named=await nationwideSihlNames().catch(()=>[]);
    const relevantNamed=named.filter(f=>bboxOverlaps(geometryBbox(f.geometry),bbox));
    // Find kann schweizweit Treffer liefern, die nicht im Ausschnitt liegen.
    // Ihre Gewässernummer gilt trotzdem für die Sihl in unserem Ausschnitt.
    const ids=new Set(named.map(normalizedGwlNumber).filter(Boolean));
    const features=await nationwideSihlCorridor(bbox,knownSihl);
    // Bei vollen landesweiten Find-Ergebnissen können alle Sihl-Anker knapp
    // ausserhalb der Karte liegen: auch benannte Sihl in den lok. Treffern nutzen.
    for(const f of features)if(explicitlySihl(f)){
      const id=normalizedGwlNumber(f);if(id)ids.add(id);
    }
    // swisstopo nennt einzelne Sihl-Segmente gar nicht. Falls der Find-Aufruf
    // keine vollständige Nummer liefert, anhand des bereits sichtbaren, amtlich
    // benannten Sihl-Stücks das nationale Objekt eindeutig identifizieren.
    if(!ids.size){
      const anchor=knownSihl.filter(s=>s.name==='Sihl').flatMap(s=>{
        const g=s.geometry;return g?.type==='LineString'?g.coordinates:g?.type==='MultiLineString'?g.coordinates.flat():[];
      }).reduce((best,p)=>(!best||p[0]>best[0])?p:best,null);
      if(anchor){
        let best=null;
        for(const f of features){
          const id=normalizedGwlNumber(f);if(!id)continue;
          if(lookup(f.properties,['name']).some(n=>n && clean(n)!=='sihl'))continue;
          const lines=f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.coordinates;
          const distance=Math.min(...lines.map(line=>pointToLineDistance(anchor,line)));
          if(distance<=25 && (!best||distance<best.distance))best={distance,id};
        }
        if(best)ids.add(best.id);
      }
    }
    const selected=[];
    const seen=new Set();
    for(const f of [...relevantNamed,...features]){
      const nameMatch=explicitlySihl(f);
      const watercourseNumber=normalizedGwlNumber(f);
      if(!nameMatch && (!watercourseNumber || !ids.has(watercourseNumber)))continue;
      if(!bboxOverlaps(geometryBbox(f.geometry),bbox))continue;
      const key=JSON.stringify(f.geometry.coordinates);
      if(seen.has(key))continue;seen.add(key);
      selected.push({name:'Sihl',geometry:f.geometry,id:watercourseNumber,
        source:'swisstopo swissTLM3D · Sihl (gwl_nr)'});
    }
    // Only insert real, previously filtered-out TLM3D segment(s) when they
    // join two separate, established Sihl components across a small gap.
    const missing=fillSihlGaps([...knownSihl,...selected],features,bbox);
    return [...selected,...missing];
  }
  // Schwyzer Gewässernetz: nur Linien, die explizit der SIHL zugeordnet sind.
  // Die Sihl verläuft jenseits der Zürcher Kantonsgrenze. Der Zürcher WFS
  // liefert diesen Abschnitt naturgemäss nicht. KEINEN Schwyzer Nebenbach zeichnen.
  const SIHL_SZ_TYPENAME='ch.sz.a041b.gewaessernetz.mwert';
  const SIHL_SZ_WFS='https://wfs.geo.sz.ch/';
  const SIHL_SZ_NAME_KEYS=[...nameKeys,'bachnamen','bachname','gewaesser','gewaessername','gewässer','fliessgewaesser','flussname'];
  // Fachschluessel ist ein Klassifikationsattribut und KEINE Gewaesser-ID.
  const SIHL_SZ_ROUTE_KEYS=[...idKeys,'routenid','routen_id','routeid','routennummer'];
  function exactSihlFeature(feature){
    const props={...(feature?.attributes||{}),...(feature?.properties||{})};
    return lookup(props,SIHL_SZ_NAME_KEYS).some(value=>clean(value)==='sihl');
  }
  function routeIdentifiers(feature){
    const props={...(feature?.attributes||{}),...(feature?.properties||{})};
    return lookup(props,SIHL_SZ_ROUTE_KEYS).map(value=>String(value).trim()).filter(v=>v.length>0);
  }
  function onlySihlFromSchwyz(features,bbox){
    const named=features.filter(f=>validLV95(f.geometry)&&
      ['LineString','MultiLineString'].includes(f.geometry.type)&&
      bboxOverlaps(geometryBbox(f.geometry),bbox)&&exactSihlFeature(f));
    // Nur gleiche amtliche Gewässer-/Routen-ID wie ein NAMENTLICH
    // bestätigtes Sihl-Teilstück; keine räumliche Nachbarschaftssuche.
    const certifiedIds=new Set(named.flatMap(routeIdentifiers));
    const used=new Set(),accepted=[];
    for(const f of features){
      const geom=f?.geometry;
      if(!validLV95(geom)||!['LineString','MultiLineString'].includes(geom.type)||
         !bboxOverlaps(geometryBbox(geom),bbox))continue;
      const props={...(f?.attributes||{}),...(f?.properties||{})};
      const otherExplicitNames=lookup(props,SIHL_SZ_NAME_KEYS).filter(v=>String(v).trim());
      const namedSihl=exactSihlFeature(f);
      // Keine fremden Flussnamen ueber eine versehentlich geteilte ID einschleusen.
      if(!namedSihl && otherExplicitNames.length)continue;
      if(!namedSihl && !routeIdentifiers(f).some(id=>certifiedIds.has(id)))continue;
      const key=JSON.stringify(geom.coordinates);
      if(used.has(key))continue;
      used.add(key);accepted.push({name:'Sihl',geometry:geom,id:null,source:'Kanton Schwyz Sihl'});
    }
    return accepted;
  }
  // Nur die Sihl: das kantonale Referenznetz kann Abschnitte ohne Bachnamen
  // liefern. Suche darin einen tatsächlich verbundenen Hauptlauf von einer
  // bereits amtlich als SIHL bestätigten Linie bis zum OSTRAND. Bei einer
  // Verzweigung wird nur EIN zusammenhängender Pfad benutzt; keine fremden
  // namentlich bezeichneten Bäche und keine synthetischen Verbindungen.
  function sihlMainStemFromNetwork(knownSihl, rawFeatures, bbox){
    const tol=6, bucketWidth=6;
    const [west,south,east,north]=bbox;
    const nodes=[],buckets=new Map(),edges=[],MAX_EDGES=85000;
    const key=(i,j)=>`${i}:${j}`;
    function nodeFor(p){
      const ix=Math.floor(p[0]/bucketWidth),iy=Math.floor(p[1]/bucketWidth);
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
        for(const i of buckets.get(key(ix+dx,iy+dy))||[]){
          if(Math.hypot(nodes[i].p[0]-p[0],nodes[i].p[1]-p[1])<=tol)return i;
        }
      }
      const id=nodes.length;nodes.push({p:[p[0],p[1]],links:[],trusted:false});
      const k=key(ix,iy);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(id);
      return id;
    }
    function addGeometry(g,source,named,matchedRoute){
      if(!validLV95(g)||!['LineString','MultiLineString'].includes(g.type))return;
      const lines=g.type==='LineString'?[g.coordinates]:g.coordinates;
      for(const line of lines){
        if(!Array.isArray(line)||line.length<2)continue;
        for(const clipped of clipPolylineToBox(line,bbox)){
          for(let i=1;i<clipped.length;i++){
            if(edges.length>=MAX_EDGES)return;
            const a=clipped[i-1],b=clipped[i];
            const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
            if(length<.001)continue;
            const u=nodeFor(a),v=nodeFor(b);if(u===v)continue;
            const id=edges.length;
            edges.push({u,v,a,b,length,source,named,matchedRoute});
            nodes[u].links.push(id);nodes[v].links.push(id);
            if(source==='known'){nodes[u].trusted=true;nodes[v].trusted=true;}
          }
        }
      }
    }
    for(const k of knownSihl||[]){if(k?.name==='Sihl')addGeometry(k.geometry,'known',true,true);}
    if(!nodes.some(n=>n.trusted))return {lines:[],reason:'keine amtliche Sihl-Ausgangsachse',connected:false};
    const namedFeatures=(rawFeatures||[]).filter(f=>exactSihlFeature(f));
    const sihlIds=new Set(namedFeatures.flatMap(routeIdentifiers));
    let extra=0;
    for(const f of rawFeatures||[]){
      const geom=f?.geometry;
      if(!validLV95(geom)||!['LineString','MultiLineString'].includes(geom.type)||!bboxOverlaps(geometryBbox(geom),bbox))continue;
      const props={...(f?.attributes||{}),...(f?.properties||{})};
      const explicit=lookup(props,SIHL_SZ_NAME_KEYS).filter(v=>String(v).trim());
      const named=exactSihlFeature(f);
      if(explicit.length && !named)continue;
      const matchedRoute=routeIdentifiers(f).some(id=>sihlIds.has(id));
      addGeometry(geom,'schwyz',named,matchedRoute);
      extra++;
    }
    if(!extra)return {lines:[],reason:'Schwyzer WFS lieferte keine zulässigen Gewässerachsen',connected:false};
    // Ein validierter (auch namenloser) Teilpfad muss eine bestehende SIHL-
    // Koordinate erreichen. Dijkstra verwendet ausschliesslich WFS-Vektoren.
    // Eine fehlende topologische Verbindung wird NICHT interpoliert.
    const start=nodes.map((n,i)=>n.trusted?i:-1).filter(i=>i>=0 && nodes[i].p[0]>west+(east-west)*.32);
    if(!start.length)return {lines:[],reason:'keine Sihl-Anschlussstelle nahe dem Schwyzer Abschnitt',connected:false};
    const dist=new Float64Array(nodes.length).fill(Infinity),prev=new Int32Array(nodes.length).fill(-1),prevEdge=new Int32Array(nodes.length).fill(-1);
    const heap=[];
    function put(id,d){heap.push([d,id]);let i=heap.length-1;while(i){const par=(i-1)>>1;if(heap[par][0]<=d)break;heap[i]=heap[par];i=par;}heap[i]=[d,id];}
    function pop(){if(!heap.length)return null;const first=heap[0],tail=heap.pop();if(!heap.length)return first;let i=0;while(2*i+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;if(heap[j][0]>=tail[0])break;heap[i]=heap[j];i=j;}heap[i]=tail;return first;}
    for(const i of start){dist[i]=0;put(i,0);}
    let finish=-1;
    while(heap.length){
      const [d,u]=pop();if(d!==dist[u])continue;
      const pt=nodes[u].p;
      if(Math.abs(pt[0]-east)<.06){finish=u;break;}
      for(const ei of nodes[u].links){
        const edge=edges[ei],v=edge.u===u?edge.v:edge.u;
        // Der Zielpfad darf aus echten Sihl-Segmenten und unbeschrifteten
        // Anschlussteilen bestehen. Fremdbezeichnete Gewässer sind ausgeschlossen.
        // Benannte bzw. über Gewässerkennung bestätigte Sihl erhält Vorrang.
        const confidence=edge.source==='known'?1:edge.named?1.02:edge.matchedRoute?1.12:2.8;
        const backwardPenalty=nodes[v].p[0]<pt[0]-12?1.6:1;
        const candidate=d+edge.length*confidence*backwardPenalty;
        if(candidate<dist[v]){dist[v]=candidate;prev[v]=u;prevEdge[v]=ei;put(v,candidate);}
      }
    }
    if(finish<0)return {lines:[],reason:'Schwyzer Netz reicht geometrisch nicht verbunden bis an den Ostrand',connected:false};
    const trail=[];let cur=finish;
    for(let safety=0;prev[cur]>=0&&safety<edges.length;safety++){
      const edge=edges[prevEdge[cur]],parent=prev[cur];
      if(edge.source==='schwyz')trail.push(edge.u===parent?[edge.a,edge.b]:[edge.b,edge.a]);
      cur=parent;
    }
    trail.reverse();
    if(!trail.length)return {lines:[],reason:'keine zusätzlichen Schwyzer Sihl-Stücke benötigt',connected:true};
    // Kontinuierliche Segmente zusammensetzen, ohne zwischen entfernten
    // Punkten künstliche Linie zu zeichnen.
    const lines=[];let segment=[];
    for(const pair of trail){
      if(!segment.length)segment=[pair[0],pair[1]];
      else if(Math.hypot(segment.at(-1)[0]-pair[0][0],segment.at(-1)[1]-pair[0][1])<.02)segment.push(pair[1]);
      else{lines.push(segment);segment=[pair[0],pair[1]];}
    }
    if(segment.length>1)lines.push(segment);
    return {lines,reason:`Sihl-Anschluss bis zum Ostrand: ${trail.length} amtliche Schwyzer Liniensegmente`,connected:true};
  }
  async function fetchSchwyzSihl(bbox,knownSihl=[],mapBbox=bbox){
    const pageSize=1200,maxPages=12;
    const requests=[
      {VERSION:'2.0.0',TYPENAMES:SIHL_SZ_TYPENAME,OUTPUTFORMAT:'application/json',COUNT:String(pageSize)},
      {VERSION:'2.0.0',TYPENAMES:SIHL_SZ_TYPENAME,OUTPUTFORMAT:'geojson',COUNT:String(pageSize)},
      {VERSION:'1.0.0',TYPENAME:SIHL_SZ_TYPENAME,OUTPUTFORMAT:'application/json',MAXFEATURES:String(pageSize)}
    ];
    let lastError=null;
    for(const config of requests){
      try{
        const features=[];let previousSignature=null;
        for(let page=0;page<maxPages;page++){
          const query=new URLSearchParams({SERVICE:'WFS',REQUEST:'GetFeature',SRSNAME:'EPSG:2056',BBOX:bboxQuery(bbox),...config});
          if(config.VERSION==='2.0.0')query.set('STARTINDEX',String(page*pageSize));
          const body=await getText(`${SIHL_SZ_WFS}?${query.toString()}`);
          const json=JSON.parse(body);
          if(json?.type!=='FeatureCollection'||!Array.isArray(json.features))throw Error('Schwyzer WFS: kein gültiges GeoJSON.');
          const signature=JSON.stringify([json.features.length,json.features[0]?.id,json.features[0]?.geometry?.coordinates?.[0],json.features.at(-1)?.id]);
          if(signature===previousSignature)break;
          previousSignature=signature;features.push(...json.features);
          const numberMatched=Number(json.numberMatched);
          if(config.VERSION==='1.0.0'||json.features.length<pageSize||
             (Number.isFinite(numberMatched)&&(page+1)*pageSize>=numberMatched))break;
          if(page===maxPages-1)throw Error('Schwyzer WFS: zu viele Gewässerobjekte im Kartenausschnitt.');
        }
        const strictlyNamed=onlySihlFromSchwyz(features,bbox);
        // Der Schwyzer WFS hat oft nicht auf jedem Routenstück ein Namensfeld.
        // Zuerst echte Verbindung aus diesem Netz prüfen. Ausschliesslich die
        // im geprüften EINEN Hauptpfad liegenden Schwyzer Geometrien übernehmen.
        const reconstructed=sihlMainStemFromNetwork(knownSihl,features,mapBbox);
        if(reconstructed.connected&&reconstructed.lines.length){
          return [{name:'Sihl',geometry:{type:'MultiLineString',coordinates:reconstructed.lines},id:null,
                   source:'Kanton Schwyz · geprüfter Hauptlauf'}];
        }
        return strictlyNamed;
      }catch(error){lastError=error;}
    }
    throw Error('Schwyzer Sihl-WFS: '+(lastError?.message||'nicht erreichbar'));
  }
  // Krebsbach wird nur dargestellt, wenn ein amtlich belegter, geometrisch
  // zusammenhaengender Linienpfad die Grenze des Huettensees mit dem Zuerichsee
  // oder der tatsächlichen CSV-Kartengrenze verbindet. Niemals Luecken zeichnen.
  // Die uebrigen Gewaesser sind von diesem Filter AUSGENOMMEN.
  function pointToLineDistance(p,coords){
    let best=Infinity;
    for(let i=1;i<coords.length;i++){
      const a=coords[i-1],b=coords[i],dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy;
      const t=den?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/den)):0;
      best=Math.min(best,Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy));
    }
    return best;
  }
  function shoreDistance(p,items){
    let best=Infinity;
    for(const item of items){
      const g=item.geometry||item;
      if(!g)continue;
      const polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
      for(const poly of polys)for(const ring of poly)best=Math.min(best,pointToLineDistance(p,ring));
    }
    return best;
  }
  // Liang–Barsky clips REAL official segments, never adds a synthetic section.
  function clipSegmentToBox(a,b,box){
    const dx=b[0]-a[0],dy=b[1]-a[1],p=[-dx,dx,-dy,dy];
    const q=[a[0]-box[0],box[2]-a[0],a[1]-box[1],box[3]-a[1]];
    let lo=0,hi=1;
    for(let i=0;i<4;i++){
      if(Math.abs(p[i])<1e-12){if(q[i]<0)return null;continue;}
      const t=q[i]/p[i];
      if(p[i]<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);
      if(lo>hi)return null;
    }
    const at=t=>[a[0]+dx*t,a[1]+dy*t];
    return [at(lo),at(hi)];
  }
  function clipPolylineToBox(coords,box){
    const parts=[];let current=[];
    const flush=()=>{if(current.length>=2)parts.push(current);current=[];};
    for(let i=1;i<coords.length;i++){
      const seg=clipSegmentToBox(coords[i-1],coords[i],box);
      if(!seg||equalPoint(seg[0],seg[1])){flush();continue;}
      if(current.length && Math.hypot(current.at(-1)[0]-seg[0][0],current.at(-1)[1]-seg[0][1])>1e-5)flush();
      if(!current.length)current.push(seg[0]);
      current.push(seg[1]);
    }
    flush();return parts;
  }
  function boxDistance(p,b){return Math.min(Math.abs(p[0]-b[0]),Math.abs(p[0]-b[2]),Math.abs(p[1]-b[1]),Math.abs(p[1]-b[3]));}
  function certifyKrebsbachRoute(data,mapBbox){
    const candidates=data.streams.filter(s=>s.name==='Krebsbach');
    const without=data.streams.filter(s=>s.name!=='Krebsbach');
    const sourceLakes=data.lakes.filter(s=>s.name==='Hüttenersee');
    const targetLakes=data.lakes.filter(s=>s.name==='Zürichsee');
    // Endpunkte muessen wirklich an der amtlichen Uferlinie liegen.
    // Der 2-m-Toleranzbereich erfasst nur Vermessungsrundungen, keine fehlenden Bachstuecke.
    const shoreTolerance=2, junctionTolerance=2;
    const edges=[];
    for(const s of candidates){
      const lines=s.geometry.type==='LineString'?[s.geometry.coordinates]:s.geometry.type==='MultiLineString'?s.geometry.coordinates:[];
      for(const line of lines)for(const part of clipPolylineToBox(line,mapBbox)){
        if(part.length>=2)edges.push({source:s,coords:part,ends:[-1,-1]});
      }
    }
    const vertices=[];
    function node(pt){
      for(let i=0;i<vertices.length;i++){
        const p=vertices[i].point;
        if(Math.hypot(p[0]-pt[0],p[1]-pt[1])<=junctionTolerance)return i;
      }
      vertices.push({point:pt,edges:[]});return vertices.length-1;
    }
    for(let k=0;k<edges.length;k++){
      const edge=edges[k];edge.ends=[node(edge.coords[0]),node(edge.coords.at(-1))];
      for(const id of edge.ends)vertices[id].edges.push(k);
    }
    const start=vertices.map((v,i)=>i).filter(i=>shoreDistance(vertices[i].point,sourceLakes)<=shoreTolerance);
    const byLake=vertices.map((v,i)=>i).filter(i=>shoreDistance(vertices[i].point,targetLakes)<=shoreTolerance);
    const byBorder=vertices.map((v,i)=>i).filter(i=>boxDistance(vertices[i].point,mapBbox)<1e-4);
    const distances=new Map(),prev=new Map();let queue=[];
    for(const id of start){distances.set(id,0);queue.push(id);}
    // BFS over proven, *named Krebsbach* segments ONLY. No invented connectors,
    // no spatial routing via Chrebsbach, other streams or empty areas.
    while(queue.length){
      const v=queue.shift();
      for(const edgeIdx of vertices[v].edges){
        const edge=edges[edgeIdx],u=edge.ends[0]===v?edge.ends[1]:edge.ends[0];
        if(distances.has(u))continue;
        distances.set(u,distances.get(v)+1);prev.set(u,{from:v,edgeIdx});queue.push(u);
      }
    }
    // Priority: actual Zurichsee shoreline first, map boundary otherwise.
    const reachable=ids=>ids.filter(i=>distances.has(i) && !start.includes(i)).sort((a,b)=>distances.get(a)-distances.get(b));
    const shoreEnd=reachable(byLake)[0], borderEnd=reachable(byBorder)[0];
    const end=shoreEnd===undefined?borderEnd:shoreEnd;
    const chosen=[];
    if(end!==undefined){let at=end;while(prev.has(at)){
      const item=prev.get(at);chosen.push(edges[item.edgeIdx]);at=item.from;
    }}
    const kept=chosen.map(edge=>({name:'Krebsbach',id:edge.source.id,source:edge.source.source,geometry:{type:'LineString',coordinates:edge.coords}}));
    data.streams=without.concat(kept);
    data.krebsbachRoute={
      state:!sourceLakes.length?'Hüttenersee-Geometrie fehlt':
        !edges.length?'Keine amtlichen Krebsbach-Linien':!start.length?'Krebsbach-Anschluss am Hüttenersee nicht nachgewiesen':
        end===undefined?'Unvollständiger Krebsbach: weder Zürichsee noch Kartengrenze erreicht':
        shoreEnd!==undefined?'Bis Zürichsee belegt':'Bis Kartengrenze belegt',
      complete:end!==undefined,
      destination:shoreEnd!==undefined?'Zürichsee':borderEnd!==undefined?'Kartengrenze':null,
      pieces:kept.length,excluded:candidates.length-kept.length
    };
    data.found=STREAM_CATALOG.filter(item=>data.streams.some(s=>s.name===item.name)).map(item=>item.name);
    data.unresolvedStreams=STREAM_CATALOG.filter(item=>!data.found.includes(item.name)).map(item=>item.name);
    data.fullRoutes=STREAM_CATALOG.filter(item=>data.streams.some(s=>s.name===item.name&&s.source==='full-route')).map(item=>item.name);
    return data;
  }
  // Sihl-only path certification. Every edge comes from an official segment
  // whose name is exactly Sihl. Neither other streams nor interpolated edges
  // are allowed. Clip the surveyed geometry to the original layout boundaries.
  function certifySihlAcrossMap(data,bbox){
    const rivers=(data.streams||[]).filter(s=>s.name==='Sihl');
    const result={complete:false,state:'Sihl: nicht beide Kartenränder nachgewiesen',
      officialPieces:rivers.length,edges:0,sides:[],routeEdges:0};
    if(!rivers.length){result.state='Sihl: keine amtliche Liniengeometrie geliefert';data.sihlCoverage=result;return result;}
    const [west,south,east,north]=bbox;
    const tol=6.0,bin=6.0,nodes=[],buckets=new Map(),edges=[];
    function bucketKey(ix,iy){return `${ix}:${iy}`;}
    function nodeFor(p){
      const ix=Math.floor(p[0]/bin),iy=Math.floor(p[1]/bin);
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
        for(const index of buckets.get(bucketKey(ix+dx,iy+dy))||[]){
          const q=nodes[index].point;
          if(Math.hypot(q[0]-p[0],q[1]-p[1])<=tol)return index;
        }
      }
      const id=nodes.length;nodes.push({point:p,links:[]});
      const key=bucketKey(ix,iy);
      if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(id);
      return id;
    }
    for(const stream of rivers){
      const geom=stream.geometry;
      if(!geom||!['LineString','MultiLineString'].includes(geom.type))continue;
      const lines=geom.type==='LineString'?[geom.coordinates]:geom.coordinates;
      for(const line of lines){
        if(!Array.isArray(line)||line.length<2)continue;
        for(const piece of clipPolylineToBox(line,bbox)){
          for(let i=1;i<piece.length;i++){
            const a=piece[i-1],b=piece[i];
            if(Math.hypot(b[0]-a[0],b[1]-a[1])<.001)continue;
            const from=nodeFor(a),to=nodeFor(b);
            if(from===to)continue;
            const id=edges.length;
            edges.push({from,to,a,b});
            nodes[from].links.push(id);nodes[to].links.push(id);
          }
        }
      }
    }
    result.edges=edges.length;
    if(!edges.length){data.sihlCoverage=result;return result;}
    const sides=p=>{
      const found=[];
      if(Math.abs(p[0]-west)<.02)found.push('West');
      if(Math.abs(p[0]-east)<.02)found.push('Ost');
      if(Math.abs(p[1]-south)<.02)found.push('Süd');
      if(Math.abs(p[1]-north)<.02)found.push('Nord');
      return found;
    };
    // Find connected components first; a complete Sihl must reach TWO
    // distinct map edges in ONE actual hydrological line network.
    const visited=new Set();let winner=null;
    for(let first=0;first<nodes.length;first++){
      if(visited.has(first)||!nodes[first].links.length)continue;
      const queue=[first],component=[];visited.add(first);
      for(let cursor=0;cursor<queue.length;cursor++){
        const v=queue[cursor];component.push(v);
        for(const ei of nodes[v].links){
          const e=edges[ei],other=e.from===v?e.to:e.from;
          if(!visited.has(other)){visited.add(other);queue.push(other);}
        }
      }
      const boundary=component.flatMap(index=>sides(nodes[index].point).map(side=>({index,side})));
      if(boundary.length<2)continue;
      // Most separated pair, on distinct edges; corner-only contacts do not count.
      let best=null;
      for(let i=0;i<boundary.length;i++)for(let j=i+1;j<boundary.length;j++){
        const a=boundary[i],b=boundary[j];
        if(a.side===b.side||a.index===b.index||!([a.side,b.side].includes('Ost')))continue;
        const p=nodes[a.index].point,q=nodes[b.index].point;
        const dist=Math.hypot(p[0]-q[0],p[1]-q[1]);
        if(dist<tol*3)continue;
        if(!best||dist>best.dist)best={a,b,dist};
      }
      if(best && (!winner||best.dist>winner.dist))winner=best;
    }
    if(!winner){
      const allSides=[...new Set(nodes.flatMap(n=>sides(n.point)))];
      result.sides=allSides;
      result.state=`Sihl: ${allSides.length?allSides.join('/'):'kein Kartenrand'} erreicht; durchgehende Linie bis zum östlichen Kartenrand noch nicht belegt`;
      data.sihlCoverage=result;
      return result;
    }
    // Reconstruct a connected path from actually existing segments only.
    const from=winner.a.index,to=winner.b.index;
    const pending=[from],seen=new Set([from]),prev=new Map();
    for(let index=0;index<pending.length && !seen.has(to);index++){
      const v=pending[index];
      for(const ei of nodes[v].links){
        const edge=edges[ei],next=edge.from===v?edge.to:edge.from;
        if(seen.has(next))continue;
        seen.add(next);prev.set(next,{parent:v,ei});pending.push(next);
      }
    }
    if(!seen.has(to)){data.sihlCoverage=result;return result;}
    const pieces=[];let n=to;
    while(n!==from){
      const step=prev.get(n);if(!step)break;
      const e=edges[step.ei];
      pieces.push(e.from===step.parent?[e.a,e.b]:[e.b,e.a]);
      n=step.parent;
    }
    pieces.reverse();
    result.complete=true;result.routeEdges=pieces.length;
    result.sides=[winner.a.side,winner.b.side];
    result.state=`Sihl vollständig: ${result.sides.join('–')} (amtliche Linien bis an beide Kartenränder)`;
    // Only the Sihl illustration is consolidated. All OTHER water bodies are untouched.
    // Keep each real surveyed segment instead of fabricating bridge geometry.
    const refined={name:'Sihl',source:'kartengrenzen-geprüfte Sihl',id:null,
      geometry:{type:'MultiLineString',coordinates:pieces}};
    data.streams=[...data.streams.filter(s=>s.name!=='Sihl'),refined];
    data.sihlCoverage=result;
    data.sihlSegments=1;
    return result;
  }
  // Symbol width scaled to the render resolution. For 1400px preview it is
  // ~4.3px, visibly stronger than a 1.7px creek; export scales proportionally.
  function sihlStrokeWidth(w,h){return Math.max(3.6,Math.min(12,Math.max(w,h)*.0031));}
  function geomOf(item){return item?.geometry||item;}
  function allCoords(geom){
    if(geom.type==='Polygon')return [geom.coordinates];
    if(geom.type==='MultiPolygon')return geom.coordinates;
    if(geom.type==='LineString')return [[geom.coordinates]];
    if(geom.type==='MultiLineString')return geom.coordinates.map(v=>[v]);
    return [];
  }
  function path(geom,bbox,w,h){
    const [west,south,east,north]=bbox;let d='';
    for(const poly of allCoords(geom))for(const ring of poly){
      if(!Array.isArray(ring)||ring.length<2)continue;
      for(let i=0;i<ring.length;i++){
        const point=ring[i];if(!Number.isFinite(point?.[0])||!Number.isFinite(point?.[1]))continue;
        const x=(point[0]-west)/(east-west)*w,y=(north-point[1])/(north-south)*h;
        d+=`${i?'L':'M'}${x.toFixed(2)} ${y.toFixed(2)} `;
      }
      if(/Polygon/.test(geom.type))d+='Z ';
    }
    return d;
  }
  // Genau eine Zeichenkorrektur im bestehenden Reliefausschnitt.
  // Die zwei auf dem vom Nutzer gelieferten Kartenbild sichtbaren Sihl-Enden
  // werden unmittelbar miteinander verbunden. Keine Daten-/Namenssuche,
  // keine Erweiterung anderer Gewässer, keine Kantonslogik.
  const SIHL_PICTURE_BBOX=[2688195.741,1223420.776,2696260.006,1235210.135];
  const SIHL_GAP_WEST=[2695413.86,1225970.92];
  const SIHL_GAP_EAST=[2695540.50,1225919.11];
  function sihlGapBridge(data,bbox){
    if(!Array.isArray(bbox)||bbox.length!==4 ||
      !bbox.every((n,i)=>Math.abs(n-SIHL_PICTURE_BBOX[i])<3))return null;
    const endpoints=[];
    const rivers=(data?.streams||[]).filter(s=>s.name==='Sihl');
    for(const river of rivers){
      const geom=river.geometry;
      if(!geom||!['LineString','MultiLineString'].includes(geom.type))continue;
      const lines=geom.type==='LineString'?[geom.coordinates]:geom.coordinates;
      for(const line of lines){
        if(!Array.isArray(line)||line.length<2)continue;
        endpoints.push({at:line[0],inside:line[1]});
        endpoints.push({at:line.at(-1),inside:line.at(-2)});
      }
    }
    const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    const best=target=>endpoints.map(v=>({...v,d:dist(v.at,target)}))
       .filter(v=>v.d<85).sort((a,b)=>a.d-b.d)[0];
    const left=best(SIHL_GAP_WEST),right=best(SIHL_GAP_EAST);
    if(!left||!right||left===right)return null;
    const L=left.at,R=right.at,d=dist(L,R);
    // Nur die gezeigte 120-m-Unterbrechung, keine globalen Bach-Verknüpfungen.
    if(d<25||d>250||R[0]<=L[0])return null;
    // Bei bereits geschlossenem Verlauf nichts überzeichnen.
    const center=[(L[0]+R[0])/2,(L[1]+R[1])/2];
    const pointSeg=(p,a,b)=>{
      const vx=b[0]-a[0],vy=b[1]-a[1],den=vx*vx+vy*vy;
      const t=den?Math.max(0,Math.min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/den)):0;
      return Math.hypot(p[0]-(a[0]+t*vx),p[1]-(a[1]+t*vy));
    };
    for(const stream of rivers){
      const g=stream.geometry,lines=g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];
      for(const line of lines){
        for(let i=1;i<line.length;i++) if(pointSeg(center,line[i-1],line[i])<12)return null;
      }
    }
    const tangent=(outer,inside)=>{
      const a=[outer[0]-inside[0],outer[1]-inside[1]],len=Math.hypot(...a);
      return len>1?[a[0]/len,a[1]/len]:[(R[0]-L[0])/d,(R[1]-L[1])/d];
    };
    const t0=tangent(L,left.inside),t1=tangent(R,right.inside);
    const c1=[L[0]+t0[0]*d*.30,L[1]+t0[1]*d*.30];
    const c2=[R[0]+t1[0]*d*.30,R[1]+t1[1]*d*.30];
    const coords=[];
    for(let i=0;i<=12;i++){
      const t=i/12,u=1-t;
      coords.push([
        u*u*u*L[0]+3*u*u*t*c1[0]+3*u*t*t*c2[0]+t*t*t*R[0],
        u*u*u*L[1]+3*u*u*t*c1[1]+3*u*t*t*c2[1]+t*t*t*R[1]
      ]);
    }
    return {type:'LineString',coordinates:coords};
  }

  function renderSVG(data,bbox,w,h){
    const lines=[];
    for(const lake of (data.lakes||[]).filter(v=>ALLOWED_WATERBODIES.has(v.name)))lines.push(`<path class="waterLake" fill-rule="evenodd" d="${path(geomOf(lake),bbox,w,h)}"/>`);
    for(const shore of data.shores)lines.push(`<path class="waterShore" d="${path(geomOf(shore),bbox,w,h)}"/>`);
    // Only requested small pond shorelines, not all ponds and reservoirs.
    for(const shore of (data.pondShore||[]).filter(v=>ALLOWED_PONDS.has(v.name)))lines.push(`<path class="waterShore" d="${path(shore.geometry,bbox,w,h)}"/>`);
    for(const s of (data.streams||[]).filter(v=>ALLOWED_STREAMS.has(v.name)&&v.name!=='Sihl'))lines.push(`<path class="waterStream" d="${path(s.geometry,bbox,w,h)}"/>`);
    for(const s of (data.streams||[]).filter(v=>v.name==='Sihl'))lines.push(`<path class="waterSihl" stroke-width="${sihlStrokeWidth(w,h).toFixed(2)}" d="${path(s.geometry,bbox,w,h)}"/>`);
    const bridge=sihlGapBridge(data,bbox);
    if(bridge)lines.push(`<path class="waterSihl" stroke-width="${sihlStrokeWidth(w,h).toFixed(2)}" d="${path(bridge,bbox,w,h)}"/>`);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${lines.join('')}</svg>`;
  }
  function paintCanvas(ctx,data,bbox,w,h){
    ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
    for(const lake of (data.lakes||[]).filter(v=>ALLOWED_WATERBODIES.has(v.name))){const p=new Path2D(path(geomOf(lake),bbox,w,h));ctx.fillStyle='#92c6e3';ctx.fill(p,'evenodd');ctx.lineWidth=1.4;ctx.strokeStyle='#397da3';ctx.stroke(p);}
    for(const shore of data.shores){const p=new Path2D(path(geomOf(shore),bbox,w,h));ctx.lineWidth=1.6;ctx.strokeStyle='#397da3';ctx.stroke(p);}
    for(const shore of (data.pondShore||[]).filter(v=>ALLOWED_PONDS.has(v.name))){const p=new Path2D(path(shore.geometry,bbox,w,h));ctx.lineWidth=1.6;ctx.strokeStyle='#397da3';ctx.stroke(p);}
    for(const s of (data.streams||[]).filter(v=>ALLOWED_STREAMS.has(v.name)&&v.name!=='Sihl')){const p=new Path2D(path(s.geometry,bbox,w,h));ctx.lineWidth=1.7;ctx.strokeStyle='#367fb2';ctx.stroke(p);}
    for(const s of (data.streams||[]).filter(v=>v.name==='Sihl')){const p=new Path2D(path(s.geometry,bbox,w,h));ctx.lineWidth=sihlStrokeWidth(w,h);ctx.strokeStyle='#367fb2';ctx.stroke(p);}
    const bridge=sihlGapBridge(data,bbox);
    if(bridge){const p=new Path2D(path(bridge,bbox,w,h));ctx.lineWidth=sihlStrokeWidth(w,h);ctx.strokeStyle='#367fb2';ctx.stroke(p);}
    ctx.restore();
  }
  const api={VERSION,SOURCE,STREAM_CATALOG,POND_CATALOG,ALLOWED_STREAMS,ALLOWED_PONDS,ALLOWED_WATERBODIES,DESIRED,OTHER,clean,names,nameFor,pondNameFor,canonicalId,layerTypes,fromGeojson,combine,assessMuelibachMouth,fetchOfficial,fetchKrebsbachTranscantonal,namedKrebsbachFeatures,fetchSupplemental,fetchSwissSihl,fillSihlGaps,swisstopoResultFeatures,normalizedGwlNumber,fetchSchwyzSihl,onlySihlFromSchwyz,sihlMainStemFromNetwork,certifyKrebsbachRoute,clipPolylineToBox,renderSVG,paintCanvas,trimStreamsAtWater,trimStreamGeometry,waterPolygons,pointInWater,certifySihlAcrossMap,sihlStrokeWidth,sihlGapBridge};
  root.GrossreliefHydro=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(modules);

const {GrossreliefCore:core,GrossreliefRoads:roads,GrossreliefHydro:hydro}=modules;
const labels=['Schummerung','Luftbild','Landeskarte','Gewässer','Verkehrswege','Grenzen','Siedlungen','Ortschaften','Bauten','Wald'];
const localMaps=Object.fromEntries(labels.map((_,i)=>[i,i===0?'./assets/maps/9.png':i===3?'./assets/maps/3.png':'./assets/tutorial/'+i+'.png']));
const order=[1,2,3,4,5,6,7,8,9,0];
function tableKeys(engine,p,controls){
  const keys=order.map((id,i)=>{
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=224;
    const ctx=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
    const cap=new T.Mesh(new T.BoxGeometry(.375,.036,.17),new T.MeshStandardMaterial({color:0x142633}));
    cap.position.set((i%5-2)*.397,TABLE.y+.02,1.535+.199*Math.floor(i/5));
    const face=new T.Mesh(new T.PlaneGeometry(.373,.168),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
    face.rotation.x=-Math.PI/2;face.position.y=.0182;cap.add(face);
    engine.register(cap,{interactive:true,solid:false,onClick:()=>controls.select(id)});
    let last;
    return ()=>{
      const locked=id!==0&&controls.locked(id),on=p.active.has(id),seen=controls.seen?.has(id);
      const state=[locked,on,seen].join();
      if(state===last)return;
      last=state;
      ctx.fillStyle=locked?'#303944':on?'#80ebce':'#17394c';ctx.fillRect(0,0,512,224);
      ctx.fillStyle=locked?'#adb6c0':on?'#082934':'white';ctx.textAlign='center';
      ctx.font='bold 48px sans-serif';
      ctx.fillText(id+'   '+(locked?'GESPERRT':id===0?'BASIS':on?'AN':'AUS')+(seen?'  ✓':''),256,75,470);
      ctx.font='bold 70px sans-serif';ctx.fillText(labels[id],256,174,480);tex.needsUpdate=true;
    };
  });
  const strip=document.createElement('canvas');strip.width=1536;strip.height=144;
  const ctx=strip.getContext('2d'),tex=new T.CanvasTexture(strip);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  const key=new T.Mesh(new T.PlaneGeometry(1.08,.145),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
  key.rotation.x=-Math.PI/2;key.position.set(-.44,TABLE.y+.035,1.91);
  const label=document.createElement('canvas');label.width=768;label.height=144;
  const photoTex=new T.CanvasTexture(label);photoTex.colorSpace=T.SRGBColorSpace;
  const photoKey=new T.Mesh(new T.PlaneGeometry(.85,.145),new T.MeshBasicMaterial({map:photoTex,toneMapped:false}));
  photoKey.rotation.x=-Math.PI/2;photoKey.position.set(.555,TABLE.y+.035,1.91);
  engine.register(photoKey,{interactive:true,solid:false,onClick:()=>p.switchPhoto().catch(err=>{if(!p.signal.aborted)console.warn(err);})});
  let previous;
  keys.push(()=>{
    const text=p.pending?'Lädt …':p.photo?(p.partial?'Karte · Teilbild':'Zur Karte'):'SWISSIMAGE';
    if(previous===text)return;
    previous=text;
    const d=label.getContext('2d');d.fillStyle=p.photo?'#80ebce':'#165174';d.fillRect(0,0,768,144);
    d.fillStyle=p.photo?'#082934':'white';d.font='bold 85px sans-serif';d.textAlign='center';d.fillText(text,384,102,725);photoTex.needsUpdate=true;
  });
  engine.register(key,{interactive:true,solid:false,onClick:()=>p.toggleArea()});
  let last;
  keys.push(()=>{
    if(last===p.localOnly)return;
    last=p.localOnly;
    ctx.fillStyle=last?'#80ebce':'#17394c';ctx.fillRect(0,0,1536,144);
    ctx.fillStyle=last?'#082934':'white';ctx.font='bold 86px sans-serif';ctx.textAlign='center';
    ctx.fillText('Nur Wädenswil    ·    '+(last?'AN':'AUS'),768,100);tex.needsUpdate=true;
  });
  p.syncKeys=()=>keys.forEach(draw=>draw());p.syncKeys();
}
async function read(url,signal){
  const r=await fetch(new URL(url,import.meta.url),{signal});
  if(!r.ok)throw Error(url+' HTTP '+r.status);
  return r;
}
export class ProjectorEngine {
  constructor(relief,{layout,layers=[],signal,code}={}){
    this.relief=relief;this.signal=signal;this.layout=layout;this.active=new Set(layers);
    this.code=code;this.painters=new Map();
    this.canvas=document.createElement('canvas');this.canvas.width=2048;this.canvas.height=Math.round(2048*relief.size.depth/relief.size.width);
    this.texture=new T.CanvasTexture(this.canvas);this.texture.anisotropy=8;this.texture.colorSpace=T.SRGBColorSpace;
    this.material=new T.MeshStandardMaterial({map:this.texture,roughness:1,side:T.DoubleSide});
    // Die senkrechten Seiten des STL-Sockels liegen ausserhalb der Kartenebene.
    if(relief.format==='stl'){
      this.material.onBeforeCompile=shader=>{
        shader.vertexShader='varying float sideWall;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nsideWall = step(normal.z,0.001);');
        shader.fragmentShader='varying float sideWall;\n'+shader.fragmentShader.replace('#include <map_fragment>',
          '#include <map_fragment>\nif(sideWall>.5)diffuseColor.rgb=vec3(.24,.155,.08);');
      };
    }
    this.originals=relief.meshes.map(m=>{
      const g=m.geometry,old=[m.material,g.attributes.uv];
      g.setAttribute('uv',g.attributes.projectionUv.clone());m.material=this.material;
      return old;
    });
    this.render();
  }
  // Lokales Tisch-Y inklusive Kronen. Derselbe BVH wie beim Gehen.
  getElevationAtLV95(easting,northing){
    const [w,s,e,n]=this.layout.bbox_lv95;
    if(!(easting>=w&&easting<=e&&northing>=s&&northing<=n))return null;
    const {root,size,meshes}=this.relief;
    const x=((easting-w)/(e-w)-.5)*size.width,z=(.5-(northing-s)/(n-s))*size.depth;
    const ray=this.vertical;
    ray.ray.origin.set(T.MathUtils.clamp(x,-size.width/2+1e-8,size.width/2-1e-8),size.height+.1,T.MathUtils.clamp(z,-size.depth/2+1e-8,size.depth/2-1e-8)).applyMatrix4(root.matrixWorld);
    const hit=ray.intersectObjects(meshes,false)[0];
    return hit?hit.point.applyMatrix4(this.inverseRoot).y:null;
  }
  async buildSurface(){
    const [woods,extra,places,region]=await Promise.all(['quiz2','joker2','quiz3','region'].map(async name=>
      (await read('./assets/maps/'+name+'.json',this.signal)).json()));
    const {root,size,meshes,format,scale}=this.relief;
    const [w,s,e,n]=this.layout.bbox_lv95,dx=e-w,dz=n-s;
    const sx=size.width/dx,sz=size.depth/dz,sy=sx*1.6;
    // Rasterisierung der echten LV95-Polygone mit Löchern, 2.5 m je Pixel.
    const mask=document.createElement('canvas');
    const W=mask.width=Math.ceil(dx/2.5),H=mask.height=Math.ceil(dz/2.5);
    const c=mask.getContext('2d',{willReadFrequently:true});
    const fill=g=>{
      if(!['Polygon','MultiPolygon'].includes(g.type))return;
      c.beginPath();drawVector(c,g,([x,y])=>[(x-w)*W/dx,(n-y)*H/dz]);c.fill('evenodd');
    };
    for(const row of [...woods,...extra])fill(row.geometry);
    const data=c.getImageData(0,0,W,H).data;
    function canopy(u,v){
      const x=Math.round(u*W-.5),y=Math.round((1-v)*H-.5);
      let sum=0;
      for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
        if(x+i>=0&&x+i<W&&y+j>=0&&y+j<H)
          sum+=data[((y+j)*W+x+i)*4+3]*(3-Math.abs(i))*(3-Math.abs(j));
      }
      return sum/(81*255);
    }
    const mesh=meshes[0],g=mesh.geometry,a=g.attributes.position,uv=g.attributes.projectionUv;
    const colors=new T.BufferAttribute(new Float32Array(3*a.count),3);
    const bounds=new T.Box3().setFromBufferAttribute(a);
    const axis=format==='stl'?2:1;
    const base=bounds.min.getComponent(axis);
    for(let i=0;i<a.count;i++){
      const y=a.getComponent(i,axis);
      const f=format==='stl'&&y<=base+.0001?0:canopy(uv.getX(i),uv.getY(i));
      a.setComponent(i,axis,y+20*sy*f/scale);
      colors.setXYZ(i,1-.76*f,1-.48*f,1-.73*f);
    }
    g.setAttribute('color',colors);a.needsUpdate=true;
    g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    size.height+=20*sy;
    // Kleine Normalendetails aus der echten Geländeschummerung.
    const bump=document.createElement('canvas');bump.width=1200;bump.height=1754;
    this.painters.get(0)?.(bump.getContext('2d'));
    this.material.bumpMap=new T.CanvasTexture(bump);
    this.material.bumpScale=.00012;this.material.roughness=.81;
    root.updateWorldMatrix(true,true);
    this.inverseRoot=root.matrixWorld.clone().invert();
    this.vertical=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
    this.vertical.firstHitOnly=true;
    g.boundsTree=new MeshBVH(g);mesh.raycast=acceleratedRaycast;
    this.relief.getElevationAtLV95=this.getElevationAtLV95.bind(this);
    // Exakter Punkt-in-Polygon-Test im LV95-Raum via Canvas-Pfad.
    const paths=places.filter(p=>p.geometry.type==='Polygon').map(p=>{
      const path=new Path2D(),bounds=new T.Box2();
      drawVector(path,p.geometry,([x,y])=>{bounds.expandByPoint(new T.Vector2(x,y));return [x-w,n-y];});
      return (x,y)=>x>=bounds.min.x&&x<=bounds.max.x&&y>=bounds.min.y&&y<=bounds.max.y&&c.isPointInPath(path,x-w,n-y,'evenodd');
    });
    const lake=new Path2D();drawVector(lake,region.lake,([x,y])=>[x-w,n-y]);
    let seed=2056;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const boxes=[];
    for(let E=Math.ceil(w/36)*36;E<e;E+=36)for(let N=Math.ceil(s/36)*36;N<n;N+=36){
      const x=E+14*random()-7,z=N+14*random()-7;
      if(!paths.some(test=>test(x,z))||
        c.isPointInPath(lake,x-w,n-z,'evenodd')||canopy((x-w)/dx,(z-s)/dz)>.03)continue;
      const ys=[[0,0],[-5,-7],[5,-7],[-5,7],[5,7]].map(([i,j])=>this.getElevationAtLV95(x+i,z+j));
      if(ys.includes(null))continue;
      const bottom=Math.min(...ys)-sy,top=ys[0]+(6+12*random())*sy;
      boxes.push([(x-w-dx/2)*sx,(bottom+top)/2,(n-z-dz/2)*sz,top-bottom]);
    }
    const houses=this.buildings=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.88}),boxes.length);
    const matrix=new T.Matrix4();
    boxes.forEach(([x,y,z,h],i)=>{
      houses.setMatrixAt(i,matrix.makeScale(10*sx,h,14*sz).setPosition(x,y,z));
      houses.setColorAt(i,new T.Color(0xf6f5ef).multiplyScalar(.72+.28*random()));
    });
    houses.raycast=()=>{};root.add(houses);
    mask.width=mask.height=0;
  }
  async switchPhoto(){
    if(this.pending)return;
    if(!this.painters.has('swissimage')){
      this.pending=true;this.syncKeys();
      try{
        const b=core.parseLayoutCsv(await (await read('./assets/maps/nord.csv',this.signal)).text()).bbox_lv95;
        const [w,s,e,n]=this.layout.bbox_lv95;
        const wms='https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX='+b.join(',')+'&WIDTH=2048&HEIGHT=3525&FORMAT=image/jpeg';
        for(const url of ['./assets/maps/nord-ortho.jpg',wms]){
          await this.loadRaster('swissimage',url);
          if(this.painters.has('swissimage'))break;
        }
        const paint=this.painters.get('swissimage');
        if(paint)this.painters.set('swissimage',ctx=>{
          ctx.save();ctx.translate(1200*(b[0]-w)/(e-w),1754*(n-b[3])/(n-s));
          ctx.scale((b[2]-b[0])/(e-w),(b[3]-b[1])/(n-s));paint(ctx);ctx.restore();
        });
        else {
          await this.loadRaster('fallback','./assets/tutorial/1.png');
          const draw=this.painters.get('fallback');
          if(draw){
            const ratio=(1235210.135-s)/(n-s);
            this.partial=ratio<.999;
            this.painters.set('swissimage',ctx=>{ctx.save();ctx.translate(0,1754*(1-ratio));ctx.scale(1,ratio);draw(ctx);ctx.restore();});
          }
        }
      }finally{this.pending=false;this.syncKeys();}
    }
    this.photo=!this.photo&&this.painters.has('swissimage');this.render();
  }
  async loadArea(ids){
    const mask=await (await read('./assets/maps/gemeinde.geojson',this.signal)).json();
    const [w,s,e,n]=this.layout.bbox_lv95;
    this.outline=new Path2D();
    drawVector(this.outline,mask,([x,y])=>[(x-w)*1200/(e-w),(n-y)*1754/(n-s)]);
    await Promise.all(['see',...ids.filter(i=>i!==0&&i!==3)].map(id=>
      this.loadRaster('area'+id,'./assets/waedenswil/'+id+'.png')));
    if(this.missing?.includes(localMaps[3])&&this.painters.has('areasee'))this.painters.set(3,this.painters.get('areasee'));
    this.localOnly=false;
  }
  updateArea(){this.syncKeys?.();}
  toggleArea(){
    this.localOnly=!this.localOnly;this.updateArea();this.render();
  }
  async loadLayout(url){this.layout=core.parseLayoutCsv(await (await read(url,this.signal)).text());return this.layout;}
  async loadRaster(id,url){
    const local=new URL(url,import.meta.url);
    const sources=[packedImage(url),local.href];
    if(typeof id==='number'&&url.startsWith('./assets/tutorial/')){
      const originals={1:1,2:2,4:4,5:5,6:6,7:7,8:6,9:8};
      sources.push(new URL('../maps/'+originals[id]+'.png',local).href);
    }
    for(const src of sources.filter(Boolean)){
      this.signal?.throwIfAborted();
      try{
        const image=await new Promise((resolve,reject)=>{
          const img=new Image();
          if(!src.startsWith('data:')&&local.protocol!=='file:')img.crossOrigin='anonymous';
          const timer=setTimeout(()=>finish(false),15000);
          const finish=ok=>{
            clearTimeout(timer);img.onload=img.onerror=null;
            if(ok&&img.naturalWidth&&img.naturalHeight)resolve(img);
            else reject(new Error('Bild nicht lesbar'));
          };
          img.onload=()=>finish(true);img.onerror=()=>finish(false);img.src=src;
        });
        this.signal?.throwIfAborted();
        this.painters.set(id,c=>c.drawImage(image,0,0,1200,1754));
        return;
      }catch(err){this.signal?.throwIfAborted();console.warn('Kartenbild',url,err.message);}
    }
    // Bei fehlenden Gemeinde-Bildern greift der bestehende Zuschnitt der Gesamtkarte.
    if(typeof id==='number')this.painters.set(id,()=>{});
    if(id===3&&this.painters.has('areasee'))this.painters.set(3,this.painters.get('areasee'));
    this.missing??=[];this.missing.push(url);
  }
  loadWMS(id,url){return this.loadRaster(id,url);}
  async loadGeoJSON(id,url,{role}={}){
    const json=await (await read(url,this.signal)).json();
    if(id!==3&&id!==4)throw Error('GeoJSON nur für Gewässer und Strassen.');
    const data=id===4?roads.read(json):hydro.fromGeojson(json,role);
    this.painters.set(id,c=>(id===4?roads.paint:hydro.paintCanvas)(c,data,this.layout.bbox_lv95,1200,1754));
    this.render();
  }
  setCalibration(corners){this.matrix=core.homography(corners);this.project();}
  setProjectorHeight(metres){
    if(!(metres>this.relief.size.height))throw Error('Projektor zu tief.');
    this.height=metres;this.project();
  }
  project(){
    const [a,b,c,d,e,f,g,h]=this.matrix??[1,0,0,0,1,0,0,0];
    const r=this.relief;
    r.root.updateWorldMatrix(true,true);
    const inv=r.root.matrixWorld.clone().invert(),p=new T.Vector3();
    for(const m of r.meshes){
      const {position,uv,projectionUv:src}=m.geometry.attributes;
      for(let i=0;i<uv.count;i++){
        p.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
        const z=p.y-(r.meta?.projection_reference_mm??0)*r.size.width/(r.meta?.model_width_mm||1200);
        const ratio=this.height?this.height/(this.height-z):1;
        const x=.5+(src.getX(i)-.5)*ratio,y=.5+(.5-src.getY(i))*ratio,k=g*x+h*y+1;
        uv.setXY(i,(a*x+b*y+c)/k,1-(d*x+e*y+f)/k);
      }
      uv.needsUpdate=true;
    }
  }
  setLayer(id,on){if(on)this.active.add(id);else this.active.delete(id);this.render();}
  toggleLayer(id){this.setLayer(id,!this.active.has(id));}
  render(){
    const c=this.canvas.getContext('2d');
    c.setTransform(this.canvas.width/1200,0,0,this.canvas.height/1754,0,0);
    const tint=!this.photo&&!this.active.has(1);
    if(this.material.vertexColors!==tint){this.material.vertexColors=tint;this.material.needsUpdate=true;}
    c.fillStyle='#fff';c.fillRect(0,0,1200,1754);
    this.active.add(0);this.syncKeys?.();
    // Die Basis bleibt auch ausserhalb der Gemeinde erhalten.
    this.painters.get(0)?.(c);
    if(this.photo){
      this.painters.get('swissimage')(c);this.overlay?.(c);this.texture.needsUpdate=true;return;
    }
    if(this.localOnly)this.painters.get('areasee')?.(c);
    c.save();
    if(this.localOnly)c.clip(this.outline,'evenodd');
    for(const id of [1,2,0,6,9,4,5,8,3,7])if(this.active.has(id)){
      if(this.overlay&&id===8)c.globalAlpha=.35;
      if(this.overlay&&id===9)c.globalAlpha=.63;
      if(this.overlay&&id===6)c.globalAlpha=.65;
      if(id===0&&(this.active.has(1)||this.active.has(2)))c.globalAlpha=.36;
      c.save();
      const layer=this.localOnly?this.painters.get('area'+id):null;
      (layer||this.painters.get(id))?.(c);

      c.restore();c.globalAlpha=1;
    }
    if(this.code&&this.active.has(7)){
      c.save();if(this.tutorialScale){c.translate(0,1754*(1-this.tutorialScale));c.scale(1,this.tutorialScale);}c.font='bold 38px sans-serif';c.lineWidth=9;c.textAlign='center';c.strokeStyle='white';c.fillStyle='#16344b';
      for(const [name,x,y] of [['Wädenswil',768,520],['Hütten',690,1420],['Schönenberg',468,1105]]){
        c.strokeText(name,x,y);c.fillText(name,x,y);
      }
      c.restore();
    }
    this.references?.(c);
    c.restore();
    if(this.localOnly){
      c.save();c.lineJoin='round';c.strokeStyle='white';c.lineWidth=9;c.stroke(this.outline);
      c.lineWidth=5;c.strokeStyle='#623587';c.stroke(this.outline);c.restore();
    }
    if(this.code&&this.active.has(3)){
      c.save();c.translate(865,1754-(1754-282)*(this.tutorialScale||1));c.rotate(.52);
      c.fillStyle='#093b64';c.font='bold 74px sans-serif';c.textAlign='center';
      c.fillText('ZÜRICHSEE',0,0);c.restore();
    }
    this.overlay?.(c);this.texture.needsUpdate=true;
  }
  dispose(){
    this.relief.meshes.forEach((m,i)=>{m.material=this.originals[i][0];m.geometry.setAttribute('uv',this.originals[i][1]);});
    this.buildings?.dispose();this.material.bumpMap?.dispose();this.canvas.remove();this.material.dispose();this.texture.dispose();
  }
}

function drawVector(ctx,g,xy){
  if(g.type==='FeatureCollection'){for(const f of g.features)drawVector(ctx,f.geometry,xy);return;}
  if(g.type==='Feature')return drawVector(ctx,g.geometry,xy);
  if(g.type==='MultiPoint'){for(const point of g.coordinates)drawVector(ctx,{type:'Point',coordinates:point},xy);return;}
  if(g.type==='Point'){
    const [x,y]=xy(g.coordinates);ctx.moveTo(x+13,y);ctx.arc(x,y,13,0,2*Math.PI);return;
  }
  if(g.type==='LineString'){
    g.coordinates.forEach((p,i)=>i?ctx.lineTo(...xy(p)):ctx.moveTo(...xy(p)));return;
  }
  if(g.type==='MultiLineString'||g.type==='Polygon'){
    for(const line of g.coordinates)drawVector(ctx,{type:'LineString',coordinates:line},xy);
  }else if(g.type==='MultiPolygon'){
    for(const polygon of g.coordinates)drawVector(ctx,{type:'Polygon',coordinates:polygon},xy);
  }
}
// Farben nach der Verkehrswege-Karte des Schulreliefs.
function palette(theme,name){
  const rail=/bahn/i.test(name);
  const color=theme===1?'#a9e1ff':theme===2?'#23724b':theme!==4?'#173958':
    rail?'#bd1831':name==='A3'?'#ffad50':name==='Steinacherstrasse'?'#ffdf58':
    ['Zugerstrasse','Seestrasse'].includes(name)?'#ff9393':'#ffffff';
  const ink=['#23724b','#bd1831','#173958'].includes(color)?'#fff':'#102839';
  const line=rail?'#c41831':color==='#ffffff'?'#424a54':color==='#ff9393'?'#ed6666':color;
  return {color,ink,line,rail};
}
function signTables(engine,theme,tasks,pick,offset=0,joker=false,station=null){
  const wood=new T.MeshStandardMaterial({color:0x88593a}),trim=new T.MeshStandardMaterial({color:0x243744});
  const racks=[],cols=joker?3:Math.ceil(tasks.length/3),width=1.23;
  const group=new T.Group();
  group.position.set(joker?7.56:-7.56,0,.9);group.rotation.y=(joker?-1:1)*Math.PI/2;
  if(station){
    const [x,z,angle]=station;
    group.position.set(x,0,z);group.rotation.y=angle;
  }
  const length=cols*width;
  for(let i=0;i<cols;i+=2){
    const size=Math.min(2,cols-i)*width-.035,center=-length/2+i*width+size/2;
    group.add(box(size,.1,1.19,wood,center,.81,0));
    for(const dx of [-1,1])for(const dz of [-1,1])group.add(box(.085,.76,.085,trim,center+dx*(size/2-.1),.38,dz*.46));
    group.add(box(size,.20,.78,wood,center,.96,-.2),box(size,.2,.38,wood,center,1.16,-.4));
  }
  engine.addFurniture(group,new T.Box3().setFromObject(group));
  function plaque(w,h,x,y,z,draw){
    const canvas=document.createElement('canvas');canvas.width=900;canvas.height=Math.round(900*h/w);
    const ctx=canvas.getContext('2d');draw(ctx,900,canvas.height);
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const plane=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
    plane.position.set(x,y,z);group.add(plane);return plane;
  }
  plaque(Math.min(4.7,length),.39,0,2.45,-.68,(c,w,h)=>{
    c.fillStyle='#112d3d';c.fillRect(0,0,w,h);c.fillStyle='#b5ffe4';c.font='bold '+h*.55+'px sans-serif';
    c.textAlign='center';c.fillText(station?station[3]:joker?'JOKER   ·   Frei beschriften':'SCHILDER   ·   Anklicken und mitnehmen',w/2,h*.7,w-34);
  });
  tasks.forEach((t,i)=>{
    const row=Math.floor(i/cols),x=(i%cols-(cols-1)/2)*width,z=-.4+row*.4;
    const y=1.97-row*.415;
    const post=box(.04,y-(1.26-row*.2),.04,trim,x,(y+1.26-row*.2)/2,z-.028);group.add(post);
    const face=plaque(1.16,.32,x,y,z,(c,w,h)=>{
      const {color,ink}=palette(theme,t.name);
      c.fillStyle='#112738';c.fillRect(0,0,w,h);c.fillStyle=color;c.fillRect(9,9,w-18,h-18);
      c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
      const lines=t.name==='Eisenbahnstrecke Chur–Zürich'?['Eisenbahnstrecke','Chur–Zürich']:t.name==='Burgruine Alt Wädenswil'?['Burgruine','Alt Wädenswil']:[t.name];
      c.font='bold '+(lines.length>1?78:96)+'px sans-serif';
      lines.forEach((line,j)=>c.fillText(line,w/2,h/2+(j-(lines.length-1)/2)*90,w-52));
    });
    face.name='Schild '+(i+offset);
    engine.register(face,{solid:false,interactive:true,onClick:()=>pick(i+offset)});
    racks.push({face,post});
  });
  group.updateWorldMatrix(true,true);
  return (placed,hand,arms)=>racks.forEach(({face,post},i)=>{
    face.visible=post.visible=!arms&&!placed[i+offset]&&hand!==i+offset;
  });
}

function quizBuzzer(engine,press){
  const base=new T.Group();
  base.name='Quizbuzzer';base.position.set(1.43,0,1.25);
  const metal=color=>new T.MeshStandardMaterial({color,metalness:.32,roughness:.35});
  const dark=metal(0x182938),rim=metal(0xc7d8de);
  function cylinder(r1,r2,h,y,mat){
    const part=new T.Mesh(new T.CylinderGeometry(r1,r2,h,64),mat);
    part.position.y=y;base.add(part);return part;
  }
  cylinder(.23,.3,.06,.03,dark);
  cylinder(.082,.135,.68,.4,rim);
  cylinder(.24,.16,.105,.742,dark);
  cylinder(.25,.25,.035,.811,rim);
  cylinder(.218,.23,.043,.85,dark);
  const cap=new T.Mesh(new T.SphereGeometry(.195,48,24,0,Math.PI*2,0,Math.PI/2),
    new T.MeshStandardMaterial({color:0xff1326,emissive:0x720008,roughness:.24}));
  cap.position.y=.87;cap.scale.y=.64;base.add(cap);
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=160;
  const c=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  const label=new T.Mesh(new T.PlaneGeometry(.64,.135),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
  label.position.set(0,.8,.29);label.rotation.x=-.72;base.add(label);
  base.updateMatrixWorld(true);
  engine.addFurniture(base,new T.Box3().setFromObject(base));
  let last=-Infinity,caption='';
  engine.register(base,{interactive:true,solid:false,onClick(){
    if(performance.now()-last<450)return;
    last=performance.now();cap.scale.y=.22;
    setTimeout(()=>cap.scale.y=.64,160);press();
  }});
  return text=>{
    if(text===caption)return;
    caption=text;c.fillStyle='#132534';c.fillRect(0,0,768,160);
    c.strokeStyle='#b9cdd4';c.lineWidth=7;c.strokeRect(4,4,760,152);
    c.font='bold 88px sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle='white';c.fillText(text.toUpperCase(),384,85,731);tex.needsUpdate=true;
  };
}

async function prepareQuiz(engine,projector,config,signal,hint){
  const {theme,allowed,layers}=config,relief=projector.relief;
  const bbox=projector.layout.bbox_lv95,[w,s,e,n]=bbox;
  const geo=mapping(relief.root,relief.size,bbox);
  const xy=([E,N])=>[(E-w)*1200/(e-w),(n-N)*1754/(n-s)];
  const json=async name=>(await read('./assets/maps/'+name+'.json',signal)).json();
  const tutorial=theme===0,forest=theme===2,seen=new Set();
  const groups=tutorial?await Promise.all([1,2,3,4,5].map(async id=>
    (await json('quiz'+id)).map(t=>({...t,theme:id})))):[];
  const tasks=tutorial?groups.flat():await json('quiz'+theme);
  const fixed=tasks.slice(),base=fixed.length;
  const catalog=tutorial?fixed:[...fixed,...await json('joker'+theme)];
  if(tutorial){
    const region=await json('region');
    const border=projector.painters.get(5),water=projector.painters.get(3);
    projector.painters.set(3,c=>{
      c.beginPath();drawVector(c,region.lake,xy);c.fillStyle='#92c6e3';c.fill('evenodd');water?.(c);
    });
    projector.painters.set(5,c=>{
      border?.(c);c.beginPath();for(const line of region.lines)drawVector(c,line,xy);
      c.strokeStyle='#503978';c.lineWidth=3;c.stroke();
    });
  }
  const region=theme===5?await json('region'):null;
  const crests=[];
  if(region){
    await Promise.all(tasks.map(async t=>{
      const image=new Image(),src='./assets/wappen/'+t.crest+'.png';
      image.alt=t.name;image.src=packedImage(src)||src;await image.decode();crests.push(image);
    }));
    projector.painters.set(3,c=>{
      c.beginPath();drawVector(c,region.lake,xy);c.fillStyle='#92c6e3';c.fill('evenodd');
    });
    projector.painters.set(5,c=>{
      c.beginPath();for(const line of region.lines)drawVector(c,line,xy);
      c.strokeStyle='white';c.lineWidth=9;c.stroke();c.strokeStyle='#503978';c.lineWidth=4;c.stroke();
    });
    projector.painters.delete('areasee');
  }
  signal.throwIfAborted();
  const map=projector.canvas,dlg=document.createElement('dialog');
  dlg.className='atlas tour quiz';
  dlg.innerHTML=`<div class="sheet"></div><aside>
    <b></b><h2></h2><img class="crest" hidden alt="Gesuchtes Wappen">
    <p class="clue"></p><progress></progress><div class="steps"></div>
    <p class="notice" aria-live="polite"></p>
    <button class="back secondary">Zum Relief · M</button>
</aside>`;
  document.body.append(dlg);
  if(region||tutorial)dlg.classList.add('north');
  const ui=q=>dlg.querySelector(q);
  if(tutorial)ui('.steps').style.gridTemplateColumns='1fr';
  const blanks=Array.from({length:tutorial?0:3},(_,i)=>({name:'Joker '+(i+1),blank:true}));
  tasks.push(...blanks);
  const required=tutorial?3:forest?7:base;
  let count=tasks.length,report=null;
  let revealed=false;
  const setBuzzer=quizBuzzer(engine,advance);
  let index=0,hand=-1,placed=Array(count).fill(null),results=null,total=0,done=false,arms=false,queue=[],message='';
  const current=()=>arms?queue[index]:tasks[index];
  const amount=()=>(forest||tutorial?placed:placed.slice(0,required)).filter(Boolean).length;
  const city=tutorial?tasks.findIndex(t=>t.theme===3&&t.name==='Wädenswil'):-1;
  const wrong=[2691800,1227580];
  const walked=()=>engine.motion.forward+engine.motion.back+engine.motion.left+engine.motion.right>=.3;
  const looked=()=>engine.motion.look>=.09;
  const shortWalk=.016;
  let jumped=false,lastInstruction='';
  const moved=()=>placed[city]&&Math.hypot(placed[city].p[0]-wrong[0],placed[city].p[1]-wrong[1])>1;
  const complete=()=>amount()>=required&&(!tutorial||(walked()&&looked()&&jumped&&seen.size===order.length&&moved()));
  const question=tutorial?config.questionButton(engine,()=>{
    if(!results||done||engine.dialogOpen)return;
    engine.requestCode({title:'Wie heisst der grösste See auf dem Relief?',
      check:v=>{
        if(v.trim().normalize('NFC').toUpperCase().replaceAll('Ü','UE')!==config.code)return false;
        done=true;return true;
      }});
  }):null;
  function instruction(){
    if(results)return (total>=250?'Super!':total>=150?'Gut!':'Da musst du noch üben.')+' Klicke auf das blinkende ? neben der Tür.';
    if(engine.walk)return !jumped&&(engine.walk.travel||0)<shortWalk?'Gehe mit WASD oder den Pfeiltasten über das Relief.':'Springe mit der Leertaste herunter.';
    if(!walked())return 'Laufe mit WASD oder den Pfeiltasten und schau dich mit der Maus um.';
    if(!looked())return 'Schau dich mit der Maus um.';
    if(!jumped)return 'Springe mit Rechtsklick auf das Relief.';
    if(seen.size<order.length)return 'Probiere Schalter '+order.find(id=>!seen.has(id))+' am Tisch aus. ('+seen.size+'/10)';
    if(hand>=0)return 'Setze die Tafel '+tasks[hand].name+' auf das Relief.';
    if(!moved())return 'Klicke die Tafel Wädenswil an und versetze sie.';
    if(amount()<3)return amount()+'/3 Tafeln gesetzt · Hole eine weitere Tafel.';
    return 'Drücke den roten Buzzer.';
  }
  const locked=id=>!!results||done||!allowed.includes(id)||(!tutorial&&id===0);
  function select(id){
    if(locked(id))return;
    if(tutorial){
      seen.add(id);
      if(id===1||id===2)projector.active.delete(3-id);
      engine.audio.play('click');message='';
    }
    if(id!==0&&projector.active.has(id))projector.active.delete(id);else projector.active.add(id);
    projector.render();status();
  }
  function take(i){
    if(done||arms)return;
    if(results){if(results[i]){index=i;revealed=true;refresh();}return;}
    if(tutorial&&i!==city&&!placed[i]&&(!moved()||amount()>=3)){
      message=!moved()?'Versetze zuerst die Tafel Wädenswil.':'Drei Tafeln stehen bereits. Drücke den Buzzer.';status();return;
    }
    hand=hand===i?-1:i;index=i;message='';
    refresh();
  }
  const stations=[
    [-7.56,-3.22,Math.PI/2,'GEWÄSSER'],[-7.56,3.22,Math.PI/2,'WÄLDER'],
    [7.56,-3.22,-Math.PI/2,'ORTE UND FLUREN'],[7.56,3.22,-Math.PI/2,'VERKEHR'],
    [0,7.56,Math.PI,'GEMEINDEN']
  ];
  let offset=0;
  const racks=tutorial?groups.map((group,i)=>{
    const update=signTables(engine,i+1,group,take,offset,false,stations[i]);
    offset+=group.length;return update;
  }):[signTables(engine,theme,fixed,take),signTables(engine,theme,blanks,take,base,true)];
  function updateRack(...args){for(const update of racks)update(...args);}
  const badge=document.createElement('div');badge.className='heldSign';document.body.append(badge);
  const steps=tasks.map((_,i)=>{
    const b=document.createElement('button');
    b.onclick=()=>{
      if(arms||results){if(results&&!results[i])return;revealed=!!results;index=i;message='';refresh();}
      else if(placed[i])take(i);
    };
    ui('.steps').append(b);return b;
  });
  const preview=document.createElement('img');preview.className='crestHUD';preview.hidden=true;preview.alt='Gesuchtes Wappen';
  document.body.append(preview);
  function action(){
    if(tutorial&&results)return 'Zur Tür';
    if(results)return !report.passed?'Nochmals versuchen':region&&!arms?'Wappen starten':'Tür offen';
    if(arms&&!complete())return 'Zuordnen';
    return 'Alle prüfen';
  }
  function status(){
    const t=current(),r=results?.[index];
    const counter=amount()+' / '+required+' Tafeln gesetzt';
    const scoreText=report?.label??'';
    const heading=tutorial?instruction():results?scoreText:
      arms?amount()+' / '+required+' Wappen gesetzt':
      hand>=0?'Setze die Tafel auf das Relief.':
      complete()&&!forest?'Drücke den roten Buzzer.':
      forest?amount()+' Tafeln gesetzt'+(complete()?' · Buzzer bereit':' / mindestens 7'):counter;
    const clue=tutorial?'':!report?.passed?'Neuer Versuch am Buzzer.':
      region&&!arms?'Bestanden · Starte die Wappenrunde am Buzzer.':'Tür offen · Geh zum Ausgang.';
    if(tutorial)lastInstruction=heading;
    const info=tutorial?(results?heading:message||heading):results?scoreText+'\n'+clue:message||heading;
    setBuzzer(action());
    ui('b').textContent=heading;
    ui('h2').textContent=hand>=0?t.name:results&&revealed?t.name:'';
    ui('.notice').textContent=results?clue:message;
    ui('.clue').textContent=results?'':arms?'Wähle die passende Gemeinde.':'Klicke eine gesetzte Tafel zum Versetzen an.';
    ui('progress').hidden=!!results;ui('progress').max=forest?count:required;ui('progress').value=amount();
    ui('.crest').hidden=!arms||!!results;preview.hidden=!arms||dlg.open||done||!!results;
    if(arms&&!results&&preview.dataset.name!==t.name){
      preview.dataset.name=t.name;preview.src=ui('.crest').src=crests.find(c=>c.alt===t.name).src;
    }
    steps.forEach((b,i)=>{
      b.hidden=tutorial&&!placed[i];b.textContent=tutorial?tasks[i].name:i+1;b.title=arms&&!results?'Wappen '+(i+1):(arms?queue[i]:tasks[i]).name;
      b.disabled=(!arms||!!results)&&!placed[i];
      const feedback=results?.[i]&&feedbackStyle(results[i]);
      b.style.backgroundColor=feedback?.color??'';
      b.style.color=feedback?.ink??'';
      b.className=((hand===i||(results?revealed:arms)&&index===i)?'chosen ':'')+(results?.[i]?(results[i].points===100?'hit':'miss'):placed[i]?'set':'');
    });
    badge.hidden=hand<0||dlg.open||done||engine.dialogOpen||!!results;
    if(hand>=0){
      const style=palette(t.theme??theme,t.name);badge.style.color=style.ink;badge.style.background=style.color;badge.textContent=t.name;
    }
    if(!done)hint(info);
  }
  const editor=document.createElement('dialog');editor.className='nameEditor';
  editor.innerHTML='<form><label></label><input maxlength="42" required autocomplete="off"><p></p><div><button type="button" class="secondary">Abbrechen</button><button type="submit">Schild setzen</button></div></form>';
  document.body.append(editor);
  const input=editor.querySelector('input');
  let pending=null,sequence=0;
  function edit(value){
    pending=value;engine.dialogOpen=true;engine.releaseMouse();badge.hidden=true;
    editor.querySelector('label').textContent=['','Wie heisst dieses Gewässer?','Wie heisst dieser Wald?','Wie heisst dieser Ort oder diese Flur?','Wie heisst dieser Verkehrsweg?','Wie heisst diese Gemeinde?'][theme];
    editor.querySelector('p').textContent='Jeder Begriff zählt nur einmal. Pflichtnamen, Wiederholungen und Schreibfehler geben als Joker 0 Punkte.';
    input.spellcheck=false;input.setCustomValidity('');input.oninput=()=>input.setCustomValidity('');input.value=placed[index]?tasks[index].name:'';
    editor.showModal();input.focus();input.select();
  }
  function endEdit(){
    editor.close();engine.dialogOpen=false;pending=null;refresh();engine.syncHUD();
    if(!dlg.open)engine.captureMouse();
  }
  editor.oncancel=e=>{e.preventDefault();endEdit();};
  editor.querySelector('button').onclick=endEdit;
  editor.onkeydown=e=>e.stopPropagation();
  editor.querySelector('form').onsubmit=e=>{
    e.preventDefault();const name=input.value.trim().normalize('NFC');
    if(!name){
      input.setCustomValidity('Bitte gib einen Namen ein.');input.reportValidity();return;
    }
    pending.order=placed[index]&&tasks[index].name===name?placed[index].order:++sequence;
    tasks[index].name=name;placed[index]=pending;hand=-1;message='';endEdit();
  };
  function world(p){
    const {x,z}=geo.toLocal(p);
    const origin=relief.root.localToWorld(new T.Vector3(x,relief.size.height+.2,z));
    return engine.groundHit(origin,new T.Vector3(0,-1,0))?.point;
  }
  const slots=fixed.map(t=>t.anchor);
  function boards(){
    return tasks.map((t,i)=>{
      const k=arms?placed.findIndex(v=>v?.slot===i):i;
      const p=arms?slots[i]:placed[k]?.p;
      if(!p||(!arms&&hand===i))return null;
      const selected=(results?revealed&&index===k:arms?index===k:hand===k),hit=results?.[k],style=palette(t.theme??theme,t.name);
      return {p,point:arms?t.world:placed[k].point,name:selected&&hit?.duplicate?t.name+' · doppelt':selected&&hit?.spelling===false?t.name+' → '+hit.target.name:t.name,selected,pick:arms?()=>assign(i):()=>take(i),...(hit?feedbackStyle(hit):style),
        crest:arms&&k>=0?crests.find(c=>c.alt===(results&&revealed&&i===placed[index].slot?t:queue[k]).name):null};
    });
  }
  let signs=[],boxes=[];
  function refresh(){
    updateRack(placed,hand,arms);signs=boards();engine.showBoards(signs);projector.render();status();
  }
  projector.references=c=>{
    if((theme===4||tutorial)&&projector.active.has(4)){
      for(const t of tutorial?groups[3]:fixed){
        const {rail,line}=palette(theme,t.name);
        c.save();c.beginPath();drawVector(c,t.geometry,xy);
        c.strokeStyle=rail?'#69212b':'#303640';c.lineWidth=rail?9:7.5;c.stroke();
        c.strokeStyle=line;c.lineWidth=rail?6.5:5.5;c.stroke();
        if(rail){c.setLineDash([9,7]);c.strokeStyle='white';c.lineWidth=2.5;c.stroke();}
        c.restore();
      }
    }
  };
  const metres=d=>(d<51||d>150&&d<151?Math.ceil(d*10)/10:Math.round(d))+' m';
  projector.overlay=c=>{
    const reserved=[];
    boxes=[];c.save();c.lineJoin=c.lineCap='round';
    if(results&&revealed&&!arms){
      const active=results[index];
      if((active.target.theme??theme)!==3){
        c.beginPath();drawVector(c,active.target.geometry,xy);c.strokeStyle='white';c.lineWidth=10;c.stroke();
        c.strokeStyle='#007957';c.lineWidth=5;c.stroke();
      }
      const labels=[];
      for(const [i,r] of results.entries()){
        if(!r||i!==index)continue;
        const [x,y]=xy(placed[i].p),[a,b]=xy(r.point);
        if(r.distance>50){
          c.beginPath();c.moveTo(x,y);c.lineTo(a,b);
          const dash=Math.min(10,Math.hypot(a-x,b-y)/5);
          c.setLineDash([dash,dash]);c.strokeStyle='#fff';c.lineWidth=5;c.stroke();
          c.strokeStyle='#182736';c.lineWidth=2.5;c.stroke();c.setLineDash([]);
          labels.push([(x+a)/2,(y+b)/2,metres(r.distance),i]);
        }
        c.beginPath();c.arc(a,b,r.distance>50?4:12,0,Math.PI*2);
        c.lineWidth=3;c.strokeStyle='#007957';c.stroke();if(r.distance>50){c.fillStyle='#00b77e';c.fill();}
      }
      c.font='bold 22px sans-serif';c.textAlign='center';c.textBaseline='middle';
      const occupied=reserved;
      for(const [x,y,text,i] of labels.sort((a,b)=>(b[3]===index)-(a[3]===index))){
        const width=c.measureText(text).width+14,left=Math.min(1198-width,Math.max(2,x-width/2));
        let top;
        for(let j=0;j<52;j++){
          top=y+(j%2?15:-45)+(j%2?1:-1)*Math.floor(j/2)*32;
          if(top>0&&top<1723&&!occupied.some(o=>left<o.right&&left+width>o.left&&Math.abs(top-o.top)<32))break;
        }
        top=Math.max(1,Math.min(1722,top));occupied.push({left,right:left+width,top});
        c.fillStyle=i===index?'#ffd873':'#ffffff';c.fillRect(left,top,width,29);
        c.lineWidth=2;c.strokeStyle='#102839';c.strokeRect(left,top,width,29);
        c.fillStyle='#102839';c.fillText(text,left+width/2,top+15);
      }
      c.textBaseline='alphabetic';
    }
    for(const [i,sign] of signs.entries()){
      if(!sign)continue;
      const [x,y]=xy(sign.p);
      const markerSize=results&&!arms&&results[i]?.distance>50?3:sign.selected?11:8;
      if(map.isConnected){
        c.font='bold 28px sans-serif';
        const text=(arms?'':(i+1)+' · ')+sign.name;
        const w=Math.min(410,c.measureText(text).width+30+(sign.crest?42:0)),h=50;
        const left=Math.max(2,Math.min(1198-w,x-w/2));
        let top;
        for(let j=0;j<35;j++){
          top=y+(j%2?25:-75)+(j%2?1:-1)*Math.floor(j/2)*55;
          if(top>0&&top<1703&&!reserved.some(o=>left<o.right&&left+w>o.left&&top<o.top+32&&top+53>o.top)&&!boxes.some(b=>left<b.left+b.w&&left+w>b.left&&Math.abs(top-b.top)<53))break;
        }
        top=Math.max(2,Math.min(1702,top));
        boxes.push({left,top,w,h,i});
        c.strokeStyle=sign.color;c.lineWidth=4;c.beginPath();c.moveTo(x,y);c.lineTo(left+w/2,top+h/2);c.stroke();
        c.fillStyle=sign.color;c.fillRect(left,top,w,h);c.lineWidth=sign.selected?6:2;c.strokeStyle=sign.selected?'#ffce55':'#233748';c.strokeRect(left,top,w,h);
        if(sign.crest){c.fillStyle='white';c.fillRect(left+3,top+2,41,46);c.drawImage(sign.crest,left+5,top+3,37,44);}
        c.textAlign='center';c.fillStyle=sign.ink;c.fillText(text,left+w/2+(sign.crest?21:0),top+35,w-(sign.crest?54:16));
      }
      c.beginPath();c.arc(x,y,markerSize,0,Math.PI*2);c.fillStyle=sign.color;c.fill();c.strokeStyle='white';c.lineWidth=3;c.stroke();
    }
    c.restore();
  };
  function assign(slot){
    if(done||!arms)return;
    if(results){
      index=placed.findIndex(v=>v.slot===slot);revealed=true;refresh();return;
    }
    const other=placed.findIndex(a=>a?.slot===slot);
    if(other>=0&&other!==index)placed[other]=placed[index];
    placed[index]={slot};message='';
    const next=placed.findIndex(v=>!v);if(next>=0)index=next;
    refresh();
  }
  engine.setupTerrain(relief,point=>{
    if(results||done||!count)return;
    const p=geo.toLV95(point);
    if(arms){
      const dist=slots.map(([x,y])=>Math.hypot(p[0]-x,p[1]-y));
      if(Math.min(...dist)>660){message='Ziele auf ein vorgestecktes Schild.';status();return;}
      return assign(dist.indexOf(Math.min(...dist)));
    }
    if(hand<0){message='Nimm zuerst ein Schild vom Wandtisch.';status();return;}
    index=hand;
    if(tutorial&&!placed[index]){
      if(tasks.some((t,i)=>placed[i]&&t.name===tasks[index].name)){
        message='Wähle drei verschiedene Namen.';status();return;
      }
      if(amount()>=3){message='Schon drei Tafeln. Mit Q legst du eine ausgewählte Tafel zurück.';status();return;}
    }
    if(tasks[index].blank)return edit({p,point});
    placed[index]={p,point};hand=-1;message='';refresh();
  },(on,reason,travel)=>{
    if(tutorial&&!on&&reason==='Space'&&travel>=shortWalk)jumped=true;
    message='';projector.render();status();
  });
  if(tutorial){
    placed[city]={p:wrong,point:world(wrong)};
    engine.terrain.tutorialTick=now=>{
      question.tick(now);
      if(!done&&instruction()!==lastInstruction){message='';status();}
    };
  }
  engine.terrain.map=map;
  if(region)fixed.forEach(t=>t.world=world(t.anchor));
  function closeAtlas(resume=true){
    if(!dlg.open)return;
    dlg.close();map.remove();projector.render();status();if(resume)engine.captureMouse();
  }
  function openAtlas(){
    if(done||dlg.open)return;
    engine.leaveTerrain();engine.releaseMouse();ui('.sheet').append(map);dlg.showModal();refresh();
  }
  map.onclick=ev=>{
    const rect=map.getBoundingClientRect(),x=(ev.clientX-rect.left)*1200/rect.width,y=(ev.clientY-rect.top)*1754/rect.height;
    const box=boxes.find(b=>x>=b.left&&x<=b.left+b.w&&y>=b.top&&y<=b.top+b.h);
    if(results&&box)return arms?assign(box.i):take(box.i);
    if(results||done||!count)return;
    if(arms&&box)return assign(box.i);
    if(!arms&&box&&hand<0)return take(box.i);
    const point=world([w+x/1200*(e-w),n-y/1754*(n-s)]);
    if(point)engine.placePin({point});
  };
  // Der Hinweis hat keinen Einfluss auf Tür, Maussteuerung oder Auswertung.
  const tip=document.createElement('div');
  tip.className='reviewTip';tip.hidden=true;
  tip.textContent='Optional: Tafel anklicken, um die Lösung zu sehen.';
  document.body.append(tip);
  let tipTimer;
  function hideTip(){
    tip.hidden=true;
    clearTimeout(tipTimer);
    window.removeEventListener('mousedown',hideTip,true);
    window.removeEventListener('keydown',hideTip,true);
  }
  function showTip(){
    hideTip();tip.hidden=false;
    window.addEventListener('mousedown',hideTip,true);
    window.addEventListener('keydown',hideTip,true);
    tipTimer=setTimeout(hideTip,3000);
  }
  function advance(){
    if(done||(tutorial&&results))return;
    if(tutorial&&!complete()){message='';status();return;}
    if(hand>=0){message='Setze die Tafel oder lege sie mit Q zurück.';status();return;}
    revealed=false;
    if(results){
      if(report.passed){
        if(!region||arms)return;
        arms=true;tasks.length=count=base;queue=[...fixed];
        steps.splice(base).forEach(b=>b.remove());
        for(let i=count-1;i;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]];}
        projector.localOnly=false;projector.updateArea();
      }
      index=0;hand=-1;placed=Array(count).fill(null);results=null;report=null;
      blanks.forEach((t,i)=>t.name='Joker '+(i+1));message='';refresh();return;
    }
    if(!complete()){
      message=tutorial&&seen.size<10?'Probiere die übrigen Schalter aus.':forest?'Setze mindestens sieben Tafeln.':arms?'Ordne alle Wappen zu.':'Setze die fehlenden Tafeln.';
      status();return;
    }
    hand=-1;message='';
    const answers=forest?tasks.map(t=>t.blank?{...t,name:forestName(t.name,catalog)}:t):tasks;
    const duplicates=arms?new Set():duplicateJokers(answers,placed);
    results=placed.map((v,i)=>!v?null:arms?{points:tasks[v.slot]===queue[i]?100:0}:
      tasks[i].blank?jokerScore(v.p,answers[i].name,catalog,duplicates.has(i)):
      {...score(v.p,tasks[i].geometry,config.tolerance,tasks[i].radius||0),target:tasks[i]});
    total=results.reduce((sum,r)=>sum+(r?.points||0),0);
    if(!tutorial)report=evaluateRound(total,results.filter(Boolean).length);
    index=results.findIndex(r=>r&&r.points<100);if(index<0)index=results.findIndex(Boolean);
    question?.show();engine.leaveTerrain();
    if(report?.passed&&(!region||arms)){
      engine.completeLevel(report.label+'\nTür offen · Geh zum Ausgang.');
    }
    refresh();
    if(!tutorial)showTip();
  }
  dlg.oncancel=ev=>{ev.preventDefault();closeAtlas();};
  ui('.back').onclick=()=>closeAtlas();
  const controls={select,locked,seen,mapOpen:()=>dlg.open,
    dispose(){hideTip();tip.remove();map.onclick=null;dlg.close();dlg.remove();preview.remove();badge.remove();editor.close();editor.remove();},
    click(){
  
      if(results||done)return;
      if(arms){
        engine.setRay();
        const faces=engine.terrain.boards.slice(0,base).map(b=>b.plate);
        const hits=[];for(const face of faces)T.Mesh.prototype.raycast.call(face,engine.ray,hits);const hit=hits.sort((a,b)=>a.distance-b.distance)[0];
        if(hit)return assign(faces.indexOf(hit.object));
      }
      engine.placePin();
    },
    key(key){
      if(key==='KeyQ'&&hand>=0&&!results&&!arms){
        if(tutorial&&hand===city){hand=-1;message='';refresh();return;}
        placed[hand]=null;if(tasks[hand].blank)tasks[hand].name='Joker '+(hand-base+1);
        hand=-1;message='';refresh();return;
      }
      if(key==='KeyM')dlg.open?closeAtlas():openAtlas();

    }
  };
  dlg.onkeydown=ev=>{
    if(['KeyM','KeyQ'].includes(ev.code)){
      ev.stopPropagation();ev.preventDefault();if(!ev.repeat)controls.key(ev.code);
    }
  };
  refresh();return controls;
}
export function buildMapRoom(engine,config){
  const {title,task,layers,isQuiz,code,layout,sources}=config;
  const abort=new AbortController(),signal=abort.signal;
  let projector,relief,quiz,tour;
  engine.installWallMap();
  engine.sign.draw(title.toUpperCase());
  engine.setMainTableSize(2.06,4);engine.interactionReach=5;
  engine.camera.position.set(0,1.7,2.73);engine.pitch=-.39;engine.applyView();
  const hint=s=>engine.setTask(isQuiz?'lab':1,s);
  hint('Kartentisch wird vorbereitet …');
  const keys=e=>{
    if(engine.dialogOpen||!engine.canMove)return;
    if(!isQuiz){tour?.key(e);return;}
    if(quiz?.mapOpen()&&['KeyQ','KeyM'].includes(e.code)){
      e.preventDefault();if(!e.repeat)quiz.key(e.code);return;
    }
    if(isQuiz&&quiz&&engine.locked&&!engine.dialogOpen&&!e.repeat){quiz.key(e.code);return;}
  };
  window.addEventListener('keydown',keys);
  
  engine.setCleanup(()=>{abort.abort();window.removeEventListener('keydown',keys);tour?.dispose();quiz?.dispose();projector?.dispose();relief?.dispose();});

  (async()=>{
    const info=core.parseLayoutCsv(await (await read(layout,signal)).text());

    const models=(config.theme===5||config.theme===0)?[new File([await (await read(sources[0],signal)).text()],'nord.json')]:sources;
    relief=await loadRelief(models,{width:1.93,depth:2.82,signal,layout:info});
    signal.throwIfAborted();
    relief.root.position.y=TABLE.y+.006;
    if(relief.format==='stl'){
      const ratio=info.model_width_mm/info.model_depth_mm;
      if(Math.abs(relief.size.width/relief.size.depth-ratio)>.002)throw Error('STL und layout.csv stimmen nicht überein.');
    }
    projector=new ProjectorEngine(relief,{layout:info,layers,signal,code});
    await projector.loadRaster(0,config.theme===5||config.theme===0?'./assets/maps/nord.png':localMaps[0]);
    await projector.buildSurface();
    // Seitenflächen direkt an den vier Rändern des Originalrasters.
    if(relief.format==='json'){
      const {cols,rows}=relief.meta, a=relief.meshes[0].geometry.attributes.position;
      const ring=[],stride=cols+1,vertices=[];
      for(let i=0;i<cols;i++)ring.push(i);
      for(let i=0;i<rows;i++)ring.push(i*stride+cols);
      for(let i=cols;i>0;i--)ring.push(rows*stride+i);
      for(let i=rows;i>0;i--)ring.push(i*stride);
      const point=i=>[a.getX(i),a.getY(i),a.getZ(i)];
      ring.forEach((n,i)=>{
        const u=point(n),v=point(ring[(i+1)%ring.length]),l=[u[0],0,u[2]],r=[v[0],0,v[2]];
        vertices.push(...u,...v,...l,...l,...v,...r);
      });
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();
      relief.meshes[0].add(new T.Mesh(g,new T.MeshStandardMaterial({color:0x967654,side:T.DoubleSide})));
    }
    engine.register(relief.root,{solid:false,interactive:true,onRightClick(){if(engine.terrain)engine.enterTerrain();},onClick(){
      if(isQuiz)quiz?.click();else tour?.click();
    }});
    const rasters=config.theme===5?{0:'./assets/maps/nord.png'}:config.theme===0?{...localMaps,0:'./assets/maps/nord.png'}:config.maps??localMaps;
    await Promise.all(Object.entries(rasters).map(async ([key,url])=>{
      const id=Number(key);
      if(id===0||isQuiz&&!config.allowed.includes(id))return;
      if(/\.geojson$/i.test(url))await projector.loadGeoJSON(id,url);
      else await projector.loadRaster(id,url);
    }));
    await projector.loadArea(config.theme===5?[]:config.allowed||order);
    if(config.theme===0){
      // Das Nordrelief reicht über die bisherigen Themenbilder hinaus.
      const scale=(1235210.135-1223420.776)/(1237300-1223420.776);
      for(const [id,draw] of projector.painters)if(id!==0){
        projector.painters.set(id,c=>{c.save();c.translate(0,1754*(1-scale));c.scale(1,scale);draw(c);c.restore();});
      }
      projector.tutorialScale=scale;
    }
    signal.throwIfAborted();projector.render();
    if(isQuiz)quiz=await prepareQuiz(engine,projector,config,signal,hint);
    else {
      engine.setupTerrain(relief,()=>{},()=>{});
      tour=config.tutorial(engine,projector,()=>engine.requestCode({
        title:'Wie heisst der grösste See auf dem Relief?',
        check:s=>s.trim().toUpperCase().replaceAll('Ü','UE')===code
      }));
    }
    tableKeys(engine,projector,quiz||tour);
  })().catch(e=>{if(!signal.aborted)hint('Kartendaten prüfen. '+e.message);});
}
