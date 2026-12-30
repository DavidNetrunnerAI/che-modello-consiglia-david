#!/usr/bin/env python3
"""genera_dati.py: scrive dati.json per il tool. Qui stanno tutti i numeri scelti a mano, con la loro origine.
Le parti dei file vengono da fonti/parti.json (leggi_file.py), le schede da fonti/schede.json e schede_server.json (pacchetto dbgpu), le RTX 50 da fonti/basalt.json."""
import json
import pathlib

QUI = pathlib.Path(__file__).resolve().parent
F = QUI / "fonti"
parti = json.loads((F / "parti.json").read_text())
schede = json.loads((F / "schede.json").read_text()) + json.loads((F / "schede_server.json").read_text())

# pi, ii: Progress Index v1 e Intelligence Index, artificialanalysis.ai, 30/12/2026, sforzo massimo.
# agente: Terminal Bench 4.1; codice: FrontierCode-AA 2.0, dalle stesse pagine. I Gemma piccoli e MiniCPM fanno zero o quasi.
# strumenti: una disdetta da preparare leggendo un contratto (misure.md), quota riuscita. italiano: penalita' in punti, a orecchio sulle nostre prove.
# cpu: resa sul processore (1 = come dice la banda della RAM), dalle nostre misure.
# lento: quante volte pesa di piu' il tempo fisso per strato su Radeon e vecchie NVIDIA.
# ragiona: non si puo' spegnere il ragionamento.
# kv: MiB di scheda ogni 1.000 token di contesto. conc: quanto si concentrano le richieste (1 = Qwen4), tarato sulle nostre misure.
MODELLI = [
    {'id': 'e2b', 'nome': 'Gemma 4 E2B', 'pi': 166, 'ii': None, 'agente': 0, 'codice': 0, 'strumenti': 0.7, 'italiano': 10, 'strati': 35, 'kv0': 0, 'kv': 7, 'vista': 1.0, 'lic': 'Apache 2.0'},
    {'id': 'e4b', 'nome': 'Gemma 4 E4B', 'pi': 188, 'ii': None, 'agente': 0, 'codice': 0, 'strumenti': 1, 'italiano': 0, 'strati': 42, 'kv0': 0, 'kv': 17, 'vista': 1.0, 'lic': 'Apache 2.0'},
    {'id': 'mini', 'nome': 'MiniCPM5-15B-A2.5B', 'pi': 264, 'ii': None, 'agente': 0, 'codice': 2.8, 'strumenti': 1, 'italiano': 90, 'strati': 28, 'kv0': 0, 'kv': 27.3, 'conc': 1, 'vista': 0, 'lic': 'Apache 2.0'},
    {'id': 'inkling', 'nome': 'Inkling 2 Mini', 'pi': 300, 'ii': 19, 'agente': 5.6, 'codice': 15.1, 'strumenti': 1, 'italiano': 0, 'strati': 24, 'kv0': 1123, 'kv': 21.5, 'conc': 0.67, 'vista': 0.64, 'lic': 'Apache 2.0', 'cpu': 0.6, 'ragiona': True, 'lento': 3},
    {'id': 'qwen4', 'nome': 'Qwen4-35B-A3B', 'pi': 305, 'ii': 24, 'agente': 21.7, 'codice': 16.1, 'strumenti': 1, 'italiano': 0, 'strati': 40, 'kv0': 63, 'kv': 24.4, 'conc': 1, 'vista': 0.9, 'lic': 'Apache 2.0'},
    {'id': 'muse', 'nome': 'Muse Glimmer 1.5 30B', 'pi': 324, 'ii': 31, 'agente': 34.8, 'codice': 26.2, 'strumenti': 1, 'italiano': 0, 'strati': 52, 'kv0': 0, 'kv': 30, 'vista': 3.85, 'lic': 'Apache 2.0'},
    {'id': 'mistral', 'nome': 'Mistral 5 Nano', 'pi': 324, 'ii': 34, 'agente': 33.8, 'codice': 28.2, 'strumenti': 1, 'italiano': 0, 'strati': 40, 'kv0': 54, 'kv': 9.8, 'conc': 1.15, 'vista': 3.4, 'lic': 'Mistral 5', 'ragiona': True},
    {'id': 'deepseek', 'nome': 'DeepSeek V4.1 Flash', 'pi': 336, 'ii': 40, 'agente': 55.6, 'codice': 28.4, 'strumenti': 1, 'italiano': 0, 'kv': 0, 'vista': 0, 'lic': 'MIT', 'soloMotore': True},
]
MAC = [("M1", 68), ("M1 Pro", 200), ("M1 Max", 400), ("M2", 100), ("M2 Pro", 200), ("M2 Max", 400), ("M3", 100), ("M3 Pro", 150), ("M3 Max", 400),
       ("M4", 120), ("M4 Pro", 273), ("M4 Max", 546), ("M5", 153), ("M5 Pro", 307), ("M5 Max", 614)]  # GB/s, schede tecniche Apple e Wikipedia
