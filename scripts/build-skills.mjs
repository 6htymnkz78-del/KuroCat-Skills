#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SKILLS_DIR = path.join(ROOT, 'skills');
const DIST_DIR = path.join(ROOT, 'dist');
const PACKS_DIR = path.join(DIST_DIR, 'packs');
const CHECK_ONLY = process.argv.includes('--check');
const ONLY_ARG = process.argv.find((a) => a.startsWith('--only='));
const ONLY_IDS = ONLY_ARG
  ? new Set(ONLY_ARG.slice('--only='.length).split(',').map((s) => s.trim()).filter(Boolean))
  : null;

const ALLOWED_PERMISSIONS = new Set([
  'activity.daily_stats',
  'pet.snapshot',
  'pet.meta',
  'pet.memory',
  'pet.react',
  'storage.local',
  'image.export',
  'pet.reminder',
  'system.status',
  'file.local',
]);

const FORBIDDEN_PATTERNS = [
  { name: 'fetch()', re: /\bfetch\s*\(/ },
  { name: 'XMLHttpRequest', re: /\bXMLHttpRequest\b/ },
  { name: 'WebSocket', re: /\bWebSocket\b/ },
  { name: 'EventSource', re: /\bEventSource\b/ },
  { name: 'sendBeacon', re: /\bsendBeacon\b/ },
  { name: 'eval()', re: /\beval\s*\(/ },
  { name: 'new Function', re: /\bnew\s+Function\b/ },
  { name: '__TAURI__', re: /__TAURI/ },
  { name: 'document.cookie', re: /\bdocument\s*\.\s*cookie\b/ },
  { name: 'localStorage', re: /\blocalStorage\b/ },
  { name: 'sessionStorage', re: /\bsessionStorage\b/ },
  { name: 'external script/link http(s)', re: /<(?:script|link|iframe|object|embed)\b[^>]*(?:src|href)\s*=\s*["']https?:/i },
];

// 单包上限：KuroCat v5.2.5 起 Skill API v2 放宽到 2 MB（v5.2.4 及更早为 512 KB）
const MAX_PACK_BYTES = 2 * 1024 * 1024;
const MAX_API_VERSION = 2;
// Skill API v2 从 KuroCat v5.2.5 开始提供
const MIN_CLIENT_FOR_API_V2 = '5.2.5';

function cmpSemver(a, b) {
  const pa = String(a).split('.').map((x) => parseInt(x, 10) || 0);
  const pb = String(b).split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}

function sha256Hex(str) {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex');
}

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`[build-skills] ${msg}`);
  }
}

function auditText(fileLabel, text) {
  for (const rule of FORBIDDEN_PATTERNS) {
    if (rule.re.test(text)) {
      throw new Error(`[security-audit] Forbidden pattern "${rule.name}" found in ${fileLabel}`);
    }
  }
}

function buildBundleHtml(skillDir, html, css, js) {
  let out = html;
  const cssLinkRe = /<link\s+rel=["']stylesheet["']\s+href=["']\.\/style\.css["']\s*\/?>/i;
  const jsScriptRe = /<script\s+src=["']\.\/skill\.js["']\s*><\/script>/i;
  assert(cssLinkRe.test(out), `${path.basename(skillDir)}: index.html must include <link rel="stylesheet" href="./style.css" />`);
  assert(jsScriptRe.test(out), `${path.basename(skillDir)}: index.html must include <script src="./skill.js"></script>`);
  out = out.replace(cssLinkRe, () => `<style>\n${css.trim()}\n</style>`);
  out = out.replace(jsScriptRe, () => `<script>\n${js.trim()}\n</script>`);
  return out;
}

function main() {
  assert(fs.existsSync(SKILLS_DIR), `Missing skills directory: ${SKILLS_DIR}`);
  let dirs = fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  if (ONLY_IDS) {
    dirs = dirs.filter((d) => ONLY_IDS.has(d));
  }

  assert(dirs.length > 0, 'No skills found under skills/');

  const seenIds = new Set();
  const seenCodes = new Set();
  const registrySkills = [];
  const pendingWrites = [];

  for (const dirName of dirs) {
    const skillDir = path.join(SKILLS_DIR, dirName);
    const manifestPath = path.join(skillDir, 'manifest.json');
    const iconPath = path.join(skillDir, 'icon.svg');
    const htmlPath = path.join(skillDir, 'index.html');
    const cssPath = path.join(skillDir, 'style.css');
    const jsPath = path.join(skillDir, 'skill.js');

    for (const p of [manifestPath, iconPath, htmlPath, cssPath, jsPath]) {
      assert(fs.existsSync(p), `Skill "${dirName}" missing required file: ${path.basename(p)}`);
    }

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert(manifest.schemaVersion === 1, `${dirName}: schemaVersion must be 1`);
    assert(manifest.apiVersion === 1 || manifest.apiVersion === 2, `${dirName}: apiVersion must be 1 or 2`);
    assert(manifest.id === dirName, `${dirName}: manifest.id must match folder name`);
    assert(/^[a-z0-9][a-z0-9-]{2,48}$/.test(manifest.id), `${dirName}: invalid skill id`);
    assert(/^KCS-[A-Z0-9-]{3,32}$/.test(manifest.code), `${dirName}: invalid skill code "${manifest.code}"`);
    assert(/^\d+\.\d+\.\d+$/.test(manifest.version), `${dirName}: invalid semver "${manifest.version}"`);
    assert(/^\d+\.\d+\.\d+$/.test(manifest.minClientVersion), `${dirName}: invalid minClientVersion`);
    assert(
      manifest.apiVersion <= MAX_API_VERSION,
      `${dirName}: apiVersion ${manifest.apiVersion} is newer than supported (${MAX_API_VERSION})`
    );
    if (manifest.apiVersion >= 2) {
      assert(
        cmpSemver(manifest.minClientVersion, MIN_CLIENT_FOR_API_V2) >= 0,
        `${dirName}: apiVersion 2 requires minClientVersion >= ${MIN_CLIENT_FOR_API_V2}`
      );
    }
    assert(!seenIds.has(manifest.id), `Duplicate skill id: ${manifest.id}`);
    assert(!seenCodes.has(manifest.code), `Duplicate skill code: ${manifest.code}`);
    seenIds.add(manifest.id);
    seenCodes.add(manifest.code);

    assert(Array.isArray(manifest.permissions), `${dirName}: permissions must be an array`);
    for (const perm of manifest.permissions) {
      assert(ALLOWED_PERMISSIONS.has(perm), `${dirName}: unknown permission "${perm}"`);
    }

    const iconSvg = fs.readFileSync(iconPath, 'utf8').trim();
    assert(iconSvg.startsWith('<svg') && iconSvg.endsWith('</svg>'), `${dirName}: icon.svg must be valid inline SVG`);
    assert(!/<script\b/i.test(iconSvg) && !/\bon[a-z]+\s*=/i.test(iconSvg), `${dirName}: unsafe attribute in icon.svg`);

    const html = fs.readFileSync(htmlPath, 'utf8');
    const css = fs.readFileSync(cssPath, 'utf8');
    const js = fs.readFileSync(jsPath, 'utf8');

    auditText(`${dirName}/index.html`, html);
    auditText(`${dirName}/style.css`, css);
    auditText(`${dirName}/skill.js`, js);

    const bundleHtml = buildBundleHtml(skillDir, html, css, js);
    const packObj = {
      schemaVersion: 1,
      id: manifest.id,
      code: manifest.code,
      version: manifest.version,
      apiVersion: manifest.apiVersion,
      minClientVersion: manifest.minClientVersion,
      manifest: {
        ...manifest,
        iconSvg,
      },
      bundleHtml,
    };

    const packJson = JSON.stringify(packObj, null, 2) + '\n';
    const packBytes = Buffer.byteLength(packJson, 'utf8');
    assert(packBytes <= MAX_PACK_BYTES, `${dirName}: pack size ${packBytes} exceeds limit ${MAX_PACK_BYTES}`);

    const packSha256 = sha256Hex(packJson);
    const packFile = `packs/${manifest.id}@${manifest.version}.kcskill.json`;

    if (!CHECK_ONLY) {
      pendingWrites.push({ file: path.join(DIST_DIR, packFile), content: packJson });
    }

    registrySkills.push({
      ...manifest,
      sourcePath: `skills/${manifest.id}`,
      packFile,
      packSha256,
      packBytes,
      iconSvg,
    });

    console.log(`[OK] ${manifest.code} (${manifest.id}@${manifest.version}) -> ${packBytes} B sha256=${packSha256.slice(0, 12)}...`);
  }

  const registry = {
    schemaVersion: 1,
    repoUrl: 'https://github.com/qianyiai/KuroCat-Skills',
    cnbMirrorUrl: 'https://cnb.cool/kurocat/KuroCat-Skills',
    skills: registrySkills,
  };
  const registryJson = JSON.stringify(registry, null, 2) + '\n';

  if (!CHECK_ONLY) {
    fs.rmSync(PACKS_DIR, { recursive: true, force: true });
    fs.mkdirSync(PACKS_DIR, { recursive: true });
    for (const item of pendingWrites) {
      fs.writeFileSync(item.file, item.content, 'utf8');
    }
    fs.writeFileSync(path.join(DIST_DIR, 'registry.json'), registryJson, 'utf8');
  }
  console.log(`[DONE] Built ${registrySkills.length} skill(s) successfully.`);
}

main();
