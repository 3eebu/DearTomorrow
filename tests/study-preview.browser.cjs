// Run against a local build with STUDY_URL, STUDY_CHROME and STUDY_PLAYWRIGHT as needed.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.STUDY_PLAYWRIGHT || 'playwright');
const url = new URL('/memory-books', process.env.STUDY_URL || 'http://127.0.0.1:3172');
assert.ok(['127.0.0.1', 'localhost'].includes(url.hostname));

async function check(browser, width, height) {
  const phone = width < 500;
  const page = await browser.newPage({
    viewport: { width, height }, isMobile: phone, hasTouch: phone, reducedMotion: 'no-preference',
  });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const button = name => page.getByRole('button', { name, exact: true });
  const click = name => button(name).click();
  const title = page.getByLabel('Book title', { exact: true });
  const sheet = page.locator('[data-paper-turn]');
  const position = label => page.getByText('Page ' + label + ' of 3', { exact: true }).waitFor();
  const canvas = page.locator('[data-current-page]');
  await page.goto(url.href);
  if (width === 320) await click('Simple library');
  await click('＋ Create a book');
  await title.fill('Summer in June');
  await click('Open my book');
  await click('Creative Studio');
  await click('Pages');
  const pages = page.getByRole('navigation', { name: 'Book pages' });
  await pages.waitFor();
  if (phone) {
    assert.ok(await pages.evaluate(nav => nav.scrollHeight <= nav.clientHeight + 1), 'Thumbnails fit');
  }
  await click('Page 2');
  if (phone) await pages.waitFor({ state: 'hidden' });
  await click(phone ? 'Add a page at the end' : '＋ Add a page');
  assert.equal(await canvas.getAttribute('data-current-page'), '3');
  await click('Write');
  const rect = await canvas.boundingBox();
  await canvas.click({ position: { x: rect.width * .15, y: rect.height * .2 } });
  const writing = page.getByLabel('Edit writing on page');
  const note = 'See you in June.';
  await writing.fill(note);
  await writing.press('Tab');
  await title.fill('Letters from June');
  await click('Media');
  await click('Film');
  await click('Preview');
  const last = phone ? '3' : '2–3';
  await position(last);
  await page.getByText(note, { exact: true }).first().waitFor();
  assert.ok(await button('Next →').isDisabled());
  assert.equal(await button('Open Studio ↗').count(), 0);
  const menu = page.locator('summary').filter({ hasText: 'Reading options' });
  await menu.click();
  const box = await menu.locator('+ div').boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= width + 1, 'Options fit the viewport');
  await page.keyboard.press('Escape');
  assert.ok(await menu.evaluate(el => !el.parentElement.open && document.activeElement === el));

  await click('← Previous');
  await sheet.waitFor({ state: 'attached' });
  await page.keyboard.press('Escape');
  await sheet.waitFor({ state: 'detached' });
  await position(last);
  await click('← Previous');
  await sheet.waitFor({ state: 'attached' });
  await sheet.waitFor({ state: 'detached' });
  await position(phone ? '2' : '1');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  await click('Next →');
  await position(last);
  assert.equal(await sheet.count(), 0);
  await click('← Back to Studio');
  assert.equal(await canvas.getAttribute('data-current-page'), '3');
  assert.equal(await button('Film').getAttribute('aria-pressed'), 'true');
  await click('Undo');
  assert.equal(await title.inputValue(), 'Summer in June');
  await click('Redo');
  assert.equal(await title.inputValue(), 'Letters from June');
  assert.ok((await canvas.innerText()).includes(note));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log('Preview, motion and Studio history passed at ' + width + 'px');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.STUDY_CHROME });
  try {
    for (const [w, h] of [[390, 844], [1440, 900], [320, 700]]) await check(browser, w, h);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
