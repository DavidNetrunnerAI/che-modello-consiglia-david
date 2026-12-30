// Tabella dei consigli per PC tipici: si legge a occhio prima di pubblicare. node scenari.js
const fs = require('fs'), M = require('./motore.js'), D = JSON.parse(fs.readFileSync(__dirname + '/dati.json')), S = Object.fromEntries(D.schede.map(x => [x.nome, x]));
const pc = (g, ram, b = 45) => { const s = S[g], mac = D.mac.find(x => 'Mac ' + x.nome === g); return { tipo: mac ? 'mac' : s ? s.marca.toLowerCase() : 'cpu', nome: g, vram: s && s.vram, banda: mac ? mac.banda : s && s.banda, ram, bandaRam: b, riservaRam: ram <= 8 ? 4 : 6.5, riservaVram: 1.5, disco: 2000, vecchia: s && /GTX|RTX 20/.test(s.fam) }; };
const PC = [pc('', 8, 38), pc('', 16, 38), pc('', 32, 62), pc('GTX 1660', 16, 38), pc('RTX 3060 Ti', 16, 38), pc('RTX 4060', 32), pc('RTX 3060 12 GB', 16, 38), pc('RTX 3060 12 GB', 32, 38), pc('RTX 4070', 32, 62), pc('RTX 4070 SUPER', 64, 62), pc('RTX 4060 Ti 16 GB', 32, 62), pc('RTX 5070 Ti', 32, 62), pc('RTX 5070 Ti', 64, 62), pc('RX 9070 XT', 32, 62), pc('RTX 3090', 32), pc('RTX 4090', 64, 62), pc('RTX 4090', 128, 62), pc('RTX 5090', 64, 62), pc('RTX 5090', 192, 62), pc('Mac M2', 16), pc('Mac M4', 24), pc('Mac M4 Pro', 48), pc('Mac M4 Max', 128)];
const R = { 'chat ita': { uso: ['chat'], chat: ['testi'], attesa: 'giusto', lingua: 'italiano' }, 'agente progetti': { uso: ['agente'], lavori: ['progetti'], lingua: 'inglese' }, 'agente lunghi': { uso: ['agente'], lavori: ['lunghi'], lingua: 'inglese' }, 'chat uncens. subito': { uso: ['chat'], chat: ['testi'], attesa: 'poco', lingua: 'italiano', uncensored: 'si' } };
for (const [n, r] of Object.entries(R)) {
  console.log('\n## ' + n);
  for (const p of PC) {
    const c = M.consiglia(D, r, p), f = x => `${x.m.id} ${x.q.sigla.replace('UD-', '')} ${Math.round(x.tps)}${x.modo[0]}`;
    console.log((p.nome || 'senza scheda').padEnd(20), String(p.ram).padStart(3), c.ruoli ? ['intelligente', 'bilanciato', 'veloce'].map(k => f(c.ruoli[k]).padEnd(24)).join('') + '→ ' + c.suggerito.m.id + (c.lento ? ' LENTO' : '') + (c.inadatto ? ' INADATTO' : '') : 'niente');
  }
}
