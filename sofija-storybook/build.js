// Builds a 16-page 20x20 cm storybook PDF.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const story = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = process.argv[3];
const fdir = path.join(__dirname, 'node_modules/@fontsource');
const font = (p) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(fdir, p)).toString('base64');

// Pages that get the AI illustrations later in Canva: keep transparent.
const PHOTO = new Set([1, 5, 8, 14, 15]);
// Text band position per page, as in the reference book.
const BAND = {2:'top',3:'bottom',4:'top',5:'bottom',6:'top',7:'bottom',8:'top',9:'bottom',10:'top',11:'bottom',12:'top',13:'bottom',14:'top',15:'bottom',16:'mid'};

// ---------- vector scene kit (viewBox 0 0 200 200) ----------
let uid = 0;
const id = (p) => p + (++uid);
function sky(top, bottom) {
  const g = id('sky');
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="200" height="200" fill="url(#${g})"/>`;
}
function stars(n, seed = 1, maxY = 110) {
  let s = '', r = seed;
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < n; i++) s += `<circle cx="${(rnd()*200).toFixed(1)}" cy="${(rnd()*maxY).toFixed(1)}" r="${(0.3+rnd()*0.8).toFixed(2)}" fill="#fff" opacity="${(0.5+rnd()*0.5).toFixed(2)}"/>`;
  return s;
}
function snow(n, seed = 7) {
  let s = '', r = seed;
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < n; i++) s += `<circle cx="${(rnd()*200).toFixed(1)}" cy="${(rnd()*200).toFixed(1)}" r="${(0.5+rnd()*1.3).toFixed(2)}" fill="#fff" opacity="${(0.55+rnd()*0.45).toFixed(2)}"/>`;
  return s;
}
const moon = (x, y, r = 10) => `<circle cx="${x}" cy="${y}" r="${r*1.9}" fill="#FFF6D6" opacity=".12"/><circle cx="${x}" cy="${y}" r="${r}" fill="#FFF3C4"/><circle cx="${x+r*0.35}" cy="${y-r*0.2}" r="${r*0.18}" fill="#EFE0A8"/>`;
function mountains(base, c1 = '#9FB6D6', c2 = '#C9D8EE') {
  return `<path d="M-10 ${base} L35 ${base-70} L60 ${base-40} L95 ${base-95} L135 ${base-35} L160 ${base-60} L210 ${base} Z" fill="${c1}"/>
  <path d="M35 ${base-70} L26 ${base-58} L33 ${base-60} L40 ${base-55} L46 ${base-62} Z M95 ${base-95} L82 ${base-76} L90 ${base-79} L97 ${base-72} L104 ${base-80} L110 ${base-74} Z M160 ${base-60} L152 ${base-49} L159 ${base-51} L166 ${base-46} Z" fill="#fff"/>
  <path d="M-10 ${base} L20 ${base-30} L50 ${base-12} L80 ${base-38} L120 ${base-8} L150 ${base-30} L210 ${base} Z" fill="${c2}"/>`;
}
const ground = (y, c = '#F4F8FF') => `<path d="M-5 ${y} C40 ${y-8} 80 ${y+6} 120 ${y-2} S180 ${y-6} 205 ${y} L205 205 L-5 205 Z" fill="${c}"/>`;
function pine(x, y, s = 1, c = '#2F6B57') {
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-1.6" y="-4" width="3.2" height="7" fill="#6B4A32"/>
  <path d="M0 -40 L-11 -20 L-6 -20 L-15 -4 L15 -4 L6 -20 L11 -20 Z" fill="${c}"/>
  <path d="M0 -40 L-5 -31 L-2 -32 L0 -29 L3 -32 L5 -31 Z M-11 -20 L-7 -18 L-3 -21 L1 -18 L5 -21 L8 -18 L11 -20 Z" fill="#fff"/></g>`;
}
function xmasTree(x, y, s = 1) {
  let lights = '';
  const pts = [[-6,-30],[5,-26],[-9,-18],[8,-14],[-3,-9],[12,-5],[-12,-3],[2,-20]];
  const cols = ['#FFD45E','#FF6B6B','#7FD1FF','#FFD45E','#FF9BD2','#FFD45E','#7FD1FF','#FF6B6B'];
  pts.forEach(([a,b],i)=>{ lights += `<circle cx="${a}" cy="${b}" r="1.6" fill="${cols[i]}"/><circle cx="${a}" cy="${b}" r="3.4" fill="${cols[i]}" opacity=".25"/>`; });
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-2" y="0" width="4" height="6" fill="#6B4A32"/>
  <path d="M0 -44 L-10 -26 L-6 -26 L-14 -12 L-9 -12 L-17 2 L17 2 L9 -12 L14 -12 L6 -26 L10 -26 Z" fill="#2E7D5B"/>${lights}
  <path d="M0 -50 L1.6 -46 L6 -46 L2.5 -43.5 L3.8 -39 L0 -41.8 L-3.8 -39 L-2.5 -43.5 L-6 -46 L-1.6 -46 Z" fill="#FFD45E"/></g>`;
}
function gift(x, y, w, h, box, ribbon) {
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="${box}"/><rect x="${x}" y="${y}" width="${w}" height="${h*0.22}" rx="1.2" fill="#000" opacity=".08"/>
  <rect x="${x+w/2-1.6}" y="${y}" width="3.2" height="${h}" fill="${ribbon}"/><rect x="${x}" y="${y+h*0.3}" width="${w}" height="3" fill="${ribbon}"/>
  <path d="M${x+w/2} ${y} C${x+w/2-8} ${y-8} ${x+w/2-11} ${y-1} ${x+w/2} ${y} C${x+w/2+8} ${y-8} ${x+w/2+11} ${y-1} ${x+w/2} ${y}" fill="none" stroke="${ribbon}" stroke-width="2.2"/></g>`;
}
function chalet(x, y, s = 1, wall = '#B9774A', lit = true) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-14" y="-16" width="28" height="16" fill="${wall}"/>
  <path d="M-19 -15 L0 -31 L19 -15 Z" fill="#7A4A2C"/><path d="M-20 -15 L0 -32 L20 -15 L17 -14 L0 -28 L-17 -14 Z" fill="#fff"/>
  <rect x="-9" y="-12" width="6" height="6" fill="${lit ? '#FFD77A' : '#5B6A8A'}"/><rect x="3" y="-12" width="6" height="6" fill="${lit ? '#FFD77A' : '#5B6A8A'}"/>
  <rect x="-2.5" y="-8" width="5" height="8" fill="#5A3A24"/><rect x="-16" y="-1" width="32" height="2.5" fill="#fff"/></g>`;
}
function train(x, y, s = 1, cars = 3) {
  let g = `<g transform="translate(${x} ${y}) scale(${s})">`;
  for (let i = 0; i < cars; i++) {
    const cx = i * 34;
    g += `<rect x="${cx}" y="-20" width="32" height="18" rx="4" fill="#D7263D"/>
    <rect x="${cx+2}" y="-18" width="28" height="7" rx="2" fill="#BFE3FF"/><rect x="${cx+2}" y="-18" width="28" height="2.5" rx="1" fill="#fff" opacity=".6"/>
    <rect x="${cx}" y="-7" width="32" height="2" fill="#F4D35E"/><circle cx="${cx+7}" cy="-1" r="2.6" fill="#2B2D42"/><circle cx="${cx+25}" cy="-1" r="2.6" fill="#2B2D42"/>`;
  }
  g += `<path d="M${cars*34-2} -20 L${cars*34+8} -16 L${cars*34+10} -2 L${cars*34-2} -2 Z" fill="#B81D31"/><circle cx="${cars*34+7}" cy="-6" r="1.6" fill="#FFF3C4"/></g>`;
  return g;
}
function snowman(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="-10" r="12" fill="#fff" stroke="#DCE6F5"/><circle cx="0" cy="-28" r="8.5" fill="#fff" stroke="#DCE6F5"/>
  <circle cx="-3" cy="-30" r="1" fill="#2B2D42"/><circle cx="3" cy="-30" r="1" fill="#2B2D42"/><path d="M0 -28 L8 -26.5 L0 -26 Z" fill="#F28C28"/>
  <path d="M-3 -24.5 Q0 -22.5 3 -24.5" stroke="#2B2D42" stroke-width=".8" fill="none"/>
  <path d="M-8 -21 Q0 -17 8 -21 L8 -18 Q0 -14 -8 -18 Z" fill="#D7263D"/><rect x="4" y="-19" width="3.5" height="11" rx="1" fill="#D7263D"/>
  <path d="M-11 -14 L-22 -22 M11 -14 L22 -22" stroke="#6B4A32" stroke-width="1.6"/>
  <circle cx="-23" cy="-23" r="3" fill="#3A6EA5"/><circle cx="23" cy="-23" r="3" fill="#3A6EA5"/>
  <circle cx="0" cy="-12" r="1.1" fill="#2B2D42"/><circle cx="0" cy="-7" r="1.1" fill="#2B2D42"/></g>`;
}
function windowFrame(x, y, w, h, inner) {
  const c = id('clip');
  return `<defs><clipPath id="${c}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/></clipPath></defs>
  <g clip-path="url(#${c})">${inner}</g>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="none" stroke="#F6E7D2" stroke-width="5"/>
  <path d="M${x+w/2} ${y} V${y+h} M${x} ${y+h/2} H${x+w}" stroke="#F6E7D2" stroke-width="3"/>
  <rect x="${x-6}" y="${y+h}" width="${w+12}" height="5" rx="2" fill="#E8D3B5"/>`;
}
function books(x, y) {
  const c = ['#E76F51','#2A9D8F','#E9C46A','#5E60CE','#F4A261','#D7263D'];
  let s = '';
  c.forEach((col, i) => { s += `<rect x="${x + i*6}" y="${y - 14 - (i%3)*2}" width="5" height="${14 + (i%3)*2}" rx=".8" fill="${col}"/>`; });
  return s;
}
function lamp(x, y) {
  return `<rect x="${x-1}" y="${y}" width="2" height="38" fill="#2B2D42"/><circle cx="${x}" cy="${y}" r="10" fill="#FFE9A8" opacity=".22"/><rect x="${x-4}" y="${y-5}" width="8" height="7" rx="1.5" fill="#FFE9A8"/>`;
}
function ball(x, y, r = 7) {
  return `<g><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#2B2D42" stroke-width=".8"/>
  <path d="M${x} ${y-2.6} L${x+2.5} ${y-0.8} L${x+1.6} ${y+2.1} L${x-1.6} ${y+2.1} L${x-2.5} ${y-0.8} Z" fill="#2B2D42"/>
  <path d="M${x} ${y-2.6} V${y-r} M${x+2.5} ${y-0.8} L${x+r*0.95} ${y-r*0.3} M${x+1.6} ${y+2.1} L${x+r*0.6} ${y+r*0.8} M${x-1.6} ${y+2.1} L${x-r*0.6} ${y+r*0.8} M${x-2.5} ${y-0.8} L${x-r*0.95} ${y-r*0.3}" stroke="#2B2D42" stroke-width=".7"/></g>`;
}
function toyCar(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 0 L-14 -6 L-7 -7 L-3 -13 L7 -13 L11 -7 L15 -6 L15 0 Z" fill="#2F6FE4"/>
  <path d="M-2 -12 L1 -12 L1 -8 L-5 -8 Z M3 -12 L6.5 -12 L9 -8 L3 -8 Z" fill="#BFE3FF"/><rect x="-14" y="-4" width="29" height="1.5" fill="#fff"/>
  <circle cx="-8" cy="0" r="3.4" fill="#2B2D42"/><circle cx="-8" cy="0" r="1.4" fill="#C9CED6"/><circle cx="9" cy="0" r="3.4" fill="#2B2D42"/><circle cx="9" cy="0" r="1.4" fill="#C9CED6"/></g>`;
}
function snowGlobe(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="-16" r="15" fill="#D9EEFF" opacity=".85" stroke="#fff" stroke-width="1.5"/>
  <path d="M-12 -8 Q0 -12 12 -8 L12 -4 L-12 -4 Z" fill="#fff"/>
  <circle cx="-6" cy="-12" r="2" fill="#7A4A2C"/><circle cx="-2" cy="-13" r="2.4" fill="#C08552"/><circle cx="2" cy="-12" r="1.6" fill="#8B5E3C"/><circle cx="6" cy="-13" r="2.4" fill="#C9CED6"/>
  <circle cx="-5" cy="-22" r=".8" fill="#fff"/><circle cx="4" cy="-25" r=".8" fill="#fff"/><circle cx="7" cy="-19" r=".7" fill="#fff"/>
  <path d="M-12 -3 L12 -3 L15 6 L-15 6 Z" fill="#8B5E3C"/><rect x="-15" y="5" width="30" height="2.5" rx="1" fill="#6B4A32"/>
  <ellipse cx="-6" cy="-24" rx="3" ry="5" fill="#fff" opacity=".5" transform="rotate(-30 -6 -24)"/></g>`;
}
function cocoa(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 -12 L7 -12 L6 0 L-6 0 Z" fill="#D7263D"/><path d="M7 -9 C12 -9 12 -3 6 -3" stroke="#D7263D" stroke-width="2" fill="none"/>
  <ellipse cx="0" cy="-12" rx="7" ry="1.8" fill="#6B3E26"/><path d="M-2 -15 C-4 -19 0 -20 -2 -24 M2 -15 C0 -19 4 -20 2 -24" stroke="#fff" stroke-width=".9" fill="none" opacity=".8"/></g>`;
}
function ticket(x, y, rot = -8) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-13" y="-7" width="26" height="14" rx="2" fill="#FFF6D6" stroke="#E9C46A"/>
  <path d="M-5 -7 V7" stroke="#E9C46A" stroke-dasharray="1.5 1.5"/><rect x="-1" y="-3" width="11" height="1.6" fill="#D7263D"/><rect x="-1" y="0.5" width="7" height="1.4" fill="#9AA5B1"/>
  <path d="M-11 -1 L-7 -1 M-9 -3 V1" stroke="#D7263D" stroke-width="1.4"/></g>`;
}
function door(x, y) {
  return `<rect x="${x-26}" y="${y-92}" width="52" height="92" rx="3" fill="#F6E7D2"/><rect x="${x-20}" y="${y-86}" width="40" height="86" rx="2" fill="#7A4A2C"/>
  <rect x="${x-15}" y="${y-80}" width="30" height="30" rx="2" fill="#8B5A36"/><rect x="${x-15}" y="${y-44}" width="30" height="38" rx="2" fill="#8B5A36"/>
  <circle cx="${x+13}" cy="${y-42}" r="2" fill="#F4D35E"/>
  <circle cx="${x}" cy="${y-66}" r="11" fill="none" stroke="#2E7D5B" stroke-width="5"/><circle cx="${x-6}" cy="${y-73}" r="1.4" fill="#D7263D"/><circle cx="${x+7}" cy="${y-60}" r="1.4" fill="#D7263D"/>
  <path d="M${x-4} ${y-56} L${x} ${y-52} L${x+4} ${y-56}" fill="#D7263D"/>`;
}
function heart(x, y, s = 1, c = '#D7263D') {
  return `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6 C-12 -2 -10 -12 -4 -12 C-1 -12 0 -9 0 -8 C0 -9 1 -12 4 -12 C10 -12 12 -2 0 6 Z" fill="${c}"/>`;
}
function bridgeArches(y) {
  let s = `<rect x="-5" y="${y}" width="210" height="6" fill="#B8A48C"/>`;
  for (let i = 0; i < 6; i++) {
    const x = 5 + i * 33;
    s += `<path d="M${x} ${y+6} L${x} ${y+70} L${x+8} ${y+70} L${x+8} ${y+30} A12 14 0 0 1 ${x+30} ${y+30} L${x+30} ${y+70} L${x+33} ${y+70} L${x+33} ${y+6} Z" fill="#A8927A"/>`;
  }
  return s + `<rect x="-5" y="${y-2}" width="210" height="3" fill="#fff"/>`;
}
const wallpaper = (c1, c2) => `<rect width="200" height="200" fill="${c1}"/>` + Array.from({length: 11}, (_, i) => `<rect x="${i*20}" y="0" width="9" height="200" fill="${c2}" opacity=".35"/>`).join('');
const floor = (y) => `<rect x="0" y="${y}" width="200" height="${200-y}" fill="#C69C72"/><rect x="0" y="${y}" width="200" height="3" fill="#A97C52"/>` + Array.from({length: 6}, (_, i) => `<path d="M${i*40} ${y+3} V200" stroke="#B08560" stroke-width=".8"/>`).join('');
const rug = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="55" ry="12" fill="#D7263D" opacity=".85"/><ellipse cx="${x}" cy="${y}" rx="47" ry="9" fill="none" stroke="#F4D35E" stroke-width="1.2" stroke-dasharray="3 2"/>`;

// ---------- one scene per page (bands: top text sits over 0-70, bottom over 130-200) ----------
const SCENES = {
  2: () => wallpaper('#F3E3CF', '#EAD2B6') + windowFrame(110, 78, 62, 58, sky('#1E2A5A', '#3E5C9A') + stars(25, 3, 80) + moon(155, 92, 6) + mountains(140, '#4E6A9C', '#7F9BC8') + snow(40, 11)) +
       floor(150) + rug(85, 175) + xmasTree(35, 160, 1.35) + books(60, 172) + books(100, 176) + `<rect x="128" y="158" width="40" height="5" rx="1" fill="#8B5A36"/>` + books(130, 158) + gift(20, 168, 16, 12, '#5E60CE', '#F4D35E') + lamp(185, 112),
  3: () => sky('#9EC5F0', '#E6F1FF') + windowFrame(25, 22, 150, 110, sky('#BFD8F4', '#EAF3FF') + mountains(120, '#9FB6D6', '#C9D8EE') + chalet(50, 128, 1.1) + chalet(150, 126, 0.9, '#C98B5A') + pine(95, 128, 0.8) + pine(180, 130, 0.7) + ground(120) + snow(70, 21)) +
       `<rect x="0" y="137" width="200" height="63" fill="#F3E3CF"/>` + `<rect x="55" y="118" width="90" height="12" rx="2" fill="#EAD2B6"/><rect x="70" y="98" width="60" height="26" rx="3" fill="#2B2D42"/><rect x="73" y="101" width="54" height="20" rx="2" fill="#7FB3E6"/>` +
       heart(88, 112, 0.5, '#FF9BD2') + heart(112, 110, 0.5, '#FF9BD2') + `<circle cx="90" cy="108" r="4" fill="#E8B89A"/><circle cx="110" cy="108" r="4" fill="#F0C8A8"/><path d="M86 106 Q90 101 94 106" fill="#7A4A2C"/><path d="M106 105 Q110 101 114 105" fill="#E6E6E6"/>`,
  4: () => sky('#1B2350', '#3B4F8C') + stars(40, 5, 90) + snow(70, 4) + mountains(125, '#33457A', '#4F64A0') +
       `<rect x="0" y="140" width="200" height="12" fill="#8D99AE"/><rect x="0" y="152" width="200" height="48" fill="#E8EEF7"/>` + train(-8, 140, 1.25, 4) +
       lamp(40, 104) + lamp(165, 104) + `<rect x="78" y="96" width="44" height="12" rx="2" fill="#2B2D42"/><rect x="81" y="99" width="38" height="6" rx="1" fill="#F4D35E" opacity=".9"/>` +
       `<rect x="120" y="164" width="16" height="22" rx="2" fill="#D7263D"/><rect x="125" y="160" width="6" height="5" rx="1" fill="none" stroke="#2B2D42" stroke-width="1.2"/>` +
       `<rect x="60" y="168" width="14" height="18" rx="2" fill="#3A6EA5"/><rect x="64" y="164" width="6" height="5" rx="1" fill="none" stroke="#2B2D42" stroke-width="1.2"/>` + heart(98, 176, 1.1),
  6: () => sky('#111A40', '#2B3C78') + stars(70, 8, 150) + moon(160, 120, 13) + mountains(200, '#22305E', '#33457A') +
       chalet(70, 192, 2.2, '#9C6B45') + `<path d="M20 110 C40 100 60 120 80 108" stroke="#FFD45E" stroke-width=".8" fill="none" stroke-dasharray="2 2"/>` + train(110, 175, 0.55, 3) + snow(40, 9),
  7: () => sky('#FFD9B8', '#CFE3FF') + `<circle cx="160" cy="110" r="14" fill="#FFE3A3"/>` + mountains(160, '#A8BDE0', '#D3E1F5') +
       `<rect x="0" y="150" width="200" height="50" fill="#EEF3FA"/><rect x="0" y="148" width="200" height="4" fill="#8D99AE"/>` + train(18, 150, 1.6, 3) +
       ticket(40, 180, -10) + ticket(70, 184, 6) + ticket(100, 179, -4) + pine(185, 150, 0.9) + snow(30, 13),
  9: () => sky('#BFD8F4', '#EAF3FF') + mountains(140, '#9FB6D6', '#C9D8EE') + ground(135) + chalet(40, 145, 1.2) + chalet(160, 143, 1.0, '#C98B5A') + pine(95, 142, 0.9) + pine(115, 146, 0.75) +
       `<rect x="65" y="22" width="70" height="55" rx="3" fill="#A9733F"/><rect x="60" y="8" width="80" height="12" rx="3" fill="#8B5A36" transform="rotate(-12 60 20)"/><rect x="97" y="8" width="6" height="14" fill="#D7263D" transform="rotate(-12 60 20)"/>` + ball(100, 52, 15)  + snow(45, 31),
  10: () => sky('#CFE3FF', '#F2F7FF') + mountains(120, '#A8BDE0', '#D3E1F5') + ground(115) +
       `<path d="M20 120 Q100 70 180 120" stroke="#9C8B78" stroke-width="12" fill="none"/><path d="M20 120 Q100 74 180 120" stroke="#fff" stroke-width="2" fill="none"/>` +
       `<path d="M0 130 C50 125 150 135 200 128 L200 140 L0 140 Z" fill="#9CC9F0"/>` + pine(15, 124, 0.8) + pine(188, 124, 0.8) +
       gift(70, 150, 60, 40, '#5E60CE', '#F4D35E') + toyCar(100, 145, 1.5) + snow(40, 41),
  11: () => sky('#9EC5F0', '#EAF3FF') + mountains(120, '#9FB6D6', '#C9D8EE') + bridgeArches(70) + train(15, 70, 1.1, 4) +
       pine(10, 170, 1) + pine(190, 172, 1.1) + `<rect x="0" y="150" width="200" height="50" fill="#EEF3FA" opacity=".9"/>` + cocoa(70, 125, 1.6) + cocoa(130, 125, 1.6) + snow(30, 51),
  12: () => sky('#8DB8EA', '#E6F1FF') + `<path d="M-5 200 L-5 150 L60 105 L100 120 L140 100 L205 150 L205 200 Z" fill="#fff"/>` +
       `<path d="M-5 120 L30 95 L50 110 L-5 135 Z" fill="#C9D8EE"/><path d="M205 120 L170 92 L150 108 L205 135 Z" fill="#C9D8EE"/>` +
       snowman(70, 190, 2.2) + snowGlobe(150, 188, 2.2) + snow(40, 61),
  13: () => wallpaper('#24305E', '#2E3B70') + windowFrame(20, 30, 60, 60, sky('#111A40', '#2B3C78') + stars(20, 2, 60) + moon(60, 45, 6) + snow(25, 3)) +
       `<rect x="0" y="120" width="200" height="80" fill="#3A2A22"/><rect x="0" y="120" width="200" height="3" fill="#2A1E18"/>` +
       `<ellipse cx="135" cy="125" rx="60" ry="45" fill="#FFD45E" opacity=".12"/>` + xmasTree(135, 118, 2.1) +
       gift(95, 106, 18, 14, '#D7263D', '#F4D35E') + gift(155, 104, 16, 16, '#2A9D8F', '#fff') + gift(116, 110, 22, 10, '#E9C46A', '#D7263D') +
       `<path d="M40 115 L40 100 L60 100 L60 115" fill="#5B3A2A"/><rect x="36" y="96" width="28" height="5" rx="2" fill="#6B4A32"/>`,
  16: () => sky('#111A40', '#2B3C78') + stars(90, 17, 200) + snow(50, 71) + moon(165, 35, 10),
};

// ---------- page markup ----------
const snowEdge = (flip) => `<svg class="edge ${flip ? 'flip' : ''}" viewBox="0 0 200 14" preserveAspectRatio="none"><path d="M0 0 H200 V6 C190 12 182 4 172 9 C160 14 150 5 138 10 C126 14 116 4 104 9 C92 13 82 5 70 10 C58 14 48 5 36 9 C24 13 12 5 0 9 Z" fill="rgba(255,255,255,.93)"/></svg>`;

function page(p) {
  const scene = SCENES[p.n] ? `<svg class="scene" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice">${SCENES[p.n]()}</svg>` : '';
  if (p.cover) {
    return `<section class="page cover">
      <div class="title-wrap"><h1>${p.title}</h1><h2>${p.subtitle}</h2></div>
    </section>`;
  }
  if (p.end) {
    return `<section class="page end">${scene}
      <div class="end-card"><div class="hearts">♥</div><p>${p.text}</p><div class="sign">${p.sign}</div></div>
    </section>`;
  }
  const pos = BAND[p.n];
  return `<section class="page ${PHOTO.has(p.n) ? 'photo' : ''}">${scene}
    <div class="band ${pos}">${pos === 'bottom' ? snowEdge(true) : ''}<p>${p.text}</p>${pos === 'top' ? snowEdge(false) : ''}</div>
    <div class="num ${pos === 'bottom' ? 'up' : ''}">${p.n}</div>
  </section>`;
}

