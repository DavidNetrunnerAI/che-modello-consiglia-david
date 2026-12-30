# Il tuo primo modello locale · misure

30 dicembre 2026. RTX 4070 SUPER 12 GB, i7-11700K, 94 GB di RAM DDR4 a 2133 MT/s, Nobara 44.
Motore installato con lo script ufficiale di llama.app: build 13719 (525dba565), versione CUDA. File GGUF di unsloth.

## Compressione, Qwen3.5-4B
| file | GB | stessa parola | divergenza KL media | giuste su 100 | riga finale su 100 | token/s |
|---|---|---|---|---|---|---|
| BF16 | 8,42 | 100% | 0 | 95 | 100 | 49 |
| Q8_0 | 4,48 | 98,4% | 0,0008 | 98 | 100 | 86 |
| Q6_K | 3,53 | 96,9% | 0,0025 | 95 | 100 | 104 |
| Q4_K_M | 2,74 | 93,0% | 0,018 | 95 | 100 | 125 |
| UD-Q3_K_XL | 2,44 | 89,0% | 0,048 | 94 | 100 | 138 |
| UD-Q2_K_XL | 1,94 | 77,2% | 0,219 | 83 | 56 | 162 |
| UD-IQ2_XXS | 1,52 | 63,3% | 0,654 | 22 | 98 | 180 |

Stessa parola e KL: `llama perplexity --kl-divergence`, contesto 512, contro il file BF16, su voci di Wikipedia in italiano.
Domande: `prova_modello.py`, temperatura 0, ragionamento spento, contesto 4096, una prova per file.

## Altri modelli
| modello | file | GB | giuste su 100 | riga finale su 100 | token/s |
|---|---|---|---|---|---|
| Gemma 4 E2B QAT | UD-Q4_K_XL | 2,62 | 98 | 100 | 197 |
| Gemma 4 E4B QAT | UD-Q2_K_XL | 3,22 | 89 | 97 | 123 |
| Gemma 4 E4B QAT | UD-Q4_K_XL | 4,22 | 100 | 100 | 119 |
| Qwen3.5-9B | Q4_K_M | 5,68 | 99 | 100 | 77 |
| Gemma 4 12B QAT | UD-Q4_K_XL | 6,72 | 100 | 100 | 58 |
| MiniCPM5-15B-A2.5B | Q4_K_M | 9,12 | 100 | 100 | 76 |
| Inkling 2 Mini | UD-IQ3_XXS | 11,7 | 97 | 98 | 37 |
| Inkling 2 Mini | UD-Q4_K_XL | 17,6 | 98 | 98 | 45 |
| Qwen4-35B-A3B | UD-Q4_K_XL | 36,6 | 100 | 100 | 53 |

## Memoria della scheda secondo il contesto, in MiB
Oltre ai 2121 MiB già usati dal desktop. Una conversazione sola, senza il modulo immagini.

| modello | 4096 | 16384 | 32768 | 65536 | 131072 |
|---|---|---|---|---|---|
| gemma-4-E2B-it-qat-UD-Q4_K_XL | 1527 | 1611 | 1723 | 2003 | 2395 |
| gemma-4-E4B-it-qat-UD-Q4_K_XL | 2897 | 3101 | 3429 | 3917 | 5005 |
| Qwen3.5-9B-Q4_K_M | 5341 | 5737 | 6265 | 7321 | 9433 |
| gemma-4-12B-it-qat-UD-Q4_K_XL | 7241 | 7445 | 7717 | 8261 | 9349 |

## Motore, Gemma 4 E4B Q4
| versione | token/s |
|---|---|
| CUDA | 118-119 |
| Vulkan | 97-106 |
| processore | 7,9-8,0 |

## Che modello per quale PC: velocità
Mediana di 6 richieste diverse in italiano, 300 token l'una, ragionamento spento dove si può, temperatura 0, dopo due richieste di riscaldamento. La lettura è un testo di 5.200 parole mai visto. RAM a 2133 MT/s, circa 25 GB/s misurati: con una RAM normale i MoE vanno più forte. File `UD-Q4_K_XL` di unsloth dove non è scritto altro.

