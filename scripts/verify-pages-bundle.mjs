import fs from 'node:fs';
import path from 'node:path';

/**
 * Post-build GitHub Pages output integrity verifier.
 * Ensures the compiled dist/ directory will never deploy a blank page caused by
 * raw source index.html (/src/main.tsx), unreplaced %BASE_URL%, or missing subpath assets.
 */

const distDirArg = process.argv[2] || 'dist';
const expectedBaseArg = process.argv[3] || '/SSC-CGL/';

const normalizedBase = `/${expectedBaseArg.replace(/^\/+|\/+$/g, '')}/`.replace(/^\/\/$/, '/');
const absDist = path.resolve(process.cwd(), distDirArg);

const errors = [];

if (!fs.existsSync(absDist)) {
  console.error(`[verify-pages-bundle] FAILED — build directory not found: ${absDist}`);
  process.exit(1);
}

const requiredFiles = ['index.html', '404.html', 'app-control.json', 'version.json', '.nojekyll'];
for (const rel of requiredFiles) {
  const full = path.join(absDist, rel);
  if (!fs.existsSync(full)) {
    errors.push(`Missing required file in ${distDirArg}/: ${rel}`);
  }
}

const versionPath = path.join(absDist, 'version.json');
if (fs.existsSync(versionPath)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(versionPath, 'utf8'));
    if (typeof parsed?.buildId !== 'string' || !parsed.buildId.trim()) {
      errors.push('dist/version.json must contain a non-empty string "buildId".');
    }
  } catch {
    errors.push('dist/version.json is not valid JSON.');
  }
}

const indexPath = path.join(absDist, 'index.html');
if (fs.existsSync(indexPath)) {
  const html = fs.readFileSync(indexPath, 'utf8');

  if (html.includes('/src/main.tsx')) {
    errors.push('dist/index.html still references raw /src/main.tsx source file.');
  }
  if (html.includes('%BASE_URL%')) {
    errors.push('dist/index.html contains unreplaced %BASE_URL% template token.');
  }

  const expectedAssetPrefix = `${normalizedBase}assets/`;
  if (!html.includes(expectedAssetPrefix)) {
    errors.push(`dist/index.html does not reference compiled assets under "${expectedAssetPrefix}".`);
  }

  // Verify at least one compiled JS bundle exists under dist/assets/
  const assetsDir = path.join(absDist, 'assets');
  if (!fs.existsSync(assetsDir)) {
    errors.push(`Missing compiled assets directory: ${distDirArg}/assets/`);
  } else {
    const jsFiles = fs.readdirSync(assetsDir).filter((f) => f.endsWith('.js'));
    if (jsFiles.length === 0) {
      errors.push(`No compiled JavaScript bundles found inside ${distDirArg}/assets/.`);
    }
  }
}

if (errors.length > 0) {
  console.error(`[verify-pages-bundle] FAILED with ${errors.length} error(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `[verify-pages-bundle] PASSED — ${distDirArg}/ is valid for base path "${normalizedBase}" with compiled assets, 404.html, app-control.json, and .nojekyll.`
);