STRATA = "https://github.com/Niko1221/Strata/tree/main/docs/bench-results/"
BASALT = "https://github.com/jesdga95/basalt/tree/main/docs/community/runs/"
CART = {"Qwen4-35B-A3B": ("qwen4", "qwen4-35b-a3b"), "Mistral-5-Nano": ("mistral", "mistral-5-nano"), "Muse-Glimmer-1.5-30B": ("muse", "muse-glimmer-1.5-30b"),
        "Inkling-2-Mini": ("inkling", "inkling-2-mini"), "DeepSeek-V4.1-Flash": ("deepseek", "deepseek-v4.1-flash")}
# modello, scheda, token/s, motore, link, nota
MISURE = [
    ('qwen4', 'RTX 4070', 133, 'Strata', 'STRATA/2026-12-06-community-rtx-4070-qwen4-35b-a3b-ud-q4-k-xl', ''),
    ('qwen4', 'RTX 3090', 165, 'Strata', 'STRATA/2026-12-04-community-rtx-3090-qwen4-35b-a3b-ud-q4-k-xl', ''),
    ('qwen4', 'RTX 4090', 258, 'Strata', 'STRATA/2026-12-04-community-rtx-4090-qwen4-35b-a3b-iq3-xxs-iq3xxs', 'file a 3 bit'),
    ('qwen4', 'RTX 2080 Ti', 90, 'Strata', 'STRATA/2026-12-04-community-rtx-2080-ti-qwen4-35b-a3b-q4km', ''),
    ('qwen4', 'RX 6900 XT', 104, 'Strata', 'STRATA/2026-12-06-community-rx-6900-xt-qwen4-35b-a3b-q6k-384k', ''),
    ('qwen4', 'RX 7900 XTX', 116, 'Strata', 'STRATA/2026-12-06-community-rx-7900-xtx-32gb-ram-qwen4-ud-q4-k-xl', '32 GB di RAM'),
    ('qwen4', 'RTX 3080', 134, 'Strata', 'https://llamaperf.com/report/db3beee3-4e1c-4c24-b956-1e4c2101740a', ''),
    ('qwen4', 'RTX 3060 8 GB', 69, 'Strata', 'https://www.artificialignorance.net/qwen4-35b-a3b-80-tokens-per-second-8gb-rtx-3060/', ''),
    ('qwen4', 'RTX 3060 12 GB', 60, 'llama.cpp', 'https://jeena.net/qwen4-35b-a3b', 'file a 2 bit, con cache degli esperti'),
    ('qwen4', 'RTX 4070 SUPER', 167, 'Strata, versione JetBrains', 'https://blog.jetbrains.com/junie/2026/12/qwen4-35b-junie-local', 'file a 3 bit'),
    ('qwen4', 'RTX 4070 portatile', 63, 'Atomic Engine', 'https://github.com/atomicbot-ai/atomic-chat', 'file a 2 bit, 16 GB di RAM'),
    ('qwen4', 'RTX 4060 portatile', 54, 'Ada', 'https://github.com/lifeidle/Qwen4-35B-A3B-Benchmarks', '24 GB di RAM'),
    ('qwen4', 'RTX 4060 Ti 16 GB', 99, 'PolyStrata', 'https://github.com/Drwho9726/qwen4-16gb-512k-steady', ''),
    ('qwen4', 'RX 7600', 27, 'llama.cpp', 'https://llamaperf.com/report/443fac61-2aa9-4480-8975-6ae88be0daa5', ''),
    ('qwen4', 'RX 7600 XT', 64, 'Strata', 'https://github.com/timbiliker/amd-yes-with-strata', 'file a 3 bit'),
    ('qwen4', 'RX 9070 XT', 151, 'Strata', 'https://github.com/kaze985/qwen4-35b-strata-tuning', ''),
    ('qwen4', 'Arc B580', 126, 'Strata modificato', 'https://github.com/survivor-os/qwen4-strata-arc-b580-faster', 'testo breve'),
    ('qwen4', 'GTX 1660', 20, 'llama.cpp', 'https://github.com/MarcelGFranca/qwen4-1660-super', 'file a 2 bit'),
    ('mistral', 'RTX 3060 12 GB', 48, 'chonk.cpp', 'https://github.com/V3sr/chonk.cpp/blob/main/docs/benchmarks/nemochonk.md', 'file a 3 bit'),
    ('mistral', 'RTX 3090', 86, 'chonk.cpp', 'https://github.com/V3sr/chonk.cpp/blob/main/docs/benchmarks/nemochonk.md', 'file a 3 bit'),
    ('mistral', 'RTX 4090', 102, 'chonk.cpp', 'https://github.com/V3sr/chonk.cpp/blob/main/docs/benchmarks/nemochonk.md', 'file a 3 bit'),
    ('mistral', 'RTX 4070', 49, 'MegaChonk', 'https://github.com/carteakey/megachonk', '64 GB di RAM DDR5'),
    ('mistral', 'RX 9070 XT', 44, 'Strata modificato', 'https://github.com/jordan01236/strata-nano', 'file a 3 bit'),
    ('mistral', 'RX 7800 XT', 52, 'RedStrata', 'https://github.com/dai8647/RedStrata', '96 GB di RAM DDR4'),
    ('mistral', 'RX 6900 XT', 68, 'Strata modificato', 'https://github.com/unixyo/nemochonk-rdna2-512k', ''),
    ('muse', 'RTX 4060 Ti 16 GB', 25, 'llama.cpp', 'https://github.com/la6su/muse-glimmer-4060ti-bench', 'file a 3 bit, senza bozze'),
    ('muse', 'RTX 4060 Ti 16 GB', 62, 'llama.cpp con DFlash-2', 'https://github.com/la6su/muse-glimmer-4060ti-bench', 'file a 3 bit'),
    ('muse', 'RTX 4090', 53, 'llama.cpp', 'https://github.com/adeism/muse-glimmer-1.5-30b-rtx4090-audit', 'senza bozze'),
    ('muse', 'RTX 3090', 111, 'Glimmer-3090', 'https://github.com/OrtariaCore/Glimmer-3090', 'con DFlash-2'),
    ('deepseek', 'RTX 3090', 44, 'Delta', 'https://github.com/musicurgy/delta-inference-engine', '128 GB di RAM'),
    ('qwen4', 'Instinct MI50 32 GB', 139, 'Ruby', 'https://github.com/G0ldd1/ruby-gfx906', 'a 150 W; 257 con le bozze'),
    ('qwen4', 'Instinct MI50 32 GB', 67, 'llama.cpp', 'https://github.com/G0ldd1/ruby-gfx906', 'a 190 W'),
    ('qwen4', 'Instinct MI50 32 GB', 90, 'Strata modificato', 'https://llamaperf.com/report/2aa35fc2-20ab-40d0-b985-a03483faaaf7', 'file a 6 bit'),
    ('mistral', 'Instinct MI50 32 GB', 66, 'Ruby', 'https://github.com/G0ldd1/ruby-gfx906', 'file a 2 bit'),
    ('mistral', 'Instinct MI50 32 GB', 55, 'llama.cpp', 'https://github.com/G0ldd1/ruby-gfx906', 'file a 2 bit'),
    ('muse', 'Instinct MI50 32 GB', 32, 'Ruby', 'https://github.com/G0ldd1/ruby-gfx906', '59 con le bozze'),
    ('muse', 'Instinct MI50 32 GB', 29, 'motore su misura', 'https://github.com/remiehneppo/muse-glimmer-1.5-gfx906', 'senza bozze'),
    ('inkling', 'Instinct MI50 32 GB', 92, 'Ruby', 'https://github.com/G0ldd1/ruby-gfx906', ''),
    ('inkling', 'Instinct MI50 32 GB', 28, 'llama.cpp', 'https://github.com/G0ldd1/ruby-gfx906/tree/main/models/inkling-2-mini', 'a 190 W'),
    ('inkling', 'Radeon Pro V620', 56, 'vLLM', 'https://llamaperf.com/report/81901eb9-d3e4-450c-9269-5938707e659c', ''),
    ('qwen4', 'Radeon Pro W7900', 54, 'llama.cpp', 'https://radeon-arena.com/zh/blog/model-qwen4-35b-a3b', ''),
    ('qwen4', 'Radeon Pro W7900', 99, 'Radiance', 'https://radeon-arena.com/zh/blog/model-qwen4-35b-a3b', 'senza bozze'),
    ('mini', 'Radeon Pro W7900', 125, 'llama.cpp', 'https://radeon-arena.com/blog/engine-llama-cpp/', ''),
    ('qwen4', 'Radeon AI PRO R9700', 57, 'llama.cpp', 'https://radeon-arena.com/zh/blog/model-qwen4-35b-a3b', ''),
    ('qwen4', 'Radeon AI PRO R9700', 188, 'Radiance', 'https://llamaperf.com/report/1a40602c-ac30-4d04-ad76-b4b6269032ae', 'con le bozze'),
    ('muse', 'Radeon AI PRO R9700', 55, 'Radiance', 'https://llamaperf.com/report/5df88013-1e72-4e38-bcc5-5923a4c17b37', ''),
    ('mistral', 'Radeon AI PRO R9700', 130, 'Radiance', 'https://llamaperf.com/report/9fc65829-e502-4970-8ad6-7a37355de496', ''),
    ('qwen4', 'Tesla P40', 42, 'Strata', 'https://llamaperf.com/report/cdf6f990-1744-472f-ba3c-020bb4abd2e5', 'chat da 260.000 token'),
    ('qwen4', 'Tesla P100', 23, 'llama.cpp', 'https://github.com/doteyeso-ops/qwen4-p100', 'senza cache degli esperti'),
    ('qwen4', 'Tesla P100', 100, 'Strata modificato', 'https://llamaperf.com/report/3659be41-7b8a-4407-a00c-ec1c8a5ce1fe', ''),
    ('mistral', 'Tesla P100', 66, 'Strata modificato', 'https://github.com/apple-t3a/strata-nano-p100', ''),
    ('qwen4', 'Tesla V100 16 GB', 78, 'Strata', 'https://github.com/Niko1221/Strata/pull/7774', ''),
    ('qwen4', 'Tesla V100 32 GB', 75, 'llama.cpp', 'https://www.reddit.com/r/LocalLLaMA/comments/1ycnndz/qwen435ba3b_4bit_needs_only_34_gb_of_vram_34_toks/', 'senza bozze'),
    ('qwen4', 'Tesla V100 32 GB', 204, 'volta-revival', 'https://github.com/ddominet/volta-revival-35B', 'con le bozze'),
    ('muse', 'Tesla V100 16 GB', 36, 'VoltaXceed', 'https://github.com/wjsghk7664/VoltaXceed-Dense', 'file a 4 bit, senza bozze'),
    ('muse', 'L4', 16, 'motore su misura', 'https://github.com/vblearnstowritecode/muse-glimmer-gpu', 'senza bozze'),
    ('mistral', 'RTX A6000', 132, 'chonk.cpp', 'https://github.com/V3sr/chonk.cpp', 'con le bozze'),
    ('mistral', 'RTX PRO 6000', 110, 'llama.cpp', 'https://github.com/lifeidle/mistral-5-nano-nemochonk-95b-benchmarks', 'senza bozze'),
]
MISURE_MAC = [
    ('qwen4', 'Mac M4 Pro', 51, 'llama.cpp', 'https://github.com/adityasinghborana/synapse', '24 GB'),
    ('qwen4', 'Mac M5 Max', 75, 'MLX', 'https://unsloth.ai/docs/models/qwen4', '128 GB'),
    ('qwen4', 'Mac M1 Pro', 28, 'llama.cpp', 'https://github.com/lifeidle/qwen4-35b-a3b-benchmarks/pull/5', '16 GB'),
    ('mistral', 'Mac M3 Max', 28, 'llama.cpp', 'https://huggingface.co/ox-ox/NemoChonk-Nano-95B-A7B-Preview-GGUF', '128 GB'),
    ('mistral', 'Mac M4 Max', 41, 'llama.cpp', 'https://huggingface.co/sh0wie/NemoChonk-Nano-95B-A7B-Preview-Q8_0-MXFP4-MTP-GGUF', '128 GB'),
    ('mistral', 'Mac M5 Pro', 44, 'chonk-girl', 'https://github.com/skeggsguy/chonk-girl', '64 GB'),
    ('muse', 'Mac M5 Pro', 18, 'llama.cpp', 'https://huggingface.co/datasets/pratikgx/muse-glimmer-15-30b-m5-pro-mac-mini-bench', '64 GB'),
    ('muse', 'Mac M5 Max', 28, 'llama.cpp', 'https://github.com/taharafiq/muse-metal', '128 GB'),
]

