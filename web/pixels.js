// Five columns per glyph, stored a row at a time, most significant bit first.
export const font = {
  A:[14,27,27,31,27,27,27], B:[30,27,27,30,27,27,30], C:[15,24,24,24,24,24,15],
  D:[30,27,27,27,27,27,30], E:[31,24,24,30,24,24,31], F:[31,24,24,30,24,24,24],
  G:[15,24,24,27,27,27,15], H:[27,27,27,31,27,27,27], I:[15,6,6,6,6,6,15],
  J:[7,3,3,3,3,27,14], K:[27,27,28,24,28,27,27], L:[24,24,24,24,24,24,31],
  M:[17,27,31,31,27,27,27], N:[19,27,31,31,31,27,25], O:[14,27,27,27,27,27,14],
  P:[30,27,27,30,24,24,24], Q:[14,27,27,27,31,30,15], R:[30,27,27,30,28,27,27],
  S:[15,24,24,14,3,3,30], T:[31,31,6,6,6,6,6], U:[27,27,27,27,27,27,14],
  V:[27,27,27,27,27,14,4], W:[27,27,27,31,31,27,17], X:[27,27,14,4,14,27,27],
  Y:[27,27,27,14,6,6,6], Z:[31,3,6,12,24,24,31],
  0:[14,27,27,27,27,27,14], 1:[6,14,6,6,6,6,15], 2:[30,3,3,14,24,24,31],
  3:[30,3,3,14,3,3,30], 4:[27,27,27,31,3,3,3], 5:[31,24,24,30,3,3,30],
  6:[15,24,24,30,27,27,14], 7:[31,3,6,6,12,12,12], 8:[14,27,27,14,27,27,14],
  9:[14,27,27,15,3,3,30], '.':[0,0,0,0,0,6,6], '-':[0,0,0,31,0,0,0],
  '©':[14,17,21,25,21,17,14], '!':[6,6,6,6,6,0,6],
};

