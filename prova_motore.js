// Controllo della stima. node prova_motore.js — «noi» = nostre misure e «server» = MI50 e V100 di altri: su questi è tarata; «altri» = PC mai visti, llama.cpp senza bozze.
const fs = require('fs'), M = require('./motore.js'), D = JSON.parse(fs.readFileSync(__dirname + '/dati.json'));
const S = Object.fromEntries(D.schede.map(x => [x.nome, x])), mod = id => D.modelli.find(m => m.id === id);
const pc = (scheda, ram, bandaRam, extra) => { const s = S[scheda]; return { tipo: s ? s.marca.toLowerCase() : 'cpu', nome: scheda, vram: s && s.vram, banda: s && s.banda, strato: s && s.strato, vecchia: s && s.vecchia, ram, bandaRam, riservaRam: 4, riservaVram: s && s.passiva ? 0.6 : 2.1, disco: 2000, ...extra }; };
const mac = (ram, banda) => ({ tipo: 'mac', ram, banda, riservaRam: 4, riservaVram: 0, disco: 2000 });
const noi = pc('RTX 4070 SUPER', 94, 25), otto = pc('RTX 4070 SUPER', 94, 25, { vram: 8.25 }), cpu = { ...pc('', 94, 25), tipo: 'cpu' };
const righe = [
  ['noi', 'qwen4', 0, noi, 32, 59.4], ['noi', 'mistral', 0, noi, 32, 30.6], ['noi', 'mini', 0, noi, 32, 157.7], ['noi', 'inkling', 0, noi, 32, 44.6],
  ['noi', 'e4b', 0, noi, 32, 108], ['noi', 'e2b', 0, noi, 16, 186.5], ['noi', 'qwen4', 0, otto, 32, 38], ['noi', 'mini', 0, otto, 16, 30.4, 'strati'], ['noi', 'inkling', 0, noi, 64, 40.2], ['noi', 'inkling', 0, noi, 32, 13.3, 'strati'], ['noi', 'qwen4', 0, noi, 64, 59.2], ['noi', 'qwen4', 0, noi, 32, 23.6, 'strati'], ['noi', 'mistral', 0, noi, 32, 15.5, 'strati'], ['noi', 'mistral', 0, otto, 16, 4.8], ['noi', 'inkling', 0, otto, 32, 23.1], ['noi', 'inkling', 2, otto, 32, 37.3, 'cache'], ['noi', 'inkling', 2, otto, 32, 13.6, 'strati'],
  ['noi', 'qwen4', 0, cpu, 16, 5.2], ['noi', 'mini', 0, cpu, 16, 11.6], ['noi', 'inkling', 0, cpu, 16, 5.0], ['noi', 'e2b', 0, cpu, 16, 14], ['noi', 'e4b', 0, cpu, 16, 7.1],
  ['altri', 'qwen4', 1, pc('RTX 3090', 64, 50), 32, 114], ['altri', 'qwen4', 0, pc('RTX 4090', 64, 70), 32, 127.6], ['altri', 'qwen4', 0, pc('RTX 5090', 64, 70), 32, 171],
  ['noi', 'muse', 1, noi, 16, 4.2],
  // l'ultimo campo dice come era diviso: «strati» = llama.cpp senza cache degli esperti
  ['altri', 'qwen4', 0, pc('RTX 4070', 128, 45), 32, 46.5, 'strati'], ['altri', 'qwen4', 0, pc('RTX 5060 Ti 16 GB', 128, 60), 32, 43, 'strati'], ['altri', 'qwen4', 0, pc('RX 7600', 60, 45), 32, 27.5, 'strati'],
  ['altri', 'muse', 0, pc('RTX 4090', 128, 70), 16, 53.4], ['altri', 'muse', 1, pc('RTX 4060 Ti 16 GB', 64, 45), 16, 25.4],
  ['altri', 'mistral', 0, pc('RTX 3090', 64, 50), 32, 37.2, 'strati'], ['altri', 'mistral', 0, pc('RTX 4070', 64, 65), 32, 19, 'cache'],
  ['altri', 'qwen4', 1, mac(24, 273), 16, 50.6], ['altri', 'qwen4', 0, mac(128, 614), 32, 72], ['altri', 'muse', 0, mac(128, 614), 16, 28.4], ['altri', 'muse', 0, mac(64, 307), 16, 18.2],
  ['server', 'qwen4', 0, pc('Instinct MI50 32 GB', 64, 40), 16, 67], ['server', 'muse', 0, pc('Instinct MI50 32 GB', 64, 40), 16, 24.5], ['server', 'inkling', 0, pc('Instinct MI50 32 GB', 64, 40), 16, 42], ['server', 'qwen4', 0, pc('Tesla V100 32 GB', 32, 40), 16, 75],
  ['altri', 'qwen4', 0, pc('Radeon Pro W7900', 64, 60), 16, 53.8], ['altri', 'mini', 0, pc('Radeon Pro W7900', 64, 60), 16, 125], ['altri', 'qwen4', 0, pc('Radeon AI PRO R9700', 64, 60), 16, 57], ['altri', 'mistral', 0, pc('RTX PRO 6000', 128, 60), 16, 109.5],
  ['altri', 'mistral', 0, mac(128, 400), 32, 28], ['altri', 'mistral', 0, mac(128, 546), 32, 41.1],
];
const err = { noi: [], server: [], altri: [] };
for (const [chi, id, i, p, ctx, vero, modo] of righe) {
  const s = modo ? M.modiPossibili(mod(id), mod(id).file[i], p, ctx, false).find(x => x.modo === modo) : M.stima(mod(id), mod(id).file[i], p, ctx, false), r = s ? s.tps / vero : NaN;
  err[chi].push(r);
  console.log(chi.padEnd(6), id.padEnd(9), (p.nome || p.tipo + ' ' + p.banda).padEnd(20), String(vero).padStart(6), s ? s.tps.toFixed(1).padStart(7) : '   —   ', s ? s.modo.padEnd(7) : 'non ci sta', isNaN(r) ? '' : (r > 1 ? '+' : '') + Math.round((r - 1) * 100) + '%');
}
for (const k in err) { const v = err[k].filter(x => !isNaN(x)).map(x => Math.abs(Math.log2(x))).sort((a, b) => a - b); console.log(k, 'n', v.length, 'errore mediano', Math.round((2 ** v[v.length >> 1] - 1) * 100) + '%', 'massimo', Math.round((2 ** v[v.length - 1] - 1) * 100) + '%'); }
