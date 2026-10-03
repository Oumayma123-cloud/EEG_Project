import json

nb_path = r"c:\Users\HP\OneDrive\Nouveau dossier\OneDrive\Desktop\EEG_Project\notebooks\05_evaluation_modele.ipynb"

try:
    with open(nb_path, "r", encoding="utf-8") as f:
        nb = json.load(f)

    changed = False
    for cell in nb.get("cells", []):
        if cell.get("cell_type") == "code":
            source = cell.get("source", [])
            for i in range(len(source)):
                if "y_pred = (y_prob > THRESHOLD).astype(int)" in source[i] and "flatten" not in source[i]:
                    source[i] = source[i].replace("y_pred = (y_prob > THRESHOLD).astype(int)", "y_pred = (y_prob > THRESHOLD).astype(int).flatten()")
                    changed = True

    if changed:
        with open(nb_path, "w", encoding="utf-8") as f:
            json.dump(nb, f, indent=1, ensure_ascii=False)
        print("Notebook successfully updated.")
    else:
        print("No changes needed or line not found.")
except Exception as e:
    print(f"Error: {e}")
