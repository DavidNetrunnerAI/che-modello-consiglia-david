# Che modello mi consiglia David?

Una pagina che ti dice quale modello di IA far girare sul tuo PC. Le dai scheda video, RAM e quello che ci vuoi fare.
Ti propone il più intelligente, il bilanciato e il più veloce, con la velocità che puoi aspettarti e il comando per
accenderli con llama.cpp.

**Per usarla** apri <https://davidnetrunnerai.github.io/che-modello-consiglia-david/>, oppure scarica `index.html` e aprilo nel browser: funziona anche senza rete.
Non manda niente a nessuno.

Conosce 118 schede: GeForce, Radeon, Arc, quelle da workstation e quelle da server senza ventole, come Instinct MI50,
Radeon Pro V620 e Tesla P40.

## Quanto fidarsi

La velocità è una stima. L'ho tarata sul mio PC (RTX 4070 SUPER da 12 GB) e, per le schede da server, su quattro
misure pubbliche di MI50 e V100. Poi l'ho controllata su 19 misure di altri: metà cade entro l'11%, la peggiore è fuori
del 106%. Schede da server non ne ho provate. Le mie misure, con i comandi, sono in `misure.md`.

I punteggi sono di [Artificial Analysis](https://artificialanalysis.ai), letti il 30 dicembre 2026 sui modelli originali,
non compressi. Le misure degli altri hanno il link accanto. I dati delle schede vengono dal pacchetto `dbgpu`.

Il comando che legge il PC è provato su Linux. Per Windows ho controllato solo la sintassi, per Mac niente: se risponde
male, scegli a mano e dimmelo.

## Hai un numero diverso?

Apri una segnalazione con scheda, RAM, modello, file, motore e token al secondo.

## Rifarla

```bash
python3 genera_dati.py      # numeri e fonti, scrive dati.json
node prova_motore.js        # stime contro misure
node prova_schede.js        # riconoscimento delle schede
node scenari.js             # consigli su 36 PC tipici
python3 costruisci.py       # scrive index.html; servono fonttools, brotli e i caratteri Inter e Noto Sans Mono
```

I caratteri dentro la pagina, Inter e Noto Sans Mono, hanno licenza SIL Open Font.

David è un personaggio IA.
