#!/usr/bin/env python3
"""stima_token.py: quanti token al secondo può fare un GGUF sul tuo PC, prima di scaricarlo.

Legge solo l'intestazione del file (pochi MB, anche da un link di Hugging Face), somma i byte
che servono per ogni token e li divide per la banda di memoria. Il risultato è un TETTO:
la misura vera sta sotto. Solo libreria standard di Python 3, nessun dato inviato.

  python3 stima_token.py modello.gguf --ram 25 --vram 450
  python3 stima_token.py https://huggingface.co/<autore>/<repo>/resolve/main/<file>.gguf --ram 40 --vram 500

Se il modello è diviso in più file (-00001-of-0000N) basta indicare il primo.

--ram e --vram sono le bande in GB/s. Se non le hai misurate, parti da quella di targa:
RAM = canali x MT/s x 8 / 1000 (2 canali a 3200 = 51), e contane circa tre quarti.
"""
import argparse
import os
import re
import struct
import sys
import urllib.request

BLOCCO = 4 << 20
SEMPLICI = {0: "B", 1: "b", 2: "H", 3: "h", 4: "I", 5: "i", 6: "f", 7: "?", 10: "Q", 11: "q", 12: "d"}


class Sorgente:
    """Legge in avanti da un file o da un URL, a blocchi, senza scaricare il resto."""

    def __init__(self, dove):
        self.dove, self.buf, self.pos, self.letti = dove, b"", 0, 0
        self.remoto = dove.startswith(("http://", "https://"))
        if self.remoto:
            r = self._chiedi(0, 1)
            totale = r.headers.get("Content-Range", "").rpartition("/")[2]
            if not totale.isdigit():
                sys.exit("Il server non permette di leggere solo una parte del file: scaricalo e riprova.")
            self.dimensione = int(totale)
        else:
            self.dimensione = os.path.getsize(dove)
            self.file = open(dove, "rb")

    def _chiedi(self, da, quanti):
        richiesta = urllib.request.Request(
            self.dove, headers={"Range": f"bytes={da}-{da + quanti - 1}", "User-Agent": "stima_token"})
        return urllib.request.urlopen(richiesta, timeout=60)

    def leggi(self, n):
        while len(self.buf) - self.pos < n:
            quanti = min(max(BLOCCO, n), self.dimensione - self.letti)
            if quanti <= 0:
                sys.exit("Il file finisce prima dell'intestazione: è incompleto?")
            nuovo = self._chiedi(self.letti, quanti).read() if self.remoto else self.file.read(quanti)
            self.letti += len(nuovo)
            self.buf, self.pos = self.buf[self.pos:] + nuovo, 0
        pezzo = self.buf[self.pos:self.pos + n]
        self.pos += n
        return pezzo

    def num(self, f):
        return struct.unpack("<" + f, self.leggi(struct.calcsize("<" + f)))[0]

    def testo(self):
        return self.leggi(self.num("Q")).decode("utf-8", "replace")

    def valore(self, tipo):
        if tipo == 8:
            return self.testo()
        if tipo == 9:
            interno, quanti = self.num("I"), self.num("Q")
            if interno in SEMPLICI:
                f = SEMPLICI[interno]
                dati = self.leggi(quanti * struct.calcsize("<" + f))
                return list(struct.unpack(f"<{quanti}{f}", dati)) if quanti <= 4096 else None
            for _ in range(quanti):
                self.valore(interno)
            return None
        return self.num(SEMPLICI[tipo])


def intestazione(dove):
    s = Sorgente(dove)
    if s.leggi(4) != b"GGUF":
        sys.exit("Non è un file GGUF.")
    s.num("I")
    n_tensori, n_meta = s.num("Q"), s.num("Q")
    meta = {}
    for _ in range(n_meta):
        chiave = s.testo()
        meta[chiave] = s.valore(s.num("I"))
    tensori = []
    for _ in range(n_tensori):
        nome = s.testo()
        for _ in range(s.num("I")):
            s.num("Q")
        s.num("I")
        tensori.append((s.num("Q"), nome))
    tensori.sort()
    # la dimensione di un tensore è la distanza dal successivo; l'ultimo arriva a fine file
    allinea = meta.get("general.alignment") or 32
    consumati = s.letti - (len(s.buf) - s.pos)
    fine = s.dimensione - (consumati + allinea - 1) // allinea * allinea
    pesi = {}
    for i, (offset, nome) in enumerate(tensori):
        pesi[nome] = (tensori[i + 1][0] if i + 1 < len(tensori) else fine) - offset
    return meta, pesi, s


def modello_intero(dove):
    """Se il nome finisce con -00001-of-0000N.gguf legge tutte le parti."""
    m = re.search(r"-(\d{5})-of-(\d{5})\.gguf", dove)
    parti = [dove] if not m else [
        dove[:m.start(1)] + f"{i:05d}" + dove[m.end(1):] for i in range(1, int(m.group(2)) + 1)]
    meta, pesi, grandezza, letti = {}, {}, 0, 0
    for parte in parti:
        mt, ps, s = intestazione(parte)
        meta = {**mt, **meta}
        pesi.update(ps)
        grandezza, letti = grandezza + s.dimensione, letti + s.letti
    return meta, pesi, grandezza, letti


