// Run against a local server or the offline file. No test hooks in the game.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

async function play(browser, url, phone) {
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 768 },
    hasTouch: phone,
    isMobile: phone,
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(15000);
  const control = id => page.locator('button[data-id="' + id + '"]');
  const press = id => phone ? control(id).tap() : control(id).click();
  const flap = () => phone ? page.touchscreen.tap(140, 418) : page.keyboard.press('Space');
  const saved = key => page.evaluate(k => JSON.parse(localStorage.getItem('flappy.' + k)), key);
  try {
    await page.goto(url);
    await control('play').waitFor();
    await press('audio');
    assert.equal(await saved('muted'), true);
    await press('rate');
    await press('star4');
    assert.equal(await saved('rating'), 4);
    await press('back');
    await press('scores');
    await press('back');

    if (phone) await press('play');
    else await page.keyboard.press('Enter');
    await control('homeIcon').waitFor();
    await flap();
    await control('pause').waitFor();
    await flap();
    if (phone) await press('pause');
    else await page.keyboard.press('p');
    await control('resume').waitFor();
    if (phone) await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(1100);
    assert.equal(await control('resume').isVisible(), true);
    if (phone) await page.setViewportSize({ width: 390, height: 844 });
    await press('resume');

    // Let gravity end the run. The score must be saved even while muted.
    await control('retry').waitFor();
    assert.deepEqual(await saved('scores'), [0]);
    if (phone) {
      await page.evaluate(() => {
        Object.defineProperties(navigator, {
          canShare: {value: ({files}) => files?.[0].type === 'image/png'},
          share: {value: async ({files,text}) => {
            const image = await createImageBitmap(files[0]);
            window.shared = [image.width, image.height, files[0].name, text];
          }},
        });
      });
      await press('share');
      await page.waitForFunction(() => window.shared);
      assert.deepEqual(await page.evaluate(() => window.shared),
        [864,1536,'hemoglobird-0.png','I scored 0 in Hemoglobird! Can you beat it?']);
    } else {
      const pending = page.waitForEvent('download');
      await press('share');
      const download = await pending;
      assert.equal(download.suggestedFilename(), 'hemoglobird-0.png');
      const png = fs.readFileSync(await download.path());
      assert.equal(png.readUInt32BE(16), 864);
      assert.equal(png.readUInt32BE(20), 1536);
    }
    await press('retry');
    await control('homeIcon').waitFor();
    await press('homeIcon');
    await page.reload();
    await control('play').waitFor();
    assert.deepEqual(await saved('scores'), [0]);
    assert.equal(await control('audio').getAttribute('aria-label'), 'Enable sound');
    await press('audio');
    if (!phone) {
      await page.mouse.click(680, 320);
      await page.mouse.click(680, 320);
      await control('pause').waitFor();
      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      await control('resume').waitFor();
      await press('home');
      await control('play').waitFor();
    }
    assert.deepEqual(errors, []);
    console.log(phone ? 'Touch, rotation and storage passed' : 'Mouse, keyboard, focus loss and storage passed');
  } finally {
    await page.close();
  }
}

// Drive the same seed, inputs and pause as the native replays. The browser
// still decodes and plays the real audio and paints the production canvas.
async function afterDark(browser, url) {
  const page = await browser.newPage({viewport:{width:288,height:512}});
  try {
    await page.addInitScript(() => {
      crypto.getRandomValues = a => { a[0]=1; return a; };
      window.requestAnimationFrame = fn => { window.frame = fn; return 1; };
      window.loops = [];
      const source = AudioBufferSourceNode.prototype;
      for (const method of ['start','stop']) {
        const original = source[method];
        source[method] = function(...args) {
          if (this.loop) window.loops.push(method);
          return original.apply(this,args);
        };
      }
    });
    await page.goto(url);
    const ready = f => page.waitForFunction(f, null, {polling:50,timeout:12000});
    await ready(() => window.frame);
    await page.keyboard.press('Space');
    await page.keyboard.press('Space');
    await ready(() => { frame(1000); return loops.length === 1; });
    const times = fs.readFileSync(path.join(__dirname,'mobile/taps.txt'),'utf8').trim().split(/\s+/).map(Number);
    const stats = await page.evaluate(times => {
      const button = id => document.querySelector('button[data-id="'+id+'"]').click();
      const c = document.querySelector('canvas');
      const ctx = c.getContext('2d');
      const pulse = () => {
        const pixels = ctx.getImageData(55,434,208,46).data;
        const rows = new Set();
        for (let i=0;i<pixels.length;i+=4) {
          if (pixels[i]>120) rows.add(Math.floor(i/(208*4)));
        }
        return rows.size;
      };
      let live, flat, frozen;
      // First flap is already down at replay tick 10.
      for (let tick=11; tick<=1990; tick++) {
        frame(1000 + (tick-10)*1000/120 + .0001);
        if (tick === 400) {
          live = pulse();
          button('pause');
          frozen = c.toDataURL();
        }
        if (tick === 450) {
          frozen = frozen === c.toDataURL();
          button('resume');
        }
        if (times.includes(tick)) c.click();
        if (tick === 1980) flat = pulse();
      }
      return {live,flat,frozen,loops,score:JSON.parse(localStorage.getItem('flappy.scores'))};
    },times);
    assert.deepEqual(stats.score,[10]);
    assert.deepEqual(stats.loops,['start','stop','start','stop']);
    assert(stats.live > 16 && stats.frozen && stats.flat === 2, JSON.stringify(stats));
    console.log('10 points, scrolling ECG, pause, music, impact and flatline passed');
  } finally {
    await page.close();
  }
}

(async () => {
  const url = process.argv[2] || 'http://127.0.0.1:3000/';
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    await play(browser, url, false);
    await play(browser, url, true);
    await afterDark(browser, url);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
