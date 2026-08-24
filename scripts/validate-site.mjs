import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const rawBase = process.env.BASE_PATH || '/';
const base = rawBase === '/' ? '/' : `/${rawBase.replace(/^\/+|\/+$/g, '')}`;
// Every route the sidebar promises. A page removed without a sidebar edit, or a
// sidebar entry pointing at nothing, fails the build here instead of 404-ing a
// reader.
const requiredRoutes = [
  '/',
  '/game-la-gi/',
  '/glossary/',
  '/architecture/',
  '/systems/architecture/',
  '/systems/grid-map/',
  '/systems/obstacle/',
  '/systems/input/',
  '/systems/movement-net/',
  '/systems/network/',
  '/systems/match-flow/',
  '/systems/border/',
  '/systems/theme-decorator/',
  '/systems/save-data/',
  '/guides/onboarding/',
  '/guides/unreal-primer/',
  '/guides/walkthrough-mot-nuoc-di/',
  '/guides/tuning-gameplay/',
  '/guides/add-new-content/',
  '/guides/debugging/',
  '/reference/settings/',
  '/reference/data-tables/',
  '/decisions/0001-seat-la-obstacle-id-va-offset/',
  '/decisions/0002-client-chot-destseat/',
  '/decisions/0003-netstate-serialize-nguyen-khoi/',
  '/decisions/0004-obstacle-la-ham-thuan-cua-thoi-gian/',
  '/decisions/0005-replicate-chunk-seed-thay-vi-o-luoi/',
  '/decisions/0006-ba-co-che-mang-la-cong-tac-bat-tat-duoc/',

  // Ảnh chụp đóng băng. Mỗi version phải có đủ bấy nhiêu route như Latest —
  // thiếu một trang nghĩa là snapshot bị hụt và người đọc bản cũ gặp 404.
  '/v1/',
  '/v1/game-la-gi/',
  '/v1/glossary/',
  '/v1/architecture/',
  '/v1/systems/architecture/',
  '/v1/systems/grid-map/',
  '/v1/systems/obstacle/',
  '/v1/systems/input/',
  '/v1/systems/movement-net/',
  '/v1/systems/network/',
  '/v1/systems/match-flow/',
  '/v1/systems/border/',
  '/v1/systems/theme-decorator/',
  '/v1/systems/save-data/',
  '/v1/guides/onboarding/',
  '/v1/guides/unreal-primer/',
  '/v1/guides/walkthrough-mot-nuoc-di/',
  '/v1/guides/tuning-gameplay/',
  '/v1/guides/add-new-content/',
  '/v1/guides/debugging/',
  '/v1/reference/settings/',
  '/v1/reference/data-tables/',
  '/v1/decisions/0001-seat-la-obstacle-id-va-offset/',
  '/v1/decisions/0002-client-chot-destseat/',
  '/v1/decisions/0003-netstate-serialize-nguyen-khoi/',
  '/v1/decisions/0004-obstacle-la-ham-thuan-cua-thoi-gian/',
  '/v1/decisions/0005-replicate-chunk-seed-thay-vi-o-luoi/',
  '/v1/decisions/0006-ba-co-che-mang-la-cong-tac-bat-tat-duoc/',
];
const failures = [];

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

async function filesUnder(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? filesUnder(target) : [target];
  }));
  return nested.flat();
}

function outputPath(route) {
  const clean = route.replace(/^\/+|\/+$/g, '');
  return path.join(dist, clean, 'index.html');
}

function stripBase(pathname) {
  if (base === '/') return pathname;
  if (pathname === base) return '/';
  if (pathname.startsWith(`${base}/`)) return pathname.slice(base.length);
  return null;
}

