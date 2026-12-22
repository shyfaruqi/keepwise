const { chromium } = require('@playwright/test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

(async () => {
  const browser = await chromium.launch(process.platform === 'win32' ? { channel: 'msedge' } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await context.newPage();
  const errors = [];
  p.on('pageerror', (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  p.setDefaultTimeout(6000);
  const text = (s) => p.getByText(s, { exact: true }).last();
  const shot = async (name) => {
    if (process.env.CAPTURE) await p.screenshot({ path: '.expo/' + name + '.png' });
  };
  try {
    await p.goto(pathToFileURL(path.resolve('docs/mockups.html')).href);
    await p.locator('nav').getByText('Try a purchase').click();
    await p.locator('#price').fill('750');
    assert.match(await p.locator('#result').innerText(), /590/);
    await p.locator('#when').selectOption({ index: 1 });
    assert.match(await p.locator('#result').innerText(), /1,340/);
    await p.locator('#os').selectOption('Android');
    assert.equal(await p.locator('.android').count(), 3);
    const url = 'http://localhost:58232/';
    await p.context().route(url + '**', (r) => {
      const file = path.resolve('dist', '.' + decodeURIComponent(new URL(r.request().url()).pathname));
      return r.fulfill({
        path:
          file.startsWith(path.resolve('dist') + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()
            ? file
            : 'dist/index.html',
      });
    });
    await p.goto(url);
    await text('Try it with sample data').click();
    await text('Try a purchase').waitFor();
    await shot('demo');
    await p.reload();
    await text('Start with my balance').click();
    await p.getByLabel('Checking balance', { exact: true }).fill('2000');
    await text('Save balance').click();
    await text('Confirm my plan').waitFor();
    assert.equal(await text('Safe to spend').count(), 0);
    await text('Add bill').click();
    await text('Internet').click();
    await p.getByLabel('Amount', { exact: true }).fill('400');
    await text('Once').click();
    await text('Add bill').click();
    await text('Confirm my plan').click();
    await text('$1,100').waitFor();
    await text('Try a purchase').click();
    await p.getByLabel('How much?').fill('750');
    await text('$350').waitFor();
    await shot('purchase');
    await text('Discard').click();
    await text('$1,100').waitFor();
    await p.getByLabel('Mark Internet as paid').last().click();
    await p.getByLabel('Amount paid').fill('100');
    await text('Mark as paid').click();
    await text('$300').waitFor();
    await p.reload();
    await text('$1,100').waitFor();
    await text('$300').waitFor();
    await shot('daily');
    await p.setViewportSize({ width: 1280, height: 850 });
    await p
      .getByText(/coming up/i)
      .last()
      .waitFor();
    await shot('desktop');
    await text('Share').click();
    assert.equal(await p.title(), 'Mirva');
    const [download] = await Promise.all([p.waitForEvent('download'), text('Export this plan').click()]);
    assert.match(download.suggestedFilename(), /^Mirva-/);
    const copy = await download.path();
    assert.equal(JSON.parse(fs.readFileSync(copy, 'utf8')).data.payments.length, 1);
    await text('Back').click();
    await text('Calendar').click();
    await p.getByRole('radio', { name: 'Calendar' }).click();
    await p.getByText(/Choose a date/).waitFor();
    await shot('calendar');
    await p.getByRole('tab', { name: 'Today' }).click();
    await text('Share').click();
    const [picker] = await Promise.all([p.waitForEvent('filechooser'), text('Import a copy').click()]);
    await picker.setFiles({ name: 'plan.json', mimeType: 'application/json', buffer: fs.readFileSync(copy) });
    await text('Import account').click();
    await text('Confirm my plan').click();
    await p.getByText('Checking (copy)').last().waitFor();
    await text('Safe to spend').waitFor();
    await p.reload();
    await text('$1,100').waitFor();
    // Use two independent windows sharing the same test database.
    const another = await p.context().newPage();
    await another.goto(url);
    await another.getByText('Update balance', { exact: true }).waitFor();
    async function setBalance(page, value) {
      await page.getByText('Update balance', { exact: true }).click();
      await page.getByLabel('Checking balance', { exact: true }).fill(value);
      await page.getByText('Save balance', { exact: true }).click();
    }
    await setBalance(p, '2100');
    await text('$1,200').waitFor();
    await setBalance(another, '2200');
    await another.getByText(/Plan changed in another window/).waitFor({ timeout: 6000 });
    await another.close();
    await p.reload();
    await text('$1,200').waitFor();
    // Tamper only with the isolated browser profile to simulate a damaged disk record.
    await p.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const open = indexedDB.open('keepwise');
          open.onsuccess = () => {
            const db = open.result;
            const tx = db.transaction('plans', 'readwrite');
            const store = tx.objectStore('plans');
            const read = store.get(1);
            read.onsuccess = () => store.put({ ...read.result, body: 'broken json' }, 1);
            tx.oncomplete = () => {
              db.close();
              resolve();
            };
            tx.onabort = () => reject(tx.error);
          };
        }),
    );
    await p.reload();
    await text('Storage unavailable').waitFor();
    await text('Retry').click();
    await text('Recover previous snapshot').click();
    await text('$1,100').waitFor();
    await p.reload();
    await text('$1,100').waitFor();
    await p.getByRole('tab', { name: 'Settings' }).click();
    p.once('dialog', (d) => d.accept());
    await text('Erase everything').click();
    await text('Start with my balance').waitFor();
    await p.reload();
    await text('Start with my balance').waitFor();
    const afterErase = await p.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const open = indexedDB.open('keepwise');
          open.onsuccess = () => {
            const db = open.result;
            const read = db.transaction('plans').objectStore('plans').get(1);
            read.onsuccess = () => {
              db.close();
              resolve(read.result);
            };
            read.onerror = () => reject(read.error);
          };
        }),
    );
    assert.equal(afterErase.previous, null);
    assert.equal(JSON.parse(afterErase.body).accounts.length, 1);
    await text('Add bill').click();
    await text('Electricity').click();
    await p.getByLabel('Amount', { exact: true }).fill('180');
    await p.getByText(/live preview/i).waitFor();
    await text('Back').click();
    await text('Start with my balance').waitFor();
    assert.deepEqual(errors, []);
    console.log('Mockups, demo isolation, setup, bill, preview, payments, restart, desktop, sharing and calendar passed.');
  } catch (e) {
    console.error((await p.locator('body').innerText()).slice(-900));
    throw e;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
