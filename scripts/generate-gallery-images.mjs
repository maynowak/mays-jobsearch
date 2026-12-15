import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const root = path.resolve(process.cwd());
const assetsDir = path.join(root, 'docs/reports/assets');
const outDir = path.join(root, 'docs/wiki/images');
fs.mkdirSync(outDir, { recursive: true });

// desktop max width 1440, mobile max width 780, quality 78, no upscaling
const MAX_DESKTOP = 1440;
const MAX_MOBILE = 780;
// WebP caps dimensions at 16383 px; cap height to stay safely under the limit.
const MAX_HEIGHT = 15000;
const QUALITY = 78;

// [outputFile, sourceDir, sourceFile, maxWidth]
const jobs = [
  ['stellensuche-desktop-1440.webp', 'JM-UX-JOB-DETAIL-RECOVERY-03', 'en-grid-1440.png', MAX_DESKTOP],
  ['stellensuche-mobile-390.webp', 'JM-SEARCH-RESULTS-MOBILE-UX-04', 'mobile-390-one-job.png', MAX_MOBILE],
  ['profil-und-lebenslauf-desktop-1440.webp', 'JM-PROFILE-VISUAL-09', 'profile-1440.webp', MAX_DESKTOP],
  ['profil-und-lebenslauf-mobile-390.webp', 'JM-PROFILE-VISUAL-09', 'profile-390.webp', MAX_MOBILE],
  ['ki-matching-desktop-1440.webp', 'JM-SEARCH-RESULTS-MOBILE-UX-04', 'desktop-1440-ai-button.png', MAX_DESKTOP],
  ['ki-matching-mobile-390.webp', 'JM-SEARCH-RESULTS-MOBILE-UX-04', 'mobile-390-ai-running.png', MAX_MOBILE],
  ['ats-intelligenz-cockpit-desktop-1440.webp', 'JM-SEARCH-RESULTS-MOBILE-UX-04', 'desktop-1440-ai-button.png', MAX_DESKTOP],
  ['ats-intelligenz-cockpit-mobile-390.webp', 'JM-SEARCH-RESULTS-MOBILE-UX-04', 'mobile-390-ai-running.png', MAX_MOBILE],
  ['merkliste-mobile-390.webp', 'JM-MOBILE-NAV-UX-01', 'auth-390-menu.png', MAX_MOBILE],
  ['merkliste-desktop-1440.webp', 'JM-PROFILE-VISUAL-09', 'profile-1440.webp', MAX_DESKTOP],
  ['mobile-listenansicht-390.webp', 'JM-UX-JOB-DETAIL-RECOVERY-03', 'list-390.png', MAX_MOBILE],
  ['mobile-listenansicht-768.webp', 'JM-UX-JOB-DETAIL-RECOVERY-03', 'list-768.png', MAX_MOBILE],
  ['anschreiben-desktop-1440.webp', 'JM-COVER-LETTER-01', 'desktop-1440-letter-generated.png', MAX_DESKTOP],
  ['anschreiben-mobile-390.webp', 'JM-COVER-LETTER-01', 'mobile-390-letter-generated.png', MAX_MOBILE],
  ['bewerbungsuebernahme-desktop-1440.webp', 'JM-APPLICATION-MANAGEMENT-02', 'desktop-1440-overview.png', MAX_DESKTOP],
  ['bewerbungsuebernahme-mobile-390.webp', 'JM-APPLICATION-MANAGEMENT-02', 'mobile-390-overview.png', MAX_MOBILE],
  ['bewerbungsverwaltung-desktop-1440.webp', 'JM-APPLICATION-MANAGEMENT-UX-04A', 'desktop-1440-edit.png', MAX_DESKTOP],
  ['bewerbungsverwaltung-mobile-390.webp', 'JM-APPLICATION-MANAGEMENT-UX-04A', 'mobile-390-edit.png', MAX_MOBILE],
  ['mocef-career-cockpit-desktop-1440.webp', 'JM-MOCEF-UX-HOTFIX-01', 'firefox-desktop-viewport.png', MAX_DESKTOP],
  ['mocef-career-cockpit-mobile-390.webp', 'JM-MOCEF-UX-HOTFIX-01', 'firefox-mobile-viewport.png', MAX_MOBILE],
  ['mocef-exchange-desktop-1440.webp', 'JM-MOCEF-EXCHANGE-01', 'desktop-1440-workspace.png', MAX_DESKTOP],
  ['mocef-exchange-mobile-390.webp', 'JM-MOCEF-EXCHANGE-01', 'mobile-390-workspace.png', MAX_MOBILE],
  ['allgemeine-benutzerhilfe-desktop-1440.webp', 'JM-UX-NAV-HELP-01-INTEGRATION', 'dashboard-1440.png', MAX_DESKTOP],
  ['allgemeine-benutzerhilfe-mobile-390.webp', 'JM-UX-NAV-HELP-01-INTEGRATION', 'dashboard-390.png', MAX_MOBILE],
  ['allgemeine-benutzerhilfe-desktop-1440-en.webp', 'JM-UX-NAV-HELP-01-INTEGRATION', 'dashboard-1440.png', MAX_DESKTOP],
  ['allgemeine-benutzerhilfe-mobile-390-en.webp', 'JM-UX-NAV-HELP-01-INTEGRATION', 'dashboard-390.png', MAX_MOBILE],
  ['mobile-navigation-390.webp', 'JM-MOBILE-NAV-UX-01', 'auth-390-menu.png', MAX_MOBILE],
  ['mobile-navigation-430.webp', 'JM-MOBILE-NAV-UX-01', 'auth-430-menu.png', MAX_MOBILE],
];

async function main() {
  let total = 0;
  let ok = 0;
  const missing = [];
  const failed = [];
  for (const [out, dir, file, maxW] of jobs) {
    total++;
    const src = path.join(assetsDir, dir, file);
    const dest = path.join(outDir, out);
    if (!fs.existsSync(src)) {
      missing.push({ out, dir, file, src });
      continue;
    }
    try {
      await sharp(src)
        .resize({ width: maxW, height: MAX_HEIGHT, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: QUALITY, effort: 6 })
        .toFile(dest);
      ok++;
      console.log(`OK  ${out}  (<=${maxW}x${MAX_HEIGHT})  <- ${dir}/${file}`);
    } catch (e) {
      failed.push({ out, dir, file, err: e.message });
      console.log(`FAIL  ${out}  <- ${dir}/${file}  :: ${e.message}`);
    }
  }
  const sizes = fs.readdirSync(outDir).filter(f => f.endsWith('.webp'));
  let bytes = 0;
  for (const f of sizes) bytes += fs.statSync(path.join(outDir, f)).size;
  console.log(`\nGenerated ${ok}/${total} webp files. Missing sources: ${missing.length}, Failed: ${failed.length}`);
  console.log(`Total webp files in images/: ${sizes.length}`);
  console.log(`Total size: ${(bytes / 1024 / 1024).toFixed(2)} MB (${bytes} bytes)`);
  if (missing.length) {
    console.log('MISSING SOURCES:');
    for (const m of missing) console.log('  ', m.out, '<-', m.src);
  }
  if (failed.length) {
    console.log('FAILED:');
    for (const f of failed) console.log('  ', f.out, '<-', f.dir + '/' + f.file, '::', f.err);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
