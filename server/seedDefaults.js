const fs = require('fs');
const path = require('path');
const Frame = require('./models/Frame');
const { uploadDir } = require('./middleware/upload');

const portraitSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" width="900" height="1200">
  <defs>
    <linearGradient id="doomGradP" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#10b981"/>
      <stop offset="50%" stop-color="#059669"/>
      <stop offset="100%" stop-color="#34d399"/>
    </linearGradient>
  </defs>
  <rect x="18" y="18" width="864" height="1164" rx="28" fill="none" stroke="url(#doomGradP)" stroke-width="14"/>
  <rect x="38" y="38" width="824" height="1124" rx="18" fill="none" stroke="#a7f3d0" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="16 10"/>
  <path d="M18 110 L18 18 L110 18 M790 18 L882 18 L882 110 M18 1090 L18 1182 L110 1182 M790 1182 L882 1182 L882 1090" fill="none" stroke="#6ee7b7" stroke-width="20" stroke-linecap="round"/>
  <rect x="220" y="1088" width="460" height="62" rx="31" fill="#06120e" fill-opacity="0.82" stroke="#10b981" stroke-width="3"/>
  <text x="450" y="1128" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="26" letter-spacing="4" fill="#ecfdf5">DOOMSDAY STUDIO</text>
</svg>`;

const landscapeSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 960" width="1280" height="960">
  <defs>
    <linearGradient id="doomGradL" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="50%" stop-color="#818cf8"/>
      <stop offset="100%" stop-color="#10b981"/>
    </linearGradient>
  </defs>
  <rect x="20" y="20" width="1240" height="920" rx="26" fill="none" stroke="url(#doomGradL)" stroke-width="16"/>
  <rect x="44" y="44" width="1192" height="872" rx="16" fill="none" stroke="#ffffff" stroke-opacity="0.3" stroke-width="2"/>
  <circle cx="76" cy="76" r="10" fill="#10b981"/>
  <text x="100" y="83" font-family="monospace" font-weight="700" font-size="22" fill="#e2e8f0" letter-spacing="2">REC ● CAM-01</text>
  <rect x="430" y="864" width="420" height="54" rx="27" fill="#090d16" fill-opacity="0.82" stroke="#38bdf8" stroke-width="3"/>
  <text x="640" y="899" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="24" letter-spacing="4" fill="#f8fafc">WIDE DOOMSDAY</text>
</svg>`;

const seedDefaultFrames = async () => {
  const count = await Frame.countDocuments();
  if (count > 0) return;

  fs.mkdirSync(uploadDir, { recursive: true });
  const portraitFile = 'starter-portrait-doomsday.svg';
  const landscapeFile = 'starter-landscape-doomsday.svg';

  fs.writeFileSync(path.join(uploadDir, portraitFile), portraitSvg, 'utf8');
  fs.writeFileSync(path.join(uploadDir, landscapeFile), landscapeSvg, 'utf8');

  await Frame.insertMany([
    {
      title: 'Doomsday Emerald Portrait',
      orientation: 'portrait',
      category: 'Starter',
      imageUrl: `/uploads/frames/${portraitFile}`,
      isActive: true,
    },
    {
      title: 'Doomsday Cinema Landscape',
      orientation: 'landscape',
      category: 'Starter',
      imageUrl: `/uploads/frames/${landscapeFile}`,
      isActive: true,
    },
  ]);

  console.log('Seeded 2 starter frames (Portrait & Landscape)');
};

module.exports = seedDefaultFrames;
