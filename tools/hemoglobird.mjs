// Source pixels shared by the browser, the native Blood renderer and app icons.
import {grid,write} from '../design/grid.mjs';
import {font} from '../web/pixels.js';
const ink='1b0b28',dark='320e30',cream='fff0cf',white='fffdf2',red='f82046',wine='8d1036',pink='ff8b8b';
const asset=(name,w,h,paint)=>{
  const g=grid(w,h,ink);paint(g);
  write(new URL('../web/sprites/'+name+'.png',import.meta.url),w,h,g.art);
  return g;
};
const mix=(a,b,f)=>[0,2,4].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');
function letters(g,str,x,y,s,col) {
  const start=Math.round(x-(str.length*6-1)*s/2);
  [...str].forEach((k,i)=>font[k]?.forEach((bits,j)=>{
    for(let n=0;n<5;n++)if(bits&(16>>n))g.rect(col,start+(i*6+n)*s,y+j*s,s,s);
  }));
}
function star(g,x,y,r,c=cream) {
  g.rect(c,x-r,y,1+2*r,1);g.rect(c,x,y-r,1,1+2*r);
  if(r>=3)g.rect(c,x-1,y-1,3,3);
}
function pip(g,x,y,s) {
  g.poly(wine,x,y-s*2,x+s,y,x+s,y+s,x-s,y+s,x-s,y);
  g.oval(wine,x,y+s,s,s);g.oval(red,x,y,s-1,s);
  g.rect(pink,x-1,y-1,1,2);
}

// One curled drop and a dark, independently articulated wing.
function drawHero(g,f,body,shadow) {
  const {dot,rect,poly,oval,outline}=g;
  oval(shadow,17,13,12,9);oval(body,17,12,11,8);
  poly(body,6,12,9,7,13,6,10,1,16,2,24,6,26,10);
  poly('ffb390',10,1,16,1,24,5,23,6,15,3,12,3);
  rect(pink,8,8,3,1);rect('ff7382',11,7,3,1);rect(white,18,5,3,1);rect(white,20,6,2,1);
  for(let x=12;x<21;x++)dot('ef4859',x,20);
  oval(ink,23,12,6,5);oval(cream,23,12,5,4);
  rect(body,17,7,11,3);rect(ink,17,9,12,2);
  rect(ink,24,10,3,4);dot(cream,24,13);
  poly(ink,28,10,33,13,28,16);poly('ffac46',29,11,33,13,29,14);
  poly(ink,22,16,29,15,26,22);poly(cream,24,17,28,17,26,21);
  const y=[6,12,18][f];
  poly(ink,16,14,12,y,3,y-1,4,y+4,10,17,14,18,16,16);
  oval(ink,10,[11,14,17][f],5,3);
  poly(shadow,15,14,11,y+1,4,y,6,y+4,11,16,14,16);
  oval(shadow,10,[11,14,17][f],4,2);
  rect('fe455c',7,[9,13,16][f],4,1);
  outline();
}
for(const [name,c,d] of [['ruby',red,'b60d39'],['cherry','f61863','a00e40'],['scarlet','ff412c','bd1431']]){
  for(const [i,f] of ['up','mid','down'].entries())
    asset(name+'-'+f+'flap',34,24,g=>drawHero(g,i,c,d));
}
asset('puddle',62,28,g=>{
  const {oval,rect,poly}=g;
  oval(wine,30,21,28,4);oval(red,33,18,22,4);oval(wine,29,16,17,7);
  oval(red,29,15,17,6);poly(red,18,13,19,6,16,3,30,10);
  oval(ink,39,13,7,4);oval(cream,39,13,5,3);rect(red,32,8,13,3);
  rect(ink,32,10,14,2);rect(ink,41,12,3,2);
  poly(ink,42,17,49,16,45,23);poly(cream,44,17,48,17,45,21);
  oval(ink,23,19,8,4);oval('ae0d38',23,19,7,3);
  rect(white,25,10,4,1);rect(pink,9,20,5,1);g.outline();
});
for(const [name,r] of [['drop',4],['bead',2],['mist',1]])
  asset(name,2*r+3,4*r+3,g=>{pip(g,r+1,r*2+1,r);g.outline()});
asset('pop',56,56,g=>{
  for(let j=0;j<10;j++){
    const a=j*Math.PI*.2;
    g.poly(cream,28,28,28+Math.round(Math.cos(a)*27),28+Math.round(Math.sin(a)*27),
      28+Math.round(Math.cos(a+.46)*13),28+Math.round(Math.sin(a+.46)*13));
  }
  g.oval(cream,28,28,16,16);
});

