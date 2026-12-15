import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const positive = n => Number.isFinite(n) && n > 0;
const validBox = b => Array.isArray(b) && b.length === 4 &&
  b.every(Number.isFinite) && b[0]<b[2] && b[1]<b[3];

// Nordraster exakt auf die kleinere LV95-Box beschneiden. Die letzte
// Zeile bleibt am Südrand, der neue Nordrand wird linear interpoliert.
function cropNorth(d,layout){
  if(!layout||!d.swissHD)return;
  const [w,s,e,n]=d.bbox_lv95,b=layout.bbox_lv95;
  if(b[3]===n||b[0]!==w||b[1]!==s||b[2]!==e||b[3]>n||b[3]<=s)return;
  const length=d.rows*(b[3]-s)/(n-s),rows=Math.round(length);
  const stride=d.cols+1,values=new Array((rows+1)*stride);
  for(let j=0;j<=rows;j++){
    const y=d.rows-length*(1-j/rows),k=Math.min(d.rows-1,Math.floor(y));
    for(let i=0;i<stride;i++){
      const p=k*stride+i,v=d.values_mm[p];
      values[j*stride+i]=v+(d.values_mm[p+stride]-v)*(y-k);
    }
  }
  Object.assign(d,{rows,values_mm:values,bbox_lv95:b,model_depth_mm:layout.model_depth_mm});
}

function terrain(d, layout,high=true) {
  const {cols,rows,model_width_mm:w,model_depth_mm:h,values_mm:v,bbox_lv95:b}=d;
  if(d.schema !== 'grossrelief-heightmap-v1' || !validBox(b) || !positive(w) || !positive(h))
    throw Error('Schema, LV95-Grenzen oder Modellmasse ungültig.');
  if(layout && (!validBox(layout.bbox_lv95) ||
    b.some((n,i)=>Math.abs(layout.bbox_lv95[i]-n)>.03) ||
    !(Math.abs(layout.model_width_mm-w)<=.05 && Math.abs(layout.model_depth_mm-h)<=.05)))
    throw Error('Höhenraster passt nicht zur layout.csv.');
  if(![cols,rows].every(n=>Number.isInteger(n)&&n>=1&&n<=4096) ||
     !Array.isArray(v) || v.length!==(cols+1)*(rows+1) || v.length>2000000 ||
     !Number.isFinite(d.max_height_mm) || d.max_height_mm<0 ||
     v.some(n=>!Number.isFinite(n)||n<-.0001||n>d.max_height_mm+1))
    throw Error('Ungültige Rastergrösse oder Höhe.');
  // PlaneGeometry beginnt oben links. Zeile 0 bleibt am Nordrand.
  const nx=high?cols*Math.ceil(512/cols):Math.round(cols*.75);
  const nz=high?rows*Math.ceil(768/rows):Math.round(rows*.75);
  const g=new T.PlaneGeometry(w,h,nx,nz);
  g.rotateX(-Math.PI/2);
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const x=i*cols/nx,y=j*rows/nz,a=Math.min(cols-1,Math.floor(x)),b=Math.min(rows-1,Math.floor(y));
    const k=b*(cols+1)+a,l=k+cols+1;
    const row=t=>v[t]+(v[t+1]-v[t])*(x-a);
    g.attributes.position.setY(j*(nx+1)+i,row(k)+(row(l)-row(k))*(y-b));
  }
  g.computeVertexNormals();
  return g;
}

function release(root) {
  const resources=new Set();
  root?.traverse(o=>{
    if(o.geometry) resources.add(o.geometry);
    for(const m of [].concat(o.material||[])) {
      resources.add(m);
      for(const t of Object.values(m)) if(t?.isTexture) resources.add(t);
    }
  });
  for(const r of resources) r.dispose();
}

