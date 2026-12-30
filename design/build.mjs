// Run "make build && node design/build.mjs" from the repository root.
import './draw.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.',import.meta.url));
const studies = [
  ['hemoglobird','Hemoglobird','Sleepy fang gates'],
  ['fizz-fin','Fizz Fin','Soda straws'],
  ['post-haste','Post Haste','Rubber stamps']
];
const source = readFileSync(root+'lab.html','utf8');
const wasm = readFileSync(root+'../web/game.wasm').toString('base64');
for(const embed of [true,false]) {
  const uri = name=>embed?'data:image/png;base64,'+readFileSync(root+name+'.png').toString('base64'):root+name+'.png';
  const cards=studies.map(([name,title,theme],index)=>`
  <article class="${index?'':'chosen'}">
    <div class="screen">
      <img class="board" src="${uri('boards/'+name)}" alt="${title} concept art" draggable="false">
      <button class="live" aria-label="Fly ${title}" hidden><canvas width="288" height="512"></canvas></button>
    </div>
    <footer>
      <div class="icon"><img alt="" src="${uri('sprites/'+name)}"></div>
      <div><strong>${title}</strong><small>${theme}</small></div>
    </footer>
    <img alt="" hidden class="gate" src="${uri('sprites/'+name+'-gate')}">
  </article>`).join('');
  const file = source.replace('<!--ART-->',()=>cards).replace('WASM_DATA',()=>wasm);
  const folder=embed?'dist':'build';
  mkdirSync(root+'../'+folder,{recursive:true});
  writeFileSync(root+'../'+folder+'/flight-studies.html',file);
}
