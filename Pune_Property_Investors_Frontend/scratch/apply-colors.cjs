/**
 * Bulk Color Replacement Script
 * Applies the premium Teal + Champagne Gold palette across all CSS and JSX files.
 *
 * Rules:
 *   - gradient backgrounds  → old gold becomes Champagne #C9A961
 *   - solid backgrounds     → old gold becomes Teal    #0E948A  (buttons/indicators)
 *   - text color:           → old gold becomes Champagne #C9A961 (labels/eyebrows)
 *   - borders               → old gold becomes Champagne #C9A961 (decorative)
 *   - scrollbar             → old gold becomes Champagne #C9A961
 *   - #f6d28b / #F4D58A     → Light Champagne #E8D5A3
 *   - #FFD700               → Soft Gold #F0D078
 *   - JSX color:            → Champagne (text labels)
 *   - JSX icon color=       → Teal (interactive icons)
 *   - JSX stroke=           → Champagne (decorative SVG)
 */

const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'src');

// New palette
const TEAL = '#0E948A';
const CHAMPAGNE = '#C9A961';
const LIGHT_CHAMP = '#E8D5A3';
const SOFT_GOLD = '#F0D078';

// Old colors grouped by target replacement
const OLD_GOLDS = ['#a77a48', '#ba874a', '#c49866', '#d6b36a', '#ad7c48', '#8c6334'];
const OLD_LIGHT = ['#f6d28b', '#f4d58a'];
const OLD_BRIGHT = ['#ffd700'];

// Files to skip (handled manually or already correct)
const SKIP_FILES = ['variables.css'];

function escRx(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function replaceAll(str, oldColors, newColor) {
  let r = str;
  for (const old of oldColors) {
    r = r.replace(new RegExp(escRx(old), 'gi'), newColor);
  }
  return r;
}

function hasAny(lower, arr) {
  return arr.some(c => lower.includes(c));
}

function processLine(line, isJSX) {
  const lower = line.toLowerCase();

  const hasGold = hasAny(lower, OLD_GOLDS);
  const hasLight = hasAny(lower, OLD_LIGHT);
  const hasBright = hasAny(lower, OLD_BRIGHT);

  if (!hasGold && !hasLight && !hasBright) return line;

  let result = line;

  // 1) Light golds → light champagne
  if (hasLight) result = replaceAll(result, OLD_LIGHT, LIGHT_CHAMP);

  // 2) Bright gold (#FFD700) → soft gold
  if (hasBright) result = replaceAll(result, OLD_BRIGHT, SOFT_GOLD);

  if (!hasGold) return result;

  // 3) Context-aware replacement for main golds
  const trimmed = lower.trim();

  if (isJSX) {
    // JSX inline styles
    if (trimmed.includes('color=') && !trimmed.includes('color:')) {
      // React prop like color="#a77a48" → teal (icons)
      result = replaceAll(result, OLD_GOLDS, TEAL);
    } else if (trimmed.includes('stroke=') || trimmed.includes('stroke:')) {
      result = replaceAll(result, OLD_GOLDS, CHAMPAGNE);
    } else {
      // Inline style color: "..." or other → champagne
      result = replaceAll(result, OLD_GOLDS, CHAMPAGNE);
    }
    return result;
  }

  // CSS context rules
  if (trimmed.includes('gradient')) {
    // Gradient backgrounds → champagne (decorative lines)
    result = replaceAll(result, OLD_GOLDS, CHAMPAGNE);
  } else if (trimmed.startsWith('background:') || trimmed.startsWith('background-color:')) {
    // Solid backgrounds → teal (buttons, indicators, dots)
    result = replaceAll(result, OLD_GOLDS, TEAL);
  } else if (trimmed.startsWith('color:')) {
    // Text colors → champagne (labels, eyebrows)
    result = replaceAll(result, OLD_GOLDS, CHAMPAGNE);
  } else if (trimmed.includes('border')) {
    // Borders → champagne (decorative default)
    result = replaceAll(result, OLD_GOLDS, CHAMPAGNE);
  } else if (trimmed.includes('scrollbar')) {
    result = replaceAll(result, OLD_GOLDS, CHAMPAGNE);
  } else if (trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('//')) {
    // Comments — update references so devs see the right colors
    result = replaceAll(result, OLD_GOLDS, CHAMPAGNE);
  } else {
    // Default → champagne
    result = replaceAll(result, OLD_GOLDS, CHAMPAGNE);
  }

  return result;
}

function processFile(filePath) {
  const isJSX = filePath.endsWith('.jsx') || filePath.endsWith('.tsx');
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  const processed = lines.map(l => processLine(l, isJSX));
  const newContent = processed.join('\n');

  if (newContent !== content) {
    fs.writeFileSync(filePath, newContent, 'utf8');
    const changed = lines.filter((l, i) => l !== processed[i]).length;
    console.log(`  ✅ ${path.relative(SRC, filePath)} — ${changed} line(s)`);
    return changed;
  }
  return 0;
}

function walk(dir, exts) {
  let files = [];
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory() && !['node_modules', '.next', '.git', 'scratch'].includes(item.name)) {
      files = files.concat(walk(full, exts));
    } else if (item.isFile() && exts.some(e => item.name.endsWith(e))) {
      if (!SKIP_FILES.includes(item.name)) files.push(full);
    }
  }
  return files;
}

// ── Main ──
const files = walk(SRC, ['.css', '.jsx', '.tsx']);

console.log(`\n🎨 Premium Color Scheme — Teal + Champagne Gold`);
console.log(`   Processing ${files.length} files...\n`);

let totalLines = 0;
let totalFiles = 0;

for (const f of files) {
  const n = processFile(f);
  if (n > 0) { totalLines += n; totalFiles++; }
}

console.log(`\n✨ Done! ${totalLines} lines updated across ${totalFiles} files.\n`);
