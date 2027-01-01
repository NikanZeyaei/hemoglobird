import { graphics } from './pixels.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const buttons = document.querySelector('#buttons');
const notice = document.querySelector('#notice');
const status = document.querySelector('#status');
const birds = ['ruby','cherry','scarlet'];
const wings = ['upflap','midflap','downflap','midflap'];
const spriteNames = [
  'background-day','background-night','base','jaw0','jaw1','jaw2','jaw3',
  'portrait0','portrait1','portrait2','halo','moon','puddle','drop','bead','mist','pop','card','new','title','credit','ready','tap',
  'mist-day','mist-night','wisp-day','wisp-night','towers-day','towers-night','roofs','candle','flare',
  'spark0','spark1','bat0','bat1','bat2','blink0','blink1','blink2','glance0','glance1','glance2',
  'monitor','heart0','heart1','heart2','broken','tip','splat','stain','wordmark',
  'seal0','seal1','seal2','seal3','seal4',
  ...birds.flatMap(b => wings.slice(0,3).map(w => b+'-'+w)),
  ...'0123456789',
];
const sounds = ['', 'wing', 'point', 'hit', 'die', 'swoosh', 'bite', 'rush', 'snap'];

// The optional single-file build supplies data URLs instead of HTTP paths.
const bundle = JSON.parse(document.getElementById('bundle')?.textContent || '{}');
const asset = path => bundle[path] || path;

async function loadSprite(name) {
  const image = new Image();
  image.src = asset('sprites/'+name+'.png');
  await image.decode();
  return [name,image];
}

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem('flappy.'+key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem('flappy.'+key, JSON.stringify(value)); }
  catch { /* Private browsing can disallow storage. Keep session scores. */ }
}
const localScores = read('scores',[]);
const scores = Array.isArray(localScores)
  ? localScores.filter(n => Number.isSafeInteger(n) && n >= 0 && n < 1e7).slice(0,5) : [];
const settings = {
  muted: !!read('muted',false), rating: Number(read('rating',0)),
  get expanded() { return !!document.fullscreenElement; },
};
let toast;
function announce(message) {
  notice.textContent = message;
  clearTimeout(toast);
  toast = setTimeout(() => notice.textContent = '', 1800);
}

// Start the audio context inside the first gesture. Buffer sources can overlap
// without cutting off a previous flap or the falling whistle.
let audio, clips, musicBuffer, music, musicGain, musicStart, musicOffset = 0;
const loadSound = name => fetch(asset('audio/'+name+'.wav'))
  .then(r => r.arrayBuffer()).catch(() => null);
const files = sounds.map(name => name && loadSound(name));
const soundtrack = loadSound('afterdark');
function unlock() {
  if (settings.muted || !window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    const decode = file => file.then(bytes => bytes && audio.decodeAudioData(bytes)).catch(() => null);
    clips = files.map(file => file && decode(file));
    musicGain = audio.createGain();
    musicGain.gain.value = 0.32;
    musicGain.connect(audio.destination);
    decode(soundtrack).then(buffer => { musicBuffer = buffer; });
  }
  if (audio.state === 'suspended') audio.resume().catch(() => {});
}

// The clock stops on pause. Resume from the same sample and restart on retry.
function syncMusic(phase) {
  if (!musicBuffer) return;
  if (phase === 2 && !settings.muted) {
    if (music) return;
    music = audio.createBufferSource();
    music.buffer = musicBuffer;
    music.loop = true;
    music.connect(musicGain);
    musicStart = audio.currentTime - musicOffset;
    music.start(0, musicOffset);
  } else {
    if (music) {
      musicOffset = (audio.currentTime - musicStart) % musicBuffer.duration;
      music.stop();
      music = null;
    }
    if (phase !== 2 && phase !== 3) musicOffset = 0;
  }
}

async function effect(id) {
  if (!id) return;
  if (!settings.muted && (id === 2 || id === 3) && navigator.maxTouchPoints) {
    navigator.vibrate?.(id === 3 ? 30 : 9);
  }
  if (!audio || settings.muted) return;
  if (game.game_score(state) >= 10) {
    if (id === 2) id = 7;
    else if (id === 6) id = 8;
  }
  const buffer = await clips[id];
  if (!buffer || settings.muted) return;
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  source.start();
}

let game, state, input, margin, offset, safeTop, safeLeft, safeRight, toolScale;
const decoder = new TextDecoder();
const encoder = new TextEncoder();
function string(ptr,len) {
  return decoder.decode(new Uint8Array(game.memory.buffer,ptr,len));
}
function send(key) {
  if (notice.textContent) {
    clearTimeout(toast);
    notice.textContent = '';
  }
  const bytes = encoder.encode(key);
  new Uint8Array(game.memory.buffer,input,bytes.length).set(bytes);
  effect(game.game_action(state,input,bytes.length));
  draw();
}

