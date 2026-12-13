import assert from 'node:assert/strict';
import fs from 'node:fs';
import {score,nearestSegment,mapping} from './geo-quiz.js';
import {codeForLevel,levelFromCode} from './crypto.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('./assets/maps/'+name+'.geojson',import.meta.url)));
const line={type:'MultiLineString',coordinates:[[[0,0],[1000,0]],[[0,800],[300,800]]]};
assert.equal(score([300,0],line).points,100);
assert.equal(score([300,100],line).points,50);
assert.equal(score([300,800],line).points,100);
assert.equal(score([1500,0],line).points,0);
assert.equal(score([6000,0],line).points,0);
assert.equal(nearestSegment([4,3],[0,0],[0,0]).distance,5);
const polygon={type:'Polygon',coordinates:[[[0,0],[100,0],[100,100],[0,100],[0,0]],[[20,20],[80,20],[80,80],[20,80],[20,20]]]};
assert.equal(score([10,10],polygon).points,100);
assert.equal(score([30,30],polygon).distance,10);
assert.equal(score([30,20],polygon).distance,0);
assert.equal(score([120,50],polygon).distance,20);
const map=mapping({worldToLocal:p=>p},{width:2,depth:3},[2688000,1223000,2696000,1235000]);
for(const p of [[2688000,1235000],[2696000,1223000],[2691314.85,1229452.7]])
 assert.deepEqual(map.toLV95({clone:()=>map.toLocal(p)}),p);
for(const f of read('wasser').features){
 const l=f.geometry.coordinates;
 assert.equal(f.geometry.type,'LineString');
 for(const i of [0,Math.floor(l.length/2),l.length-1])assert.equal(score(l[i],f).points,100);
}
const towns=read('orte').features;
for(const f of towns){
 if(f.geometry.type==='Point')assert.equal(score(f.geometry.coordinates,f).distance,0);
 else assert.equal(score(f.geometry.coordinates[0][0],f).distance,0);
}
for(const [name,pos] of [['Wädenswil',[2693002,1231740]],['Hütten',[2692829,1225679]],['Schönenberg ZH',[2691342,1227780]]]){
 const target=towns.find(f=>f.properties.name===name);
 assert.equal(target.geometry.type,'Polygon');
 assert.equal(score(pos,target).points,100);
 assert.equal(score([2694090,1233420],target).points,0);
}
for(const f of read('verkehr').features)assert(['Autobahn','6m Strasse','8m Strasse','10m Strasse'].includes(f.properties.objektart));
for(let i=1;i<=5;i++)assert.equal(levelFromCode(codeForLevel(i,'MUSTER'),'MUSTER'),i);
console.log('LV95, Geometrien, Schwellenwerte, Kartendaten und Vigenère geprüft.');

assert.equal(score([250,19.99],line).points,100);
assert.ok(score([250,50.1],line).points<100);
assert.equal(score([250,50.10],line,150,200).points,100);
for(const [theme,count] of [[1,13],[3,15],[4,11],[5,10]]){
 const a=JSON.parse(fs.readFileSync(new URL('./assets/maps/quiz'+theme+'.json',import.meta.url)));
 assert.equal(a.length,count);assert.equal(new Set(a.map(t=>t.name)).size,count);
 for(const t of a){
   let p=t.anchor??t.geometry.coordinates;
   while(Array.isArray(p[0]))p=p[0];
   assert.equal(score(p,t.geometry).points,100,t.name);
 }
}
console.log('50-m-Grenze, Ortsradien und alle 49 Geometrien geprüft.');
import {jokerScore} from './geo-quiz.js';
for(const [m,p] of [[0,100],[50,100],[51,99],[100,50],[149,1],[150,0],[151,0]])assert.equal(score([300,m],line).points,p);
assert.deepEqual(score([300,200],line,150,100).point,[300,100]);
for(let i=1;i<=5;i++){
 const catalog=JSON.parse(fs.readFileSync(new URL('./assets/maps/joker'+i+'.json',import.meta.url)));
 const pin=[2691000,1231000];
 for(const t of catalog)assert.ok(Number.isFinite(score(pin,t.geometry).distance));
 const target=jokerScore(pin,'?',catalog).target;
 const here=score(pin,target.geometry).point;
 assert.equal(jokerScore(here,target.name,catalog).points,100);
 assert.equal(jokerScore(here,target.name.toLowerCase(),catalog).points,0);
}
import {duplicateJokers} from './geo-quiz.js';
const cards=[{name:'Zürichsee'},...['Reidholz','Zürichsee','Reidholz'].map(name=>({name,blank:true}))];
const positions=[null,{order:3},{order:1},{order:2}];
const duplicates=duplicateJokers(cards,positions);
assert.deepEqual([...duplicates],[2,1]);
const targets=cards.map(t=>({...t,geometry:line}));
assert.deepEqual(cards.map((t,i)=>jokerScore([300,0],t.name,targets,duplicates.has(i)).points),[100,0,0,100]);
assert.equal(jokerScore([300,0],'reidholz',targets).points,0);
assert.equal(duplicateJokers(cards,[null,{order:1},null,null]).size,0);
console.log('Pflichtnamen, Joker-Reihenfolge und Schreibweise geprüft.');
import {forestName} from './geo-quiz.js';
const woods=JSON.parse(fs.readFileSync(new URL('./assets/maps/quiz2.json',import.meta.url)));
assert.equal(woods.length,15);
assert.equal(forestName('Gulmenwald',woods),'Gulmenholz');
assert.equal(forestName('Gulmenholtz',woods),'Gulmenholtz');
assert.equal(forestName('Brandholz',[{name:'Brand'}]),'Brand');
for(const [name,pin] of [['Gulmenholz',[2691873,1231827]],['Winterbergholz',[2691285,1232624]],['Gerenholz',[2693374,1229559]],['Chaltenbodenholz',[2690950,1229150]],['Hüttner Egg',[2692870,1224169]]]){
 assert.equal(score(pin,woods.find(t=>t.name===name).geometry).points,100);
}
import {feedbackStyle} from './geo-quiz.js';
for(const [distance,color] of [[0,'#00624c'],[50,'#00624c'],[75,'#9cdb5e'],[100,'#ffe04c'],[125,'#ffab37'],[150,'#f4771c'],[150.01,'#b42332']]){
 assert.equal(feedbackStyle({distance}).color,color);
}
assert.equal(new Set(Array.from({length:101},(_,i)=>feedbackStyle({distance:i+50}).color)).size,101);
assert.equal(feedbackStyle({distance:1,duplicate:true,points:0}).color,'#b42332');
import {evaluateRound} from './geo-quiz.js';
for(const count of [7,8,10,11,13,15,18]){
 const limit=60*count;
 assert.equal(evaluateRound(limit,count).grade,4);
 assert.equal(evaluateRound(limit,count).passed,true);
 assert.equal(evaluateRound(limit-.001,count).passed,false);
 assert.equal(evaluateRound(count*100,count).grade,6);
 assert.equal(evaluateRound(0,count).grade,1);
}
