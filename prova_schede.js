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
  ['NVIDIA GeForce GTX 1060 6GB', 'GTX 1060 6 GB'], ['NVIDIA GeForce GTX 1660 SUPER', 'GTX 1660 SUPER'], ['NVIDIA Tesla T4', 'Tesla T4'], ['NVIDIA GeForce GTX 1060 3GB', ''],
  // da pci.ids, come li scrive lspci
  ['Advanced Micro Devices, Inc. [AMD/ATI] Vega 20 [Radeon Pro VII/Radeon Instinct MI50] (rev 01)', 'Instinct MI50 16 GB,Instinct MI50 32 GB,Radeon Pro VII'],
  ['Advanced Micro Devices, Inc. [AMD/ATI] Vega 20 [Radeon VII]', 'Radeon VII'], ['Advanced Micro Devices, Inc. [AMD/ATI] Vega 10 [Instinct MI25/MI25x2/V340/V320]', 'Instinct MI25'],
  ['Advanced Micro Devices, Inc. [AMD/ATI] Arcturus GL-XL [Instinct MI100] (rev 01)', 'Instinct MI100'], ['Advanced Micro Devices, Inc. [AMD/ATI] Navi 21 [Radeon Pro V620]', 'Radeon Pro V620'],
  ['Advanced Micro Devices, Inc. [AMD/ATI] Navi 31 [Radeon Pro W7800 48GB]', ''], ['Advanced Micro Devices, Inc. [AMD/ATI] Navi 48 [Radeon AI PRO R9700]', 'Radeon AI PRO R9700'],
  ['NVIDIA Corporation GP102GL [Tesla P40] (rev a1)', 'Tesla P40'], ['NVIDIA Corporation GV100GL [Tesla V100 SXM2 32GB]', 'Tesla V100 32 GB'], ['NVIDIA Corporation GP100GL [Tesla P100 PCIe 12GB]', ''],
  ['NVIDIA Corporation TU102GL [Quadro RTX 6000/8000]', 'Quadro RTX 6000,Quadro RTX 8000'], ['NVIDIA Corporation GA102GL [RTX A6000]', 'RTX A6000'], ['NVIDIA Corporation GA104GLM [RTX A4000 Mobile]', ''],
  ['NVIDIA Corporation AD104GL [L4]', 'L4'], ['NVIDIA Corporation GA100 [A100 PCIe 40GB]', 'A100 40 GB'], ['NVIDIA Corporation AD102GL [RTX 6000 Ada Generation]', 'RTX 6000 Ada'],
  ['NVIDIA Corporation GB202GL [RTX PRO 6000 Blackwell Workstation Edition]', 'RTX PRO 6000'], ['AMD Radeon Instinct MI50', 'Instinct MI50 16 GB,Instinct MI50 32 GB'],
];
let male = 0;
for (const [t, atteso] of casi) { const v = trova(t).map(x => x.nome).join(','); if (v !== atteso) { male++; console.log('NO', t, '→', v || '(niente)', '| atteso', atteso); } }
console.log(casi.length - male, 'giuste su', casi.length);
