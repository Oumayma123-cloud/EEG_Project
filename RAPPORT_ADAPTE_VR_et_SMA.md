# Rapport adapté — Réalité virtuelle & Système multi-agent  
*(À intégrer dans ton document Word/LaTeX : remplace ou fusionne avec ton rapport « SMA (1) (3) »)*  

**Nouveau titre proposé**  
**Système multi-agent et réalité virtuelle pour la visualisation immersive et le traitement des EEG néonataux en unité de soins intensifs**

**Réalisé par :** Ghizlane Elhaddadi, Oumayma Essabri, Hajar Kassimi, Hind El Maaiti, Halima Essefiani  
**Encadré par :** Pr. Ayoub Sghir  
**Année :** 2025/2026  

---

## Résumé (version adaptée)

La surveillance EEG continue en unité de soins intensifs néonatales génère des volumes de données considérables, tout en exigeant une interprétation rapide et une représentation spatiale fidèle de l’activité cérébrale (disposition des électrodes, standard 10–20). Ce travail propose une **architecture unifiée** combinant : (1) un **système multi-agent** (plateforme JADE) pour orchestrer la collecte des segments, l’appel au modèle d’apprentissage profond, la priorisation clinique et la persistance des résultats ; (2) des **interfaces de visualisation avancées**, incluant une **exploration en réalité virtuelle / WebXR** du cerveau et des zones d’intérêt, afin d’améliorer la lisibilité des alertes et la présentation des données pour la formation et la supervision.

L’approche conserve la détection automatisée des crises par **réseau de neurones convolutif (CNN)** exposé via une API REST (Flask), couplée à des agents spécialisés et, le cas échéant, à une **compression adaptative** selon la criticité. Le système a été évalué sur un jeu de données public de **79 enregistrements** EEG néonataux ; après correction des décalages temporels, un modèle SVM a atteint un **F1 de 0,812** en validation croisée. Le CNN atteint une **sensibilité élevée** sur la classe critique, avec un compromis volontaire sur la précision pour limiter les faux négatifs. En chaîne de traitement, le multi-agent assure un débit compatible avec une utilisation quasi temps réel par segment.

Les **interfaces web** (tableau de bord, carte scalp 2D, scène 3D Three.js, module **VR** type A-Frame / WebXR) consomment les sorties structurées (**JSON** agrégé) produites par l’agent de stockage, ce qui **découple** le calcul distribué (Java / Python) de la visualisation immersive. Cette séparation facilite la maintenance et l’évolution des modes de présentation (écran classique vs casque) sans modifier le cœur analytique.

**Mots-clés :** EEG néonatal, **réalité virtuelle**, visualisation 3D, **système multi-agent**, JADE, détection de crises, CNN, API REST, optimisation de stockage, supervision clinique.

---

## Table des matières — ajustements suggérés

Conserver les chapitres 1 à 3 et 5 tels quels **sauf** ajouts ci-dessous. Modifier surtout le **Chapitre 4** et la **Conclusion**.

| Section | Action |
|--------|--------|
| **Titre & résumé** | Remplacer par les versions ci-dessus |
| **§2 État de l’art** | Ajouter **§2.x Réalité virtuelle et visualisation neuro-médicale** (voir paragraphes fournis) |
| **§4 Architecture SMA** | Ajouter **§4.x Couche de visualisation immersive (3D / VR)** ; harmoniser le **flux réel des agents** avec l’implémentation |
| **§4.6 Interface** | Élargir : Streamlit **et** interfaces HTML (médical, cerveau 3D, **VR**) |
| **§6 Perspectives** | Mentionner casques, ergonomie clinique, études utilisateurs VR |

---

## 1. Introduction — paragraphes à adapter / ajouter

### 1.1 Contexte (complément VR)

Outre le volume des données, les équipes cliniques et pédagogiques bénéficient d’outils qui **restituent spatialement** l’information EEG (topographie, correspondance électrode–région). La **réalité virtuelle** et la **3D immersive** permettent de situer les segments ou alertes sur une représentation anatomique ou schématique du cerveau, d’améliorer la **mémorisation des patterns** en formation et d’offrir un mode « présentation » pour la communication des résultats. Dans ce projet, la VR s’inscrit comme **couche de visualisation** du système multi-agent, et non comme remplacement du traitement signal ou de l’inférence CNN.

