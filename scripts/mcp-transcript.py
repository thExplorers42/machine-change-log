"""Turns a headless Claude Code run (stream-json) into a readable transcript for submission/proof/mcp-agent-run.md.

Every tool call and the answers are kept as they were; long tool results are cut, and people's names (from
MCL_MASK_NAMES, comma-separated) and site hosts are replaced.
Run: MCL_MASK_NAMES="..." python3 scripts/mcp-transcript.py <question> <run.jsonl> [<question> <run.jsonl> ...]
"""
import json
import os
import re
import sys

NAMES = [n.strip() for n in os.environ.get('MCL_MASK_NAMES', '').split(',') if n.strip()]


def clean(text):
    for n in NAMES:
        text = text.replace(n, '(name)')
    return re.sub(r'[a-z0-9-]+\.atlassian\.net', '(site)', text)


args = sys.argv[1:]
for question, path in zip(args[::2], args[1::2]):
    print(f'## "{question}"\n')
    for line in open(path):
        m = json.loads(line)
        if m.get('type') == 'system' and m.get('subtype') == 'init':
            print(f"Claude Code {m.get('claude_code_version', '')}, model `{m.get('model')}`\n")
        if m.get('type') not in ('assistant', 'user') or not isinstance(m['message']['content'], list):
            continue
        for c in m['message']['content']:
            if c['type'] == 'tool_use' and c['name'] != 'ToolSearch':
                name = c['name'].replace('mcp__robot-log__', '')
                print(f"**{'Skill' if name == 'Skill' else 'Tool'}** `{c['input'].get('skill') if name == 'Skill' else name + ' ' + json.dumps(c['input'])}`\n")
            elif c['type'] == 'tool_result':
                body = c['content'] if isinstance(c['content'], str) else ''.join(x.get('text', '') for x in c['content'])
                if body.startswith('{'):
                    body = clean(body)
                    print(f"```json\n{body[:700]}{' …' if len(body) > 700 else ''}\n```\n")
        if m['type'] == 'assistant':
            for c in m['message']['content']:
                if c['type'] == 'text' and c['text'].strip():
                    print('**Claude:**\n\n' + '\n'.join('> ' + x for x in clean(c['text']).splitlines()) + '\n')