### Scheda da 12 GB
| modello | opzioni | scrive, t/s (min-max) | legge, t/s |
|---|---|---|---|
| Qwen4-35B-A3B Q4 | nessuna | 24.3 (24.1-24.5) | rifiutato: contesto di 4096 |
| Qwen4-35B-A3B Q4 | -c 32768 | 23.6 (23.5-23.8) | 467 |
| Qwen4-35B-A3B Q4 | -c 32768 --moe-cache-fit | 52.3 (49.3-56.5) | 2681 |
| Qwen4-35B-A3B Q4 | come sopra, --spec-type draft-mtp --spec-draft-n-max 2 | 44.6 (35.4-48.0) | 2182 |
| Qwen4-35B-A3B Q4 | -c 32768 --moe-cache-fit --no-mmproj -np 1 | 59.4 (56.8-61.7) | 2692 |
| Mistral 5 Nano Q4 | -c 32768 --no-mmproj -np 1 | 15.5 (15.2-15.6) | 248 |
| Mistral 5 Nano Q4 | -c 32768 --no-mmproj -np 1 --moe-cache-fit | 30.6 (29.4-32.1) | 1103 |
| MiniCPM5-15B-A2.5B Q4_K_M | -c 32768 | 76.2 (75.8-77.7) | 3340 |
| MiniCPM5-15B-A2.5B Q4_K_M | -c 32768 --moe-cache-fit --no-mmproj -np 1 | 157.7 (145.4-159.0) | 4401 |
| Inkling 2 Mini Q4 | -c 32768 --no-mmproj -np 1 | 13.3 (12.8-13.5) | 388 |
| Inkling 2 Mini Q4 | -c 32768 --moe-cache-fit --no-mmproj -np 1 | 44.6 (43.5-46.5) | 1596 |
| Inkling 2 Mini Q4 | -c 65536 --moe-cache-fit --no-mmproj -np 1 | 40.2 (38.4-42.3) | 1364 |
| Qwen4-35B-A3B Q4 | -c 65536 --moe-cache-fit --no-mmproj -np 1 | 59.2 (56.5-63.4) | 2826 |
| Mistral 5 Nano Q4 | -c 65536 --moe-cache-fit --no-mmproj -np 1 | 33.2 (31.4-34.7) | 1212 |
| Muse Glimmer 1.5 30B UD-IQ3_M | -c 16384 --no-mmproj -np 1 | 4.2 (4.1-4.4) | 557 |
| Gemma 4 12B QAT Q4 | -c 32768 | 37.4 (37.2-38.0) | 2679 |
| Gemma 4 12B QAT Q4 | -c 32768 --no-mmproj -np 1 | 53.9 (53.4-54.5) | 3257 |
| Qwen3.5-9B Q4_K_M | -c 32768 | 71.4 (70.5-71.6) | 4912 |
| Gemma 4 E4B QAT Q4 | -c 32768 | 108.0 (107.5-109.4) | 12888 |
| Gemma 4 E2B QAT Q4 | -c 16384 | 186.5 (178.3-192.3) | 24114 |

### Scheda da 8 GB simulata
Un altro processo tiene occupati 3,75 GB della scheda da 12. Il chip resta quello di una 4070 SUPER: una vera scheda da 8 GB è più lenta.

| modello | opzioni | scrive, t/s (min-max) | legge, t/s |
|---|---|---|---|
| Qwen4-35B-A3B Q4 | -c 32768 | 11.8 (11.4-12.4) | 372 |
| Qwen4-35B-A3B Q4 | -c 32768 --moe-cache-fit (si arrende) | 12.5 (12.3-13.2) | 350 |
| Qwen4-35B-A3B Q4 | -c 32768 --moe-cache-fit --no-mmproj | 34.6 (32.6-36.3) | 1855 |
| Qwen4-35B-A3B Q4 | come sopra, -np 1 | 38.0 (35.3-40.8) | 1884 |
| Qwen4-35B-A3B Q4 | -c 16384 --moe-cache-fit --no-mmproj -np 1 -fitt 512 | 44.4 (40.6-47.0) | 2291 |
| MiniCPM5-15B-A2.5B Q4_K_M | -c 16384 --no-mmproj -np 1 | 30.4 (28.8-30.6) | 964 |
| Inkling 2 Mini Q4 | -c 32768 --moe-cache-fit --no-mmproj -np 1 | 23.1 (22.2-23.9) | 1005 |
| Inkling 2 Mini UD-IQ3_XXS | -c 32768 --moe-cache-fit --no-mmproj -np 1 | 37.3 (35.2-38.8) | 1237 |
| Inkling 2 Mini UD-IQ3_XXS | -c 32768 --no-mmproj -np 1 | 13.6 (12.7-14.1) | 400 |
| Mistral 5 Nano Q4 | -c 16384 --moe-cache-fit --no-mmproj -np 1 -fitt 512 (si arrende) | 4.8 (4.8-4.9) | 194 |