const html = `<!DOCTYPE html><html lang="mk"><head><meta charset="utf-8"><title>Светот на Софија со баба и дедо</title><style>
@font-face{font-family:Marck;src:url(${font('marck-script/files/marck-script-cyrillic-400-normal.woff2')}) format('woff2')}
@font-face{font-family:Nunito;font-weight:400;src:url(${font('nunito/files/nunito-cyrillic-400-normal.woff2')}) format('woff2')}
@font-face{font-family:Nunito;font-weight:700;src:url(${font('nunito/files/nunito-cyrillic-700-normal.woff2')}) format('woff2')}
@page{size:200mm 200mm;margin:0}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
.page{width:200mm;height:200mm;position:relative;overflow:hidden;page-break-after:always;break-after:page}
.scene{position:absolute;inset:0;width:100%;height:100%}
.band{position:absolute;left:0;right:0;font-family:Nunito,sans-serif;color:#1E2A4A}
.band p{margin:0;background:rgba(255,255,255,.93);padding:9mm 15mm 5mm;font-size:13pt;line-height:1.45;text-align:center}
.band.top{top:0}
.band.bottom{bottom:0}
.band.bottom p{padding:4mm 15mm 10mm}
.edge{display:block;width:100%;height:6mm}
.edge.flip{transform:scaleY(-1)}
.num{position:absolute;bottom:5mm;right:7mm;font:700 10pt Nunito,sans-serif;color:#fff;background:rgba(30,42,74,.55);border-radius:50%;width:8mm;height:8mm;display:flex;align-items:center;justify-content:center}
.num.up{bottom:auto;top:5mm}
.cover .title-wrap{position:absolute;top:9mm;left:0;right:0;text-align:center}
.cover h1{margin:0;font:400 46pt/1.05 Marck,cursive;color:#F7D774;text-shadow:0 1mm 2mm rgba(20,25,60,.55),0 0 6mm rgba(255,230,150,.35)}
.cover h2{margin:2mm 0 0;font:400 28pt/1.1 Marck,cursive;color:#fff;text-shadow:0 .8mm 2mm rgba(20,25,60,.6)}
.end-card{position:absolute;left:22mm;right:22mm;top:42mm;bottom:42mm;background:rgba(255,255,255,.94);border-radius:8mm;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:10mm 12mm;text-align:center;font-family:Nunito,sans-serif;color:#1E2A4A}
.end-card p{margin:0;font-size:14pt;line-height:1.5;font-weight:700}
.hearts{color:#D7263D;font-size:22pt;margin-bottom:4mm}
.sign{font:400 30pt Marck,cursive;color:#C8962E;margin-top:6mm}
</style></head><body>${story.map(page).join('\n')}</body></html>`;

(async () => {
  fs.writeFileSync(out.replace(/\.pdf$/, '.html'), html);
  const browser = await chromium.launch();
  const pg = await browser.newPage();
  await pg.setContent(html, { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  await pg.pdf({ path: out, width: '200mm', height: '200mm', printBackground: true, preferCSSPageSize: true });
  // previews
  await pg.setViewportSize({ width: 756, height: 756 });
  const n = await pg.$$eval('.page', (e) => e.length);
  const els = await pg.$$('.page');
  for (let i = 0; i < n; i++) await els[i].screenshot({ path: out.replace(/\.pdf$/, `-p${String(i+1).padStart(2,'0')}.png`) });
  await browser.close();
  console.log('pages', n);
})();
