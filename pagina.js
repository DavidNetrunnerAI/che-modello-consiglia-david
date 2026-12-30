/* Interfaccia. D e il motore sono già definiti sopra. */
const $ = s => document.querySelector(s);
const el = (tag, prop, ...figli) => { const n = Object.assign(document.createElement(tag), prop || {}); n.append(...figli.filter(x => x != null)); return n; };
const num = (x, d = 0) => x.toLocaleString('it-IT', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const NOMI = { intelligente: 'Il più intelligente', bilanciato: 'Il bilanciato', veloce: 'Il più veloce' };
let mtSec = 0, scelto = null;

/* ---- scheda video ---- */
const semplice = s => s.toLowerCase().replace(/\((tm|r)\)/g, '').replace(/laptop gpu|mobile|\bmax-q\b/g, 'portatile').replace(/[^a-z0-9]+/g, ' ').replace(/(\d)gb\b/g, '$1 gb').replace('rtx 6000 8000', 'rtx 6000 quadro rtx 8000').trim();
function trovaSchede(testo) {
  const t = ' ' + semplice(testo) + ' ';
  const mac = t.match(/ (m[1-5]) (pro |max |ultra )?/);
  if (/apple/.test(t) && mac) return D.mac.filter(x => semplice(x.nome) === (mac[1] + ' ' + (mac[2] || '')).trim());
  const portatile = t.includes(' portatile ');
  const prova = D.schede.map(x => ({ x, b: semplice(x.nome).replace(/ \d+ gb$/, '') }))
    .filter(({ x, b }) => t.includes(' ' + b.replace(' portatile', '') + ' ') && x.nome.includes('portatile') === portatile);
  // «RTX 3060 Ti» contiene «RTX 3060»: vale il nome più lungo. Linux invece scrive «Radeon Pro VII/Radeon Instinct MI50»: restano tutte e due.
  const migliori = prova.filter(p => !prova.some(q => q.b !== p.b && (' ' + q.b + ' ').includes(' ' + p.b + ' '))).map(p => p.x);
  const gb = t.match(/ (\d+) gb /);
  return gb ? migliori.filter(x => x.vram === +gb[1]) : migliori;   // una versione che non ho in lista: meglio far scegliere
}
function riempiSchede() {
  const g = $('#gpu');
  g.append(el('option', { value: '', textContent: 'Scegli la tua' }), el('option', { value: 'cpu', textContent: 'Nessuna, o quella integrata' }));
  const gruppi = new Map();
  for (const x of D.schede) { const k = x.gruppo || x.fam === 'Arc' && 'Intel Arc' || (x.marca === 'AMD' ? 'Radeon ' : 'GeForce ') + x.fam; if (!gruppi.has(k)) gruppi.set(k, []); gruppi.get(k).push(x); }
  for (const [k, L] of [...gruppi].sort((a, b) => ordine(a[0]) - ordine(b[0]))) {
    const o = el('optgroup', { label: k });
    for (const x of L) o.append(el('option', { value: x.nome, textContent: / \d+ GB$/.test(x.nome) ? x.nome : `${x.nome} · ${x.vram} GB` }));
    g.append(o);
  }
  const m = el('optgroup', { label: 'Mac' });
  for (const x of D.mac) m.append(el('option', { value: 'mac:' + x.nome, textContent: 'Mac ' + x.nome }));
  g.append(m);
  for (const r of [8, 12, 16, 18, 24, 32, 36, 48, 64, 96, 128, 192, 256]) $('#ram').append(el('option', { value: r, textContent: r + ' GB' }));
}
const ordine = k => ['GeForce RTX 50', 'GeForce RTX 40', 'GeForce RTX 30', 'GeForce RTX 20', 'GeForce GTX 16', 'GeForce GTX 10', 'Radeon RX 9000', 'Radeon RX 7000', 'Radeon RX 6000', 'Intel Arc', 'Radeon Instinct e Pro', 'NVIDIA da server', 'NVIDIA da workstation'].indexOf(k);
function usaSchede(L, da) {
  const a = $('#gpu-aiuto');
  if (!L.length) { a.textContent = da; return false; }
  $('#gpu').value = (L[0].marca === 'mac' ? 'mac:' : '') + L[0].nome;
  a.textContent = L.length > 1 ? `Dal nome può essere una di queste: ${L.map(x => (/ GB$/.test(x.nome) ? x.nome : `${x.nome} ${x.vram} GB`)).join(', ')}. Controlla quale hai.` : `Riconosciuta: ${L[0].nome}. Se è sbagliata, cambiala.`;
  return true;
}
function leggiBrowser() {
  let n = '';
  try {
    const gl = document.createElement('canvas').getContext('webgl'), x = gl && gl.getExtension('WEBGL_debug_renderer_info');
    n = gl ? String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : '';
  } catch (e) { /* il browser non lo dice: sceglie la persona */ }
  if (/or similar/i.test(n)) n = '';                     // Firefox dà un nome approssimato
  usaSchede(n ? trovaSchede(n) : [], 'Il browser non dice con precisione quale hai: scegli dalla lista.');
}
function leggiRiga(t) {
  const c = t.trim().split('|'), e = $('#incolla-esito');
  if (!t.trim()) { e.textContent = ''; return; }
  if (c[0] !== 'DAVID' || c.length < 6) { e.textContent = 'Non è la riga giusta: deve cominciare con DAVID e avere le barrette in mezzo.'; return; }
  const schede = c[1].split(';').map(trovaSchede).filter(x => x.length).sort((a, b) => b[0].vram - a[0].vram)[0] || [];
  if (!usaSchede(schede, 'Non riconosco la scheda: scegli dalla lista.') && /intel|radeon graphics|uhd|iris/i.test(c[1])) $('#gpu').value = 'cpu';
  const ram = +c[2] || 0, opz = [...$('#ram').options].map(o => +o.value).filter(Boolean);
  if (ram) $('#ram').value = opz.reduce((a, b) => (Math.abs(b - ram) < Math.abs(a - ram) ? b : a));
  const o = [...$('#tipo').options].find(x => x.dataset.t === c[3]); if (o) $('#tipo').selectedIndex = o.index;
  mtSec = +c[4] || 0;
  const d = +c[5] || 0, soglie = [[15, '12'], [40, '30'], [60, '50'], [150, '100'], [325, '290']];
  if (d) $('#disco').value = (soglie.find(x => d < x[0]) || [0, '2000'])[1];
  e.textContent = `Letto: ${ram || '?'} GB di RAM${mtSec ? ` a ${mtSec} MT/s` : ''}, ${d || '?'} GB liberi.`;
}

/* ---- risposte ---- */
const presi = n => [...document.querySelectorAll(`[name=${n}]:checked`)].map(x => x.value);
function leggiPC() {
  const v = $('#gpu').value, ram = +$('#ram').value;
  if (!v || !ram) return null;
  const a = presi('aperto')[0], pesi = { niente: [3, 0.9], browser: [6.5, 1.5], pesanti: [14, 6] }[a];
  const pc = { ram, disco: +$('#disco').value, riservaRam: ram <= 8 ? Math.min(pesi[0], 4) : pesi[0], riservaVram: pesi[1], bandaRam: mtSec ? mtSec * 0.01173 : +$('#tipo').value };
  if (v === 'cpu') return { ...pc, tipo: 'cpu', nome: '' };
  if (v.startsWith('mac:')) { const m = D.mac.find(x => x.nome === v.slice(4)); return { ...pc, tipo: 'mac', nome: 'Mac ' + m.nome, banda: m.banda }; }
  const s = D.schede.find(x => x.nome === v);
  if (s.passiva) pc.riservaVram = 0.6;                     // il monitor sta su un'altra scheda
  return { ...pc, tipo: s.marca.toLowerCase(), nome: s.nome, vram: s.vram, banda: s.banda, strato: s.strato, passiva: s.passiva, ruby: s.ruby, vecchia: s.vecchia || /GTX|RTX 20/.test(s.fam) };
}
const leggiRisposte = () => ({ uso: presi('uso'), chat: presi('chat'), lavori: presi('lavori'), attesa: presi('attesa')[0], lingua: presi('lingua')[0], immagini: presi('immagini')[0], uncensored: presi('uncensored')[0] });

/* ---- risultato ---- */
const tps = x => (x < 10 ? num(x, 0) : num(Math.round(x / (x < 60 ? 1 : 5)) * (x < 60 ? 1 : 5)));
function durata(s) { return s < 90 ? `${Math.max(1, Math.round(s / 5) * 5)} secondi` : `${num(s / 60, s < 300 ? 1 : 0)} minuti`; }
const DOVE = {
  scheda: 'Sta tutto nella scheda video.', cpu: 'Lavora il processore, leggendo dalla RAM.', mac: 'Sta nella memoria del Mac, che la scheda video usa direttamente.',
  cache: 'Non sta tutto nella scheda: gli esperti più richiesti sì, gli altri restano nella RAM.', strati: 'Non sta tutto nella scheda: una parte la calcola il processore.',
  motore: 'Si divide fra scheda, RAM e disco con un motore fatto apposta.'
};
function perche(x, c, r) {
  const f = [], e = c.e;
  if (x.m.id === c.suggerito.m.id) {
    if (c.inadatto) f.push(e.livello >= 2 ? 'Per questi lavori nessun modello che entra nel tuo PC è affidabile. Questo è il meno peggio: tienilo per compiti brevi e controlla che cosa fa.' : 'È il migliore che entra, ma aspettati dei limiti.');
    else if (c.lento) f.push('Nessuno arriva alla velocità che ti servirebbe. Questo è il compromesso migliore.');
    else if (x.m.id === c.ruoli.intelligente.m.id && x.m.id === c.ruoli.veloce.m.id) f.push('È il più bravo che entra nel tuo PC, ed è anche il più veloce fra quelli capaci di questi lavori.');
    else if (x.m.id === c.ruoli.intelligente.m.id) f.push('È il più bravo che entra nel tuo PC, e regge la velocità che ti serve.');
    else f.push(c.ruoli.intelligente.m.soloMotore ? 'DeepSeek è più bravo, ma sul tuo PC sarebbe al limite. Questo è più comodo, e regge la velocità che ti serve.' : `${c.ruoli.intelligente.m.nome} è più bravo, ma da te sarebbe troppo lento per quello che vuoi fare.`);
  } else if (x.tps < e.tps * 0.95) f.push('Funziona, ma è più lento di quanto ti serve.');
  if (e.agente && e.livello >= 2 && x.basta && x.m.agente < 25) f.push('Sui progetti lunghi ogni tanto si perde: lavora su una copia e fagli fare un pezzo per volta.');
  if (e.italiano && x.m.italiano >= 50) f.push('Capisce l\'italiano ma lo scrive con errori: dichiara solo inglese e cinese.');
  if (x.m.ragiona && x.tps < 15) f.push(`Ragiona sempre prima di rispondere: qui vuol dire aspettare circa ${durata(700 / x.tps)} prima della prima parola.`);
  if (e.libero) f.push('È una copia modificata da terzi: può rispondere peggio dell\'originale, e il punteggio è dell\'originale.');
  if (x.ctx < e.ctx) f.push(`Per farlo entrare ho ridotto la memoria della chat a ${x.ctx}.000 token.`);
  return f.join(' ');
}
/* Schede da server: quello che conviene sapere prima di comprarle o montarle. */
function avvisiScheda(pc) {
  const v = [];
  if (pc.passiva) v.push(['Non ha ventole: è fatta per l\'aria forzata di un server. In un PC normale va aggiunto un convogliatore con una ventola robusta, altrimenti si surriscalda. Quasi sempre serve anche un\'altra uscita video, e nel BIOS va acceso «Above 4G Decoding». ', ['guida al montaggio', 'https://specinfo.org/blog/passive-server-gpu-cooling-mod-tesla-p40-p100-mi50-local-ai-guide.html']]);
  if (/^Tesla (P|V)/.test(pc.nome)) v.push(['Il connettore di alimentazione sembra quello delle schede normali, ma ha i poli invertiti: serve il suo adattatore, o la bruci.']);
  if (/MI50/.test(pc.nome) && pc.vram === 32) v.push(['Con il BIOS originale Vulkan può vedere solo 16 dei 32 GB: controlla quanti ne trova llama.cpp all\'avvio. ', ['versioni del BIOS', 'https://gist.github.com/evilJazz/14a4c82a67f2c52a6bb5f9cea02f5e13']]);
  if (pc.ruby) v.push(['AMD non la elenca più fra le schede supportate da ROCm. Su Linux c\'è Ruby, un motore scritto apposta per questo chip, più veloce di llama.cpp nelle misure del suo autore: +20% con Mistral 5 Nano, il doppio con Qwen4, il triplo con Inkling. ', ['Ruby', 'https://github.com/G0ldd1/ruby-gfx906']]);
  if (!v.length) return null;
  return el('div', null, el('h4', { textContent: 'Prima di montarla' }), el('ul', null, ...v.map(([t, l]) => el('li', null, t, l ? link(l[1], l[0]) : null))));
}
function mostra(c, r, pc) {
  const casa = $('#esito'), ruoli = [];
  for (const [k, x] of Object.entries(c.ruoli)) { const gia = ruoli.find(y => y[1].m.id === x.m.id); if (gia) gia[2].push(k); else ruoli.push([k, x, [k]]); }
  if (!ruoli.some(y => y[0] === scelto)) scelto = ruoli.find(([, x]) => x.m.id === c.suggerito.m.id)[0];
  const barra = el('div', { className: 'ruoli', role: 'tablist' });
  barra.style.setProperty('--n', ruoli.length);
  for (const [k, x, tutti] of ruoli) {
    const mio = x.m.id === c.suggerito.m.id;
    const b = el('button', { type: 'button' }, el('span', { className: 'r', textContent: tutti.length === 3 ? 'Più intelligente, bilanciato e più veloce' : tutti.map((t, i) => (i ? NOMI[t].toLowerCase().replace('il ', '') : NOMI[t])).join(' e ') }), el('span', { className: 'n', textContent: x.m.nome }),
      mio ? el('span', { className: 's', textContent: 'Ti consiglio questo' }) : null, el('span', { className: 'v', textContent: `circa ${tps(x.tps)} token/s` }));
    b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(k === scelto)); b.dataset.k = k;
    b.onclick = () => { scelto = k; mostra(c, r, pc); $(`[data-k=${k}]`).focus(); };
    barra.append(b);
  }
  const x = c.ruoli[scelto], s = el('div', { id: 'scheda' });
  s.setAttribute('role', 'tabpanel');
  s.append(el('h3', { textContent: x.m.nome }), el('p', { textContent: perche(x, c, r) }));
  const d = (t, v) => el('div', null, el('dt', { textContent: t }), el('dd', { textContent: v }));
  s.append(el('dl', null, d('velocità, token/s', '~' + tps(x.tps)), d('punteggio', String(x.m.pi)), d('da scaricare', num(x.q.tot) + ' GB'),
    x.modo === 'cpu' || x.modo === 'mac' ? d('memoria usata', num(x.modo === 'mac' ? x.vram : x.ram) + ' GB') : d('scheda + RAM', `${num(x.vram)} + ${num(x.ram)} GB`)));
  s.append(el('p', { className: 'nota', textContent: `${DOVE[x.modo]} Una risposta breve arriva in ${durata(250 / x.tps)}, una ragionata in ${durata(2250 / x.tps)}. Per capire il punteggio: GPT‑4o del 2024 fa 172, o3 del 2025 fa 258.` }));
  s.append(el('h4', { textContent: 'Per accenderlo' }));
  const cmd = comando(x, c.e);
  if (cmd) {
    const b = el('button', { type: 'button', textContent: 'Copia' });
    b.onclick = async () => { try { await navigator.clipboard.writeText(cmd); } catch (e) { const g = getSelection(); g.selectAllChildren(s.querySelector('pre')); document.execCommand('copy'); } b.textContent = 'Copiato'; setTimeout(() => (b.textContent = 'Copia'), 1600); };
    s.append(el('pre', { textContent: cmd }), b, el('p', { className: 'nota', style: 'margin-top:12px', textContent: 'Serve llama.cpp: come si installa è nella guida «Il tuo primo modello locale». Poi apri http://localhost:9931.' }));
    if (x.modo === 'cache' && (pc.tipo === 'amd' || pc.tipo === 'intel')) s.append(el('p', { className: 'nota' }, 'Se si ferma con «failed to allocate buffer for MoE cache», aggiungi in fondo --moe-cache-mib 2000. Con Vulkan, cioè quasi sempre su Windows, la scelta automatica può chiedere più memoria di quanta la scheda ne dia in una volta (', link('https://github.com/ggml-org/llama.cpp/issues/33817', 'segnalazione aperta'), ').'));
  } else s.append(el('p', null, 'Con llama.cpp qui sarebbe troppo lento. Segui le istruzioni di ', link('https://github.com/musicurgy/delta-inference-engine', 'Delta'), ' su Windows o di ', link('https://github.com/Indras-Mirror/Xolotl', 'Xolotl'), ' su Linux.'));
  const mm = misure(D, x.m.id, pc);
  if (mm.righe.length) {
    s.append(el('h4', { textContent: mm.esatte ? 'Misurato da altri sulla tua scheda' : pc.tipo === 'mac' ? 'Misurato da altri su un Mac' : 'Misurato da altri su schede simili' }));
    const t = el('table');
    for (const y of mm.righe) t.append(el('tr', null, el('td', { textContent: num(y.tps) + ' t/s' }), el('td', null, `${y.scheda}, ${y.motore}`, y.nota ? ` (${y.nota})` : ''), el('td', null, link(y.link, 'fonte'))));
    s.append(t, el('p', { className: 'nota', style: 'margin-top:10px', textContent: 'File e testi diversi dai tuoi. Strata, Ruby, Radiance e gli altri motori dedicati corrono più di llama.cpp, che resta il più semplice da installare.' }));
  }
  const av = avvisiScheda(pc);
  if (av) s.append(av);
  if (x.m.lic === 'Mistral 5') s.append(el('p', { className: 'nota', textContent: 'Licenza Mistral: uso libero, salvo per chi vende accesso al modello o fattura oltre un miliardo di dollari.' }));
  casa.replaceChildren(el('h2', { textContent: ruoli.length === 3 ? 'I miei tre' : ruoli.length === 2 ? 'I miei due' : 'Ne resta uno' }), barra, s);
}
const link = (href, t) => el('a', { href, textContent: t, target: '_blank', rel: 'noopener noreferrer' });

