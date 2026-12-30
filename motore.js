'use strict';
/* Motore di «Che modello mi consiglia David?». Nessuna rete: riceve i dati, il PC e le risposte, restituisce i consigli.
   Le grandezze sono in GB (miliardi di byte), le bande in GB/s, i tempi in ms per token.
   Costanti tarate sulle misure in misure.md; controllo su PC di altri in prova_motore.js. */

const GIB = 1.0737;
// quota di esperti nella scheda -> quota di richieste coperte (log di llama.cpp, Qwen4)
const CURVA = [[0, 0], [0.05, 0.47], [0.08, 0.56], [0.16, 0.8], [0.2, 0.87], [0.31, 0.92], [0.5, 0.97], [1, 1]];

function tratto(c, x) {
  if (x <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) {
    if (x <= c[i][0]) {
      const [a, ya] = c[i - 1], [b, yb] = c[i];
      return ya + (yb - ya) * (x - a) / (b - a);
    }
  }
  return c[c.length - 1][1];
}

const contestoGB = (m, ctx) => ((m.kv0 || 0) + m.kv * ctx * 1.024) * 1.0486e-3;   // kv0 + kv MiB ogni 1.000 token; ctx in multipli di 1.024

/* Dove va e quanto corre il modello m, file q, su questo PC. null = non ci sta. */
function stima(m, q, pc, ctx, img) {
  return modiPossibili(m, q, pc, ctx, img).sort((x, y) => y.tps - x.tps)[0] || null;
}

function modiPossibili(m, q, pc, ctx, img) {
  if (m.soloMotore) return [stimaMotore(m, q, pc)].filter(Boolean);
  if (pc.disco && q.tot + 5 > pc.disco) return [];
  const kv = contestoGB(m, ctx), vista = img ? m.vista || 0 : 0;
  const ramLibera = pc.ram * GIB - pc.riservaRam, uso = q.F + (q.a || 0) * q.E;
  const esito = (ms, modo, vram, ram) => ({ tps: 1000 / ms, modo, vram, ram });

  if (pc.tipo === 'mac') {
    const tutto = q.F + q.E + kv + vista + 1.2;
    if (tutto > Math.min(pc.ram * GIB * 0.75, ramLibera)) return [];
    return [esito(q.E ? uso / pc.banda / 0.45 * 1000 + 3 : uso / pc.banda / 0.72 * 1000 + 1, 'mac', tutto, 0)];
  }
  const modi = [], lena = m.cpu || 1;                             // m.cpu: resa sul processore rispetto alla sola lettura della RAM
  const tuttoRam = q.F + q.E + kv + vista + (q.D || 0) + 1.5;
  if (tuttoRam <= ramLibera) modi.push(esito(uso / pc.bandaRam / 0.72 * 1000 / lena, 'cpu', 0, tuttoRam));

  if (pc.tipo !== 'cpu' && pc.vram) {
    // o: ms fissi per strato (pc.strato o la marca). Su Radeon pesano più della banda: MI50 e R9700 fanno quasi la stessa velocità.
    // m.lento: modello con kernel poco curati fuori dalle RTX recenti (Inkling: MI50 28-42 token/s, P100 20-25).
    const nv = pc.tipo === 'nvidia', o = (pc.strato || (nv ? 0.075 : 0.27)) * (!nv || pc.strato ? m.lento || 1 : 1), k = nv ? 1 : 1.1;
    const libera = pc.vram * GIB * 0.95 - pc.riservaVram, fissi = kv + vista;
    if (!q.E) {                                                   // denso
      const spazio = libera - fissi - 2, nella = Math.min(q.F, spazio), fuori = q.F - nella, ram = fuori + (q.D || 0) + 1.5;
      if (spazio > 0 && ram <= ramLibera) {
        modi.push(esito(nella / pc.banda / 0.8 * 1000 * k + m.strati * o * 0.8 + fuori / pc.bandaRam / 0.75 * 1000, fuori > 0.05 ? 'strati' : 'scheda', nella + fissi + 0.9, ram));
      }
    } else {
      const stretto = libera - q.F - fissi - 1.7, largo = libera - q.F - fissi - 3.3;
      const base = q.F / pc.banda / 0.7 * 1000 * k + m.strati * o, att = q.a * q.E;
      if (stretto >= q.E) {
        modi.push(esito(base + att / pc.banda / 0.7 * 1000 * k, 'scheda', q.F + q.E + fissi + 1.2, 2));
      } else if (stretto > 0) {
        const cache = largo > 1 ? largo : Math.min(stretto, 1), quota = cache / q.E, w = m.conc == null ? 1 : m.conc, h = Math.min(0.99, w * tratto(CURVA, quota) + (1 - w) * quota);
        if (q.E + 2.5 <= ramLibera && stretto > 0.3) {
          modi.push(esito(base + att * h / pc.banda / 0.7 * 1000 * k + att * (1 - h) / pc.bandaRam * 1000, 'cache', q.F + fissi + cache + 1.2, q.E + 2.5));
        }
        const v = stretto / q.E;                                  // senza cache: strati interi nella scheda, il resto lo fa il processore
        if (q.E * (1 - v) + 1.5 <= ramLibera) {
          modi.push(esito(base + att * v / pc.banda / 0.7 * 1000 * k + att * (1 - v) / pc.bandaRam / 0.7 * 1000 / lena, 'strati', q.F + fissi + stretto + 1.2, q.E * (1 - v) + 1.5));
        }
      }
    }
  }
  return modi;
}

