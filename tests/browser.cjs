// Run against a local server or the offline file. No test hooks in the game.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

async function play(browser, url, phone) {
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 768 },
    hasTouch: phone,
    isMobile: phone,
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(5500);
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

(async () => {
  const url = process.argv[2] || 'http://127.0.0.1:3000/';
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    await play(browser, url, false);
    await play(browser, url, true);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