// The first row is the collision edge. Only the far side of a passed gate animates.
for(let i=0;i<4;i++)asset('jaw'+i,52,320,g=>{
  const {rect,oval,poly}=g;
  const [face,base,shade,glow]=i%2?['813875','5b235f','301743','bf619a']:['91306b','67205b','3b123f','dc6198'];
  rect(ink,2,25,48,296);rect(shade,4,25,44,295);
  for(let y=38;y<360;y+=36){
    poly(base,4,y,48,y-21,48,y+9,4,y+30);
    poly(face,5,y+2,47,y-18,47,y-13,5,y+7);
    poly(glow,7,y+3,11,y+1,11,y+14,7,y+16);
    poly(shade,40,y-9,46,y-12,46,y+5,40,y+8);
  }
  rect(ink,1,1,50,31);rect(base,2,4,48,25);rect(face,5,6,40,19);
  rect(shade,45,7,4,22);rect(glow,4,9,3,10);
  rect(ink,2,0,48,8);rect('bb3c68',4,2,44,3);
  for(const x of [10,41]){
    poly(ink,x-7,10,x-2,0,x+3,0,x+7,10);
    poly('ffbe83',x-5,9,x,1,x+1,1,x+5,9);
    poly(cream,x-4,7,x,1,x+1,1,x+2,7);
  }
  for(const x of [15,36]){
    oval('ff6286',x+(x<20?-4:4),23,4,1);
    if(i>1){
      oval(ink,x,16,6,5);oval(cream,x,16,4,4);rect(ink,x,13,3,6);
    }else{
      rect(ink,x-5,15,2,3);rect(ink,x+3,15,2,3);rect(ink,x-3,17,6,2);
    }
  }
  rect('ff7785',6,3,3,1);rect(ink,0,6,2,21);rect(ink,50,6,2,21);
});
let seed=859;
function rand(n){ seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n) }
for(const night of [0,1])asset(night?'background-night':'background-day',288,400,g=>{
  const {dot,rect,oval,poly}=g;
  for(let y=0;y<400;y++)rect(mix('1b0b30',night?'673884':'ab3f78',(y/400)**1.6),0,y,288,1);
  for(let i=0;i<117;i++){
    const x=rand(283)+2,y=rand(340)+4;
    star(g,x,y,i%14?rand(2):3,i%6?'bd7daf':cream);
  }
  for(const [x,y,r] of [[35,86,18],[237,114,22],[38,271,17],[231,308,27],[102,336,17]]){
    const c=night?'573071':'713063';
    oval(c,x,y,r,Math.floor(r*.58));oval(c,x-17,y+3,14,6);oval(c,x+17,y+3,16,6);
    rect(c,x-32,y+4,72,4);rect('a24c81',x-5,y-Math.floor(r*.58),10,2);
    rect(c,x+15,y+12,28,2);
  }
  for(let row=0;row<2;row++){
    const c=row?'210e33':'4c1c50';
    for(let x=0;x<288;){
      const w=24+rand(20),y=338+rand(31)+row*18,h=14+rand(21);
      rect(c,x,y,w,400-y);poly(c,x-3,y,x+w/2|0,y-h,x+w+3,y);
      rect(c,x+4,y-18,6,17);rect(c,x+3,y-20,8,4);
      if(rand(2))rect(c,x+w-10,y-22,6,20);
      for(let j=6;j<w-6;j+=13)if(rand(4)){
        const a=row?'ffc172':'bb5971';
        rect(a,x+j,y,7,11);rect(a,x+j+1,y-2,5,3);
        rect(c,x+j+3,y-2,1,14);rect(c,x+j,y+3,7,1);
      }
      x+=w+1;
    }
  }
});
for(const big of [false,true]){
  const r=big?80:35,n=2*r+4;
  asset(big?'halo':'moon',n,n,g=>{
    const c=r+2;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      if(Math.hypot(x-c,y-c)>r)continue;
      const u=(x-c)/r,v=(y-c)/r;
      if([[.35,-.93],[.67,-.72],[.94,-.48]].some(([a,b])=>Math.hypot(u-a,v-b)<.245))continue;
      const base=mix('ffdfa0','ff8761',Math.floor(y/6)*6/n);
      g.dot(big?base:mix(base,'843766',.44),x,y);
    }
    if(big)for(const [x,y,d] of [[31,61,8],[38,50,4],[124,111,11],[116,126,4],[44,131,5],[74,16,4]])g.oval('ffaf74',x,y,d,d-1);
  });
}
asset('base',336,112,({rect,oval})=>{
  rect(ink,0,0,336,112);
  for(let y=0;y<6;y++)for(let x=-24;x<336;x+=24){
    const u=x+y%2*12,v=y*16+3;
    rect('592054',u,v,22,11);rect('401640',u+2,v+10,18,5);
    rect('883168',u+1,v,20,3);rect('702759',u+2,v+3,3,5);
  }
  rect('691535',0,1,336,7);rect('d5284c',0,2,336,3);
  for(let x=0;x<336;x+=24){
    rect('ff7180',x+1,2,10,1);rect('9e1539',x+7,5,6,9);oval('9e1539',x+10,14,3,3);
    rect('ea3054',x+8,6,2,8);rect('ba1b3b',x+17,5,3,4);
  }
  rect(ink,0,99,336,13);
});

