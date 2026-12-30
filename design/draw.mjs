import {grid,write} from './grid.mjs';
const white='ffffff', vanilla='fff1cf', orange='ff9b32', gold='ffe041';
function bird({ink,oval,rect,poly,dot},f) {
  const red='f62146', shade='b10939', wing='ce123a', wine='690e32';
  // Swept point, tucked feet and the single snaggletooth.
  oval(ink,14,21,3,1); rect(orange,13,21,3,1);
  oval(ink,18,21,2,1); rect(orange,18,21,2,1);
  oval(shade,17,13,11,8); oval(red,18,12,10,7);
  poly(red,6,13,2,10,10,10,14,7,10,1,21,5,24,9,15,15,4,17);
  poly(shade,4,16,11,14,15,19,10,19,7,18);
  poly('ff7482',12,2,21,5,18,5);
  rect(white,19,5,3,1); rect(white,21,6,2,1);
  poly(ink,26,10,34,13,26,16); poly(orange,28,11,33,13,28,14);
  oval(ink,23,12,5,4); rect(red,17,7,11,3); rect(ink,17,9,12,2);
  oval(vanilla,23,12,4,3); rect(ink,18,9,10,2);
  rect(ink,24,10,3,3); rect(ink,24,13,2,1);
  poly(ink,23,15,29,14,26,21); poly(vanilla,25,15,28,15,26,19);
  dot('ff8290',21,16);
  const y = [6,13,18][f];
  poly(ink,17,13,14,y-1,6,y,5,y+2,9,y+4,13,17,17,16);
  oval(ink,12,[11,15,17][f],5,3);
  poly(wing,16,14,12,y+1,7,y+1,8,y+3,12,16,16,16);
  oval(wing,12,[11,15,17][f],4,2);
  rect(wine,11,[13,16,18][f],4,1); rect('f33c5e',9,[9,13,16][f],3,1);
}
function fish({ink,oval,rect,poly,dot},f) {
  const sunny='ffcf12', coral='fa5a0c', blue='17439c', sky='b9ecff';
  poly(sunny,1,6,6,7,12,13,5,18,1,19,4,13);
  poly('ff9822',3,9,10,13,3,16,6,13); rect(vanilla,2,7,3,1);
  poly(sunny,9,12,6,7,12,7,9,3,10,1,16,2,22,6,20,11);
  rect(vanilla,11,2,4,1); rect(orange,9,6,8,1);
  oval(ink,20,13,11,8); oval(coral,20,13,10,7); oval('ff9217',20,12,10,6);
  rect('ffca56',17,6,7,1); rect(white,20,6,3,1);
  rect(ink,9,10,12,5); rect(blue,10,11,8,3);
  oval(ink,22,11,6,5); oval(ink,29,11,4,4);
  oval(sky,22,11,5,4); oval(sky,29,11,3,3);
  oval(white,22,10,4,3); oval(white,29,10,2,2);
  oval(ink,24,11,2,2); rect(ink,29,9,2,4);
  dot(white,24,10); dot(white,29,10);
  rect(ink,25,16,4,2); rect(ink,26,18,2,1); rect('ff8283',26,17,2,1);
  const y = [8,14,19][f];
  oval(ink,12,y+1,5,2);
  poly(ink,18,15,14,y-1,8,y,9,y+3,14,19,18,17);
  oval(sunny,12,y+1,4,1);
  poly(sunny,17,15,13,y,9,y+1,13,18,17,17);
  rect(vanilla,10,y,3,1);
}
function mail({ink,oval,rect,poly,dot},f) {
  const red='ef3b22', cream='ffe8bb', shade='bbd1d3';
  rect(cream,9,8,23,14); rect(vanilla,9,8,23,12);
  poly(ink,9,9,23,17,32,9,32,11,23,19,9,11);
  poly(shade,9,21,18,15,20,16,13,21); poly(shade,31,20,26,16,27,15);
  rect(ink,19,11,2,2); rect(ink,27,11,2,2);
  rect(ink,22,12,4,1); rect(ink,23,13,2,1);
  oval('a01324',23,17,3,2); oval(red,23,16,2,2); dot('ffa062',22,15);
  poly(ink,10,6,13,3,22,1,26,1,28,4,27,6,31,6,31,8,13,10);
  poly(red,11,6,16,3,24,1,26,2,27,5,13,8);
  rect('a91d21',14,7,8,1); oval(ink,24,5,3,2);
  oval('ffba2c',24,5,2,1); dot(vanilla,24,4);
  const y=[3,10,17][f];
  poly(ink,16,14,10,y+1,1,y,2,y+4,4,y+5,4,y+7,8,y+8,14,17);
  poly('fff7dd',15,14,9,y+2,2,y+1,3,y+3,7,y+5,4,y+5,7,y+7,12,16,14,16);
  rect('fff7dd',10,13,3,2);
}

