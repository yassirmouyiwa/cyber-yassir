#!/usr/bin/env node
/**
 * check-secrets.mjs — scanne les writeups pour bloquer les fuites accidentelles.
 *
 * Détecte :
 *   - flags CTF : HTB{…}, THM{…}, flag{…}, root_txt{…}, user_txt{…}
 *   - clés privées : -----BEGIN … PRIVATE KEY-----
 *   - clés AWS access : AKIA[0-9A-Z]{16}
 *   - tokens JWT : eyJ… . … . …
 *   - tokens GitHub : ghp_… / gho_… / ghu_… / ghs_… / ghr_…
 *   - clés Google API : AIza…
 *   - tokens Slack : xox[baprs]-…
 *
 * Usage :
 *   node scripts/check-secrets.mjs                # scanne tout src/content/writeups/
 *   node scripts/check-secrets.mjs <fichier> …    # scanne uniquement ces fichiers
 *
 * Whitelist (ligne par ligne — usage pédagogique légitime) :
 *   Mets un commentaire `<!-- secrets:allow -->` sur la MÊME ligne, ou juste
 *   au-dessus, et cette occurrence sera ignorée.
 *
 * Sortie :
 *   - exit 0 si tout est propre.
 *   - exit 1 avec liste "fichier:ligne — motif" et lignes offensantes préfixées.
 */

import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, resolve, relative, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..');
const DEFAULT_DIR = join(REPO_ROOT, 'src', 'content', 'writeups');

/* ── PATTERNS ──────────────────────────────────────────────── */

const PATTERNS = [
  { name: 'flag HTB',        re: /HTB\{[^}\n]{2,}\}/g },
  { name: 'flag THM',        re: /THM\{[^}\n]{2,}\}/g },
  { name: 'flag CTF',        re: /\bflag\{[^}\n]{2,}\}/gi },
  { name: 'flag user/root',  re: /\b(?:user|root)_txt\{[^}\n]{2,}\}/gi },
  { name: 'clé privée',      re: /-----BEGIN [A-Z ]{0,30}PRIVATE KEY-----/g },
  { name: 'AWS access key',  re: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: 'JWT',             re: /\beyJ[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{5,}\b/g },
  { name: 'GitHub token',    re: /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g },
  { name: 'Google API key',  re: /\bAIza[0-9A-Za-z_\-]{35}\b/g },
  { name: 'Slack token',     re: /\bxox[baprs]-[A-Za-z0-9\-]{10,}\b/g },
];

const ALLOW_MARKER = /<!--\s*secrets:allow\s*-->/i;

/* ── HELPERS ───────────────────────────────────────────────── */

const COLOR = {
  red:   (s) => `\x1b[31m${s}\x1b[0m`,
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  yellow:(s) => `\x1b[33m${s}\x1b[0m`,
  dim:   (s) => `\x1b[2m${s}\x1b[0m`,
  bold:  (s) => `\x1b[1m${s}\x1b[0m`,
};

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      out.push(...walk(p));
    } else if (/\.(md|mdx)$/i.test(name)) {
      out.push(p);
    }
  }
  return out;
}

function resolveTargets(argv) {
  if (argv.length === 0) {
    return existsSync(DEFAULT_DIR) ? walk(DEFAULT_DIR) : [];
  }
  const files = [];
  for (const arg of argv) {
    const p = resolve(process.cwd(), arg);
    if (!existsSync(p)) continue;
    const st = statSync(p);
    if (st.isDirectory()) files.push(...walk(p));
    else if (/\.(md|mdx)$/i.test(p)) files.push(p);
  }
  return files;
}

function scanFile(file) {
  const findings = [];
  const raw = readFileSync(file, 'utf8');
  const lines = raw.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const prev = i > 0 ? lines[i - 1] : '';

    const allowedHere = ALLOW_MARKER.test(line) || ALLOW_MARKER.test(prev);

    for (const { name, re } of PATTERNS) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(line)) !== null) {
        if (allowedHere) continue;
        findings.push({
          file,
          lineNo: i + 1,
          pattern: name,
          excerpt: line.trim().slice(0, 160),
          match: m[0].slice(0, 80),
        });
      }
    }
  }
  return findings;
}

/* ── MAIN ──────────────────────────────────────────────────── */

function main() {
  const argv = process.argv.slice(2);
  const files = resolveTargets(argv);

  if (files.length === 0) {
    console.log(COLOR.dim('check-secrets : aucun fichier à scanner.'));
    return;
  }

  const allFindings = files.flatMap(scanFile);

  if (allFindings.length === 0) {
    console.log(
      COLOR.green('✔') +
        ` check-secrets : ${files.length} fichier(s) scanné(s), rien de suspect.`,
    );
    return;
  }

  console.error(
    COLOR.red('✖') +
      ' ' +
      COLOR.bold(
        `check-secrets : ${allFindings.length} occurrence(s) suspecte(s) détectée(s)`,
      ),
  );
  console.error(
    COLOR.dim(
      'Retire la valeur, redacte (ex: [redacted]), ou marque-la avec `<!-- secrets:allow -->` si l\'usage est pédagogique.\n',
    ),
  );

  const byFile = new Map();
  for (const f of allFindings) {
    if (!byFile.has(f.file)) byFile.set(f.file, []);
    byFile.get(f.file).push(f);
  }

  for (const [file, list] of byFile) {
    const rel = relative(REPO_ROOT, file);
    console.error('  ' + COLOR.bold(rel));
    for (const f of list) {
      console.error(
        `    ${COLOR.yellow(String(f.lineNo).padStart(4))}  ${COLOR.red(f.pattern.padEnd(18))}  ${COLOR.dim(f.excerpt)}`,
      );
    }
    console.error('');
  }

  console.error(COLOR.dim('Commit bloqué. Corrige les entrées ci-dessus puis re-stage.'));
  process.exit(1);
}

main();