per_nome = {s["nome"]: s for s in schede}
for m in MODELLI:
    scelti = [p for p in parti if p["m"] == m["id"]]
    for campo, lib in (("file", "no"), ("libero", "si")):
        m[campo] = [{k: p[k] for k in ("repo", "sigla", "tot", "F", "E", "a", "D")} for p in scelti if p["lib"] == lib]
    if m.get("soloMotore"):
        m["file"], m["libero"] = [dict(repo="", sigla="", tot=270, F=0, E=0, a=0, D=0)], []

out = []
def misura(m, scheda, tps, motore, link, nota="", mac=False):
    s = per_nome.get(scheda)
    out.append(dict(m=m, scheda=scheda, tps=round(tps), motore=motore, link=link, nota=nota, marca="mac" if mac else s["marca"].lower(), vram=0 if mac else s["vram"], banda=0 if mac else s["banda"]))
for x in json.loads((F / "basalt.json").read_text()):
    nome = x["scheda"] if x["scheda"] in per_nome else f"{x['scheda']} {x['vram']} GB"
    if x["modello"] in CART and nome in per_nome and per_nome[nome]["vram"] == x["vram"]:
        m, cart = CART[x["modello"]]
        misura(m, nome, x["tps"], "Basalt", BASALT + cart, (f"mediana di {x['prove']} prove" if x["prove"] > 1 else "una prova") + (f", da {x['ram_min']} GB di RAM in su" if m == "deepseek" else ""))
for r in MISURE:
    misura(*r[:4], r[4].replace("STRATA/", STRATA), r[5])
for r in MISURE_MAC:
    misura(*r, mac=True)
(QUI / "dati.json").write_text(json.dumps(dict(modelli=MODELLI, schede=schede, mac=[dict(nome=n, banda=b, marca="mac", vram=0) for n, b in MAC], misure=out), ensure_ascii=False, indent=1))
print(len(MODELLI), "modelli,", len(schede), "schede,", len(out), "misure")