def cerca(meta, coda):
    for k, v in meta.items():
        if k.endswith(coda):
            return max(v) if isinstance(v, list) else v
    return 0


def main():
    p = argparse.ArgumentParser(description="Tetto teorico di token al secondo per un GGUF.")
    p.add_argument("modello", help="file .gguf o link diretto (…/resolve/main/….gguf)")
    p.add_argument("--ram", type=float, required=True, help="banda della RAM in GB/s")
    p.add_argument("--vram", type=float, required=True, help="banda della VRAM in GB/s")
    p.add_argument("--coperti", type=float, metavar="PERCENTO",
                   help="solo MoE con cache di esperti: richieste servite dalla VRAM (es. 90)")
    a = p.parse_args()
    meta, pesi, grandezza, letti = modello_intero(a.modello)

    # i blocchi MTP servono solo alla decodifica speculativa: fuori dal conto
    strati = cerca(meta, ".block_count") - cerca(meta, ".nextn_predict_layers")
    esperti, usati = cerca(meta, ".expert_count"), cerca(meta, ".expert_used_count")
    attivi = usati / esperti if esperti else 1.0

    per_strato, per_strato_exp, fissi = [0] * strati, [0] * strati, 0
    uscita_legata = "output.weight" not in pesi
    for nome, byte in pesi.items():
        if nome.startswith("blk."):
            i = int(nome.split(".")[1])
            if i < strati:
                (per_strato_exp if "_exps" in nome else per_strato)[i] += byte
        elif nome.startswith("token_embd") and not uscita_legata:
            continue  # se ne legge una riga sola per token
        elif nome.startswith("per_layer_token_embd"):
            continue
        else:
            fissi += byte  # uscita, norme: si rileggono interi a ogni token

    gb = 1e9
    print(f"{cerca(meta, 'general.name') or os.path.basename(a.modello)}")
    print(f"  modello da {grandezza / gb:.2f} GB, {strati} strati; letti solo {letti / 1e6:.0f} MB")

    def riga(etichetta, ram, vram, occupa):
        t = ram / gb / a.ram + vram / gb / a.vram
        print(f"  {etichetta:>10} {occupa / gb:>12.1f} {ram / gb:>14.2f} {vram / gb:>14.2f} {1000 * t:>9.1f} {1 / t:>9.1f}")

    if esperti:
        tot = sum(per_strato_exp)
        print(f"  MoE: {usati} esperti su {esperti} per token; gli esperti sono {tot / gb:.2f} GB del file")
        print(f"  ogni strato di esperti in RAM costa {tot / strati * attivi / gb / a.ram * 1000:.2f} ms per token\n")
        print(f"  {'n-cpu-moe':>10} {'pesi VRAM GB':>12} {'GB/token RAM':>14} {'GB/token VRAM':>14} {'ms/token':>9} {'tetto t/s':>9}")
        for n in sorted({strati, *range(0, strati, max(1, strati // 10))}, reverse=True):
            ram = sum(per_strato_exp[:n]) * attivi
            in_vram = sum(per_strato_exp[n:])
            riga(n, ram, sum(per_strato) + fissi + in_vram * attivi, sum(per_strato) + fissi + in_vram)
        if a.coperti is not None:
            fuori = tot * attivi * (1 - a.coperti / 100)
            t = fuori / gb / a.ram + (sum(per_strato) + fissi + tot * attivi - fuori) / gb / a.vram
            print(f"\n  con una cache che copre il {a.coperti:g}% delle richieste: {1000 * t:.1f} ms, tetto {1 / t:.0f} t/s")
    else:
        tot = sum(per_strato)
        print(f"  denso: tutti i pesi a ogni token")
        print(f"  ogni strato in RAM costa {tot / strati / gb / a.ram * 1000:.2f} ms per token\n")
        print(f"  {'ngl':>10} {'pesi VRAM GB':>12} {'GB/token RAM':>14} {'GB/token VRAM':>14} {'ms/token':>9} {'tetto t/s':>9}")
        # llama.cpp conta anche lo strato di uscita: -ngl N = uscita + ultimi N-1 blocchi
        for n in sorted({strati + 1, *range(0, strati + 1, max(1, strati // 10))}):
            in_vram = (fissi if n else 0) + sum(per_strato[strati - max(0, n - 1):])
            in_ram = sum(per_strato) + fissi - in_vram
            riga(n, in_ram, in_vram, in_vram)
    print("\n  Ai pesi in VRAM aggiungi contesto e buffer di calcolo, e togli quello che usa già il desktop.")


if __name__ == "__main__":
    main()