### 1.3 Problématique (élargie)

**Comment concevoir un système intégré** qui :  
1. détecte et priorise les crises EEG de manière fiable (objectifs analytiques inchangés) ;  
2. orchestre les étapes par des **agents autonomes** communicants (JADE) ;  
3. **expose** les résultats via des interfaces classiques **et immersives (VR)** pour la supervision et la valorisation pédagogique ?  

Les objectifs analytiques (détection, priorisation, gestion des données) restent valides ; s’ajoute l’objectif de **médiation visuelle immersive** des sorties du système.

### 1.4 Contributions (révisées)

- Architecture hybride **Python (CNN + Flask) / Java (JADE)** avec agents spécialisés.  
- **Visualisations multi-modales** : tableaux de bord 2D, cartographie, **scène 3D** et **module VR** pour l’exploration des zones et de l’urgence.  
- Chaîne bout-en-bout : segments → inférence → **urgence** → stockage JSON → **interfaces web / VR**.  
- Validation sur données réelles (dataset et segments) cohérente avec le rapport initial.

### 1.5 Organisation du document

Indiquer explicitement qu’une section détaille la **couche VR / 3D** et son articulation avec les **fichiers JSON** produits par le système multi-agent.

---

## 2. État de l’art — **nouvelle sous-section à insérer**

### 2.x Réalité virtuelle et visualisation immersive en contexte neuro-médical

La littérature en réalité virtuelle appliquée à la santé montre l’intérêt de l’**immersion** pour la formation, la réhabilitation et la compréhension de données complexes. Pour l’EEG et la neuro-imagerie, les travaux s’orientent vers la **représentation 3D** des activités cérébrales, la navigation dans des modèles anatomiques et l’usage de standards web (**WebXR**) pour limiter les contraintes d’installation.  

**Positionnement :** notre contribution ne consiste pas à valider un nouveau dispositif VR clinique certifié, mais à **intégrer** une visualisation immersive **au-dessus** d’un pipeline multi-agent déjà centré sur la détection et la priorisation. Cela répond à une double exigence pédagogique et technique : **SMA** (coordination, modularité) et **RV** (spatialisation, immersion) comme compléments.

*(Tu peux ajouter 2–3 références génériques VR médecine / éducation si ton encadrant l’exige.)*

---

## 4. Architecture — **alignement avec l’implémentation réelle + VR**

### 4.1 Vue d’ensemble (texte suggéré)

Le système combine :  
- un **backend analytique** (prétraitement, CNN, API Flask) ;  
- un **système multi-agent JADE** pour la collecte des segments, l’invocation du service de prédiction, la **décision de priorité** (CRITIQUE / MOYEN / NORMAL) et le **stockage** des résultats ;  
- une **couche de visualisation** (navigateur) : dashboard, interface médicale 2D, cerveau 3D, et **visualisation VR** lorsque le matériel et le navigateur le permettent.

### 4.x Flux de messages réel (à privilégier dans le rapport)

Pour coller au code :  
1. **AgentCollecteur** : lit les fichiers segment JSON, envoie une requête **HTTP POST** à l’API **`/predict`** (Flask + CNN).  
2. Réponse JSON reçue → message ACL vers **AgentPriorite**.  
3. **AgentPriorite** : calcule le champ **`urgence`** à partir de la probabilité ; envoie vers **AgentStockage**.  
4. **AgentStockage** : append dans **`segments_stockes.json`**.  
5. **Interfaces** (Streamlit, HTML) : **lecture** du JSON pour affichage 2D/3D/VR.  

**AgentCompression** : à documenter soit comme **module optionnel** en amont du stockage (si vous le branchez dans la chaîne), soit comme agent prévu pour évolutions — **éviter** de décrire un enchaînement strict Collecteur→Analyse→Compression si le code actuel ne l’implémente pas ainsi.  

**AgentAnalyse** : dans l’implémentation, l’analyse lourde est **externalisée** dans Flask ; le rapport peut préciser que l’« analyse par CNN » est **logiquement** l’étape d’analyse du pipeline, **physiquement** hébergée côté Python.

### 4.x+ Couche réalité virtuelle / 3D

