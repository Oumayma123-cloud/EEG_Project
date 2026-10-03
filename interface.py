import streamlit as st
import plotly.graph_objects as go
import numpy as np
from PIL import Image
import json
import os

# ================= CONFIG =================
st.set_page_config(page_title="EEG Brain Interface", layout="wide")

# ================= STYLE ================= (thème EEG / santé néonatale)
st.markdown("""
<style>
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700&display=swap');
.stApp { background: linear-gradient(165deg, #e0f2f7 0%, #e8f5e9 30%, #f1f8e9 60%, #e3f2fd 100%); }
.main .block-container { padding-top: 1rem; }
h1 { text-align:center; color:#0066cc; font-family: 'Outfit', sans-serif; }
h2, h3 { color:#1a365d; }
[data-testid="stMetricValue"] { color: #1a365d; }
div[data-testid="stExpander"] { background: rgba(255,255,255,0.9); border-radius: 8px; }
[data-testid="stHorizontalBlock"] { background: rgba(255,255,255,0.7); padding: 16px; border-radius: 12px; margin-bottom: 12px; }
</style>
""", unsafe_allow_html=True)
st.markdown("<h1>🧠 Détection des Crises EEG</h1>", unsafe_allow_html=True)

# ================= MODE AFFICHAGE (2D / 3D / VR) =================
affichage = st.radio(
    "**Mode visualisation**",
    ["2D Classique", "3D Immersif", "Réalité Virtuelle"],
    horizontal=True,
    help="2D: carte plate | 3D: cerveau interactif rotatif | VR: expérience casque"
)
st.markdown("---")

# ================= LOAD DATA =================
JSON_PATH = r"C:\Users\HP\OneDrive\Nouveau dossier\OneDrive\Desktop\system-agent\agents_java\segments_stockes.json"
with open(JSON_PATH, "r", encoding="utf-8") as f:
    data = json.load(f)

# ================= KPIs =================
total = len(data)
crit = sum(1 for d in data if d.get("urgence") == "CRITIQUE")
moy = sum(1 for d in data if d.get("urgence") == "MOYEN")
normal = sum(1 for d in data if d.get("urgence") == "NORMAL")

c1, c2, c3, c4 = st.columns(4)
c1.metric("Total", total)
c2.metric("🔴 Critique", crit)
c3.metric("🟠 Moyen", moy)
c4.metric("🟢 Normal", normal)

# ================= GRAPHIQUES =================
st.markdown("---")
st.subheader("📊 Visualisations des données")
col1, col2 = st.columns(2)
with col1:
    fig_bar = go.Figure(data=[
        go.Bar(x=["NORMAL", "MOYEN", "CRITIQUE"], y=[normal, moy, crit],
               marker_color=["#2e7d32", "#ef6c00", "#c62828"],
               text=[normal, moy, crit], textposition="auto")
    ])
    fig_bar.update_layout(
        title="Répartition par urgence", height=280,
        margin=dict(l=20, r=20, t=40, b=20),
        paper_bgcolor="rgba(255,255,255,0.9)", plot_bgcolor="rgba(255,255,255,0.5)",
        xaxis=dict(gridcolor="rgba(0,0,0,0.05)"),
        yaxis=dict(gridcolor="rgba(0,0,0,0.05)")
    )
    st.plotly_chart(fig_bar, use_container_width=True)
with col2:
    probs = [d.get("probability", d.get("probabilite", 0)) for d in data]
    bins = 12
    hist = [0] * bins
    for p in probs:
        i = min(int(p * bins), bins - 1)
        hist[i] += 1
    fig_hist = go.Figure(data=[
        go.Bar(x=[f"{i/bins*100:.0f}-{(i+1)/bins*100:.0f}%" for i in range(bins)], y=hist,
               marker_color=["#1b5e20","#2e7d32","#43a047","#66bb6a","#81c784","#a5d6a7","#c8e6c9","#ef9a9a","#e57373","#ef5350","#d32f2f","#c62828"][:bins])
    ])
    fig_hist.update_layout(
        title="Distribution des probabilités", height=280,
        margin=dict(l=20, r=20, t=40, b=20),
        paper_bgcolor="rgba(255,255,255,0.9)", plot_bgcolor="rgba(255,255,255,0.5)",
        xaxis=dict(gridcolor="rgba(0,0,0,0.05)"), yaxis=dict(gridcolor="rgba(0,0,0,0.05)")
    )
    st.plotly_chart(fig_hist, use_container_width=True)

sample = min(800, len(data))
probs_evo = [data[i].get("probability", data[i].get("probabilite", 0)) * 100 for i in range(sample)]
fig_evo = go.Figure(data=[
    go.Scatter(x=list(range(sample)), y=probs_evo, mode="lines",
               line=dict(color="#0066cc", width=1.5))
])
fig_evo.update_layout(
    title="Évolution des probabilités (couleur = urgence)", height=250,
    margin=dict(l=20, r=20, t=40, b=20),
    paper_bgcolor="rgba(255,255,255,0.9)", plot_bgcolor="rgba(255,255,255,0.5)",
    xaxis=dict(title="Segment", gridcolor="rgba(0,0,0,0.05)"),
    yaxis=dict(title="Probabilité %", gridcolor="rgba(0,0,0,0.05)")
)
st.plotly_chart(fig_evo, use_container_width=True)
st.markdown("---")