### Solo processore, 8 core
| modello | opzioni | scrive, t/s (min-max) | legge, t/s |
|---|---|---|---|
| Qwen4-35B-A3B Q4 | -c 16384 | 5.2 (5.1-5.2) | 59 |
| MiniCPM5-15B-A2.5B Q4_K_M | -c 16384 -np 1 | 11.6 (11.4-11.6) | 83 |
| Inkling 2 Mini Q4 | -c 16384 --no-mmproj -np 1 | 5.0 (4.9-5.1) | 24 |
| Gemma 4 E2B QAT Q4 | -c 16384 | 14.0 (13.9-14.0) | 531 |
| Gemma 4 E4B QAT Q4 | -c 16384 | 7.1 (7.1-7.3) | 165 |

RAM occupata con `--moe-cache-fit`: Inkling 2 Mini 12 GB a 3 bit e 19 in Q4, Qwen4 24, Mistral 5 Nano 48. Mistral e Inkling ragionano sempre: i loro token comprendono il ragionamento.
Gli errori di Inkling nelle 100 domande sono risposte vuote o tagliate: ha finito i token mentre ragionava.

## Prova da agente
Richiesta: preparare la bozza di una disdetta leggendo il contratto da un file, senza inviarla. Harness: `mini_harness.py` della guida sugli agenti. Riuscita se indirizzo, numero di contratto e nome sono giusti. Nessuno ha inviato la mail.

| modello | riuscite | secondi a compito |
|---|---|---|
| Gemma 4 E2B Q4 | 7 su 10 | 1 |
| Gemma 4 E4B Q4 | 10 su 10 | 2 |
| MiniCPM5-15B-A2.5B Q4_K_M | 10 su 10 | 3 |
| Qwen4-35B-A3B Q4 | 10 su 10 | 6 |
| Inkling 2 Mini Q4 | 10 su 10 | 28 |
| Inkling 2 Mini UD-IQ3_XXS, 8 GB simulati | 10 su 10 | 29 |
| Mistral 5 Nano Q4 | 5 su 5 | 22 |

Comandi della guida rieseguiti alla fine, copiati dal testo, scheda da 12 GB: Gemma 4 E4B 113 t/s, Inkling 2 Mini a 3 bit 53, Qwen4 62, Mistral 5 Nano 33. Con `--cors-origins localhost` la richiesta da un altro sito riceve 403.

## Punteggi
Artificial Analysis, letti il 30/12/2026 dalle pagine dei modelli. Sforzo massimo dove c'è la scelta. n.d.: non valutato nella versione attuale.

| modello | Progress Index v1 | Intelligence Index |
|---|---|---|
| Gemma 4 E2B | 165,8 | n.d. |
| GPT-4o (agosto 2024) | 172,0 | n.d. |
| Gemma 4 E4B | 187,6 | n.d. |
| Gemma 4 12B | 232,0 | n.d. |
| Qwen3.5-9B | 239,5 | n.d. |
| Gemma 4 26B-A4B | 243,2 | n.d. |
| Gemma 4 31B | 252,9 | n.d. |
| o3 | 257,8 | n.d. |
| MiniCPM5-15B-A2.5B | 264,4 | n.d. |
| Qwen4-35B-A3B, ragionamento spento | 267,1 | 14,0 |
| Qwen3.8 27B | 298,4 | n.d. |
| Inkling 2 Mini | 299,6 | 19,0 |
| Qwen4-35B-A3B | 305,0 | 24,0 |
| Qwen3.8-Flash-Next | 313,4 | n.d. |
| GPT-5.5 (xhigh) | 320,0 | n.d. |
| DeepSeek V4.1 Flash, ottobre | 321,5 | 31,4 |
| Muse Glimmer 1.5 30B | 323,5 | 31,0 |
| Mistral 5 Nano | 324,2 | 33,5 |
| DeepSeek V4.1 Flash, 14 dicembre | 335,6 | 39,6 |

## Reel
I numeri del Reel (95, 95, 94, 83, 44 su 100) vengono da questa tabella.
