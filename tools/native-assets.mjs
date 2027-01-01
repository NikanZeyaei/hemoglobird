// Reuse the web UI artwork at build time. Emit RGBA records for pack.py.
import { graphics, ink } from '../web/pixels.js';

function blob(name, bytes, w, h) {
  const header = Buffer.alloc(9);
  header.writeUInt8(name.length, 0);
  header.writeUInt16LE(w, 1);
  header.writeUInt16LE(h, 3);
  header.writeUInt32LE(bytes.length, 5);
  process.stdout.write(header);
  process.stdout.write(name);
  process.stdout.write(bytes);
}

// All the non-sprite elements in pixels.js are painted with solid rectangles.
function bake(name, x0, y0, w, h, paint) {
  const data = Buffer.alloc(w*h*4);
  const ui = graphics({
    set fillStyle(hex) {
      let rgb = hex.slice(1);
      if (rgb.length === 3) rgb = rgb.replace(/./g, '$&$&');
      this.pixel = Buffer.from(rgb+'ff', 'hex');
    },
    fillRect(x,y,width,height) {
      x -= x0;
      y -= y0;
      if (x<0 || y<0 || x+width>w || y+height>h) throw Error('Clipped '+name);
      for (let row=y; row<y+height; row++) {
        const start = (row*w+x)*4;
        data.fill(this.pixel,start,start+width*4);
      }
    },
  }, {});
  paint(ui);
  blob(name,data,w,h);
}

for (const [name,x,y,w,h] of [
  ['paused',63,0,162,48],
  ['rating',27,0,234,126],
]) bake(name,x,y,w,h,ui=>ui.art(name,0,1));
bake('board',27,90,234,250,ui=>ui.scoreboard());
bake('dash',0,0,10,14,ui=>ui.text('-',5,0,2,'#ac5a5c'));
for (let i=1;i<=4;i++) {
  bake('rank'+i,-10,-10,20,22,ui=>ui.rankBadge(i,0,0));
}
for (const [id,w,h] of [
  ['play',180,54], ['scores',46,46], ['rate',46,46], ['retry',218,52],
  ['home',44,44], ['home',90,36], ['scores',44,44], ['back',100,44], ['share',44,44],
  ['resume',122,54], ['pause',36,36], ['homeIcon',36,36], ['audio',36,36],
  ['full',36,36], ['star1',38,40],
]) {
  const toggles = ['audio','full','star1'].includes(id) ? [0,1] : [0];
  for (const on of toggles) for (const state of ['normal','hot','down']) {
    const settings = {muted:on, expanded:on, rating:on};
    bake(`${id}-${w}-${on}-${state}`, -w/2, -h/2-2, w, h+2,
      ui=>ui.button(id,0,0,w,h,settings,state==='hot',state==='down'));
  }
}
bake('silent',0,0,208,42,ui=>{
  ui.panel(0,0,208,40);
  ui.text('NO AUDIO DEVICE',104,12,2,ink);
});
for (const [name,copied,saved] of [
  ['shared',true,true], ['savedOnly',false,true],
  ['copiedOnly',true,false], ['shareFailed',false,false],
]) {
  bake(name,0,0,208,58,ui=>{
    ui.panel(0,0,208,56);
    ui.text(copied?'SCORE COPIED':'COPY FAILED',104,10,2,ink);
    ui.text(saved?'PNG IN PICTURES':'PNG SAVE FAILED',104,30,2,'#a02a4c');
  });
}