function jaws({ink,rect,poly,oval}) {
  rect('451248',3,10,46,310);
  for (let y=19;y<370;y+=38) {
    poly('732364',5,y+4,47,y-22,47,y+10,5,y+34);
    poly('9a327a',6,y+6,47,y-20,47,y-15,6,y+11);
    poly('da65ac',7,y+6,11,y+3,11,y+15,7,y+17);
    poly('571452',40,y-12,47,y-17,47,y+11,40,y+16);
  }
  rect(null,0,0,52,11);
  for(const x of [11,40]){
    poly(ink,x-6,13,x-1,0,x+2,0,x+6,13);
    poly('ffc390',x-5,13,x,1,x+1,1,x+5,13);
    poly(vanilla,x-4,11,x,1,x+1,1,x+2,11);
  }
  rect(ink,1,10,50,27); rect('76215e',2,12,48,24);
  rect('942673',4,12,42,19); rect('b33782',6,12,38,2);
  rect('d962a4',4,15,2,11);rect('571448',46,13,3,23);
  for(const x of [15,36]){
    rect(ink,x-5,22,2,3);rect(ink,x+3,22,2,3);rect(ink,x-3,24,6,3);
    oval('f95e86',x+(x<22?-4:4),29,4,1);
  }
}
function straw({ink,rect,oval,poly}) {
  rect('d12254',12,15,28,305);
  for(let y=14;y<360;y+=37) {
    poly('ff4975',14,y,37,y-17,37,y+20,14,y+37);
    poly('fff5d8',13,y+2,39,y-17,39,y+1,13,y+20);
    poly('e0bbaf',35,y-14,39,y-17,39,y+1,35,y+4);
  }
  rect(null,0,0,52,14);
  rect('ffa8b0',16,18,2,302);
  rect(ink,2,1,48,16); rect('be0e42',3,3,46,14);rect('ef154d',5,5,42,15);
  rect('ff4869',7,15,38,5);rect('fffad7',9,18,15,2);
  for(let x=5;x<51;x+=8){
    oval(ink,x,4,4,3);oval('fd2553',x,5,3,3);rect('ff8da2',x-1,5,2,7);
    rect('c40a40',x+3,5,2,6);
  }
}
function stamp({ink,rect,oval}) {
  rect('162948',14,0,24,320);rect('254473',16,0,7,320);rect('456297',17,0,2,320);
  rect('aa261d',11,16,30,28); rect('cf3921',14,16,20,28); rect('ff6844',15,18,2,22);
  rect(ink,9,38,34,11);rect('cd892b',10,39,32,9);rect('ffd779',12,39,19,8);
  rect('fff0ba',15,39,5,7);
  rect('c82d1c',1,1,50,24);rect('f44426',2,6,40,17);
  oval('c82d1c',26,22,23,7);oval('f44426',23,21,20,6);
  rect(ink,1,5,50,4);rect('ffda9b',3,1,46,2); rect('ff9769',6,11,3,12);
  rect('ffefe0',6,17,2,4);
}
for (const [name,ink,hero,gate] of [
  ['hemoglobird','200d2c',bird,jaws],['fizz-fin','071446',fish,straw],['post-haste','10274b',mail,stamp]
]) {
  const sheet=[];
  for(let f=0;f<3;f++) {
    const sprite=grid(34,24,ink);
    hero(sprite,f);sprite.outline();
    sprite.art.forEach((c,i)=>sheet[Math.floor(i/34)*102+f*34+i%34]=c);
  }
  write(name,102,24,sheet);
  const obstacle=grid(52,320,ink);
  gate(obstacle);obstacle.outline();
  write(name+'-gate',52,320,obstacle.art);
}
