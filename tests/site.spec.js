const http = require('http');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { test, expect, pdf } = require('./helpers');

// Serves the folder that gets published, from the same kind of address GitHub Pages uses.
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript' };
let server;

test.beforeAll(async () => {
  execSync('npm run site', { cwd: ROOT });
  server = http.createServer((request, response) => {
    const name = request.url.replace(/^\/academic-planner\//, '') || 'index.html';
    fs.readFile(path.join(ROOT, '_site', name), (error, body) => {
      response.writeHead(error ? 404 : 200, { 'content-type': TYPES[path.extname(name)] || 'text/plain' });
      response.end(body);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
});
test.afterAll(() => server.close());

test('the published site opens the board and reads a DARS', async ({ page }) => {
  await page.goto(`http://127.0.0.1:${server.address().port}/academic-planner/`);
  await expect(page).toHaveURL(/semester-board\.html$/);
  await page.setInputFiles('#file', pdf.upload(pdf.dars));
  await expect(page.locator('#toast')).toContainText('Starter schedule ready');
  await page.click('nav >> text=DARS Decoder');
  await expect(page).toHaveURL(/dars-decoder\.html$/);
});
