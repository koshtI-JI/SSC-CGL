import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { buildStaticDataUrl } from '../lib/questionService';
import {
  normalizePagesBasePath,
  validateBuiltPagesIndexHtml,
  validatePagesDeployWorkflow,
} from './pagesDeployConfig';

const ROOT = process.cwd();

test('normalizePagesBasePath normalizes leading and trailing slashes cleanly', () => {
  assert.equal(normalizePagesBasePath('/SSC-CGL/'), '/SSC-CGL/');
  assert.equal(normalizePagesBasePath('SSC-CGL'), '/SSC-CGL/');
  assert.equal(normalizePagesBasePath('/'), '/');
  assert.equal(normalizePagesBasePath(''), '/');
});

test('validateBuiltPagesIndexHtml rejects raw source HTML and wrong subpath assets', () => {
  const rawSourceHtml = `
    <!doctype html>
    <html>
      <head><link rel="icon" href="%BASE_URL%icon.svg" /></head>
      <body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body>
    </html>
  `;
  const rawRes = validateBuiltPagesIndexHtml(rawSourceHtml, '/SSC-CGL/');
  assert.equal(rawRes.ok, false);
  assert.ok(rawRes.errors.some((e) => e.includes('/src/main.tsx')));
  assert.ok(rawRes.errors.some((e) => e.includes('%BASE_URL%')));

  const wrongBaseHtml = `
    <!doctype html>
    <html>
      <head><script type="module" crossorigin src="/assets/index-abc123.js"></script></head>
      <body><div id="root"></div></body>
    </html>
  `;
  const wrongBaseRes = validateBuiltPagesIndexHtml(wrongBaseHtml, '/SSC-CGL/');
  assert.equal(wrongBaseRes.ok, false);
  assert.ok(wrongBaseRes.errors.some((e) => e.includes('/SSC-CGL/assets/')));
});

test('validateBuiltPagesIndexHtml accepts valid compiled /SSC-CGL/ production HTML', () => {
  const validHtml = `
    <!doctype html>
    <html>
      <head>
        <link rel="icon" href="/SSC-CGL/icon.svg" />
        <script type="module" crossorigin src="/SSC-CGL/assets/index-1a2b3c4d.js"></script>
        <link rel="stylesheet" crossorigin href="/SSC-CGL/assets/index-1a2b3c4d.css" />
      </head>
      <body><div id="root"></div></body>
    </html>
  `;
  const res = validateBuiltPagesIndexHtml(validHtml, '/SSC-CGL/');
  assert.deepEqual(res, { ok: true, errors: [] });
});

test('repository deploy.yml satisfies all automated /SSC-CGL/ deployment invariants', () => {
  const workflowPath = path.join(ROOT, '.github', 'workflows', 'deploy.yml');
  assert.equal(fs.existsSync(workflowPath), true, '.github/workflows/deploy.yml must exist');
  const yaml = fs.readFileSync(workflowPath, 'utf8');
  const res = validatePagesDeployWorkflow(yaml);
  assert.deepEqual(res, { ok: true, errors: [] });
  assert.match(
    yaml,
    /npm ci[^\n]*\|\|\s*npm install/,
    'deploy.yml must fall back to npm install if a committed package-lock.json is out of sync with package.json'
  );
});

test('buildStaticDataUrl resolves BASE_URL cleanly for both root and /SSC-CGL/ hosting', () => {
  assert.equal(buildStaticDataUrl('data/mocks/manifest.json', '/SSC-CGL/'), '/SSC-CGL/data/mocks/manifest.json');
  assert.equal(buildStaticDataUrl('/data/tier1/quant.json', '/SSC-CGL'), '/SSC-CGL/data/tier1/quant.json');
  assert.equal(buildStaticDataUrl('data/computer_lessons.json', '/'), '/data/computer_lessons.json');
});
