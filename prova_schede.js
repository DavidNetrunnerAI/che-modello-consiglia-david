// Il riconoscimento della scheda sui nomi che danno davvero browser, lspci e Windows.
const fs = require('fs'), D = JSON.parse(fs.readFileSync(__dirname + '/dati.json')), s = fs.readFileSync(__dirname + '/pagina.js', 'utf8');
const pezzo = s.slice(s.indexOf('const semplice'), s.indexOf('function riempiSchede'));
const trova = new Function('D', pezzo + ';return trovaSchede')(D);
const casi = [
  ['ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 SUPER (0x00002783) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'RTX 4070 SUPER'],
  ['ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 4070 SUPER/PCIe/SSE2, OpenGL 4.5.0)', 'RTX 4070 SUPER'],
  ['NVIDIA Corporation AD104 [GeForce RTX 4070 SUPER] (rev a1)', 'RTX 4070 SUPER'],
  ['ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 (0x2786) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'RTX 4070'],
  ['ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x2820) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'RTX 4070 portatile'],
  ['ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Ti SUPER Direct3D11 vs_5_0 ps_5_0, D3D11)', 'RTX 4070 Ti SUPER'],
  ['NVIDIA GeForce RTX 5060 Ti', 'RTX 5060 Ti 8 GB,RTX 5060 Ti 16 GB'],
  ['NVIDIA GeForce RTX 3060', 'RTX 3060 8 GB,RTX 3060 12 GB'],
  ['NVIDIA GeForce RTX 3060 Ti', 'RTX 3060 Ti'],
  ['NVIDIA Corporation AD107M [GeForce RTX 4060 Max-Q / Mobile] (rev a1)', 'RTX 4060 portatile'],
  ['NVIDIA GeForce RTX 3080', 'RTX 3080,RTX 3080 12 GB'],
  ['ANGLE (AMD, AMD Radeon RX 7900 XTX (0x744C) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'RX 7900 XTX'],
  ['AMD Radeon RX 9070 XT', 'RX 9070 XT'], ['AMD Radeon RX 6600', 'RX 6600'],
  ['ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics (0xE20B) Direct3D11, D3D11)', 'Arc B580'],
  ['ANGLE (Intel, Intel(R) UHD Graphics 770 (0x4680) Direct3D11, D3D11)', ''],
  ['Apple M4 Pro', 'M4 Pro'], ['ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', 'M2'], ['Apple GPU', ''],
  ['NVIDIA GeForce GTX 1060 6GB', 'GTX 1060 6 GB'], ['NVIDIA GeForce GTX 1660 SUPER', 'GTX 1660 SUPER'], ['NVIDIA Tesla T4', ''],
];
let male = 0;
for (const [t, atteso] of casi) { const v = trova(t).map(x => x.nome).join(','); if (v !== atteso) { male++; console.log('NO', t, '→', v || '(niente)', '| atteso', atteso); } }
console.log(casi.length - male, 'giuste su', casi.length);