// Crop away extended scenery so the receipt fits the same portrait on all screens.
async function share() {
  const score = game.game_score(state);
  const text = 'I scored '+score+' in Hemoglobird! Can you beat it?';
  const title = 'Hemoglobird · Night Receipt';
  const card = document.createElement('canvas');
  card.width = 864;
  card.height = 1536;
  const output = card.getContext('2d');
  output.imageSmoothingEnabled = false;
  output.drawImage(canvas,margin,offset,288,512,0,0,card.width,card.height);
  const blob = await new Promise(resolve => card.toBlob(resolve, 'image/png'));
  const name = 'hemoglobird-'+score+'.png';
  if (blob) {
    if (navigator.share && navigator.canShare && window.File) {
      try {
        const files = [new File([blob], name, {type:'image/png'})];
        if (navigator.canShare({files})) {
          await navigator.share({files,title,text});
          return;
        }
      } catch (error) { if (error.name === 'AbortError') return; }
    }
    const link = document.createElement('a');
    link.download = name;
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    announce('Receipt downloaded!');
    return;
  }
  try { await navigator.clipboard.writeText(text); announce('Score copied!'); }
  catch { window.prompt('Copy your score',text); }
}
function toggleSound() {
  settings.muted = !settings.muted;
  save('muted',settings.muted);
  unlock();
  if (settings.muted) audio?.suspend().catch(() => {});
  else effect(1);
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { announce('Fullscreen unavailable'); }
}
function choose(id) {
  if (id === 'audio') toggleSound();
  else if (id === 'full') fullscreen();
  else if (id === 'share') share();
  else if (id.startsWith('star')) {
    settings.rating = Number(id.at(-1));
    save('rating',settings.rating);
    effect(2);
  } else {
    send(({ retry:'play', homeIcon:'home', resume:'pause' })[id] || id);
  }
}

// Semantic DOM targets sit on top of the pixel buttons. Their positions and
// visibility come directly from the same Blood scene as the rendered pixels.
const labels = {
  play:'Play', retry:'Play again', scores:'Scores', back:'Back', rate:'Rate', share:'Share or save Night Receipt',
  pause:'Pause', resume:'Resume', home:'Main menu', homeIcon:'Main menu', full:'Fullscreen',
};
const targets = new Map();
let frame = 0;
function target(id,x,y,w,h) {
  let el = targets.get(id);
  if (!el) {
    el = document.createElement('button');
    el.type = 'button';
    el.dataset.id = id;
    el.addEventListener('click',e => {
      if (e.detail) el.blur();
      unlock();
      choose(id);
    });
    buttons.append(el);
    targets.set(id,el);
  }
  el.seen = frame;
  if (el.hidden) el.hidden = false;
  const label = id === 'audio' ? (settings.muted?'Enable sound':'Mute sound')
    : labels[id] || 'Rate '+id.at(-1)+' out of 5';
  if (el.ariaLabel !== label) el.ariaLabel = label;
  const box = [x,y,w,h,canvas.width,canvas.height].join();
  if (el.box !== box) {
    el.box = box;
    el.style.cssText = 'left:'+100*(x-w/2+margin)/canvas.width+'%;top:'+100*(y-h/2+offset)/canvas.height+
      '%;width:'+100*w/canvas.width+'%;height:'+100*h/canvas.height+'%';
  }
  return el;
}

function renderer(sprites) {
  const ui = graphics(ctx,sprites);
  return {
    paint_ink(x,y,w,h,rgb) {
      ui.rect(x,y,w,h,'#'+rgb.toString(16).padStart(6,'0'));
    },
    paint_stamp(ptr,len,x,y) {
      const img=sprites[string(ptr,len)];
      ctx.drawImage(img,x-Math.floor(img.width/2),y-Math.floor(img.height/2));
    },
    paint_sky(night) {
      const sky = sprites[night?'background-night':'background-day'];
      if (offset) ctx.drawImage(sky,0,0,1,1,-margin,-offset,canvas.width,offset);
      for (let x=-Math.ceil(margin/288)*288; x<288+margin; x+=288) {
        ctx.drawImage(sky,x,0);
      }
    },
    paint_base(scroll) {
      if (offset) ui.rect(-margin,512,canvas.width,offset,"#1b0b28");
      for (let x=-margin-scroll; x<288+margin; x+=336) ctx.drawImage(sprites.base,x,400);
    },
    paint_pipe(x,top,bottom,red) {
      const pipe = sprites['jaw'+red];
      ctx.drawImage(pipe,x-26,bottom);
      ctx.save();
      ctx.translate(x-26,top);
      ctx.scale(1,-1);
      ctx.drawImage(pipe,0,0);
      if (top+offset>320) ctx.drawImage(pipe,0,319,52,1,0,320,52,top+offset-320);
      ctx.restore();
    },
    paint_bird(x,y,color,wing,angle,scale) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle*Math.PI/180);
      ctx.scale(scale,scale);
      ctx.drawImage(sprites[birds[color]+'-'+wings[wing]],-17,-12);
      ctx.restore();
    },
    paint_art(ptr,len,y,s) { ui.art(string(ptr,len),y,s); },
    paint_button(ptr,len,x,y,w,h) {
      const id = string(ptr,len);
      if (id==='full' && !document.fullscreenEnabled) return;
      if (id==='audio' && !document.fullscreenEnabled) x += 44;
      // Keep the corner controls reachable past notches, even on short
      // landscape displays. The playfield keeps the same physics and scale.
      if (w===36 && h===36) {
        const right = 288 + margin;
        x = x < 144
          ? safeLeft - margin + Math.round((margin+x)*toolScale)
          : right - safeRight - Math.round((right-x)*toolScale);
        y = safeTop + Math.round((y-safeTop)*toolScale);
        w = h = 2*Math.round(w*toolScale/2);
      }
      const el = target(id,x,y,w,h);
      ui.button(id,x,y,w,h,settings,el.matches(':hover,:focus-visible'),el.matches(':active'));
    },
    paint_number: ui.number,
    paint_veil(a) {
      ui.rect(-margin,-offset,canvas.width,canvas.height,a<0?'rgba(33,20,40,'+(-a)+')':'rgba(255,255,255,'+a+')');
    },
    paint_badge(kind,y,t) { ui.medal(kind,199,y,t); },
    paint_scores() { ui.scores(scores); },
  };
}

