const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');

function patchFile(filePath, target, replacement, description) {
    if (!fs.existsSync(filePath)) {
        console.log(`[patch-next-font] Skipped: ${path.relative(rootDir, filePath)} does not exist.`);
        return;
    }
    const content = fs.readFileSync(filePath, 'utf8');
    if (content.includes(replacement.trim())) {
        console.log(`[patch-next-font] Already patched: ${description}`);
        return;
    }
    if (!content.includes(target.trim())) {
        console.log(`[patch-next-font] Target pattern not found in: ${description}`);
        return;
    }
    const updated = content.replace(target.trim(), replacement.trim());
    fs.writeFileSync(filePath, updated, 'utf8');
    console.log(`[patch-next-font] Successfully patched: ${description}`);
}

// 1. Patch loader.js to safely extract extension without throwing null[1]
const loaderPath = path.join(rootDir, 'node_modules/next/dist/compiled/@next/font/dist/google/loader.js');
patchFile(
    loaderPath,
    `const ext = /\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1];`,
    `const cleanUrl = (googleFontFileUrl || '').replace(/['"]/g, '').trim().split('?')[0].split('#')[0];
            const extMatch = /\\.(woff|woff2|eot|ttf|otf)$/i.exec(cleanUrl);
            const ext = extMatch ? extMatch[1] : 'woff2';`,
    'next/font google loader.js extension fallback'
);

// 2. Patch find-font-files-in-css.js to strip quotes and format specifiers
const findFilesPath = path.join(rootDir, 'node_modules/next/dist/compiled/@next/font/dist/google/find-font-files-in-css.js');
patchFile(
    findFilesPath,
    `const googleFontFileUrl = (_b = /src: url\\((.+?)\\)/.exec(line)) === null || _b === void 0 ? void 0 : _b[1];`,
    `let googleFontFileUrl = (_b = /src:.*url\\((.+?)\\)/.exec(line)) === null || _b === void 0 ? void 0 : _b[1];
            if (googleFontFileUrl) {
                googleFontFileUrl = googleFontFileUrl.replace(/^['"]|['"]$/g, '').trim();
            }`,
    'next/font google find-font-files-in-css.js quote cleanup'
);
