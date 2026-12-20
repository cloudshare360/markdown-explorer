import { test, expect } from '@playwright/test';
import path from 'path';
import os from 'os';
import fs from 'fs';

const ROOT = path.join(os.tmpdir(), 'me-e2e-root');
const APP_URL = 'http://localhost:8092/';

async function openApp(page) {
  await page.goto(APP_URL);
  await expect(page.locator('#tree')).toContainText('README.md');
  await expect(page.locator('#status')).not.toHaveText(/error/i);
}

test.beforeEach(async ({ page }) => {
  await fetch('http://localhost:8090/api/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ file: null, expanded: [] })
  });
});

test('loads the app: tree, initial file, preview and address bar', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('#tree')).toContainText('README.md');
  const pathVal = await page.locator('#path-input').inputValue();
  expect(pathVal.length).toBeGreaterThan(0);
  const editorVal = await page.locator('#editor').inputValue();
  expect(editorVal.length).toBeGreaterThan(0);
  await expect(page.locator('#status')).not.toContainText('error', { ignoreCase: true });
});

test('clicking a folder expands it and shows its children', async ({ page }) => {
  await openApp(page);
  await page.locator('#tree summary', { hasText: 'sub' }).click();
  await expect(page.locator('#tree .file', { hasText: 'notes.md' })).toBeVisible();
  const cur = await page.locator('#path-input').inputValue();
  expect(cur.includes('sub')).toBe(true);
});

test('clicking a file shows its content and full path', async ({ page }) => {
  await openApp(page);
  await page.locator('#tree summary', { hasText: 'sub' }).click();
  await page.locator('#tree .file', { hasText: 'notes.md' }).click();
  await expect(page.locator('#editor')).toHaveValue(/# Notes\n/);
  const pathVal = await page.locator('#path-input').inputValue();
  expect(pathVal.includes('sub/notes.md')).toBe(true);
});

test('Go jumps to a path and invalid paths fall back with a status message', async ({ page }) => {
  await openApp(page);
  await page.locator('#path-input').fill(ROOT);
  await page.locator('#path-go').click();
  await expect(page.locator('#tree .file', { hasText: 'README.md' })).toBeVisible();
  await page.locator('#path-input').fill(ROOT + '/does-not-exist.md');
  await page.locator('#path-input').press('Enter');
  await expect(page.locator('#status')).toContainText(/not found/i);
});

test('binary files show a read-only message without an alert', async ({ page }) => {
  const dialogs = [];
  page.on('dialog', async (d) => { dialogs.push(d.message()); await d.dismiss(); });
  await openApp(page);
  await page.locator('#tree .file', { hasText: 'archive.tar.gz' }).click();
  await expect(page.locator('#editor')).toHaveValue(/Binary file:/);
  await expect(page.locator('#status')).toContainText(/binary/i);
  expect(dialogs).toEqual([]);
});

test('image files render in the right preview pane', async ({ page }) => {
  await openApp(page);
  await page.locator('#tree .file', { hasText: 'image.png' }).click();
  const img = page.locator('#preview img.image-preview');
  await expect(img).toBeVisible();
  const src = await img.getAttribute('src');
  expect(src.includes('image.png')).toBe(true);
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
