import re
with open('interface_cerveau_neonatal_vr.html', 'r', encoding='utf-8') as f:
    html = f.read()

lines = html.split('\n')
path = []
for i, l in enumerate(lines):
    if '<div' in l:
        m = re.search(r'id=[\'\"]([^\'\"]+)[\'\"]', l)
        path.append(m.group(1) if m else 'div')
    if 'id="view-parent"' in l:
        print('PATH:', ' -> '.join(path))
        break
    if '</div' in l:
        if path: path.pop()