# ================= DIMENSIONS + CERVEAU =================
WIDTH = 1000
HEIGHT = 800
BRAIN_CENTER_X = WIDTH / 2
BRAIN_CENTER_Y = HEIGHT / 2 + 20

st.subheader("🧠 Cartographie des zones cérébrales")

# ================= VUE 2D CLASSIQUE =================
if affichage == "2D Classique":
    fig = go.Figure()
    img = None
    try:
        brain_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "brain.png")
        if os.path.exists(brain_path):
            img = Image.open(brain_path)
    except Exception:
        img = None

    if img is not None:
        fig.add_layout_image(
            dict(
                source=img,
                x=BRAIN_CENTER_X,
                y=BRAIN_CENTER_Y,
                sizex=900,
                sizey=540,
                xref="x",
                yref="y",
                xanchor="center",
                yanchor="middle",
                layer="below"
            )
        )
    else:
        # Fallback : forme cerveau stylisée (cercle) si brain.png manquant
        fig.add_shape(
            type="circle",
            x0=BRAIN_CENTER_X - 350, y0=BRAIN_CENTER_Y - 200,
            x1=BRAIN_CENTER_X + 350, y1=BRAIN_CENTER_Y + 200,
            fillcolor="rgba(22, 33, 62, 0.7)",
            line=dict(color="#0f3460", width=2)
        )
    fig.add_shape(
        type="circle",
        x0=BRAIN_CENTER_X - 4, y0=BRAIN_CENTER_Y - 4,
        x1=BRAIN_CENTER_X + 4, y1=BRAIN_CENTER_Y + 4,
        fillcolor="rgba(0,0,255,0.8)", line_color="rgba(0,0,255,1)"
    )
    offsets = [
        (-180, 20), (-120, 40), (-60, 30), (0, 35), (60, 30), (120, 20), (180, 5),
        (-150, -20), (-90, -40), (-30, -45), (30, -45), (90, -40), (150, -20),
        (-120, -70), (-60, -80), (0, -85), (60, -80), (120, -70)
    ]
    if len(data) == 1:
        offsets = [(0, 0)]
    for i, d in enumerate(data):
        if i >= len(offsets):
            pos = offsets[i % len(offsets)]
        else:
            pos = offsets[i]
        x = BRAIN_CENTER_X + pos[0]
        y = BRAIN_CENTER_Y + pos[1]
        urgence = d.get("urgence", "NORMAL")
        if urgence == "CRITIQUE":
            color = "rgba(255,0,0,0.7)"
            radius = 24 if len(data) == 1 else 18
        elif urgence == "MOYEN":
            color = "rgba(255,165,0,0.7)"
            radius = 20 if len(data) == 1 else 14
        else:
            color = "rgba(0,255,0,0.7)"
            radius = 18 if len(data) == 1 else 12
        fig.add_shape(
            type="circle",
            x0=x - radius, y0=y - radius, x1=x + radius, y1=y + radius,
            fillcolor=color, line_color=color
        )
        fig.add_shape(
            type="circle",
            x0=x - (radius + 8), y0=y - (radius + 8), x1=x + (radius + 8), y1=y + (radius + 8),
            fillcolor=color, opacity=0.2, line_color=color
        )
    fig.update_layout(width=WIDTH, height=HEIGHT, margin=dict(l=10, r=10, t=10, b=10))
    fig.update_xaxes(range=[0, WIDTH], autorange=False, visible=False)
    fig.update_yaxes(range=[0, HEIGHT], autorange=False, visible=False)
    st.plotly_chart(fig, use_container_width=True)