// Alle Teilnetze teilen dieselbe Projektion. Original-UVs bleiben erhalten.
function normalize(model,format,meta,{width=1.2,depth=.6,upAxis,quarterTurns=0}) {
  const axis=upAxis ?? (format==='stl'?'Z':'Y');
  if(!positive(width)||!positive(depth)||!Number.isInteger(quarterTurns)||
    !['Y','Z'].includes(axis)||(format==='json'&&axis!=='Y'))
    throw Error('Tischmasse oder Achsen ungültig.');
  const root=new T.Group(), frame=new T.Group();
  root.add(frame); frame.add(model);
  if(axis==='Z') frame.rotation.x=-Math.PI/2;
  frame.rotateOnWorldAxis(new T.Vector3(0,1,0),-quarterTurns*Math.PI/2);
  root.updateMatrixWorld(true);
  const box=new T.Box3(), p=new T.Vector3(), meshes=[], seen=new Set();
  frame.traverse(m=>{
    if(!m.isMesh) return;
    if(m.isInstancedMesh||m.isSkinnedMesh||m.morphTargetInfluences?.length)
      throw Error('Bitte ein statisches Relief ohne Instanzen exportieren.');
    if(seen.has(m.geometry)) m.geometry=m.geometry.clone();
    seen.add(m.geometry);
    const a=m.geometry.attributes.position;
    for(let i=0;i<a.count;i++) box.expandByPoint(p.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld));
    meshes.push(m);
  });
  const size=box.getSize(new T.Vector3()), center=box.getCenter(new T.Vector3());
  if(!positive(size.x)||!positive(size.z)||!Number.isFinite(size.y))
    throw Error('Keine gültige Reliefgrundfläche.');
  for(const m of meshes) {
    const g=m.geometry, a=g.attributes.position;
    const uv=new T.BufferAttribute(new Float32Array(a.count*2),2);
    for(let i=0;i<a.count;i++) {
      p.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);
      uv.setXY(i,(p.x-box.min.x)/size.x,(box.max.z-p.z)/size.z);
    }
    g.setAttribute('projectionUv',uv);
    if(!g.attributes.uv || format!=='glb') g.setAttribute('uv',uv);
    if(!g.attributes.normal) g.computeVertexNormals();
  }
  const scale=Math.min(width/size.x,depth/size.z);
  // Rasterhöhen beziehen sich bereits auf die Tischplatte (Sockelunterseite).
  const base=format==='json'?0:box.min.y;
  frame.position.set(-center.x,-base,-center.z);
  frame.scale.setScalar(scale);
  frame.position.multiplyScalar(scale);
  root.updateMatrixWorld(true);
  let disposed=false;
  return {root,meshes,format,scale,meta,quarterTurns,
    size:{width:size.x*scale,depth:size.z*scale,height:(box.max.y-base)*scale},
    dispose(){if(disposed)return; disposed=true; root.removeFromParent(); release(root);}
  };
}

/** URL relativ zu diesem Modul, File oder geordnete Liste alternativer Quellen.
 * Tisch in Metern, +X rechts, -Z oben, quarterTurns im Uhrzeigersinn.
 * projectionUv: NW=(0,1), SO=(1,0) bei CanvasTexture.flipY=true.
 */
export async function loadRelief(source,options={}) {
  const errors=[], {signal,layout}=options;
  for(const entry of Array.isArray(source)?source:[source]) {
    let model,draco,createGrid;
    try {
      signal?.throwIfAborted();
      const file=typeof File!=='undefined' && entry instanceof File;
      const url=file?null:new URL(entry,import.meta.url);
      const name=file?entry.name:url.pathname;
      const format=name.split('.').pop().toLowerCase();
      if(!['stl','glb','json'].includes(format)) throw Error('Erwartet GLB, STL oder JSON.');
      const data=file?entry:await fetch(url,{signal});
      if(!file&&!data.ok) throw Error('HTTP '+data.status);
      let meta=layout??null;
      if(format==='glb') {
        draco=new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/');
        const loader=new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
        model=(await loader.parseAsync(await data.arrayBuffer(),file?'':new URL('.',url).href)).scene;
      } else {
        let geometry;
        if(format==='json') {
          const d=JSON.parse((await data.text()).replace(/^\uFEFF/,''));
          cropNorth(d,layout);
          createGrid=high=>terrain(d,layout,high);
          geometry=createGrid(options.high??true);
          const {values_mm,...info}=d;
          meta={...layout,...info,cols:geometry.parameters.widthSegments,rows:geometry.parameters.heightSegments};
        } else geometry=new STLLoader().parse(await data.arrayBuffer());
        model=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0xffffff,roughness:.92,side:T.DoubleSide}));
      }
      signal?.throwIfAborted();
      return {...normalize(model,format,meta,options),createGrid};
    } catch(e) {
      release(model);
      signal?.throwIfAborted();
      errors.push(new Error((entry?.name??entry)+' – '+e.message,{cause:e}));
    } finally {draco?.dispose();}
  }
  throw new AggregateError(errors,errors.map(e=>e.message).join('\n')||'Keine Reliefquelle.');
}
