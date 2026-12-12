import os, sys, subprocess, base64, json, re
RAW, OUT = sys.argv[1], sys.argv[2]
ST = {'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
DUR = {'piano':3.6,'harp':3.0,'guitar-acoustic':3.0,'guitar-nylon':3.0,'guitar-electric':3.0,'bass-electric':2.6,'xylophone':1.6}
def midi(n):
    m = re.fullmatch(r'([A-G])(s?)(\d)', n)
    return None if not m else (int(m[3])+1)*12 + ST[m[1]] + (1 if m[2] else 0)
for inst in sorted(os.listdir(RAW)):
    files = [(midi(f[:-4]), f) for f in os.listdir(os.path.join(RAW, inst)) if f.endswith('.mp3')]
    files = sorted((m, f) for m, f in files if m is not None)
    keep, last = [], -99
    for i, (m, f) in enumerate(files):
        if m - last >= 3 or i == len(files) - 1:
            keep.append((m, f)); last = m
    T = DUR.get(inst, 3.0)
    data = {}
    for m, f in keep:
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(RAW, inst, f), '-af',
            f'atrim=0:{T},afade=t=out:st={T-0.25}:d=0.25', '-ac', '1', '-ar', '44100',
            '-c:a', 'libmp3lame', '-b:a', '64k', '-f', 'mp3', '-'], capture_output=True, check=True)
        data[str(m)] = base64.b64encode(r.stdout).decode()
    js = '(window.BACHORDVIEW_SAMPLES=window.BACHORDVIEW_SAMPLES||{})[' + json.dumps(inst) + ']=' + json.dumps(data, separators=(',', ':')) + ';\n'
    open(os.path.join(OUT, inst + '.js'), 'w').write(js)
    print(inst, len(keep), round(len(js)/1e6, 2), 'MB', [m for m, _ in keep][:3], '...')
