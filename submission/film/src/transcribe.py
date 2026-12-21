#!/usr/bin/env python3
"""Speech to text QC with Azure AI Foundry gpt-4o-transcribe-diarize. transcribe.py <audio files...>
The key comes from ~/.config/azure-burst/foundry.env and is never printed."""
import json, os, sys, time, uuid, urllib.request, urllib.error

env = {}
for line in open(os.path.expanduser('~/.config/azure-burst/foundry.env')):
    line = line.strip()
    if '=' in line and not line.startswith('#'):
        k, v = line.split('=', 1)
        env[k.replace('export ', '').strip()] = v.strip().strip('"').strip("'")
url = (f"https://{env['AZURE_FOUNDRY_RESOURCE']}.openai.azure.com/openai/deployments/gpt-4o-transcribe-diarize/"
       "audio/transcriptions?api-version=2025-04-01-preview")
for path in sys.argv[1:]:
    b = uuid.uuid4().hex
    parts = []
    for k, v in (('response_format', 'json'), ('chunking_strategy', 'auto')):
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    ext = os.path.splitext(path)[1].lstrip('.')
    parts.append(f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="a.{ext}"\r\nContent-Type: {'audio/mpeg' if ext == 'mp3' else 'audio/' + ext}\r\n\r\n'.encode()
                 + open(path, 'rb').read() + b'\r\n')
    parts.append(f'--{b}--\r\n'.encode())
    req = urllib.request.Request(url, data=b''.join(parts), headers={'api-key': env['AZURE_FOUNDRY_KEY'],
                                 'content-type': f'multipart/form-data; boundary={b}'})
    d = None
    for attempt in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(req.full_url, data=req.data, headers=dict(req.header_items())), timeout=300) as r:
                d = json.loads(r.read())
            break
        except urllib.error.HTTPError as e:
            print(os.path.basename(path), '| attempt', attempt + 1, 'HTTP', e.code, flush=True)
            time.sleep(5)
        except (TimeoutError, urllib.error.URLError, ConnectionError) as e:
            print(os.path.basename(path), '| attempt', attempt + 1, type(e).__name__, flush=True)
            time.sleep(5)
    if d is None:
        continue
    print(os.path.basename(path), '|', d.get('text', d), flush=True)
