import json

nb_path = r"c:\Users\HP\OneDrive\Nouveau dossier\OneDrive\Desktop\EEG_Project\notebooks\05_evaluation_modele.ipynb"

with open(nb_path, "r", encoding="utf-8") as f:
    nb = json.load(f)

cells = nb["cells"]
print(f"Nombre de cellules: {len(cells)}")

for i, cell in enumerate(cells):
    src = cell.get("source", [])
    print(f"\n--- Cell {i} (type={cell['cell_type']}) ---")
    for j, line in enumerate(src):
        if any(k in line for k in ["y_pred", "classification_report", "THRESHOLD", "flatten", "y_prob"]):
            print(f"  Ligne {j}: {repr(line[:100])}")