export const ink = '#200c2d', rust = '#a02a4c', cream = '#fff0cf';
const white = '#fff';
export function graphics(ctx, sprites) {
  function rect(x,y,w,h,color) {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  }
  function text(str,cx,y,size,color,shadow) {
    const left = Math.round(cx - (str.length * 6 - 1) * size / 2);
    if (shadow) text(str,cx,y+size,size,shadow);
    for (let i=0; i<str.length; i++) {
      font[str[i]]?.forEach((bits,row) => {
        for (let col=0; col<5; col++) {
          if (bits & (16 >> col)) rect(left + (i*6+col)*size, y+row*size, size, size, color);
        }
      });
    }
  }
  function panel(x,y,w,h) {
    rect(x,y+4,w,h-6,ink);
    rect(x+4,y,w-8,h+2,ink);
    rect(x+2,y+2,w-4,h-2,ink);
    rect(x+3,y+5,w-6,h-11,'#cf825e');
    rect(x+5,y+3,w-10,h-7,'#cf825e');
    rect(x+5,y+4,w-10,h-11,cream);
    rect(x+5,y+3,w-10,3,'#fffaf1');
    rect(x+3,y+6,2,h-15,'#fffaf1');
  }
  function disk(x,y,r,c) {
    for (let i=-r; i<=r; i+=2) {
      const half = Math.round(Math.sqrt(r*r - i*i)/2)*2;
      rect(x-half,y+i,half*2,2,c);
    }
  }
  function medal(kind,x,y,age) {
    ctx.drawImage(sprites['seal'+kind],x-29,y-29);
    if (!kind) return;
    // A glint moves around the rim of an earned medal.
    const t = Math.floor(age/7);
    if (t%6 < 3) {
      const a = Math.floor(t/6)*2.4;
      const dx = Math.round(x+22*Math.cos(a)), dy = Math.round(y+22*Math.sin(a));
      const r = t%6 === 1 ? 5 : 2;
      rect(dx-r,dy-1,r*2,2,white);
      rect(dx-1,dy-r,2,r*2,white);
    }
  }
  function art(name,y,s) {
    if (name === 'paused') {
      panel(63,y,162,46);
      text('PAUSED',144,y+11,3,ink);
    } else if (name === 'rating') {
      panel(27,y,234,124);
      text('RATE',144,y+15,3,ink);
      text('SAVED ON THIS DEVICE',144,y+96,1,ink);
    } else {
      const image=sprites[name], w=Math.round(image.width*s);
      ctx.drawImage(image,144-Math.floor(w/2),y,w,Math.round(image.height*s));
    }
  }
  function number(n,x,y,small) {
    const digits = [...String(n)].map(k => sprites[k]);
    const s = small ? 0.5 : Math.min(1, 220/(digits.length*26));
    const w = digits.reduce((w,d) => w + (d.width+2)*s, -2*s);
    let left = x - (small ? w : w/2);
    for (const img of digits) {
      ctx.drawImage(img,Math.round(left),y,Math.round(img.width*s),Math.round(img.height*s));
      left += (img.width+2)*s;
    }
  }
  function scoreboard() {
    panel(27,90,234,248);
    text('SCORES',144,111,3,ink);
    text('ON THIS DEVICE',144,142,1,ink);
    rect(49,160,190,2,'#cb8565');
    for (let i=0; i<5; i++) text(String(i+1),64,173+i*30,2,rust);
  }
  function rankBadge(rank,x,y) {
    disk(x,y,9,'#740e32');
    disk(x,y-1,7,'#c61540');
    text(['','O','A','B','AB'][rank],x,y-4,1,cream);
  }
  function scores(list) {
    scoreboard();
    for (let i=0; i<5; i++) {
      const y = 173 + i*30;
      if (i<list.length) {
        const rank = Math.min(4,Math.floor(list[i]/10));
        if (rank) rankBadge(rank,95,y+7);
        number(list[i],225,y-2,true);
      } else {
        text('-',219,y,2,'#ac5a5c');
      }
    }
  }
  function icon(id,x,y,muted,expanded,s) {
    const px = n => Math.round(s*n);
    const block = (dx,dy,w,h,color=cream) => rect(x+px(dx),y+px(dy),px(dx+w)-px(dx),px(dy+h)-px(dy),color);
    if (id === 'scores') {
      block(-6,-8,12,9);block(-4,1,8,2);block(-1,2,2,5);block(-6,6,12,2);
      for (const a of [-1,1]) {
        block(8*a-1,-6,3,6);block(6*a-1,-6,3,2);block(6*a-1,-1,3,2);
      }
      block(-4,-6,2,4,'#fca057');
    } else if (id === 'share') {
      for (const y of [-7,6]) block(3,y-2,6,6);
      block(-9,-3,6,6);
      for(let j=0;j<5;j++){block(-5+j*2,-j-1,3,3);block(-5+j*2,j-1,3,3)}
    } else if (id === 'rate') {
      for (const [j,w] of [1,1,2,5,4,3,3,4,4].entries()) block(-2*w,-9+2*j,4*w,2);
      block(-2,6,4,3,'#822456');
    } else if (id === 'audio') {
      block(-9,-3,5,7);
      for (let i=0;i<4;i++) block(-6+i*2,-2-i*2,2,5+i*4);
      if (muted) {
        for (let i=0;i<4;i++) {
          block(3+2*i,-3+i*2,2,2);
          block(3+2*i,3-i*2,2,2);
        }
      } else {
        block(3,-3,2,7);
        block(6,-6,2,3);
        block(6,4,2,3);
        block(8,-3,2,7);
      }
    } else if (id === 'full') {
      for (const a of [-1,1]) for (const b of [-1,1]) {
        block(a*6-3,b*(expanded?3:8)-1,7,3);
        block(a*(expanded?3:8)-1,b*6-3,3,7);
      }
    } else if (id === 'pause') {
      block(-6,-7,5,15);
      block(2,-7,5,15);
    } else {
      for (let i=0;i<5;i++) block(-2-i*2,-8+2*i,4+i*4,2);
      block(-7,1,14,7);
      block(-2,3,4,5,'#822456');
    }
  }
  function star(x,y,filled) {
    const widths = [1,1,2,2,7,6,5,4,4,4,5,5,4];
    widths.forEach((w,i) => {
      const cut = Math.max(0,i-9);
      for (const dx of [-w, cut]) {
        rect(x+dx*2-2,y+i*2-14,(w-cut)*2+4,6,ink);
      }
    });
    widths.forEach((w,i) => {
      const cut = Math.max(0,i-9);
      for (const dx of [-w, cut]) {
        rect(x+dx*2,y+i*2-12,(w-cut)*2,2,filled?'#ffc132':'#faf2c9');
      }
    });
  }
  function button(id,cx,cy,w,h,settings,hot,down) {
    if (id.startsWith('star')) {
      star(cx,cy - (hot?2:0),Number(id.at(-1))<=settings.rating);
      return;
    }
    const shift = down ? 3 : hot ? -1 : 0;
    const x=cx-w/2, y=cy-h/2+shift, primary=['play','retry','resume'].includes(id);
    function rounded(x,y,w,h,color) {
      rect(x+6,y,w-12,h,color);rect(x+3,y+2,w-6,h-4,color);rect(x,y+5,w,h-10,color);
    }
    rounded(x,y,w,h-shift,ink);
    rounded(x+3,y+3,w-6,h-6,primary?'#860d36':'#50153e');
    rounded(x+3,y+2,w-6,h-10,primary?(hot?'#ff3b58':'#db123d'):(hot?'#ae367c':'#822456'));
    rect(x+8,y+3,w-16,2,primary?'#ff6377':'#c85e9e');
    rect(x+7,y+5,5,2,'#ffbbbc');rect(x+5,y+8,2,3,'#ffcece');
    if(w===h) {
      icon(id,cx,cy-2+shift,settings.muted,settings.expanded,w/38);return;
    }
    const word=({play:'PLAY',retry:'ONE MORE BITE'})[id]||id.toUpperCase();
    const s=id==='play'?4:id==='resume'?3:2;
    if(id==='play')for(let i=0;i<9;i++) rect(cx-63+i*2,cy+shift-15+i,2,26-2*i,cream);
    text(word,cx+(id==='play'?14:0),cy+shift-2-Math.floor(s*3.5),s,cream,primary?'#850c34':'#421137');
  }
  return {art,number,scores,button,medal,rect,scoreboard,rankBadge,text,panel};
}
