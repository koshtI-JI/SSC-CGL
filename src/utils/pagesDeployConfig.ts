export interface PagesBundleValidationResult {
  ok: boolean;
  errors: string[];
}

export function normalizePagesBasePath(rawBase: string): string {
  const trimmed = rawBase.trim().replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}/` : '/';
}

/**
 * Pure validation helper for built GitHub Pages index.html output.
 * Catches raw source deployments (/src/main.tsx), unreplaced %BASE_URL% tokens,
 * and mismatched asset base paths before publishing.
 */
export function validateBuiltPagesIndexHtml(
  html: string,
  expectedBasePath: string
): PagesBundleValidationResult {
  const errors: string[] = [];
  const normalizedBase = normalizePagesBasePath(expectedBasePath);

  if (!html || !html.trim()) {
    return { ok: false, errors: ['Built index.html is empty.'] };
  }
  if (html.includes('/src/main.tsx')) {
    errors.push('Built index.html must not reference raw /src/main.tsx source file.');
  }
  if (html.includes('%BASE_URL%')) {
    errors.push('Built index.html must not contain unreplaced %BASE_URL% placeholders.');
  }

  const expectedAssetPrefix = `${normalizedBase}assets/`;
  if (!html.includes(expectedAssetPrefix)) {
    errors.push(`Built index.html must reference compiled assets under "${expectedAssetPrefix}".`);
  }

  const scriptRegex = /<script[^>]+src=["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  let foundModuleScript = false;
  while ((match = scriptRegex.exec(html)) !== null) {
    const src = match[1];
    if (src.startsWith(expectedAssetPrefix) && src.endsWith('.js')) {
      foundModuleScript = true;
    }
  }
  if (!foundModuleScript) {
    errors.push(`Built index.html must load at least one compiled JS bundle from "${expectedAssetPrefix}".`);
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Pure validator for the automated GitHub Pages deployment workflow YAML.
 */
export function validatePagesDeployWorkflow(workflowYaml: string): PagesBundleValidationResult {
  const errors: string[] = [];

  if (!/branches:\s*\n\s*-\s*main\b/.test(workflowYaml)) {
    errors.push('Workflow must trigger automatically on pushes to main.');
  }
  if (!/\bworkflow_dispatch:/.test(workflowYaml)) {
    errors.push('Workflow must also support manual workflow_dispatch.');
  }
  if (!/pages:\s*write/.test(workflowYaml) || !/id-token:\s*write/.test(workflowYaml)) {
    errors.push('Workflow must grant pages: write and id-token: write permissions.');
  }
  if (!/BASE_PATH:\s*\/SSC-CGL\//.test(workflowYaml)) {
    errors.push('Workflow must build with BASE_PATH: /SSC-CGL/.');
  }
  if (!/npm test/.test(workflowYaml)) {
    errors.push('Workflow must run full test suite (npm test) before deploy.');
  }
  if (!/npm run lint/.test(workflowYaml)) {
    errors.push('Workflow must run TypeScript check (npm run lint) before deploy.');
  }
  if (!/npm run build/.test(workflowYaml)) {
    errors.push('Workflow must run production build (npm run build) before deploy.');
  }
  if (!/if \[ -f package-lock\.json \]; then/.test(workflowYaml)) {
    errors.push('Workflow must guard npm ci with package-lock.json check so builds succeed without a committed lockfile.');
  }
  if (/cache:\s*['"]?npm['"]?/.test(workflowYaml)) {
    errors.push('Workflow must not hard-require setup-node npm lockfile cache when package-lock.json may be absent.');
  }
  if (!/actions\/configure-pages@/.test(workflowYaml)) {
    errors.push('Workflow must configure GitHub Pages via actions/configure-pages.');
  }
  if (!/actions\/upload-pages-artifact@/.test(workflowYaml)) {
    errors.push('Workflow must upload dist artifact via actions/upload-pages-artifact.');
  }
  if (!/actions\/deploy-pages@/.test(workflowYaml)) {
    errors.push('Workflow must deploy via actions/deploy-pages.');
  }
  if (!/\.nojekyll/.test(workflowYaml) || !/verify-pages-bundle\.mjs/.test(workflowYaml)) {
    errors.push('Workflow must create dist/.nojekyll and run scripts/verify-pages-bundle.mjs.');
  }

  return { ok: errors.length === 0, errors };
}
