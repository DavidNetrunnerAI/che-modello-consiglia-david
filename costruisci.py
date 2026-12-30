#!/usr/bin/env python3
"""costruisci.py: unisce pagina.html, motore.js, pagina.js, dati.json e i caratteri in un solo file da scaricare.
Uso: <venv con fonttools e brotli> costruisci.py"""
import base64
import html
import json
import pathlib
import re
import subprocess
import tempfile

QUI = pathlib.Path(__file__).resolve().parent
FUORI = QUI / "index.html"
COPIA = QUI.parent / "Officina"          # sul mio PC: qui stanno gli allegati della guida
CARATTERI = [("InterD", 500, "/usr/share/fonts/rsms-inter-fonts/Inter-Medium.ttf"), ("InterD", 700, "/usr/share/fonts/rsms-inter-fonts/Inter-Bold.ttf"),
             ("InterD", 900, "/usr/share/fonts/rsms-inter-fonts/Inter-Black.ttf"), ("MonoD", 400, "/usr/share/fonts/google-noto/NotoSansMono-Regular.ttf")]
WIN = ('$m=@(Get-CimInstance Win32_PhysicalMemory); "DAVID|$((Get-CimInstance Win32_VideoController).Name -join \';\')|'
       '$([math]::Round(($m|measure Capacity -Sum).Sum/1GB))|$($m[0].SMBIOSMemoryType)|$($m[0].ConfiguredClockSpeed)|$([math]::Round((Get-PSDrive C).Free/1GB))"')
LIN = ("echo \"DAVID|$(lspci | grep -E 'VGA|3D|Display' | sed 's/.*: //' | paste -sd';')|"
       "$(awk '/MemTotal/{printf \"%.0f\",$2/1048576}' /proc/meminfo)|||$(df -BG --output=avail ~ | tail -1 | tr -dc 0-9)\"")
MAC = ("echo \"DAVID|$(sysctl -n machdep.cpu.brand_string)|$(($(sysctl -n hw.memsize)/1073741824))|||$(df -g ~ | awk 'NR==2{print $4}')\"")

css = ""
with tempfile.TemporaryDirectory() as t:
    for i, (fam, peso, f) in enumerate(CARATTERI):
        o = f"{t}/{i}.woff2"
        subprocess.run([str(pathlib.Path(__import__("sys").executable).parent / "pyftsubset"), f, "--unicodes=U+0020-007E,U+00A0-00FF,U+2011,U+2018-201D,U+2026,U+00B7", "--flavor=woff2",
                        "--layout-features=kern,liga", f"--output-file={o}"], check=True)
        css += f"@font-face{{font-family:{fam};font-weight:{peso};src:url(data:font/woff2;base64,{base64.b64encode(pathlib.Path(o).read_bytes()).decode()}) format('woff2')}}\n"

prova = subprocess.run(["node", str(QUI / "prova_motore.js")], capture_output=True, text=True, check=True).stdout
n, med, mas = re.search(r"altri n (\d+) errore mediano (\d+)% massimo (\d+)%", prova).groups()
motore = re.sub(r"\nif \(typeof module.*\n?$", "\n", (QUI / "motore.js").read_text())
dati = json.dumps(json.loads((QUI / "dati.json").read_text()), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
testo = (QUI / "pagina.html").read_text()
for chiave, valore in {"/*FONT*/": css, "/*MOTORE*/": motore, "/*DATI*/": dati, "/*PAGINA*/": (QUI / "pagina.js").read_text(), "/*WIN*/": html.escape(WIN), "/*LIN*/": html.escape(LIN),
                       "/*MAC*/": html.escape(MAC), "/*NALTRI*/": n, "/*MEDIANO*/": med, "/*MASSIMO*/": mas}.items():
    assert testo.count(chiave) == 1, chiave
    testo = testo.replace(chiave, valore)
FUORI.write_text(testo)
if COPIA.is_dir():
    (COPIA / "che-modello-consiglia-david.html").write_text(testo)
    (QUI / "misure.md").write_text((COPIA / "primo-modello-misure.md").read_text())
print(FUORI, len(testo) // 1024, "KB | altri:", n, "misure, mediano", med, "% massimo", mas, "%")