/* DeepSeek: niente formula, solo le misure pubblicate da Delta (RTX 3090 per la RAM, 12/16/24 GB per la scheda). */
function stimaMotore(m, q, pc) {
  if (pc.tipo !== 'nvidia' || pc.vecchia || pc.vram < 12 || pc.ram < (pc.vram >= 24 ? 62 : 120)) return null;   // sotto, le prove pubbliche scendono a 5-10 token/s
  if (pc.disco && pc.disco < (pc.ram < 110 ? 270 : 320)) return null;
  if (pc.riservaRam > 10) return null;
  const tps = tratto([[64, 35], [96, 40], [128, 44], [192, 45]], pc.ram) * tratto([[12, 0.41], [16, 0.76], [24, 1], [32, 1.1]], pc.vram);
  return { tps, modo: 'motore', vram: pc.vram, ram: pc.ram * GIB - pc.riservaRam };
}

/* Che cosa serve, in base alle risposte. */
function esigenze(r) {
  const e = { tps: 0, ctx: 16, livello: 0 };
  const alza = (tps, ctx, livello) => { e.tps = Math.max(e.tps, tps); e.ctx = Math.max(e.ctx, ctx); e.livello = Math.max(e.livello, livello); };
  const uso = r.uso || [];
  if (uso.includes('chat') || !uso.length) {
    const c = r.chat || [];
    alza({ poco: 40, giusto: 12, tanto: 4 }[r.attesa] || 12, 16, 0);
    if (c.includes('documenti')) alza(0, 64, 0);
    if (c.includes('codice')) alza(0, 32, 0);
  }
  if (uso.includes('agente')) {
    const l = r.lavori || [];
    alza(20, 32, 1);
    if (l.includes('progetti')) alza(30, 64, 2);
    if (l.includes('lunghi')) alza(40, 128, 3);
  }
  e.agente = uso.includes('agente');
  e.codice = e.agente || (r.chat || []).includes('codice');
  e.italiano = r.lingua !== 'inglese';
  e.scrive = e.italiano && (uso.includes('chat') || !uso.length) && !((r.chat || []).length === 1 && r.chat[0] === 'codice');
  e.immagini = r.immagini === 'si';
  e.libero = r.uncensored === 'si';
  return e;
}

// in candidati() si tolgono 4 punti per ogni gradino di compressione
const voto = (m, e) => m.pi + (e.codice ? m.agente + m.codice : 0) - (e.italiano ? m.italiano || 0 : 0);

/* Soglia sotto la quale un modello non fa quel lavoro, per quanto sia veloce. */
function basta(m, e) {
  if (e.scrive && (m.italiano || 0) >= 50) return false;            // chi scrive in italiano non merita «una delle più belle trucchi»
  if (e.livello >= 3) return m.agente >= 15;                       // Terminal Bench 4.1
  if (e.livello === 2) return m.codice >= 10;                      // FrontierCode-AA 2.0
  if (e.livello === 1) return m.strumenti >= 0.9;
  return m.pi >= 180;                                              // sotto GPT-4o del 2024: solo se non entra altro
}

