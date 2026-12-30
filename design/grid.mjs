// Original sprite studies on the game's integer pixel grid. Run with Node 22+.
// Layers share one opaque outline. All unpainted pixels remain transparent.
import { crc32, deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const word = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
function chunk(tag, data) {
  const payload = Buffer.concat([Buffer.from(tag), data]);
  return Buffer.concat([word(data.length), payload, word(crc32(payload))]);
}
export function write(name, w, h, art, opaque=false) {
  const channels=opaque?3:4;
  const rows = Buffer.alloc((w*channels+1)*h);
  art.forEach((c,i) => {
    if(c) rows.writeUIntBE(parseInt(opaque ? c : c+'ff',16), 1 + i*channels + Math.floor(i/w), channels);
  });
  const header = Buffer.concat([word(w),word(h),Buffer.from([8,opaque?2:6,0,0,0])]);
  const file = Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]);
  writeFileSync(name instanceof URL ? name : new URL('./sprites/'+name+'.png',import.meta.url),file);
}

export function grid(w,h,ink) {
  const art = Array(w*h).fill(null);
  function dot(c,x,y) {
    if (x>=0 && x<w && y>=0 && y<h) art[y*w+x]=c;
  }
  function rect(c,x,y,s,t) {
    for(let j=y;j<y+t;j++) for(let i=x;i<x+s;i++) dot(c,i,j);
  }
  function oval(c,x,y,rx,ry) {
    for(let j=y-ry;j<=y+ry;j++) for(let i=x-rx;i<=x+rx;i++)
      if(((i-x)/(rx+.3))**2+((j-y)/(ry+.3))**2<=1) dot(c,i,j);
  }
  function poly(c,...pts) {
    const ys=pts.filter((_,i)=>i%2);
    for(let y=Math.min(...ys);y<Math.max(...ys);y++){
      const cuts=[];
      for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
        const a=pts[i+1], b=pts[j+1];
        if((y<a)!=(y<b)) cuts.push(pts[i]+(y+.5-a)*(pts[j]-pts[i])/(b-a));
      }
      cuts.sort((a,b)=>a-b);
      for(let k=0;k<cuts.length;k+=2)
        for(let x=Math.round(cuts[k]);x<Math.round(cuts[k+1]);x++) dot(c,x,y);
    }
  }
  function outline() {
    art.slice().forEach((c,i)=>{
      if(!c) return;
      for(const offset of [1,-1,w,-w]){
        const j=i+offset;
        if(j>=0 && j<art.length && Math.abs(i%w-j%w)<=1 && !art[j]) art[j]=ink;
      }
    });
  }
  return {art,ink,dot,rect,oval,poly,outline};
}

