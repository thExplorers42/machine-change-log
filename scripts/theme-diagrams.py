"""Writes the theme of submission/THEME.md into every Mermaid diagram (README, USAGE-E2E, submission/diagrams).
Safe to run again. Then render with scripts/render-diagrams.sh. Run: python3 scripts/theme-diagrams.py"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONT = 'Atlassian Sans, Inter, Segoe UI, Helvetica Neue, Arial'  # Mermaid drops theme values with a hyphen in them
INK, SUBTLE, LINE, BORDER = '#292A2E', '#505258', '#6B6E76', '#DDDEE1'
THEME = {
    'fontFamily': FONT, 'fontSize': '16px', 'background': '#FFFFFF', 'textColor': INK, 'lineColor': LINE,
    'primaryColor': '#E9F2FE', 'primaryBorderColor': '#1868DB', 'primaryTextColor': INK,
    'secondaryColor': '#FFF5DB', 'secondaryBorderColor': '#E06C00', 'secondaryTextColor': INK,
    'tertiaryColor': '#F8F8F8', 'tertiaryBorderColor': BORDER, 'tertiaryTextColor': INK,
    'clusterBkg': '#F8F8F8', 'clusterBorder': BORDER, 'titleColor': SUBTLE, 'edgeLabelBackground': '#FFFFFF',
    'transitionColor': LINE, 'transitionLabelColor': SUBTLE, 'stateLabelColor': INK, 'labelBackgroundColor': '#FFFFFF',
}
CLASSES = {'app': ('#E9F2FE', '#1868DB'), 'person': ('#FFF5DB', '#E06C00'), 'done': ('#EFFFD6', '#6A9A23'),
           'atl': ('#FFFFFF', '#505258'), 'existing': ('#F8F8F8', '#6B6E76'), 'restore': ('#FFECEB', '#C9372C')}
# Diagram kind -> which boxes get which class
FLOW = {'app': 'compare,record', 'person': 'change,safety,program', 'existing': 'backup', 'done': 'restore,baseline'}
ARCH = {'app': 'intake,engine,store,hooks,ui,actions', 'person': 'owner,approver', 'existing': 'script,client', 'atl': 'jsm,rovo,mcp'}
STATE = {'person': 'review,waiting', 'restore': 'restore', 'done': 'accepted,restored'}


def theme(src):
    kind = STATE if 'stateDiagram' in src else ARCH if 'subgraph' in src else FLOW
    flow = {}
    m = re.match(r'%%\{init: (.*?)\}%%\n', src)
    if m:
        flow = json.loads(m[1]).get('flowchart', {})
        src = src[m.end():]
    init = {'theme': 'base', **({'flowchart': flow} if flow else {}), 'themeVariables': THEME}
    keep = [l for l in src.rstrip().split('\n') if not re.match(r'\s*(classDef|class|style) ', l)]
    while not keep[-1].strip():
        keep.pop()
    extra = [f'    classDef {c} fill:{CLASSES[c][0]},stroke:{CLASSES[c][1]},color:{INK}' for c in kind]
    extra += [f'    class {boxes} {c}' for c, boxes in kind.items()]
    if kind is ARCH:
        extra += [f'    style {g} fill:#F8F8F8,stroke:{BORDER},color:{SUBTLE}' for g in ('outside', 'forge', 'atlassian')]
    return '%%{init: ' + json.dumps(init) + '}%%\n' + '\n'.join(keep) + '\n\n' + '\n'.join(extra) + '\n'


for f in sorted((ROOT / 'submission/diagrams').glob('*.mmd')):
    f.write_text(theme(f.read_text()))
for name in ('README.md', 'USAGE-E2E.md'):
    p = ROOT / name
    p.write_text(re.sub(r'(```mermaid\n)(.*?)(```)', lambda m: m[1] + theme(m[2]) + m[3], p.read_text(), flags=re.S))
print('themed')