async function isFile(file) {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

async function resolveOutput(pathname, outputDirectory = dist, deploymentBase = base) {
  const local = deploymentBase === '/'
    ? pathname
    : pathname === deploymentBase
      ? '/'
      : pathname.startsWith(`${deploymentBase}/`)
        ? pathname.slice(deploymentBase.length)
        : null;
  if (local === null) return null;
  let decoded;
  try {
    decoded = decodeURIComponent(local);
  } catch {
    return null;
  }
  const safe = path.normalize(decoded).replace(/^(\.\.(?:[\\/]|$))+/, '');
  const direct = path.join(outputDirectory, safe);
  const candidates = pathname.endsWith('/')
    ? [path.join(direct, 'index.html')]
    : [direct, `${direct}.html`, path.join(direct, 'index.html')];
  for (const candidate of candidates) if (await isFile(candidate)) return candidate;
  return null;
}

function attributes(html, name) {
  const pattern = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'gi');
  return [...html.matchAll(pattern)].map((match) => match[1] ?? match[2]);
}

function ids(html) {
  return new Set(attributes(html, 'id'));
}

async function fragmentExists(targetFile, fragment) {
  return ids(await readFile(targetFile, 'utf8')).has(fragment);
}

async function runSelfCheck() {
  const fixture = await mkdtemp(path.join(tmpdir(), 'docs-validator-'));
  try {
    const routeDirectory = path.join(fixture, 'guide');
    await mkdir(routeDirectory);
    await writeFile(path.join(routeDirectory, 'index.html'), '<main id="valid-fragment"></main>');

    const target = await resolveOutput('/guide/', fixture, '/');
    assert.equal(target, path.join(routeDirectory, 'index.html'), 'pretty route must resolve to index.html');
    assert.equal(await fragmentExists(target, 'valid-fragment'), true, 'existing fragment must pass');
    assert.equal(await fragmentExists(target, 'missing-fragment'), false, 'missing fragment must fail');
    console.log('Validator self-check passed: pretty route fragments accept existing IDs and reject missing IDs');
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
}

await runSelfCheck();

if (!process.argv.includes('--self-check')) {
for (const route of requiredRoutes) {
  if (!(await exists(outputPath(route)))) failures.push(`Missing required route: ${route}`);
}

const pagefind = path.join(dist, 'pagefind', 'pagefind.js');
if (!(await exists(pagefind))) failures.push('Missing Pagefind search entry: dist/pagefind/pagefind.js');

if (await exists(dist)) {
  const htmlFiles = (await filesUnder(dist)).filter((file) => file.endsWith('.html'));
  for (const source of htmlFiles) {
    const html = await readFile(source, 'utf8');
    const sourceRoute = `/${path.relative(dist, source).replaceAll('\\', '/').replace(/index\.html$/, '')}`;
    const targets = [...attributes(html, 'href'), ...attributes(html, 'src')];

    for (const rawTarget of targets) {
      if (!rawTarget || rawTarget.startsWith('//')) continue;
      if (/^[a-z][a-z\d+.-]*:/i.test(rawTarget)) continue;

      let url;
      try {
        url = new URL(rawTarget, `https://validator.invalid${base === '/' ? '' : base}${sourceRoute}`);
      } catch {
        failures.push(`${sourceRoute}: malformed local target ${rawTarget}`);
        continue;
      }
      if (url.origin !== 'https://validator.invalid') continue;
      if (rawTarget.startsWith('/') && stripBase(url.pathname) === null) {
        failures.push(`${sourceRoute}: root-absolute target escapes BASE_PATH ${rawTarget}`);
        continue;
      }

      const targetFile = await resolveOutput(url.pathname);
      if (!targetFile) {
        failures.push(`${sourceRoute}: missing local target ${rawTarget}`);
        continue;
      }
      if (url.hash && targetFile.endsWith('.html')) {
        const targetHtml = targetFile === source ? html : await readFile(targetFile, 'utf8');
        let fragment;
        try {
          fragment = decodeURIComponent(url.hash.slice(1));
        } catch {
          failures.push(`${sourceRoute}: malformed fragment ${rawTarget}`);
          continue;
        }
        if (fragment && !ids(targetHtml).has(fragment)) {
          failures.push(`${sourceRoute}: missing fragment target ${rawTarget}`);
        }
      }
    }
  }
}

if (failures.length) {
  console.error(`Generated-site validation failed (${failures.length}):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`Validated ${requiredRoutes.length} routes, Pagefind, local links, assets, and fragments for BASE_PATH=${base}`);
}
}
