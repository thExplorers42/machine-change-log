#!/usr/bin/env python3
"""Narration clips from Azure AI Foundry gpt-4o-mini-tts, one per beat (src/narration.json -> raw/audio/<id>.mp3).
The key comes from ~/.config/azure-burst/foundry.env and is never printed.  tts.py [ids...]"""
import json, os, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), 'raw', 'audio')
env = {}
for line in open(os.path.expanduser('~/.config/azure-burst/foundry.env')):
    line = line.strip()
    if '=' in line and not line.startswith('#'):
        k, v = line.split('=', 1)
        env[k.replace('export ', '').strip()] = v.strip().strip('"').strip("'")
base_url, key = env['AZURE_FOUNDRY_OPENAI_V1'], env['AZURE_FOUNDRY_KEY']
cfg = json.load(open(os.path.join(HERE, 'narration.json')))
want = set(sys.argv[1:])
os.makedirs(OUT, exist_ok=True)
for b in cfg['beats']:
    if want and b['id'] not in want:
        continue
    body = {'model': cfg['model'], 'voice': cfg['voice'], 'input': b['text'].replace(' ... ', ' ... '),
            'instructions': cfg['base'] + ' ' + b['tone'], 'response_format': 'mp3'}
    data = None
    for attempt in range(4):
        req = urllib.request.Request(base_url + 'audio/speech', data=json.dumps(body).encode(),
                                     headers={'api-key': key, 'content-type': 'application/json'})
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                data = r.read()
            break
        except Exception as e:
            print(b['id'], 'attempt', attempt + 1, 'failed:', type(e).__name__, flush=True)
    if data is None:
        sys.exit('TTS failed for ' + b['id'])
    p = os.path.join(OUT, b['id'] + '.mp3')
    open(p, 'wb').write(data)
    print(b['id'], len(data), 'bytes', flush=True)