// Draw every edge of the wordmark on the grid, including its extruded shadow.
const caps={
  H:[99,99,99,127,127,99,99,99,99], E:[127,127,96,124,124,96,96,127,127],
  M:[99,119,127,127,107,107,99,99,99],O:[62,127,99,99,99,99,99,127,62],
  G:[62,127,99,96,111,103,99,127,62],L:[96,96,96,96,96,96,96,127,127],
  B:[126,127,99,126,126,99,99,127,126], I:[62,62,12,12,12,12,12,62,62],
  R:[126,127,99,99,126,124,110,103,99],D:[124,126,103,99,99,99,103,126,124]
};
function heading(g,str,x,y,s,scarlet=false){
  const x0=x-(str.length*8-1)*s/2;
  function layer(dx,dy,pad,color){
    [...str].forEach((k,i)=>caps[k].forEach((bits,j)=>{
      for(let b=0;b<7;b++)if(bits&(64>>b)){
        const c=color||(scarlet?['ff9591','ff4c64','ff314e','f92547','ef2043','ef2043','e6173e','da123a','b60834'][j]:
          j===0?'fffdf0':j<7?cream:'ffd1a2');
        g.rect(c,Math.round(x0+(8*i+b)*s)+dx-pad,y+j*s+dy-pad,s+pad*2,s+pad*2);
      }
    }));
  }
  layer(0,6,4,ink);layer(0,0,4,ink);layer(0,4,2,'611039');layer(0,0,0);
}
asset('title',248,105,g=>{
  heading(g,'HEMO',124,5,4,true);
  heading(g,'GLOBIRD',124,51,4);
  for(const [x,y,l] of [[69,41,8],[133,41,6],[206,87,13],[77,87,7]]){
    g.poly(ink,x-9,y,x+9,y,x,y+l+5);g.poly(cream,x-6,y,x+6,y,x,y+l);
  }
  for(const [x,h] of [[21,9],[27,4],[120,6],[201,10],[209,4]]) {
    g.rect(ink,x-3,87,7,h+2);g.oval(ink,x,87+h,3,3);
    g.rect('c50936',x-2,86,5,h+1);g.oval('d61940',x,87+h,2,2);
    g.rect('ff676b',x-1,87,1,h);
  }
  star(g,31,27,5);star(g,219,17,4);star(g,228,32,2);
});
for(let n=0;n<=9;n++)asset(String(n),24,36,g=>{
  for(const [dx,dy,c] of [[0,3,ink],[0,0,ink],[0,2,'76314a'],[0,0,cream]])
    letters(g,String(n),12+dx,2+dy,4,c);
  g.outline();g.outline();
});
function caption(g,str,x,y,s,col=cream){
  for(const [a,b] of [[-2,0],[2,0],[0,-2],[0,3],[0,1]])letters(g,str,x+a,y+b,s,ink);
  letters(g,str,x,y,s,col);
}
asset('ready',240,42,g=>caption(g,'GET READY',120,4,4));
asset('tap',244,47,g=>{
  caption(g,'TAP TO CIRCULATE',122,17,2);
  for(const x of [102,142])star(g,x,5,3);
  pip(g,122,4,2);
});
asset('credit',202,35,g=>{
  caption(g,'WRITTEN IN',101,2,1);
  caption(g,'COLD BLOOD',101,14,2,'ff8990');
  for(const x of [23,179]){
    g.rect('eb3854',x-12,20,24,2);g.rect('eb3854',x-4,16,2,6);
    g.rect('ff6580',x,12,2,15);g.rect('eb3854',x+4,18,2,6);
  }
});
asset('card',220,171,g=>{
  const {rect,oval}=g;
  rect(ink,4,1,212,167);rect(ink,0,6,220,155);
  rect('c47357',4,5,212,157);rect('ffd094',4,4,212,154);
  rect(cream,6,5,208,147);rect(white,10,5,200,4);
  for(let x=5;x<210;x+=14)g.poly(cream,x,151,x+14,151,x+7,160);
  for(const [x,y,r] of [[193,2,12],[207,13,11],[218,27,10]]){
    oval(ink,x,y,r+3,r+3);oval(null,x,y,r,r);
  }
  // The receipt was bitten before it was stamped.
  for(const [x,y,h] of [[185,15,8],[190,17,4],[202,27,15],[208,34,6]]){
    rect(wine,x-2,y,5,h);oval(wine,x,y+h,2,2);
    rect('e62247',x-1,y,2,h+1);rect('ff8b88',x-1,y+h-1,1,1);
  }
  letters(g,'NIGHT',110,14,2,'96344a');
  letters(g,'RECEIPT',110,33,3,ink);
  for(let x=18;x<205;x+=10)rect('cc906c',x,60,5,2);
  letters(g,'SCORE',58,68,2,'a12e47');letters(g,'BEST',58,111,2,'a12e47');
  rect('edbd93',111,70,1,74);
});
asset('new',170,16,g=>{
  g.rect(wine,110,1,56,13);letters(g,'NEW BEST',138,4,1,cream);
});
for(let i=0;i<=4;i++)asset('seal'+i,58,58,g=>{
  const {oval,rect,poly}=g;
  for(const x of [17,33]){
    poly(ink,x,28,x+11,29,x+11,58,x+5,54,x-2,58);
    poly(wine,x+1,29,x+10,30,x+9,55,x+5,52,x,55);
  }
  for(let j=0;j<12;j++){
    const a=Math.PI*j/6;
    oval(ink,29+Math.round(Math.cos(a)*20),27+Math.round(Math.sin(a)*20),7,7);
  }
  oval('a10c35',29,27,25,25);oval('ff4363',29,25,23,22);oval('ca143a',29,27,20,19);
  oval('7b1033',29,26,18,17);oval('d11d43',29,28,17,16);
  rect('ffb4aa',16,8,7,2);rect(pink,10,13,3,4);
  if(i){
    letters(g,'TYPE',29,16,1,cream);
    letters(g,['','O','A','B','AB'][i],29,26,2,['',cream,'ffe9d2','ffcf58','9bfff2'][i]);
  }else{
    oval(ink,29,27,12,9);oval(cream,29,27,10,7);
    rect('d11d43',16,16,26,9);rect(ink,17,23,24,3);
    rect(ink,32,25,5,5);poly(cream,31,35,37,34,34,41);
  }
});

