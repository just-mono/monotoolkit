const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const iconPath = path.join(rootDir, 'assets', 'icon_128.png');
const toolkitUiPath = path.join(rootDir, 'src', 'toolkit-ui.js');

const iconB64 = fs.readFileSync(iconPath).toString('base64');
const dataUri = `data:image/png;base64,${iconB64}`;

let content = fs.readFileSync(toolkitUiPath, 'utf8');

// 1. Inject MONO_BRAND_LOGO definition right before ICONS definition
const brandLogoDef = `  // MONO Official Brand Identity Logo (High-DPI Embedded Data URI)
  const MONO_BRAND_LOGO = '${dataUri}';\n\n`;

if (!content.includes('const MONO_BRAND_LOGO =')) {
  content = content.replace('  // Clean Minimalist Geometric SVG Icons (Zero Emoji Clutter)\n  const ICONS = {', `${brandLogoDef}  // Clean Minimalist Geometric SVG Icons (Zero Emoji Clutter)\n  const ICONS = {`);
} else {
  content = content.replace(/const MONO_BRAND_LOGO = '.*?';\n\n/, brandLogoDef);
}

// 2. Update ICONS.logo to use the brand logo
const oldLogoRegex = /logo:\s*`<svg[\s\S]*?<\/svg>`,/;
const newLogoDef = `logo: \`<img src="\${MONO_BRAND_LOGO}" alt="MONO" style="width:16px; height:16px; border-radius:4px; object-fit:contain; display:inline-block; vertical-align:middle; filter:drop-shadow(0 1px 3px rgba(0,0,0,0.4));" />\`,
    logo22: \`<img src="\${MONO_BRAND_LOGO}" alt="MONO" style="width:22px; height:22px; border-radius:6px; object-fit:contain; display:inline-block; vertical-align:middle; filter:drop-shadow(0 2px 6px rgba(0,0,0,0.5));" />\`,
    logoMini: \`<img src="\${MONO_BRAND_LOGO}" alt="MONO" style="width:26px; height:26px; border-radius:7px; object-fit:contain; display:block; filter:drop-shadow(0 2px 5px rgba(0,0,0,0.6));" />\`,`;

content = content.replace(oldLogoRegex, newLogoDef);

// 3. Update Mini Mode button in createQuestButton to use ICONS.logoMini
content = content.replace(
  `iconWrap.style.cssText = 'color:#5865F2; display:flex; align-items:center; justify-content:center;';\n        iconWrap.innerHTML = ICONS.logo;`,
  `iconWrap.style.cssText = 'display:flex; align-items:center; justify-content:center;';\n        iconWrap.innerHTML = ICONS.logoMini;`
);

// 4. Update Panel Header to use ICONS.logo22 and sleek styling
content = content.replace(
  `<span style="color:#5865F2; display:flex;">\${ICONS.logo}</span>\n        <span>MONO Toolkit</span>`,
  `<span style="display:flex; align-items:center;">\${ICONS.logo22}</span>\n        <span style="font-weight:700; letter-spacing:0.3px;">MONO Toolkit</span>`
);

fs.writeFileSync(toolkitUiPath, content, 'utf8');
console.log('Successfully injected MONO_BRAND_LOGO into toolkit-ui.js!');
