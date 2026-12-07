#!/usr/bin/env node
/**
 * One-command Zero-Leak Cloudflare Worker AI Proxy deployer for Path to CGL.
 *
 * Usage:
 *   npm run proxy:deploy
 *
 * What it automates:
 *   1. Reads AI_API_KEYS (+ optional AI_CUSTOM_ENDPOINTS) from local `.env` (or `env`) without printing secrets.
 *   2. Logs into Cloudflare Wrangler if not already authenticated.
 *   3. Uploads encrypted Cloudflare Worker secrets via `wrangler secret put`.
 *   4. Deploys `cloudflare-worker/ai-proxy.ts` and verifies `/api/health`.
 *   5. Saves `VITE_AI_PROXY_URL` into local `.env` and (if `gh` CLI is logged in) sets GitHub Actions Variable
 *      `VITE_AI_PROXY_URL` and triggers the GitHub Pages redeploy automatically.
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { spawnSync } from 'node:child_process';
import { stdin as input, stdout as output } from 'node:process';

const ROOT = process.cwd();
const WRANGLER_CONFIG = path.join('cloudflare-worker', 'wrangler.toml');
const IS_WIN = process.platform === 'win32';
const NPX_BIN = IS_WIN ? 'npx.cmd' : 'npx';
const GH_BIN = IS_WIN ? 'gh.exe' : 'gh';

function parseEnvFile(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key) vars[key] = val;
  }
  return vars;
}

function upsertEnvValue(filePath, key, value) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw.split(/\r?\n/);
  let replaced = false;
  const next = lines.map((line) => {
    if (line.trim().startsWith(`${key}=`)) {
      replaced = true;
      return `${key}=${value}`;
    }
    return line;
  });
  if (!replaced) {
    next.push(`${key}=${value}`);
  }
  fs.writeFileSync(filePath, next.join('\n'), 'utf8');
}

function runSync(bin, args, options = {}) {
  return spawnSync(bin, args, {
    cwd: ROOT,
    encoding: 'utf8',
    shell: IS_WIN,
    ...options,
  });
}

async function main() {
  console.log('\n=== Path to CGL — 1-Click Cloudflare AI Proxy Setup ===\n');

  const envCandidates = [path.join(ROOT, '.env'), path.join(ROOT, 'env')];
  const activeEnvPath = envCandidates.find((p) => fs.existsSync(p)) || path.join(ROOT, '.env');
  const localEnv = parseEnvFile(activeEnvPath);

  let aiApiKeys = (process.env.AI_API_KEYS || localEnv.AI_API_KEYS || '').trim();
  const aiCustomEndpoints = (
    process.env.AI_CUSTOM_ENDPOINTS ||
    localEnv.AI_CUSTOM_ENDPOINTS ||
    ''
  ).trim();

  if (!aiApiKeys && !aiCustomEndpoints) {
    const rl = readline.createInterface({ input, output });
    try {
      aiApiKeys = (
        await rl.question(
          'Paste your comma-separated AI_API_KEYS (e.g. gsk_...,sk-or-v1-...,AIza...): '
        )
      ).trim();
    } finally {
      rl.close();
    }
  }

  if (!aiApiKeys && !aiCustomEndpoints) {
    console.error('Error: No AI_API_KEYS found in .env or prompt. Aborting.');
    process.exit(1);
  }

  // 1. Ensure Cloudflare Wrangler login
  console.log('1/4 Checking Cloudflare login...');
  const whoami = runSync(NPX_BIN, ['--yes', 'wrangler', 'whoami'], { stdio: 'pipe' });
  const isLoggedIn =
    whoami.status === 0 &&
    !/not authenticated/i.test(`${whoami.stdout || ''}${whoami.stderr || ''}`);

  if (!isLoggedIn) {
    console.log('Opening Cloudflare login in your browser (click Allow)...');
    const loginRes = runSync(NPX_BIN, ['--yes', 'wrangler', 'login'], { stdio: 'inherit' });
    if (loginRes.status !== 0) {
      console.error('Cloudflare login failed. Please retry `npm run proxy:deploy`.');
      process.exit(1);
    }
  } else {
    console.log('Cloudflare account authenticated.');
  }

  // 2. Upload encrypted secrets
  console.log('2/4 Uploading encrypted AI keys to Cloudflare Secrets...');
  if (aiApiKeys) {
    const putKeys = runSync(
      NPX_BIN,
      ['--yes', 'wrangler', 'secret', 'put', 'AI_API_KEYS', '--config', WRANGLER_CONFIG],
      { input: `${aiApiKeys}\n`, stdio: ['pipe', 'inherit', 'inherit'] }
    );
    if (putKeys.status !== 0) {
      console.error('Failed to upload AI_API_KEYS secret to Cloudflare.');
      process.exit(1);
    }
  }
  if (aiCustomEndpoints) {
    const putCustom = runSync(
      NPX_BIN,
      ['--yes', 'wrangler', 'secret', 'put', 'AI_CUSTOM_ENDPOINTS', '--config', WRANGLER_CONFIG],
      { input: `${aiCustomEndpoints}\n`, stdio: ['pipe', 'inherit', 'inherit'] }
    );
    if (putCustom.status !== 0) {
      console.error('Failed to upload AI_CUSTOM_ENDPOINTS secret to Cloudflare.');
      process.exit(1);
    }
  }

  // 3. Deploy Worker
  console.log('3/4 Deploying Cloudflare Worker proxy...');
  const deployRes = runSync(
    NPX_BIN,
    ['--yes', 'wrangler', 'deploy', '--config', WRANGLER_CONFIG],
    { stdio: 'pipe' }
  );
  const combinedOut = `${deployRes.stdout || ''}\n${deployRes.stderr || ''}`;
  process.stdout.write(deployRes.stdout || '');
  process.stderr.write(deployRes.stderr || '');

  if (deployRes.status !== 0) {
    console.error('Cloudflare Worker deploy failed.');
    process.exit(1);
  }

  const urlMatch = combinedOut.match(/https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev/i);
  if (!urlMatch) {
    console.error('Worker deployed, but could not auto-detect its workers.dev URL from output.');
    process.exit(1);
  }

  const workerOrigin = urlMatch[0].replace(/\/+$/, '');
  const proxyUrl = `${workerOrigin}/api/ai`;
  const healthUrl = `${workerOrigin}/api/health`;

  // 4. Verify live health endpoint
  console.log(`\n4/4 Verifying live proxy health: ${healthUrl}`);
  try {
    const healthRes = await fetch(healthUrl);
    const healthJson = await healthRes.json();
    console.log('Proxy health:', JSON.stringify(healthJson));
  } catch (err) {
    console.warn('Could not verify health immediately (DNS may take ~10s):', String(err));
  }

  // Save into local .env for local testing
  if (fs.existsSync(activeEnvPath)) {
    upsertEnvValue(activeEnvPath, 'VITE_AI_PROXY_URL', proxyUrl);
    console.log(`Updated VITE_AI_PROXY_URL in ${path.basename(activeEnvPath)}.`);
  }

  // Try setting GitHub Actions Variable automatically if `gh` CLI is installed & authenticated
  const ghAuth = runSync(GH_BIN, ['auth', 'status'], { stdio: 'pipe' });
  if (ghAuth.status === 0) {
    console.log('GitHub CLI detected — setting VITE_AI_PROXY_URL variable and re-deploying Pages...');
    const setVar = runSync(GH_BIN, ['variable', 'set', 'VITE_AI_PROXY_URL', '--body', proxyUrl], {
      stdio: 'inherit',
    });
    if (setVar.status === 0) {
      runSync(GH_BIN, ['workflow', 'run', 'deploy.yml'], { stdio: 'inherit' });
      console.log('\nDONE! GitHub Pages is rebuilding with your live Zero-Leak AI Proxy.');
      return;
    }
  }

  console.log('\n===============================================================');
  console.log('CLOUDFLARE AI PROXY IS LIVE!');
  console.log('Final 10-second step on GitHub:');
  console.log('1. Open: https://github.com/koshti-ji/SSC-CGL/settings/variables/actions');
  console.log('2. Click "New repository variable":');
  console.log('   Name : VITE_AI_PROXY_URL');
  console.log(`   Value: ${proxyUrl}`);
  console.log('3. Open Actions tab -> "Path to CGL — Deploy to GitHub Pages" -> Run workflow.');
  console.log('===============================================================\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
