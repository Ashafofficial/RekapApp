import fs from 'fs';
import { execSync } from 'child_process';

const targetArg = (process.argv[2] || 'semua').toLowerCase();
const pesan = process.argv.slice(3).join(' ').trim() || `Pembaruan (${targetArg})`;
const mapTarget = {
  hp: ['hp'],
  mac: ['mac'],
  macbook: ['mac'],
  windows: ['windows'],
  win: ['windows'],
  laptop: ['mac', 'windows'],
  desktop: ['mac', 'windows'],
  semua: ['hp', 'mac', 'windows'],
  all: ['hp', 'mac', 'windows']
};
const daftar = mapTarget[targetArg];
if (!daftar) {
  console.error('❌ Target tidak dikenal. Pilih: hp | mac | windows | laptop | semua');
  process.exit(1);
}

const tFile = 'ota-targets.json';
const cfg = fs.existsSync(tFile)
  ? JSON.parse(fs.readFileSync(tFile, 'utf8'))
  : { lastTarget: 'semua', targets: { hp: 1, mac: 1, windows: 1 } };

cfg.lastTarget = targetArg === 'all' ? 'semua' : (targetArg === 'macbook' ? 'mac' : targetArg);
for (const d of daftar) cfg.targets[d] = (Number(cfg.targets[d]) || 0) + 1;
fs.writeFileSync(tFile, JSON.stringify(cfg, null, 2) + '\n');

const cPath = 'src-tauri/tauri.conf.json';
let newV = '';
if (fs.existsSync(cPath)) {
  const conf = JSON.parse(fs.readFileSync(cPath, 'utf8'));
  const oldV = (conf.package && conf.package.version) || conf.version || '0.1.66';
  newV = oldV.replace(/(\d+)\.(\d+)\.(\d+)/, (_, a, b, c) => `${a}.${b}.${Number(c) + 1}`);
  if (conf.package && conf.package.version) conf.package.version = newV; else conf.version = newV;
  fs.writeFileSync(cPath, JSON.stringify(conf, null, 2) + '\n');
  const cargo = 'src-tauri/Cargo.toml';
  if (fs.existsSync(cargo)) {
    fs.writeFileSync(cargo, fs.readFileSync(cargo, 'utf8').replace(/^version\s*=\s*"[^"]+"/m, `version = "${newV}"`));
  }
}

console.log(`🎯 Target rilis: ${daftar.join(', ')} | Versi: ${newV || '-'} | Status:`, cfg.targets);
execSync('git add -A', { stdio: 'inherit' });
execSync(`git commit -m ${JSON.stringify(`[${cfg.lastTarget.toUpperCase()}] ${pesan}`)}`, { stdio: 'inherit' });
execSync('git push origin main && git push origin main:stable', { stdio: 'inherit' });
console.log('✅ Rilis selesai dikirim!');