- **Technologies :** scène 3D (ex. **Three.js**), ou scène **A-Frame** / **WebXR** pour la compatibilité casque.  
- **Données affichées :** probabilités, labels, **urgence**, éventuellement position des zones liées au montage 10–20.  
- **Lien SMA :** aucun message ACL direct vers le navigateur ; **synchronisation par fichier** (ou future API) — mentionner les avantages (sécurité, simplicité, multi-utilisateurs lecture seule).

### 4.6 Interface (texte fusionné suggéré)

Les résultats sont consultables via :  
- **Streamlit** : indicateurs agrégés, graphiques (Plotly), filtres par urgence ;  
- **Interface web médicale** : carte scalp, table des segments, graphiques (ex. Chart.js) ;  
- **Cerveau 3D** : navigation spatiale, codage couleur / pulsation selon l’urgence ;  
- **Mode VR** : immersion pour parcours pédagogique ou présentation, exploitation des mêmes données JSON.  

Préciser que le **rafraîchissement** peut être manuel ou périodique selon l’outil, et que la VR dépend du **navigateur** et du **casque** (limitation honnête pour la généralisation clinique).

### 4.7 Flux de données complet (liste numérotée révisée)

1. Segments JSON sur disque.  
2. **AgentCollecteur** → API Flask **/predict**.  
3. **AgentPriorite** → enrichissement **urgence**.  
4. **AgentStockage** → **segments_stockes.json**.  
5. Interfaces **2D / 3D / VR** → chargement et rendu.  
*(Insérer Compression uniquement si intégré dans votre code.)*

### 4.8 Discussion architecturale (complément)

Ajouter une phrase sur le **compromis** : latence réseau (Flask) + intérêt de la **VR** pour la pédagogie vs besoin d’outils **2D rapides** en routine. Mentionner la **traçabilité** : qui produit quoi (agents nommés) jusqu’au fichier consommé par la VR.

---

## 5. Résultats

Conserver les **tableaux et figures** du rapport d’origine (SVM, CNN, matrice de confusion, multi-agent, compression) — ils restent valides pour la partie **détection / SMA**.  

**Ajout possible :** une sous-section courte « **Prototype de visualisation VR / 3D** » avec captures d’écran ou schéma (pas nécessairement des métriques quantitatives), décrivant **scénario d’usage** (navigation, lecture des urgences).

---

## 6. Conclusion et perspectives (version adaptée)

Ce projet a développé et validé un **système multi-agent** pour la détection et la priorisation de crises EEG néonatales, couplé à un **CNN** et à des mécanismes de gestion des données (compression selon votre implémentation effective). Les résultats quantitatifs du rapport initial sur le dataset et le modèle demeurent le socle scientifique principal.

L’**extension vers la réalité virtuelle et la 3D immersive** répond à un besoin de **spatialisation** et de **communication** des résultats : les mêmes sorties structurées alimentent des vues classiques et une vue immersive, illustrant l’**interopérabilité** du pipeline (agents → stockage → visualisation).

**Perspectives :**  
- évaluation utilisateur (cliniciens / étudiants) comparant **2D vs VR** sur temps de compréhension et satisfaction ;  
- connexion temps réel (WebSocket) entre JADE et l’interface au lieu du seul fichier JSON ;  
- tests sur casques ciblés et normes d’accessibilité ;  
- poursuite des travaux sur réduction des faux positifs et robustesse réseau, déjà identifiés dans la version initiale.

---

## Check-list avant rendu final

- [ ] Remplacer le **titre** sur la page de garde.  
- [ ] Mettre à jour le **résumé** et les **mots-clés**.  
- [ ] Insérer **§2.x VR** (2–3 pages max si besoin).  
- [ ] Corriger le **schéma / texte du flux** agents pour qu’il **corresponde au code** (Collecteur → Flask → Priorité → Stockage).  
- [ ] Ajouter **captures** : dashboard, 3D, **VR** (si disponible).  
- [ ] Vérifier avec l’encadrant si « **AgentAnalyse** » doit être renommé conceptuellement en « service d’analyse Flask » pour éviter la confusion avec la classe Java minimale.  

---

*Document généré pour adaptation académique — à relire, citer et compléter selon les exigences de votre faculté.*
