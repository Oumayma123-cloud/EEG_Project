import re
with open('interface_cerveau_neonatal_vr.html', 'r', encoding='utf-8') as f:
    html = f.read()

lines = html.split('\n')
for i, line in enumerate(lines):
    match = re.search(r"getElementById\(['\"](.*?)['\"]\)", line)
    if match:
        id_name = match.group(1)
        if f'id="{id_name}"' not in html and f"id='{id_name}'" not in html:
            print(f'MISSING ID: {id_name} on line {i+1}')