// Opaque launcher artwork, with enough breathing room for platform masks.
const icon=grid(48,48,ink);
for(let y=0;y<48;y++)icon.rect(mix('240d3b','82215e',y/48),0,y,48,1);
icon.oval('ffb473',24,24,19,19);
icon.oval('401345',35,7,5,5);icon.oval('421447',41,13,5,5);
const mascot=grid(34,24,ink);
drawHero(mascot,1,red,'b60d39');
mascot.art.forEach((c,i)=>{if(c)icon.dot(c,7+i%34,12+Math.floor(i/34))});
star(icon,6,11,2);star(icon,42,32,2);
for(const [path,size] of [['web/icon.png',48],['ios/Assets.xcassets/AppIcon.appiconset/Icon.png',1024]]){
  const pixels=Array.from({length:size*size},(_,i)=>icon.art[Math.floor(Math.floor(i/size)*48/size)*48+Math.floor(i%size*48/size)]);
  write(new URL('../'+path,import.meta.url),size,size,pixels,true);
}

// The title has room for a second scale of pixel art and a full wing stroke.
for(let f=0;f<3;f++)asset('portrait'+f,70,54,g=>{
  const {oval,poly,rect,dot}=g;
  oval('870d32',33,30,25,20);oval('c70c39',33,29,24,19);
  oval('f82046',34,27,23,17);oval('ff3552',33,24,19,14);
  poly(red,11,25,15,19,22,14,23,11,18,3,18,2,31,6,43,11,50,16,35,24);
  poly('ff7b79',18,2,29,5,42,10,48,14,36,10,22,5);
  poly('ffca98',17,2,21,2,32,6,24,5);
  poly('ff9890',12,23,18,16,23,13,19,18);
  oval(white,36,12,4,1);oval(white,41,14,2,1);dot(white,44,16);
  oval(ink,46,28,12,10);oval(cream,46,28,10,8);
  rect(red,33,17,24,6);rect(ink,33,21,25,3);
  oval(ink,51,25,4,4);dot(cream,53,24);
  poly(ink,57,22,67,26,68,29,57,33);
  poly('ff972b',58,24,66,27,58,30);rect('ffdc76',59,25,3,1);
  poly(ink,43,37,57,34,51,46,48,46);poly(cream,46,37,54,36,50,44);
  rect('ffc67b',47,37,6,1);
  const y=[13,25,39][f],cy=[24,31,36][f];
  oval(ink,21,cy,10,7);
  poly(ink,31,cy+1,26,cy-5,17,y,6,y-2,7,y+4,15,cy+6,24,cy+7);
  oval('970d35',21,cy,8,5);
  poly('bc1137',28,cy,20,cy-4,9,y+1,14,cy+2,21,cy+4);
  poly('ec2b4b',10,y+1,16,y+2,23,cy-3,18,cy-3);
  g.outline();g.outline();
});
