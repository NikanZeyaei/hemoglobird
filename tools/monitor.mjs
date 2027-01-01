// The moving ECG trace is rendered by pulse.blood over this glass and bezel.
import {grid, write} from '../design/grid.mjs';
import {font} from '../web/pixels.js';

const ink = '180b2a', cream = 'fff0ce';
function sprite(name, w, h, paint) {
  const g = grid(w,h,ink);
  paint(g);
  write(new URL('../web/sprites/'+name+'.png', import.meta.url), w,h,g.art);
}

sprite('monitor',268,62,({rect,dot})=>{
  function rounded(x,y,w,h,c) {
    rect(c,x+5,y,w-10,h); rect(c,x+2,y+2,w-4,h-4); rect(c,x,y+5,w,h-10);
  }
  rounded(0,0,268,62,ink);
  rounded(2,2,264,58,'57183f');
  rounded(2,2,264,55,'98305d');
  rounded(4,5,260,52,'290f2f');
  rounded(5,7,258,48,'160d22');
  for(let y=15;y<=47;y+=8) rect('35152f',42,y,214,1);
  for(let x=46;x<257;x+=8) {
    rect('35152f',x,9,1,44);
    for(let y=15;y<=47;y+=8) dot('582041',x,y);
  }
  rect('481838',40,9,1,44);
  rect('e55373',10,2,31,1);rect('ff8391',11,3,8,1);
  rect('d84574',215,2,43,1);
  for(let x=12;x<259;x+=60)rect('36112d',x,57,6,2);
});
for(let i=0;i<3;i++) {
  sprite('heart'+i,34,32,({rect,poly,oval,outline})=>{
    const r=5+i;
    oval('aa143c',12,13,r,r);oval('aa143c',22,13,r,r);
    poly('aa143c',12-r,15,22+r,15,18,26+i,16,26+i);
    const red=['ed214b','ff3e56','ff7057'][i];
    oval(red,12,12,r,r-1);oval(red,22,12,r,r-1);
    poly(red,12-r,13,22+r,13,18,23+i,16,23+i);
    rect(cream,11-i,9-i,4,2);rect('ffada5',9-i,11-i,2,2);
    outline();
  });
}
sprite('broken',34,32,({poly,rect,outline})=>{
  poly('893056',6,11,11,7,16,9,13,15,17,16,13,23,6,16);
  poly('893056',20,9,24,7,29,11,28,16,17,26,21,15,17,14);
  rect('e45a78',9,10,4,2);rect('e45a78',22,9,3,2);
  outline();
});
sprite('tip',9,9,({rect,oval})=>{
  oval('a82551',4,4,4,4);oval('ff4356',4,4,3,3);
  rect(cream,3,2,3,5);rect(cream,2,3,5,3);
});
for (const crash of [false,true]) {
  sprite(crash?'splat':'stain',52,48,({oval,rect})=>{
    const y=24, r=crash?14:5;
    oval('8d123c',25,y,r+6,r);oval('cb113f',26,y-1,r+4,r-2);
    for(const [x,len,w] of [[14,6,2],[21,12,3],[29,8,2],[33,4,1]]) {
      rect('9d1337',x-w,y,2*w+1,len);oval('9d1337',x,y+len,w,w+1);
      rect('fa3052',x-1,y,1,len);
    }
    for(let n=0;n<14;n++) {
      const a=n*2.4;
      const x=26+Math.round(Math.cos(a)*(18+n%6)),v=y+Math.round(Math.sin(a)*(crash?20:7));
      oval(n%3?'ab0d30':'ef2954',x,v,1+n%2,1+n%2);
    }
    rect('ff7e86',21,y-r+2,4,1);
  });
}
sprite('wordmark',218,45,({rect,poly,outline})=>{
  [...'HEMOGLOBIRD'].forEach((key,i)=>font[key].forEach((bits,y)=>{
    for(let x=0;x<5;x++)if(bits&(16>>x)){
      const a=12+i*18+x*3,b=6+y*3;
      rect('730e38',a,b+3,3,3);
      rect(i<4?(y<1?'ff8386':'fe2249'):(y<6?cream:'ffc798'),a,b,3,3);
    }
  }));
  for(const x of [37,76,144,201])poly(cream,x-4,27,x+4,27,x,34);
  for(const x of [15,86,91,163])rect('eb224c',x,27,2,x%7+5);
  outline();outline();
});