function candidati(D, r, pc) {
  const e = esigenze(r), out = [];
  for (const m of D.modelli) {
    if (e.immagini && !m.vista) continue;
    const file = e.libero ? m.libero : m.file;
    if (!file || !file.length) continue;
    let scelto = null;
    for (const ctx of [e.ctx, e.ctx / 2, e.ctx / 4].filter(x => x >= 16)) {   // se non ci sta, prova con meno contesto
      const prove = file.map(q => ({ q, s: stima(m, q, pc, ctx, e.immagini) })).filter(x => x.s && x.s.tps >= 2);
      if (!prove.length) continue;
      let p = prove.reduce((a, b) => (b.s.tps > a.s.tps * 1.7 ? b : a));       // dal migliore al più compresso: si scende solo se conviene davvero
      if (p.s.tps < e.tps) p = prove.find(x => x.s.tps >= e.tps) || prove.reduce((a, b) => (b.s.tps > a.s.tps * 1.25 ? b : a));
      scelto = { m, q: p.q, ctx, ...p.s };
      break;
    }
    if (scelto) out.push({ ...scelto, voto: voto(m, e) - 4 * file.indexOf(scelto.q), basta: basta(m, e) && scelto.ctx >= Math.min(e.ctx, 32) });
  }
  return { e, lista: out };
}

/* Le tre alternative e quella che consiglia David.
   intelligente: il voto più alto fra quelli usabili. bilanciato: il più bravo che regge la velocità che serve (il doppio, se il primo già la regge).
   veloce: il più rapido fra quelli capaci del lavoro. */
function consiglia(D, r, pc) {
  const { e, lista } = candidati(D, r, pc);
  if (!lista.length) return { e, ruoli: null, lista };
  const minimo = Math.min(8, e.tps), capaci = lista.filter(x => x.basta && (!e.agente || x.tps >= minimo)), inadatto = !capaci.length;
  let base = inadatto ? lista : capaci;
  if (base.some(x => x.tps >= minimo)) base = base.filter(x => x.tps >= minimo);
  const max = (L, f) => L.reduce((a, b) => (f(b) > f(a) ? b : a));
  const punti = x => x.voto + Math.min(x.tps, 200) / 1000, regge = x => x.tps >= e.tps * 0.95;
  const lenti = e.agente || inadatto ? base : capaci.filter(x => x.tps >= 3);   // in chat il più bravo si mostra anche se è lento
  const intelligente = max(lenti.length ? lenti : base, punti), veloce = max(base, x => x.tps);
  const comodi = base.filter(x => x !== intelligente && x.tps > intelligente.tps * 1.2 && (regge(intelligente) ? x.tps >= e.tps * 2 : regge(x)));
  const compromesso = x => x.voto + 25 * Math.log2(Math.min(x.tps, Math.max(60, e.tps * 2)));
  const bilanciato = comodi.length ? max(comodi, punti) : regge(intelligente) ? intelligente : max(base, compromesso);
  const scomodo = x => x.m.soloMotore && (pc.vram < 24 || pc.ram < 96);
  const suggerito = inadatto ? intelligente : [intelligente, bilanciato, veloce].find(x => regge(x) && !scomodo(x)) || (scomodo(bilanciato) ? veloce : bilanciato);
  return { e, ruoli: { intelligente, bilanciato, veloce }, suggerito, lento: !regge(suggerito), inadatto, lista };
}

function comando(x, e) {
  if (x.modo === 'motore') return null;
  const o = [`llama serve -hf ${x.q.repo}:${x.q.sigla}`, `-c ${x.ctx * 1024}`];
  if (x.modo === 'cache') o.push('--moe-cache-fit');
  if (!e.immagini && x.m.vista) o.push('--no-mmproj');
  o.push('-np 1', '--cors-origins localhost');
  return o.join(' ');
}

/* Misure pubbliche: prima la stessa scheda, poi stessa marca e stessa memoria. */
function misure(D, id, pc) {
  const L = D.misure.filter(x => x.m === id);
  const uguali = L.filter(x => pc.nome && x.scheda === pc.nome);
  if (uguali.length) return { esatte: true, righe: uguali.slice(0, 4) };
  if (pc.tipo === 'mac') return { esatte: false, righe: L.filter(x => x.marca === 'mac').slice(0, 3) };
  const simili = L.filter(x => x.marca === pc.tipo && x.vram === pc.vram)
    .sort((a, b) => Math.abs(a.banda - pc.banda) - Math.abs(b.banda - pc.banda));
  return { esatte: false, righe: simili.slice(0, 3) };
}

if (typeof module !== 'undefined') module.exports = { stima, modiPossibili, consiglia, candidati, esigenze, comando, misure, tratto, CURVA };
