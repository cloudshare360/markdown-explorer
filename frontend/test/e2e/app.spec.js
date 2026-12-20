import { test, expect } from '@playwright/test';
import path from 'path';
import os from 'os';
import fs from 'fs';

const ROOT = path.join(os.tmpdir(), 'me-e2e-root');

async function openApp(page) {
  await page.goto('/');
  await expect(page.locator('#path-input')).toHaveValue(ROOT + '/editable.md');
  await expect(page.locator('#preview h1')).toHaveText('Editable');
}

test.beforeEach(async ({ page, request }) => {
  await request.put('/api/state', { data: { file: null, expanded: [] } });
});

test('loads the app: tree, initial markdown file, preview and address bar', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('#tree')).toContainText('README.md');
  await expect(page.locator('#tree')).toContainText('sub');
  await expect(page.locator('#path-input')).toHaveValue(ROOT + '/editable.md');
  await expect(page.locator('#path-input')).toHaveAttribute('style', /width:\s*\d+ch/);
  await expect(page.locator('#editor')).toHaveValue(/# Editable/);
  await expect(page.locator('#preview h1')).toHaveText('Editable');
});

test('clicking a folder expands it and updates the address bar', async ({ page }) => {
  await openApp(page);
  await page.locator('#tree summary', { hasText: 'sub' }).click();
  await expect(page.locator('#tree .file[data-path="sub/notes.md"]')).toBeVisible();
  await expect(page.locator('#path-input')).toHaveValue(ROOT + '/sub');
  await expect(page.locator('#crumb-nav .crumb-seg.active')).toHaveText('sub');
});

test('clicking a file shows its content and full path', async ({ page }) => {
  await openApp(page);
  await page.locator('#tree summary', { hasText: 'sub' }).click();
  await page.locator('#tree .file[data-path="sub/notes.md"]').click();
  await expect(page.locator('#editor')).toHaveValue('# Notes\n');
  await expect(page.locator('#path-input')).toHaveValue(ROOT + '/sub/notes.md');
  await expect(page.locator('#crumb-nav .crumb-seg.active')).toHaveText('sub');
  await expect(page.locator('#preview h1')).toHaveText('Notes');
});

test('Go jumps to a path and invalid paths fall back with a status message', async ({ page }) => {
  await openApp(page);
  await page.locator('#path-input').fill(ROOT);
  await page.locator('#path-go').click();
  await expect(page.locator('#tree .file', { hasText: 'README.md' })).toBeVisible();
  await expect(page.locator('#path-input')).toHaveValue(ROOT);
  await page.locator('#path-input').fill(ROOT + '/does-not-exist.md');
  await page.locator('#path-input').press('Enter');
  await expect(page.locator('#status')).toContainText('Not found');
  await expect(page.locator('#path-input')).toHaveValue(ROOT + '/editable.md');
});

test('binary files show a read-only message without an alert', async ({ page }) => {
  const dialogs = [];
  page.on('dialog', async (d) => { dialogs.push(d.message()); await d.dismiss(); });
  await openApp(page);
  await page.locator('#tree .file', { hasText: 'archive.tar.gz' }).click();
  await expect(page.locator('#editor')).toHaveValue(/Binary file:/);
  await expect(page.locator('#path-input')).toHaveValue(ROOT + '/archive.tar.gz');
  await expect(page.locator('#status')).toHaveText('Binary file (not editable)');
  await expect(page.locator('#preview')).toContainText('Binary file');
  expect(dialogs).toEqual([]);
});

test('image files render in the right preview pane', async ({ page }) => {
  await openApp(page);
  await page.locator('#tree .file', { hasText: 'image.png' }).click();
  const img = page.locator('#preview img.image-preview');
  await expect(img).toBeVisible();
  await expect(img).toHaveAttribute('src', '/api/raw?path=image.png');
  await expect(page.locator('#status')).toContainText('Image preview');
  await expect(page.locator('#path-input')).toHaveValue(ROOT + '/image.png');
});

test('large text files load in chunks and scrolling loads more', async ({ page }) => {
  const dialogs = [];
  page.on('dialog', async (d) => { dialogs.push(d.message()); await d.accept(); });
  await openApp(page);
  await page.locator('#tree .file', { hasText: 'big.txt' }).click();
  await page.waitForResponse(r => r.url().includes('/api/file') && r.url().includes('big.txt') && r.url().includes('offset=0'));
  await page.waitForFunction(() => {
    const s = document.getElementById('status')?.textContent || '';
    return s.includes('Large file') && s.includes('scroll for more');
  }, { timeout: 10000 });
  const editorLen1 = await page.evaluate(() => document.getElementById('editor')?.value?.length || 0);
  expect(editorLen1).toBe(65536);
  await page.locator('#editor').evaluate((el) => {
    el.scrollTop = el.scrollHeight;
    el.dispatchEvent(new Event('scroll'));
  });
  await page.waitForFunction(() => {
    const v = document.getElementById('editor')?.value?.length || 0;
    return v > 65536;
  }, { timeout: 10000 });
  expect(dialogs).toEqual([]);
});

test('saving writes the file to disk', async ({ page }) => {
  await openApp(page);
  await page.locator('#tree .file', { hasText: 'save-test.md' }).click();
  await expect(page.locator('#editor')).toHaveValue('save me\n');
  await page.locator('#editor').fill('# Saved via E2E\n');
  await page.locator('#save').click();
  await expect(page.locator('#status')).toContainText('Saved');
  expect(fs.readFileSync(path.join(ROOT, 'save-test.md'), 'utf8')).toBe('# Saved via E2E\n');
});

test('markdown toolbar inserts a snippet and marks the editor dirty', async ({ page }) => {
  await openApp(page);
  await page.locator('#tree .file', { hasText: 'README.md' }).click();
  await expect(page.locator('#editor')).toHaveValue(/# E2E Fixture/);
  await page.locator('#toolbar button[data-cmd="bold"]').click();
  await expect(page.locator('#editor')).toHaveValue(/\*\*/);
  await expect(page.locator('#status')).toContainText('Editing (unsaved)');
});

test('pane splitters resize the tree pane and reset on double-click', async ({ page }) => {
  await openApp(page);
  const before = await page.locator('#tree').boundingBox();
  const split = await page.locator('#split-left').boundingBox();
  await page.mouse.move(split.x + 3, split.y + 40);
  await page.mouse.down();
  await page.mouse.move(split.x + 120, split.y + 40, { steps: 4 });
  await page.mouse.up();
  const after = await page.locator('#tree').boundingBox();
  expect(after.width).toBeGreaterThan(before.width + 50);
  await page.locator('#split-left').dblclick();
  const reset = await page.locator('#tree').boundingBox();
  expect(Math.round(reset.width)).toBe(Math.round(before.width));
});