function resize() {
  const scale = Math.min(canvas.clientWidth/288,canvas.clientHeight/512);
  if (!scale) return;
  margin = Math.max(0,Math.round((canvas.clientWidth/scale-288)/2));
  offset = Math.max(0,Math.round((canvas.clientHeight/scale-512)/2));
  const style = getComputedStyle(canvas.parentNode);
  safeTop = Math.ceil(parseFloat(style.paddingTop)/scale) - offset;
  safeLeft = Math.ceil(parseFloat(style.paddingLeft)/scale);
  safeRight = Math.ceil(parseFloat(style.paddingRight)/scale);
  toolScale = Math.max(1,Math.min(2,42/(36*scale)));
  canvas.width = 288+2*margin;
  canvas.height = 512+2*offset;
  ctx.imageSmoothingEnabled = false;
  ctx.translate(margin,offset);
  draw();
}
const sceneLabels = ['Start Hemoglobird','Get ready. Tap to flap','Flap','Paused. Resume','Game over','Play again'];
let lastPhase = -1;
function draw() {
  frame++;
  game.game_draw(state,margin,safeTop);
  for (const el of targets.values()) {
    if (el.seen !== frame && !el.hidden) el.hidden = true;
  }
  const phase = game.game_phase(state);
  syncMusic(phase);
  if (lastPhase !== phase) {
    if (phase === 4) { // Impact, including when sound is muted.
      scores.push(game.game_score(state));
      scores.sort((a,b) => b-a);
      scores.length = Math.min(5,scores.length);
      save('scores',scores);
    }
    canvas.ariaLabel = sceneLabels[phase];
    status.textContent = phase === 5 ? 'Game over. Score '+game.game_score(state)+'. Best '+scores[0] : sceneLabels[phase];
    lastPhase = phase;
  }
}

function controls() {
  document.addEventListener('pointerdown',unlock,{passive:true});
  canvas.addEventListener('pointerdown',e => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    document.activeElement?.blur();
    send('tap');
  });
  canvas.addEventListener('click',e => {
    if (e.detail===0 && !e.pointerType) { unlock(); send('tap'); }
  });
  canvas.addEventListener('contextmenu',e => e.preventDefault());
  window.addEventListener('keydown',e => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.target instanceof HTMLButtonElement && ['Space','Enter'].includes(e.code)) return;
    const key = {Space:'tap',Enter:'tap',ArrowUp:'tap',KeyP:'pause',Escape:'back',KeyM:'audio',KeyF:'full'}[e.code];
    if (!key) return;
    e.preventDefault();
    if (!e.repeat) { unlock(); choose(key); }
  });
  const blur = () => { send('blur'); lastTime = 0; };
  window.addEventListener('blur',blur);
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) blur();
  });
  window.addEventListener('resize',resize);
}

let lastTime = 0, remainder = 0;
function animate(now) {
  // Clamp large stalls, never apply a background tab's elapsed time.
  if (lastTime) remainder += Math.min(100, now-lastTime)*0.12;
  lastTime = now;
  while (remainder >= 1) {
    const cue = game.game_tick(state);
    if (cue) effect(cue);
    remainder--;
  }
  draw();
  requestAnimationFrame(animate);
}

async function start() {
  const [sprites,bytes] = await Promise.all([
    Promise.all(spriteNames.map(loadSprite)).then(Object.fromEntries),
    fetch(asset('game.wasm')).then(r => r.arrayBuffer()),
  ]);
  const {instance} = await WebAssembly.instantiate(bytes,{env:renderer(sprites)});
  game = instance.exports;
  game.__wasm_call_ctors?.();
  state = game.blood_alloc(game.game_size(),16);
  input = game.blood_alloc(32,16);
  if (!state || !input) throw new Error('WebAssembly allocation failed');
  game.game_init(state,crypto.getRandomValues(new Uint32Array(1))[0],scores[0] || 0);
  resize();
  controls();
  requestAnimationFrame(animate);
}
start().catch(err => {
  console.error(err);
  notice.textContent = 'Could not load Hemoglobird. Refresh to retry.';
});