function aggiorna(ev) {
  if (ev && ev.target && ev.target.id === 'incolla') return;
  if (ev && ev.target && ev.target.id === 'tipo') mtSec = 0;
  if (ev && ev.target && ev.target.id === 'gpu') $('#gpu-aiuto').textContent = '';
  if (ev) scelto = null;
  const r = leggiRisposte(), pc = leggiPC();
  for (const f of document.querySelectorAll('[data-se]')) f.hidden = !r.uso.includes(f.dataset.se);
  $('#campo-tipo').hidden = $('#gpu').value.startsWith('mac:');
  const vuoto = t => $('#esito').replaceChildren(el('h2', { textContent: 'I miei consigli' }), el('div', { className: 'vuoto', textContent: t }));
  if (!r.uso.length) return vuoto('Scegli almeno un uso: chattare o agente.');
  if (!pc) return vuoto(!$('#gpu').value ? 'Scegli la scheda video e la RAM: i consigli compaiono qui.' : 'Manca la RAM. In Windows la leggi in Gestione attività, scheda Prestazioni, voce Memoria.');
  const c = consiglia(D, r, pc);
  if (!c.ruoli) return vuoto(r.uncensored === 'si' || r.immagini === 'si' ? 'Con queste richieste non entra niente. Prova a togliere immagini o uncensored, oppure a chiudere qualche programma.' : 'Con questa memoria libera non entra niente. Prova a chiudere qualche programma o a liberare spazio sul disco.');
  mostra(c, r, pc);
}
riempiSchede(); leggiBrowser();
$('#domande').addEventListener('change', aggiorna);
$('#domande').addEventListener('submit', e => e.preventDefault());
$('#incolla').addEventListener('input', e => { leggiRiga(e.target.value); scelto = null; aggiorna(); });
aggiorna();
