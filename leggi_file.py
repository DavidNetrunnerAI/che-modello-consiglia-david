"""leggi_file.py LISTA USCITA: dalle intestazioni GGUF dei file in lista ricava F (sempre), E (esperti), a (quota letta per token), D (tabella su disco)."""
import json,pathlib,subprocess,sys,re,urllib.request
STIMA=str(pathlib.Path(__file__).resolve().parent/'stima_token.py')
def manifesto(r,t):
    d=json.load(urllib.request.urlopen(urllib.request.Request(f'https://huggingface.co/v2/{r}/manifests/{t}',headers={'User-Agent':'llama-cpp','Accept':'application/json'}),timeout=40)); return d['ggufFile']['rfilename']
out=[]
for l in open(sys.argv[1]):
    if not l.strip(): continue
    mid,lib,rep,sig=l.split()
    try:
        f=manifesto(rep,sig); u=f'https://huggingface.co/{rep}/resolve/main/{f}'
        o=subprocess.run(['python3',STIMA,u,'--ram','25','--vram','450'],capture_output=True,text=True,timeout=200).stdout
        tot=float(re.search(r'modello da ([\d.]+) GB',o)[1]); e=re.search(r'esperti sono ([\d.]+) GB',o); a=re.search(r'MoE: (\d+) esperti su (\d+)',o)
        righe=[x.split() for x in o.split('\n') if re.match(r'\s+\d+\s+[\d.]+\s+[\d.]+\s+[\d.]+',x)]
        if e:
            E=float(e[1]); F=float(righe[0][1]); q=int(a[1])/int(a[2]); D=max(0,round(tot-E-F,2))
        else:
            E=0; q=0; F=float(righe[-1][1]) if righe else tot; D=max(0,round(tot-F,2))
        out.append(dict(m=mid,lib=lib,repo=rep,sigla=sig,tot=tot,F=F,E=E,a=round(q,4),D=D)); print(out[-1],flush=True)
    except Exception as x: print('ERR',l.strip(),x,flush=True)
json.dump(out,open(sys.argv[2],'w'),indent=0)