# ================= VUE 3D IMMERSIVE =================
elif affichage == "3D Immersif":
    # Sphère du cerveau (points sur une sphère)
    u = np.linspace(0, 2 * np.pi, 30)
    v = np.linspace(0, np.pi, 20)
    r = 1.0
    x_sph = r * np.outer(np.cos(u), np.sin(v))
    y_sph = r * np.outer(np.sin(u), np.sin(v))
    z_sph = r * np.outer(np.ones(np.size(u)), np.cos(v))

    fig3d = go.Figure()
    fig3d.add_trace(go.Surface(
        x=x_sph, y=y_sph, z=z_sph,
        colorscale=[[0, "#1a1a2e"], [0.5, "#16213e"], [1, "#0f3460"]],
        opacity=0.85,
        showscale=False
    ))

    # Zones EEG en 3D sur la surface de la sphère
    offsets_3d = [
        (0.7, 0.3), (0.5, 0.4), (0.2, 0.35), (-0.2, 0.35), (-0.5, 0.4), (-0.7, 0.3),
        (0.6, 0), (0.3, -0.2), (0, -0.3), (-0.3, -0.2), (-0.6, 0),
        (0.5, -0.5), (0.2, -0.6), (0, -0.65), (-0.2, -0.6), (-0.5, -0.5)
    ]
    if len(data) == 1:
        offsets_3d = [(0, 0.5)]

    for i, d in enumerate(data):
        idx = i % len(offsets_3d)
        theta = offsets_3d[idx][0] * np.pi
        phi = offsets_3d[idx][1] * np.pi + np.pi/2
        x_pt = r * 1.05 * np.sin(phi) * np.cos(theta)
        y_pt = r * 1.05 * np.sin(phi) * np.sin(theta)
        z_pt = r * 1.05 * np.cos(phi)

        urgence = d.get("urgence", "NORMAL")
        if urgence == "CRITIQUE":
            color_pt = "#ff1744"
            size_pt = 14
        elif urgence == "MOYEN":
            color_pt = "#ff9800"
            size_pt = 10
        else:
            color_pt = "#00e676"
            size_pt = 8

        fig3d.add_trace(go.Scatter3d(
            x=[x_pt], y=[y_pt], z=[z_pt],
            mode="markers",
            marker=dict(size=size_pt, color=color_pt, line=dict(width=2, color="white")),
            showlegend=False
        ))

    fig3d.update_layout(
        scene=dict(
            xaxis=dict(visible=False, showbackground=False),
            yaxis=dict(visible=False, showbackground=False),
            zaxis=dict(visible=False, showbackground=False),
            bgcolor="rgba(14,17,23,1)",
            camera=dict(eye=dict(x=1.8, y=1.8, z=1.2))
        ),
        margin=dict(l=0, r=0, t=0, b=0),
        paper_bgcolor="rgba(14,17,23,1)",
        height=600
    )
    st.plotly_chart(fig3d, use_container_width=True)
    st.caption("🖱️ Glissez pour faire tourner le cerveau en 3D")

# ================= MODE RÉALITÉ VIRTUELLE =================
elif affichage == "Réalité Virtuelle":
    import webbrowser
    import os
    from urllib.request import pathname2url
    vr_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vr_brain_viewer.html")
    if os.path.exists(vr_path):
        st.info("🥽 **Mode VR** : Cliquez sur le bouton pour ouvrir l'expérience en réalité virtuelle dans votre navigateur.")
        if st.button("🥽 Ouvrir en Réalité Virtuelle", type="primary"):
            file_url = "file:" + pathname2url(vr_path)
            webbrowser.open(file_url)
            st.success("Page VR ouverte ! Utilisez un casque VR (Quest, Vive...) ou la vue 360° sur votre PC.")
    else:
        st.warning("Fichier vr_brain_viewer.html introuvable. Créez-le dans le dossier du projet.")
    st.markdown("""
    **Comment utiliser :**
    - Ouvrez la page dans **Chrome** ou **Firefox** (WebXR requis)
    - Avec casque : cliquez sur l'icône VR en bas à droite
    - Sans casque : explorez avec la souris (clic + glisser)
    """)

# ================= ALERT =================
st.subheader("🚨 Analyse")
if crit > 0:
    st.error("🚨 Crise détectée (niveau critique)")
elif moy > 0:
    st.warning("⚠️ Activité suspecte")
else:
    st.success("✅ Activité normale")

st.markdown("---")

# ================= EEG LIVE =================
st.subheader("⚡ Activité EEG en temps réel")
chart = st.line_chart(np.random.randn(20, 1))
for i in range(20):
    chart.add_rows(np.random.randn(5, 1))

# ================= AGENTS =================
st.subheader("🤖 Système Multi-Agent")
st.write("AgentAnalyse → Analyse EEG")
st.write("AgentPriorité → Détection crise")
st.write("AgentStockage → Sauvegarde")
st.markdown("---")

# ================= TABLE =================
st.subheader("📊 Données EEG")
st.dataframe(data)

# ================= SIDEBAR =================
st.sidebar.title("⚙️ Paramètres")
mode = st.sidebar.selectbox("Mode", ["Normal", "Surveillance", "Urgence"])
threshold = st.sidebar.slider("Seuil", 0.0, 1.0, 0.5)
st.sidebar.write(f"Mode : {mode}")
st.sidebar.write(f"Seuil : {threshold}")
st.sidebar.markdown("---")
st.sidebar.markdown("### 🌐 Interface médicale")
if st.sidebar.button("🏥 Ouvrir interface médicale", use_container_width=True):
    import subprocess
    script_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "app_3d_interface.py")
    if os.path.exists(script_path):
        subprocess.Popen(["python", script_path], cwd=os.path.dirname(script_path))
        st.sidebar.success("Lancée ! Données : segments_stockes.json")
    else:
        st.sidebar.error("app_3d_interface.py introuvable")