
        let scene, camera, renderer, brainMesh, brainGroup, zoneSpheres = [], controls;
        let data = [];
        let brainRadius = 1;
        let microscopeRafId = null;
        let microscopeOpen = false;
        let eegPhaseSeed = 0;

        let brainSolidMesh = null;
        let currentSliceMode = 'none';
        let sliceValue = 0;
        let selectedRegionCode = null;
        let autoRotate = false;
        let wireframeActive = false;
        let immersiveModeActive = false;
        let immersiveHotspots = [];

        let monitorCanvas, monitorCtx;
        let monitorPlaying = true;
        let monitorZoom = 1.0;
        let monitorTimescale = 8;
        let monitorRafId = null;

        let isTimelinePlaying = false;
        let timelineInterval = null;
        let recordingSeconds = 0;

        /** Montage bipolaire affichÃ© (T3/T4 = homologues cliniques de T7/T8). */
        const NEONATAL_BIPOLAR = {
            Fp1: 'Fp1-F7', Fp2: 'Fp2-F8',
            F7: 'F7-T3', F3: 'F3-C3', Fz: 'Fz-Cz', F4: 'F4-C4', F8: 'F8-T4',
            T7: 'T3-C3', C3: 'C3-P3', Cz: 'Cz-Pz', C4: 'C4-P4', T8: 'T4-C4',
            P7: 'P7-O1', P3: 'P3-O1', Pz: 'Pz-Cz', P4: 'P4-O2', P8: 'P8-O2',
            O1: 'O1-P3', O2: 'O2-P4'
        };

        const ELECTRODES_3D = [
            { id: 'Fp1', theta: 0.6, phi: 0.32 }, { id: 'Fp2', theta: -0.6, phi: 0.32 },
            { id: 'F7', theta: 1.25, phi: 0.48 }, { id: 'F3', theta: 0.6, phi: 0.48 }, { id: 'Fz', theta: 0, phi: 0.42 }, { id: 'F4', theta: -0.6, phi: 0.48 }, { id: 'F8', theta: -1.25, phi: 0.48 },
            { id: 'T7', theta: 1.57, phi: 0.58 }, { id: 'C3', theta: 0.8, phi: 0.62 }, { id: 'Cz', theta: 0, phi: 0.58 }, { id: 'C4', theta: -0.8, phi: 0.62 }, { id: 'T8', theta: -1.57, phi: 0.58 },
            { id: 'P7', theta: 1.2, phi: 0.82 }, { id: 'P3', theta: 0.6, phi: 0.82 }, { id: 'Pz', theta: 0, phi: 0.88 }, { id: 'P4', theta: -0.6, phi: 0.82 }, { id: 'P8', theta: -1.2, phi: 0.82 },
            { id: 'O1', theta: 0.6, phi: 1.05 }, { id: 'O2', theta: -0.6, phi: 1.05 }
        ];

        function sphToCart(theta, phi) {
            return {
                x: Math.sin(phi) * Math.cos(theta),
                y: Math.cos(phi),
                z: Math.sin(phi) * Math.sin(theta)
            };
        }

        function getZoneData(posIndex) {
            const counts = { CRITIQUE: 0, MOYEN: 0, NORMAL: 0 };
            let repIndex = posIndex;
            let total = 0;
            for (let i = posIndex; i < data.length; i += 19) {
                total++;
                const urg = (data[i]?.urgence ?? data[i]?.Urgence ?? 'NORMAL');
                counts[urg] = (counts[urg] || 0) + 1;
                if (total >= 500) break;
            }
            const pCrit = total > 0 ? counts.CRITIQUE / total : 0;
            const pMoy = total > 0 ? counts.MOYEN / total : 0;
            let dominant = 'NORMAL';
            if (pCrit >= 0.10) dominant = 'CRITIQUE';
            else if (pMoy >= 0.15 || (counts.MOYEN >= counts.NORMAL && counts.MOYEN > counts.CRITIQUE)) dominant = 'MOYEN';
            else if (counts.CRITIQUE > counts.NORMAL && counts.CRITIQUE > counts.MOYEN) dominant = 'CRITIQUE';
            else if (counts.MOYEN >= counts.NORMAL) dominant = 'MOYEN';
            for (let i = posIndex; i < data.length; i += 19) {
                if ((data[i]?.urgence ?? data[i]?.Urgence) === dominant) { repIndex = i; break; }
            }
            return { urgence: dominant, index: repIndex };
        }

        function getSegmentRow(index) {
            if (!data.length || index < 0 || index >= data.length) return {};
            return data[index] || {};
        }

        function readProbability(row, urgence) {
            const raw = row.probabilite ?? row.Probabilite ?? row.probability ?? row.score;
            if (typeof raw === 'number' && !Number.isNaN(raw)) {
                return raw > 1 ? raw / 100 : raw;
            }
            if (urgence === 'CRITIQUE') return 0.92;
            if (urgence === 'MOYEN') return 0.58;
            return 0.12;
        }

        function readLabel(row) {
            const l = row.label ?? row.Label ?? row.classe ?? '';
            return String(l).toLowerCase();
        }

        /**
         * Ã‰chantillon EEG pÃ©dagogique : NN = delta/thÃªta lents ; crise = trains pointe-onde ;
         * moyen = ondes lentes + transitoires ; normal = Î´/Î¸ + lÃ©ger bruit type mouvement possible.
         */
        function eegSampleNeonatal(t, urgence, seed) {
            const delta = Math.sin(t * Math.PI * 2 * 1.15 + seed) * 0.42;
            const theta = Math.sin(t * Math.PI * 2 * 3.8 + seed * 1.7) * 0.14;
            const noise = Math.sin(t * 47.3 + seed * 10) * Math.sin(t * 31.1 + seed) * 0.028;
            let y = delta + theta + noise;

            if (urgence === 'CRITIQUE') {
                const hz = 2.2 + 0.35 * Math.sin(t * 0.4);
                const cycle = ((t * hz + seed) % 1 + 1) % 1;
                if (cycle < 0.04) y += 1.85 * Math.exp(-Math.pow((cycle - 0.02) / 0.015, 2));
                else if (cycle < 0.45) y -= 0.75 * Math.sin(((cycle - 0.04) / 0.41) * Math.PI);
                y += 0.08 * Math.sin(t * Math.PI * 2 * 6);
            } else if (urgence === 'MOYEN') {
                if (Math.sin(t * 11 + seed) > 0.94) y += 0.55;
                y += 0.06 * Math.sin(t * Math.PI * 2 * 5.5);
            } else {
                if (Math.sin(t * 17) > 0.97) y += 0.22;
            }
            return y;
        }

        function consensusState(urgence, prob) {
            const pct = Math.round(prob * 100);
            if (urgence === 'CRITIQUE') {
                return {
                    state: 'Alerte critique â€” DÃ©charge paroxystique dÃ©tectÃ©e (trains rythmiques type pointes-ondes, possible accÃ©lÃ©ration).',
                    probLine: 'ProbabilitÃ© de crise : ' + pct + ' %'
                };
            }
            if (urgence === 'MOYEN') {
                return {
                    state: 'Vigilance â€” motif oscillatoire atypique ; corrÃ©lation clinique et vidÃ©o pour Ã©carter un simple mouvement du bÃ©bÃ© (artefact).',
                    probLine: 'ProbabilitÃ© de crise : ' + pct + ' %'
                };
            }
            return {
                state: 'ActivitÃ© compatible sommeil calme (ondes Î´â€“Î¸ lentes et amples, attendu chez le nouveau-nÃ©). DiffÃ©rentiel : artefact de mouvement si agitation.',
                probLine: 'ProbabilitÃ© de crise : ' + pct + ' %'
            };
        }

        function fillAgentCards(channel, urgence, prob, row, stableJitter) {
            const pct = Math.round(prob * 100);
            const pctAnalyse = Math.min(99, Math.max(1, pct + stableJitter.a));
            const pctCarto = Math.min(99, Math.max(1, pct + stableJitter.b));

            document.getElementById('agent-analyse-txt').textContent =
                urgence === 'CRITIQUE'
                    ? 'Spectre compatible dÃ©charge rÃ©pÃ©titive ; composantes rythmiques dominantes sur ce canal bipolaire.'
                    : urgence === 'MOYEN'
                        ? 'MÃ©lange Î´/Î¸ + transitoires courts ; pas de train de pointes net sur cette fenÃªtre seule.'
                        : 'ActivitÃ© lente dominante, morphologie Â« sommeil calme Â» ; pics isolÃ©s possibles (mouvement / succion).';
            document.getElementById('agent-analyse-score').textContent = 'Score agent signal : ' + pctAnalyse + ' %';

            document.getElementById('agent-carto-txt').textContent =
                'Localisation : ' + channel + ' â€” cohÃ©rence 3D (score confiance localisation ' + pctCarto + ' %). Standard nÃ©onatal / 10â€“20 selon protocole service.';

            const pctAlerte = Math.min(99, Math.max(1, pct - stableJitter.b));
            document.getElementById('agent-alerte-txt').textContent =
                urgence === 'CRITIQUE'
                    ? 'Escalade recommandÃ©e : revue neurologique immÃ©diate et corrÃ©lation vidÃ©o-EEG. Niveau de risque perÃ§u : ' + pctAlerte + ' %.'
                    : urgence === 'MOYEN'
                        ? 'Notification Ã©quipe : surveillance renforcÃ©e sur fenÃªtres adjacentes (synthÃ¨se risque ' + pctAlerte + ' %).'
                        : 'Pas dâ€™alerte prioritaire ; documenter si doute clinique persistant (synthÃ¨se risque ' + pctAlerte + ' %).';

            const label = readLabel(row);
            if (label) {
                document.getElementById('agent-analyse-txt').textContent +=
                    ' Classe pipeline : Â« ' + label + ' Â».';
            }
        }

        function drawEegFrame(canvas, urgence, t0) {
            const ctx = canvas.getContext('2d');
            const w = canvas.width;
            const h = canvas.height;
            const mid = h * 0.5;
            const scaleY = h * 0.22;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = 'rgba(99, 102, 241, 0.06)';
            ctx.lineWidth = 1;
            for (let gy = 0; gy <= 4; gy++) {
                const y = (gy / 4) * h;
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(w, y);
                ctx.stroke();
            }
            const scrollSpeed = urgence === 'CRITIQUE' ? 95 : 72;
            const windowSec = 8;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.strokeStyle = urgence === 'CRITIQUE' ? '#e11d48' : urgence === 'MOYEN' ? '#d97706' : '#059669';
            ctx.lineWidth = 1.6;
            ctx.shadowBlur = 0;
            ctx.beginPath();
            for (let px = 0; px < w; px++) {
                const t = t0 - (w - px) / scrollSpeed * (windowSec / w);
                const y = mid - eegSampleNeonatal(t, urgence, eegPhaseSeed) * scaleY;
                if (px === 0) ctx.moveTo(px, y);
                else ctx.lineTo(px, y);
            }
            ctx.stroke();
            ctx.fillStyle = 'rgba(100, 116, 139, 0.85)';
            ctx.font = '11px DM Sans, sans-serif';
            ctx.fillText('Î¼V (simulation)', 8, h - 8);
        }

        function microscopeLoop() {
            const canvas = document.getElementById('eeg-canvas');
            if (!canvas || !microscopeOpen) return;
            const urgence = canvas.dataset.urgence || 'NORMAL';
            drawEegFrame(canvas, urgence, performance.now() / 1000);
            microscopeRafId = requestAnimationFrame(microscopeLoop);
        }

        function openMicroscopeFromHit(sphere) {
            const id = sphere.userData.id || 'Cz';
            const idx = sphere.userData.index ?? 0;
            const urgence = sphere.userData.urgence || 'NORMAL';
            const channel = sphere.userData.channel || NEONATAL_BIPOLAR[id] || (id + '-REF');
            const row = getSegmentRow(idx);
            const prob = readProbability(row, urgence);
            const cons = consensusState(urgence, prob);

            eegPhaseSeed = (id.charCodeAt(0) || 65) * 0.01 + idx * 0.001;
            const stableJitter = { a: (idx % 7) - 3, b: ((idx * 3) % 5) - 2 };

            function syncEegCanvasSize() {
                const c = document.getElementById('eeg-canvas');
                const wrap = document.getElementById('eeg-wrap');
                if (!c || !wrap) return;
                const rect = wrap.getBoundingClientRect();
                const dpr = Math.min(window.devicePixelRatio || 1, 2);
                const cw = Math.max(480, Math.floor(rect.width * dpr));
                const ch = Math.max(200, Math.floor(Math.min(280, rect.height || 280) * dpr));
                c.width = cw;
                c.height = ch;
            }
            syncEegCanvasSize();

            document.getElementById('micro-channel').textContent = channel;
            document.getElementById('micro-state').textContent = cons.state;
            document.getElementById('micro-prob').textContent = cons.probLine;

            const hintEl = document.getElementById('eeg-mode-hint');
            if (urgence === 'CRITIQUE') {
                hintEl.innerHTML = '<strong>Motif attendu crise</strong> : dÃ©charges rÃ©pÃ©titives, rythme qui peut sâ€™accÃ©lÃ©rer (pointes-ondes).';
            } else if (urgence === 'MOYEN') {
                hintEl.innerHTML = '<strong>Zone grise</strong> : Î´/Î¸ + transitoires â€” Ã  distinguer dâ€™un mouvement du nouveau-nÃ©.';
            } else {
                hintEl.innerHTML = '<strong>Physiologique NN</strong> : ondes lentes et amples (Î´ / Î¸). Penser artefact si agitation.';
            }

            fillAgentCards(channel, urgence, prob, row, stableJitter);

            const canvas = document.getElementById('eeg-canvas');
            canvas.dataset.urgence = urgence;

            openDrawer('drawer-agents');

            document.body.classList.add('microscope-active');
            microscopeOpen = true;
            if (microscopeRafId) cancelAnimationFrame(microscopeRafId);
            microscopeLoop();
        }

        function closeMicroscope() {
            microscopeOpen = false;
            if (microscopeRafId) {
                cancelAnimationFrame(microscopeRafId);
                microscopeRafId = null;
            }
            closeAllDrawers();
            document.body.classList.remove('microscope-active');
        }

        function addHolodeckGrid() {
            const gridHelper = new THREE.GridHelper(10, 20, 0x6366f1, 0xcbd5e1);
            gridHelper.position.y = -1.2;
            gridHelper.material.opacity = 0.35;
            gridHelper.material.transparent = true;
            scene.add(gridHelper);
        }

        /** Cortex immature : sillons moins denses, volume lÃ©gÃ¨rement rÃ©duit (effet Â« bÃ©bÃ© Â» pÃ©dagogique). */
        // Cerveau Holographique (Points luminescents) pour une esthÃ©tique futuriste (AI / Cyberpunk)
        function loadNeonatalBrain(callback) {
            brainGroup = new THREE.Group();

            // 1. Le Cortex en Particules (Hologramme Neural)
            const particleCount = 12000;
            const geo = new THREE.BufferGeometry();
            const pos = new Float32Array(particleCount * 3);
            const colors = new Float32Array(particleCount * 3);

            const color1 = new THREE.Color(0x6366f1); // Indigo
            const color2 = new THREE.Color(0x06b6d4); // Cyan

            for (let i = 0; i < particleCount; i++) {
                // ModÃ©lisation mathÃ©matique d'un cerveau
                const u = Math.random();
                const v = Math.random();
                const theta = u * 2.0 * Math.PI;
                const phi = Math.acos(2.0 * v - 1.0);

                let r = 0.95;
                // SÃ©paration des deux hÃ©misphÃ¨res
                const hemisphereGap = Math.abs(Math.cos(theta)) < 0.08 ? 0.8 : 1.0;
                // Gyri et sillons (plis du cerveau)
                const gyri = 1.0 + 0.06 * Math.sin(theta * 12) * Math.sin(phi * 12);
                // Allongement avant-arriÃ¨re
                const zScale = 1.2;

                r = r * hemisphereGap * gyri;

                const x = r * Math.sin(phi) * Math.cos(theta);
                const y = r * Math.sin(phi) * Math.sin(theta);
                const z = r * Math.cos(phi) * zScale;

                pos[i * 3] = x;
                pos[i * 3 + 1] = y;
                pos[i * 3 + 2] = z;

                // MÃ©lange alÃ©atoire de cyan et violet
                const mixedColor = color1.clone().lerp(color2, Math.random());
                colors[i * 3] = mixedColor.r;
                colors[i * 3 + 1] = mixedColor.g;
                colors[i * 3 + 2] = mixedColor.b;
            }

            geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

            const mat = new THREE.PointsMaterial({
                size: 0.025,
                vertexColors: true,
                transparent: true,
                opacity: 0.65,
                blending: THREE.NormalBlending,
                depthWrite: false
            });

            brainMesh = new THREE.Points(geo, mat);
            brainGroup.add(brainMesh);

            // 2. Noyau central (Ã‰nergie IA)
            const coreGeo = new THREE.SphereGeometry(0.4, 32, 32);
            const coreMat = new THREE.MeshBasicMaterial({
                color: 0x4f46e5,
                transparent: true,
                opacity: 0.08,
                blending: THREE.NormalBlending,
                wireframe: true
            });
            const core = new THREE.Mesh(coreGeo, coreMat);
            brainGroup.add(core);

            // 3. ModÃ¨le solide dÃ©formÃ© (pour transparence et coupes)
            const solidGeo = new THREE.SphereGeometry(0.92, 32, 32);
            const solidPos = solidGeo.attributes.position.array;
            for (let i = 0; i < solidPos.length; i += 3) {
                let x = solidPos[i];
                let y = solidPos[i + 1];
                let z = solidPos[i + 2];
                const r = Math.sqrt(x * x + y * y + z * z);
                const theta = Math.atan2(y, x);
                const phi = Math.acos(z / r);
                const hemisphereGap = Math.abs(Math.cos(theta)) < 0.08 ? 0.8 : 1.0;
                const gyri = 1.0 + 0.06 * Math.sin(theta * 12) * Math.sin(phi * 12);
                const zScale = 1.25;
                solidPos[i] = x * hemisphereGap * gyri;
                solidPos[i + 1] = y * hemisphereGap * gyri;
                solidPos[i + 2] = z * hemisphereGap * gyri * zScale;
            }
            solidGeo.computeVertexNormals();
            const solidMat = new THREE.MeshPhongMaterial({
                color: 0x818cf8,
                transparent: true,
                opacity: 0.12,
                wireframe: false,
                depthWrite: false,
                blending: THREE.NormalBlending
            });
            brainSolidMesh = new THREE.Mesh(solidGeo, solidMat);
            brainGroup.add(brainSolidMesh);

            brainRadius = 1.05;
            scene.add(brainGroup);

            const splash = document.getElementById('splash');
            if (splash) splash.classList.add('hidden');

            if (callback) callback();
        }

        function createZoneSpheres() {
            zoneSpheres.forEach(s => {
                if (brainGroup) brainGroup.remove(s);
                else scene.remove(s);
                if (s.userData.line) {
                    if (brainGroup) brainGroup.remove(s.userData.line);
                    else scene.remove(s.userData.line);
                }
            });
            zoneSpheres = [];
            const r = brainRadius;

            // Halo glow texture pour les Ã©lectrodes (GÃ©nÃ©rÃ© en JS)
            const canvas = document.createElement('canvas');
            canvas.width = 64; canvas.height = 64;
            const context = canvas.getContext('2d');
            const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
            gradient.addColorStop(0, 'rgba(255,255,255,1)');
            gradient.addColorStop(0.15, 'rgba(255,255,255,0.8)');
            gradient.addColorStop(0.4, 'rgba(255,255,255,0.2)');
            gradient.addColorStop(1, 'rgba(255,255,255,0)');
            context.fillStyle = gradient;
            context.fillRect(0, 0, 64, 64);
            const texture = new THREE.CanvasTexture(canvas);

            ELECTRODES_3D.forEach((el, i) => {
                const zone = getZoneData(i);
                const urg = zone.urgence || 'NORMAL';
                const color = urg === 'CRITIQUE' ? 0xff0044 : urg === 'MOYEN' ? 0xffaa00 : 0x00ffaa;
                const pos = sphToCart(el.theta, el.phi);

                // Ã‰lectrode Sprite (Holo Orb)
                const mat = new THREE.SpriteMaterial({
                    map: texture,
                    color: color,
                    transparent: true,
                    opacity: 0.85,
                    blending: THREE.NormalBlending,
                    depthWrite: false
                });

                const sph = new THREE.Sprite(mat);
                sph.scale.set(0.18, 0.18, 1.0);

                // Positionner lÃ©gÃ¨rement au-dessus du crÃ¢ne
                const zScale = 1.2;
                sph.position.set(pos.x * r * 1.15, pos.y * r * 1.15, pos.z * r * zScale * 1.15);

                // Ligne laser connectant l'Ã©lectrode au cerveau
                const lineMat = new THREE.LineBasicMaterial({
                    color: color, transparent: true, opacity: 0.45, blending: THREE.NormalBlending
                });
                const lineGeo = new THREE.BufferGeometry().setFromPoints([
                    new THREE.Vector3(sph.position.x, sph.position.y, sph.position.z),
                    new THREE.Vector3(sph.position.x * 0.85, sph.position.y * 0.85, sph.position.z * 0.85)
                ]);
                const line = new THREE.Line(lineGeo, lineMat);

                sph.userData = {
                    index: zone.index,
                    id: el.id,
                    urgence: urg,
                    channel: NEONATAL_BIPOLAR[el.id] || (el.id + '-REF'),
                    line: line
                };

                if (brainGroup) {
                    brainGroup.add(sph);
                    brainGroup.add(line);
                } else {
                    scene.add(sph);
                    scene.add(line);
                }
                zoneSpheres.push(sph);
            });
        }

        async function loadData() {
            try {
                const res = await fetch('/api/data');
                data = await res.json();
            } catch (e) { data = []; }
            if (!Array.isArray(data)) data = [];
        }

        function init() {
            const container = document.getElementById('canvas-container');
            scene = new THREE.Scene();
            // // scene.background = new THREE.Color(0xf8fafc); // Removed for CSS glow // Removed for CSS glow

            camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
            camera.position.set(0, 0.12, 2.95);

            scene.add(new THREE.AmbientLight(0x071522, 1.5));
            const key = new THREE.DirectionalLight(0x4F8CFF, 1.0);
            key.position.set(2.2, 3, 1.8);
            scene.add(key);
            const fill = new THREE.DirectionalLight(0x5EEAD4, 0.5);
            fill.position.set(-1.5, 0.8, -1);
            scene.add(fill);
            const rim = new THREE.DirectionalLight(0xe2e8f0, 0.25);
            rim.position.set(0, -0.4, -1.2);
            scene.add(rim);

            addHolodeckGrid();
            loadNeonatalBrain(() => createZoneSpheres());

            renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.setClearColor(0x000000, 0);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            renderer.xr.enabled = true; // Activer le support WebXR (Casque VR)
            container.appendChild(renderer.domElement);
            document.body.appendChild(VRButton.createButton(renderer)); // Bouton 'ENTER VR'

            controls = new THREE.OrbitControls(camera, renderer.domElement);
            controls.enableDamping = true;
            controls.dampingFactor = 0.055;
            controls.target.set(0, 0, 0);
            controls.minDistance = 1.35;
            controls.maxDistance = 5.5;

            const raycaster = new THREE.Raycaster();
            const pointer = new THREE.Vector2();

            function pickZoneSphere(clientX, clientY) {
                pointer.set(
                    (clientX / window.innerWidth) * 2 - 1,
                    -(clientY / window.innerHeight) * 2 + 1
                );
                raycaster.setFromCamera(pointer, camera);
                const hits = raycaster.intersectObjects(zoneSpheres);
                return hits.length ? hits[0].object : null;
            }

            renderer.domElement?.addEventListener('mousemove', (e) => {
                if (microscopeOpen) return;
                const hitSphere = pickZoneSphere(e.clientX, e.clientY);
                if (hitSphere) {
                    renderer.domElement.style.cursor = 'pointer';
                    return;
                }
                if (brainMesh) {
                    pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
                    raycaster.setFromCamera(pointer, camera);
                    raycaster.params.Points.threshold = 0.12;
                    const brainHits = raycaster.intersectObject(brainMesh);
                    if (brainHits.length > 0) {
                        renderer.domElement.style.cursor = 'pointer';
                        return;
                    }
                }
                renderer.domElement.style.cursor = 'grab';
            });

            let dragStart = null;
            renderer.domElement?.addEventListener('mousedown', (e) => {
                dragStart = { x: e.clientX, y: e.clientY };
            });
            renderer.domElement?.addEventListener('click', (e) => {
                if (microscopeOpen) return;
                if (dragStart) {
                    const dx = e.clientX - dragStart.x;
                    const dy = e.clientY - dragStart.y;
                    if (dx * dx + dy * dy > 64) return;
                }

                // 1. Raycast against electrodes first
                const hitSphere = pickZoneSphere(e.clientX, e.clientY);
                if (hitSphere) {
                    e.preventDefault();
                    selectElectrode(hitSphere);
                    // Open original microscope to keep existing behavior fully functional!
                    openMicroscopeFromHit(hitSphere);
                    return;
                }

                // 2. Raycast against brain point cloud
                if (brainMesh) {
                    pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
                    raycaster.setFromCamera(pointer, camera);
                    raycaster.params.Points.threshold = 0.12;
                    const brainHits = raycaster.intersectObject(brainMesh);
                    if (brainHits.length > 0) {
                        e.preventDefault();
                        const hitPoint = brainHits[0].point;
                        const region = getBrainRegion(hitPoint);
                        selectBrainRegion(region);
                        return;
                    }
                }

                // Clicked empty space
                clearBrainSelection();
            });

            document.getElementById("btn-close-micro")?.addEventListener('click', closeMicroscope);
            document?.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') closeMicroscope();
            });

            // GÃ©rer le changement de scÃ©nario VR
            document.getElementById("vr-usecase")?.addEventListener('change', (e) => {
                const hint = document.getElementById('hint');
                if (e.target.value === 'tele') {
                    hint.innerHTML = "ðŸ“¡ <b>Mode TÃ©lÃ©mÃ©decine :</b> Avatar distant connectÃ© (Dr. Dupont). Vous partagez la mÃªme vue 3D.";
                    hint.style.borderColor = "#34d399";
                    hint.style.color = "#a7f3d0";
                } else if (e.target.value === 'edu') {
                    hint.innerHTML = "ðŸŽ“ <b>Mode Formation :</b> Ã‰tiquettes d'anatomie activÃ©es. Observez la dÃ©charge paroxystique sur le cortex.";
                    hint.style.borderColor = "#60a5fa";
                    hint.style.color = "#bfdbfe";
                } else {
                    hint.innerHTML = "Clic sur une sphÃ¨re : analyse Â« microscope Â» + tracÃ© EEG brut Â· Souris : rotation Â· Molette : zoom";
                    hint.style.borderColor = "rgba(167, 139, 250, 0.25)";
                    hint.style.color = "#94a3b8";
                }
            });

            // Initialize bottom monitor and stats timer
            initMonitor();
            setInterval(() => {
                if (monitorPlaying) {
                    recordingSeconds++;
                    const h = Math.floor(recordingSeconds / 3600).toString().padStart(2, '0');
                    const m = Math.floor((recordingSeconds % 3600) / 60).toString().padStart(2, '0');
                    const s = (recordingSeconds % 60).toString().padStart(2, '0');
                    const timeStr = `${h}:${m}:${s}`;
                    const elTime = document.getElementById('doc-recording-time');
                    if (elTime) elTime.textContent = timeStr;

                    // Periodic random alerts to simulate JADE agent outputs
                    if (recordingSeconds % 12 === 0) {
                        addDoctorAlert("AI Prediction Agent", "Changement de rythme frÃ©quentiel temporaire dÃ©tectÃ©.", "warning");
                    }
                }
            }, 1000);

            const clock = new THREE.Clock();
            renderer.setAnimationLoop(() => {
                const t = clock.getElapsedTime();

                // Auto-rotation toggle support
                if (brainGroup) {
                    brainGroup.rotation.y += autoRotate ? 0.015 : 0.0025;
                }

                // Animate floating hotspots in 3D
                immersiveHotspots.forEach((h, idx) => {
                    const pulse = 0.18 + 0.05 * Math.sin(t * 3.5 + idx);
                    h.scale.set(pulse, pulse, 1.0);
                });

                zoneSpheres.forEach(sph => {
                    const urg = sph.userData.urgence;
                    if (urg === 'CRITIQUE' || urg === 'MOYEN') {
                        const pulse = 1 + 0.12 * Math.sin(t * 2.4);
                        // Scale proportionally to original size 0.18
                        sph.scale.set(pulse * 0.18, pulse * 0.18, 1.0);
                        if (sph.material.emissiveIntensity !== undefined) {
                            sph.material.emissiveIntensity = 0.45 + 0.28 * Math.sin(t * 1.9);
                        }
                    } else {
                        // Reset scaling
                        sph.scale.set(0.18, 0.18, 1.0);
                    }
                });
                controls.update();
                renderer.render(scene, camera);
            });
        }

        window?.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.setClearColor(0x000000, 0);
            if (microscopeOpen) {
                const wrap = document.getElementById('eeg-wrap');
                const c = document.getElementById('eeg-canvas');
                if (wrap && c) {
                    const rect = wrap.getBoundingClientRect();
                    const dpr = Math.min(window.devicePixelRatio || 1, 2);
                    c.width = Math.max(480, Math.floor(rect.width * dpr));
                    c.height = Math.max(200, Math.floor(Math.min(280, rect.height || 280) * dpr));
                }
            }
        });

        function hideSplash() {
            document.getElementById('splash').classList.add('hidden');
        }

        // ============================================
        // FONCTIONS CLINIQUE DOCTEUR AVANCÃ‰ES
        // ============================================
        function getBrainRegion(point) {
            const x = point.x;
            const y = point.y;
            const z = point.z;

            if (y < -0.3 && z < 0) {
                return {
                    name: "Cervelet (Cerebellum)",
                    code: "cerebellum",
                    desc: "Coordination motrice primitive et tonus musculaire nÃ©onatal.",
                    bands: { delta: 65, theta: 25, alpha: 5, beta: 3, gamma: 2 },
                    amplitude: "30 Î¼V",
                    freq: "2.1 Hz",
                    activity: "Sommeil calme",
                    risk: "NORMAL",
                    explanation: "ActivitÃ© cÃ©rÃ©belleuse synchrone avec le tronc cÃ©rÃ©bral. Aucune anomalie dÃ©tectÃ©e.",
                    action: "Poursuivre la surveillance standard."
                };
            }
            if (z < -0.3) {
                return {
                    name: "Lobe Occipital",
                    code: "occipital",
                    desc: "Traitement visuel primaire et intÃ©gration sensorielle.",
                    bands: { delta: 50, theta: 35, alpha: 8, beta: 5, gamma: 2 },
                    amplitude: "42 Î¼V",
                    freq: "3.2 Hz",
                    activity: "Normal",
                    risk: "NORMAL",
                    explanation: "Ondes delta lentes physiologiques prÃ©dominantes. Pas de pointes-ondes occipitales.",
                    action: "Surveillance de routine."
                };
            }
            if (z > 0.3) {
                return {
                    name: "Lobe Frontal",
                    code: "frontal",
                    desc: "Fonctions cognitives supÃ©rieures et planification motrice.",
                    bands: { delta: 35, theta: 45, alpha: 12, beta: 6, gamma: 2 },
                    amplitude: "65 Î¼V",
                    freq: "4.8 Hz",
                    activity: "ActivitÃ© oscillatoire modÃ©rÃ©e",
                    risk: "MOYEN",
                    explanation: "Surcharge thÃªta asymÃ©trique localisÃ©e. Suspect de micro-crise infraclinique.",
                    action: "ContrÃ´ler la rÃ©activitÃ© aux stimuli, maintenir les Ã©lectrodes frontales."
                };
            }
            if (Math.abs(x) > 0.4) {
                return {
                    name: "Lobe Temporal",
                    code: "temporal",
                    desc: "Audition, mÃ©moire et intÃ©gration des Ã©motions.",
                    bands: { delta: 25, theta: 55, alpha: 10, beta: 7, gamma: 3 },
                    amplitude: "85 Î¼V",
                    freq: "5.5 Hz",
                    activity: "ActivitÃ© paroxystique suspecte",
                    risk: "CRITIQUE",
                    explanation: "DÃ©charges rÃ©pÃ©titives pointes-ondes thÃªta-delta avec rythme recrutant.",
                    action: "Alerte pÃ©diatre. PrÃ©parer protocole anti-convulsivant si crise clinique."
                };
            }
            return {
                name: "Lobe PariÃ©tal",
                code: "parietal",
                desc: "IntÃ©gration sensorielle somatosensorielle.",
                bands: { delta: 55, theta: 30, alpha: 10, beta: 4, gamma: 1 },
                amplitude: "35 Î¼V",
                freq: "2.8 Hz",
                activity: "Normal",
                risk: "NORMAL",
                explanation: "Rythme de fond synchrone et symÃ©trique. Pas d'anomalie de voltage.",
                action: "Poursuivre la surveillance."
            };
        }

        function highlightRegionPoints() {
            if (!brainMesh) return;
            const posAttr = brainMesh.geometry.attributes.position;
            const colorAttr = brainMesh.geometry.attributes.color;
            if (!posAttr || !colorAttr) return;

            if (!brainMesh.userData.originalColors) {
                brainMesh.userData.originalColors = posAttr.array.map((v, i) => colorAttr.array[i]);
            }
            const origColors = brainMesh.userData.originalColors;
            const colors = colorAttr.array;
            const pos = posAttr.array;

            const highlightColor = new THREE.Color(0x34d399);
            const criticalColor = new THREE.Color(0xf87171);

            for (let i = 0; i < pos.length / 3; i++) {
                const x = pos[i * 3];
                const y = pos[i * 3 + 1];
                const z = pos[i * 3 + 2];

                const pt = { x, y, z };
                const reg = getBrainRegion(pt);

                let colorToUse = new THREE.Color(origColors[i * 3], origColors[i * 3 + 1], origColors[i * 3 + 2]);
                let factor = 1.0;

                if (selectedRegionCode) {
                    if (reg.code === selectedRegionCode) {
                        factor = 1.8;
                        colorToUse = reg.risk === 'CRITIQUE' ? criticalColor : highlightColor;
                    } else {
                        factor = 0.2;
                    }
                }

                colors[i * 3] = colorToUse.r * factor;
                colors[i * 3 + 1] = colorToUse.g * factor;
                colors[i * 3 + 2] = colorToUse.b * factor;
            }
            colorAttr.needsUpdate = true;
        }

        function applySliceFilter() {
            if (!brainMesh) return;
            const posAttr = brainMesh.geometry.attributes.position;
            const colorAttr = brainMesh.geometry.attributes.color;
            if (!posAttr || !colorAttr) return;

            if (!brainMesh.userData.originalColors) {
                brainMesh.userData.originalColors = posAttr.array.map((v, i) => colorAttr.array[i]);
            }
            const origColors = brainMesh.userData.originalColors;
            const colors = colorAttr.array;
            const pos = posAttr.array;

            for (let i = 0; i < pos.length / 3; i++) {
                const x = pos[i * 3];
                const y = pos[i * 3 + 1];
                const z = pos[i * 3 + 2];

                let keep = true;
                if (currentSliceMode === 'axial') {
                    keep = Math.abs(y - sliceValue) < 0.12;
                } else if (currentSliceMode === 'coronal') {
                    keep = Math.abs(z - sliceValue) < 0.12;
                } else if (currentSliceMode === 'sagittal') {
                    keep = Math.abs(x - sliceValue) < 0.12;
                }

                const factor = keep ? 1.0 : 0.08;
                colors[i * 3] = origColors[i * 3] * factor;
                colors[i * 3 + 1] = origColors[i * 3 + 1] * factor;
                colors[i * 3 + 2] = origColors[i * 3 + 2] * factor;
            }
            colorAttr.needsUpdate = true;
        }

        function selectBrainRegion(region) {
            selectedRegionCode = region.code;
            highlightRegionPoints();

            document.getElementById('region-name').textContent = region.name;
            document.getElementById('region-desc').textContent = region.desc;
            document.getElementById('band-delta').textContent = region.bands.delta + '%';
            document.getElementById('band-theta').textContent = region.bands.theta + '%';
            document.getElementById('band-alpha').textContent = region.bands.alpha + '%';
            document.getElementById('band-beta').textContent = region.bands.beta + '%';
            document.getElementById('band-gamma').textContent = region.bands.gamma + '%';
            document.getElementById('region-amplitude').textContent = region.amplitude;
            document.getElementById('region-freq').textContent = region.freq;
            document.getElementById('region-activity').textContent = region.activity;

            const riskEl = document.getElementById('region-risk');
            riskEl.textContent = region.risk;
            if (region.risk === 'CRITIQUE') {
                riskEl.className = 'text-rose-400 font-bold';
            } else if (region.risk === 'MOYEN') {
                riskEl.className = 'text-amber-400 font-bold';
            } else {
                riskEl.className = 'text-emerald-400 font-bold';
            }

            document.getElementById('region-ai-conf').textContent = 'IA Confiance : ' + (region.risk === 'CRITIQUE' ? '96.8%' : '98.5%');
            document.getElementById('region-explanation').textContent = region.explanation;
            document.getElementById('region-action').textContent = region.action;

            document.getElementById('doc-region-popup').classList.remove('hidden');

            // Update bottom monitor channel title
            document.getElementById('monitor-channel-title').textContent = "MONITEUR EEG â€” CANAL PROVENANCE: " + region.name.toUpperCase();
        }

        function selectElectrode(sphere) {
            const id = sphere.userData.id;
            const urg = sphere.userData.urgence;
            const channel = sphere.userData.channel;

            zoneSpheres.forEach(s => {
                if (s === sphere) {
                    s.scale.set(0.35, 0.35, 1.0);
                } else {
                    s.scale.set(0.18, 0.18, 1.0);
                }
            });

            const electrodeData = {
                name: `Ã‰lectrode ${id} (${channel})`,
                code: id,
                desc: `Ã‰lectrode du systÃ¨me standard 10-20 positionnÃ©e en rÃ©gion homologue nÃ©onatale.`,
                bands: urg === 'CRITIQUE' ? { delta: 15, theta: 65, alpha: 10, beta: 5, gamma: 5 } : urg === 'MOYEN' ? { delta: 45, theta: 40, alpha: 10, beta: 3, gamma: 2 } : { delta: 60, theta: 30, alpha: 6, beta: 3, gamma: 1 },
                amplitude: urg === 'CRITIQUE' ? "120 Î¼V" : urg === 'MOYEN' ? "75 Î¼V" : "45 Î¼V",
                freq: urg === 'CRITIQUE' ? "6.2 Hz" : urg === 'MOYEN' ? "3.8 Hz" : "2.1 Hz",
                activity: urg === 'CRITIQUE' ? "Motif paroxystique" : urg === 'MOYEN' ? "ActivitÃ© instable" : "Sommeil calme",
                risk: urg,
                explanation: urg === 'CRITIQUE' ? `ActivitÃ© paroxystique de forte amplitude dÃ©tectÃ©e sur ${id}. Suspicion de dÃ©charge critique Ã©pileptique nÃ©onatale.` : `ActivitÃ© transitoire de moyenne amplitude dÃ©tectÃ©e. NÃ©cessite une corrÃ©lation visuelle continue.`,
                action: urg === 'CRITIQUE' ? "Alerter le neuropÃ©diatre. PrÃ©voir examen clinique et vidÃ©o synchrone." : "Maintenir sous observation stricte."
            };

            selectBrainRegion(electrodeData);
        }

        function clearBrainSelection() {
            selectedRegionCode = null;
            highlightRegionPoints();

            zoneSpheres.forEach(s => {
                s.scale.set(0.18, 0.18, 1.0);
            });

            document.getElementById('doc-region-popup').classList.add('hidden');
            document.getElementById('monitor-channel-title').textContent = "MONITEUR EEG MULTI-CANAUX (LIV-8766)";
        }

        // ============================================
        // MONITEUR EEG LOGIQUE
        // ============================================
        function initMonitor() {
            monitorCanvas = document.getElementById('monitor-eeg-canvas');
            if (!monitorCanvas) return;
            monitorCtx = monitorCanvas.getContext('2d');

            function resizeMonitorCanvas() {
                const rect = monitorCanvas.parentElement.getBoundingClientRect();
                const dpr = Math.min(window.devicePixelRatio || 1, 2);
                monitorCanvas.width = rect.width * dpr;
                monitorCanvas.height = rect.height * dpr;
            }
            resizeMonitorCanvas();
            window?.addEventListener('resize', resizeMonitorCanvas);

            function monitorLoop() {
                if (monitorPlaying) {
                    drawMonitorFrame();
                }
                monitorRafId = requestAnimationFrame(monitorLoop);
            }
            monitorLoop();
        }

        function drawMonitorFrame() {
            if (!monitorCanvas || !monitorCtx) return;
            const w = monitorCanvas.width;
            const h = monitorCanvas.height;
            const ctx = monitorCtx;

            ctx.fillStyle = '#020308';
            ctx.fillRect(0, 0, w, h);

            // Draw Grid
            ctx.strokeStyle = 'rgba(99, 102, 241, 0.08)';
            ctx.lineWidth = 1;
            const gridSpacing = w / 10;
            for (let x = 0; x < w; x += gridSpacing) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, h);
                ctx.stroke();
            }
            for (let y = 0; y < h; y += h / 4) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(w, y);
                ctx.stroke();
            }

            let currentUrgence = 'NORMAL';
            if (selectedRegionCode) {
                const sphere = zoneSpheres.find(s => s.userData.id === selectedRegionCode);
                if (sphere) currentUrgence = sphere.userData.urgence;
            } else {
                if (data.length > 0) {
                    currentUrgence = data[data.length - 1].urgence || 'NORMAL';
                }
            }

            const scrollSpeed = 90;
            const t0 = performance.now() / 1000;
            ctx.beginPath();
            ctx.strokeStyle = currentUrgence === 'CRITIQUE' ? '#f43f5e' : currentUrgence === 'MOYEN' ? '#fbbf24' : '#10b981';
            ctx.lineWidth = 1.8;
            ctx.shadowColor = ctx.strokeStyle;
            ctx.shadowBlur = currentUrgence === 'CRITIQUE' ? 6 : 0;

            const mid = h / 2;
            const scaleY = h * 0.3 * monitorZoom;

            for (let px = 0; px < w; px++) {
                const t = t0 - (w - px) / scrollSpeed * (monitorTimescale / 8);
                const y = mid - eegSampleNeonatal(t, currentUrgence, eegPhaseSeed) * scaleY;
                if (px === 0) ctx.moveTo(px, y);
                else ctx.lineTo(px, y);
            }
            ctx.stroke();
            ctx.shadowBlur = 0;
        }

        function toggleMonitorPlayback() {
            monitorPlaying = !monitorPlaying;
            document.getElementById('btn-monitor-play').textContent = monitorPlaying ? "â¸ PAUSE" : "â–¶ REPLAY";
        }

        function zoomMonitorSignal() {
            monitorZoom = monitorZoom === 1.0 ? 1.8 : monitorZoom === 1.8 ? 0.6 : 1.0;
            document.getElementById('monitor-zoom-label').textContent = monitorZoom.toFixed(1) + 'x';
        }

        function changeMonitorTimescale(select) {
            monitorTimescale = parseInt(select.value) || 8;
        }

        // ============================================
        // TIMELINE REPLAY LOGIQUE
        // ============================================
        function handleTimelineScrub(slider) {
            const pct = parseInt(slider.value);
            const timeLabel = document.getElementById('timeline-time-label');

            if (pct === 100) {
                timeLabel.textContent = "LIVE";
                timeLabel.className = "text-cyan-400 font-mono";
                return;
            }

            if (!data.length) return;
            const index = Math.floor((pct / 100) * (data.length - 1));
            const row = data[index] || {};

            const timeAgo = Math.round((data.length - 1 - index) * 1.5);
            timeLabel.textContent = `-${timeAgo}s`;
            timeLabel.className = "text-amber-400 font-mono";

            const urg = (row.urgence || 'NORMAL').toUpperCase();
            const prob = row.probabilite || 0;

            updateCliniqueUI(urg, prob);

            zoneSpheres.forEach((sph, i) => {
                let histUrg = urg;
                if (urg === 'CRITIQUE' && i % 3 === 0) histUrg = 'MOYEN';
                if (urg === 'NORMAL' && i % 5 === 0) histUrg = 'MOYEN';
                sph.userData.urgence = histUrg;
            });
            createZoneSpheres();
        }

        function toggleTimelineAutoplay() {
            const btn = document.getElementById('btn-timeline-autoplay');
            const slider = document.getElementById('timeline-slider');

            if (isTimelinePlaying) {
                clearInterval(timelineInterval);
                isTimelinePlaying = false;
                btn.textContent = "Autoplay Replay";
            } else {
                isTimelinePlaying = true;
                btn.textContent = "STOP AUTOPLAY";
                let val = 0;
                slider.value = val;
                timelineInterval = setInterval(() => {
                    val += 2;
                    if (val > 100) {
                        val = 100;
                        slider.value = val;
                        handleTimelineScrub(slider);
                        clearInterval(timelineInterval);
                        isTimelinePlaying = false;
                        btn.textContent = "Autoplay Replay";
                    } else {
                        slider.value = val;
                        handleTimelineScrub(slider);
                    }
                }, 150);
            }
        }

        // ============================================
        // 3D CONTROLS LOGIQUE
        // ============================================
        function toggleAutoRotation() {
            autoRotate = !autoRotate;
            document.getElementById('btn-auto-rotate').classList.toggle('active', autoRotate);
            document.getElementById('btn-auto-rotate').style.borderColor = autoRotate ? '#34d399' : 'rgba(167, 139, 250, 0.3)';
        }

        function resetCameraView() {
            controls.reset();
            camera.position.set(0, 0.12, 2.95);
            controls.target.set(0, 0, 0);
            controls.update();
        }

        function toggleWireframeMode() {
            wireframeActive = !wireframeActive;
            if (brainSolidMesh) {
                brainSolidMesh.material.wireframe = wireframeActive;
            }
            document.getElementById('btn-wireframe').classList.toggle('active', wireframeActive);
            document.getElementById('btn-wireframe').style.borderColor = wireframeActive ? '#34d399' : 'rgba(167, 139, 250, 0.3)';
        }

        function changeBrainOpacity(slider) {
            const val = parseFloat(slider.value) / 100;
            if (brainSolidMesh) {
                brainSolidMesh.material.opacity = val * 0.25;
            }
        }

        function setSliceMode(mode) {
            currentSliceMode = mode;
            const btnNone = document.getElementById('slice-none');
            const btnAxial = document.getElementById('slice-axial');
            const btnCoronal = document.getElementById('slice-coronal');
            const btnSagittal = document.getElementById('slice-sagittal');
            const sliderCont = document.getElementById('slice-slider-container');

            [btnNone, btnAxial, btnCoronal, btnSagittal].forEach(b => {
                b.className = "px-1.5 py-0.5 bg-slate-900 text-slate-400 rounded text-[9px] border border-slate-800";
            });

            if (mode === 'none') {
                btnNone.className = "px-1.5 py-0.5 bg-indigo-500/20 text-indigo-300 rounded text-[9px] border border-indigo-500/40";
                sliderCont.classList.add('hidden');
            } else {
                sliderCont.classList.remove('hidden');
                if (mode === 'axial') btnAxial.className = "px-1.5 py-0.5 bg-indigo-500/20 text-indigo-300 rounded text-[9px] border border-indigo-500/40";
                if (mode === 'coronal') btnCoronal.className = "px-1.5 py-0.5 bg-indigo-500/20 text-indigo-300 rounded text-[9px] border border-indigo-500/40";
                if (mode === 'sagittal') btnSagittal.className = "px-1.5 py-0.5 bg-indigo-500/20 text-indigo-300 rounded text-[9px] border border-indigo-500/40";
            }
            applySliceFilter();
        }

        function handleSliceScrub(slider) {
            sliceValue = parseFloat(slider.value) / 100 * brainRadius;
            applySliceFilter();
        }

        // ============================================
        // IMMERSIVE ANALYSIS VR-LIKE DANS CANVAS
        // ============================================
        function animateCameraTo(pos, lookAt, duration = 1500, callback) {
            const startPos = camera.position.clone();
            const startLookAt = controls.target.clone();
            const startTime = performance.now();

            function step() {
                const elapsed = performance.now() - startTime;
                const progress = Math.min(elapsed / duration, 1.0);
                const t = progress < 0.5 ? 2 * progress * progress : -1 + (4 - 2 * progress) * progress;

                camera.position.lerpVectors(startPos, pos, t);
                controls.target.lerpVectors(startLookAt, lookAt, t);
                controls.update();

                if (progress < 1.0) {
                    requestAnimationFrame(step);
                } else {
                    if (callback) callback();
                }
            }
            step();
        }

        function toggleImmersiveAnalysis() {
            const btn = document.getElementById('btn-immersive-trigger');
            if (immersiveModeActive) {
                immersiveModeActive = false;
                btn.innerHTML = "<span>âœ¨</span> Entrer en Analyse Immersive";
                btn.className = "w-full py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg";

                animateCameraTo(new THREE.Vector3(0, 0.12, 2.95), new THREE.Vector3(0, 0, 0), 1800);
                if (brainMesh) brainMesh.material.size = 0.025;
                removeImmersiveHotspots();
            } else {
                immersiveModeActive = true;
                btn.innerHTML = "<span>ðŸšª</span> Quitter l'Analyse Immersive";
                btn.className = "w-full py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-lg";

                animateCameraTo(new THREE.Vector3(0, 0, 0.08), new THREE.Vector3(0, 0.05, -0.2), 2200, () => {
                    if (brainMesh) brainMesh.material.size = 0.08;
                    spawnImmersiveHotspots();
                });
            }
        }

        function spawnImmersiveHotspots() {
            const regions = [
                { name: "Cortex Frontal", pos: new THREE.Vector3(0, 0.4, 0.4), code: "frontal" },
                { name: "Cortex Temporal", pos: new THREE.Vector3(0.5, -0.2, 0), code: "temporal" },
                { name: "Cortex Occipital", pos: new THREE.Vector3(0, 0.2, -0.5), code: "occipital" }
            ];

            const canvas = document.createElement('canvas');
            canvas.width = 64; canvas.height = 64;
            const ctx = canvas.getContext('2d');
            const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
            grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
            grad.addColorStop(0.3, 'rgba(139, 92, 246, 0.8)');
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 64, 64);
            const tex = new THREE.CanvasTexture(canvas);

            regions.forEach(r => {
                const mat = new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending });
                const sprite = new THREE.Sprite(mat);
                sprite.position.copy(r.pos);
                sprite.scale.set(0.18, 0.18, 1.0);
                sprite.userData = { isHotspot: true, code: r.code, name: r.name };
                brainGroup.add(sprite);
                immersiveHotspots.push(sprite);
            });
        }

        function removeImmersiveHotspots() {
            immersiveHotspots.forEach(h => {
                brainGroup.remove(h);
            });
            immersiveHotspots = [];
        }

        // ============================================
        // RAPPORT MÃ‰DICAL & EXPORTATIONS
        // ============================================
        function exportClinicalData(type) {
            if (type === 'pdf') {
                window.print();
            } else if (type === 'csv') {
                let csvContent = "data:text/csv;charset=utf-8,Canal,Urgence,Probabilite,Frequence,Amplitude\n";
                csvContent += `Fp1-F3,NORMAL,0.12,2.1,45\n`;
                csvContent += `F3-C3,MOYEN,0.45,3.8,75\n`;
                csvContent += `C4-P4,CRITIQUE,0.95,6.2,120\n`;

                const encodedUri = encodeURI(csvContent);
                const link = document.createElement("a");
                link.setAttribute("href", encodedUri);
                link.setAttribute("download", "neonatal_eeg_raw_data.csv");
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            } else if (type === 'screenshot') {
                renderer.render(scene, camera);
                const dataURL = renderer.domElement.toDataURL("image/png");
                const link = document.createElement("a");
                link.setAttribute("href", dataURL);
                link.setAttribute("download", "neonatal_brain_3d_render.png");
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            } else if (type === 'ai') {
                alert("ðŸ¤– RAPPORT D'EXPLICABILITÃ‰ IA GÃ‰NÃ‰RÃ‰ :\n\nPrediction: Suspicion de micro-crise localisÃ©e sur le Lobe Frontal et Temporal.\nReason: Augmentation du rythme ThÃªta et pics pointes-ondes rÃ©pÃ©tÃ©s.\nRecommendation: Maintenir la surveillance et prÃ©voir corrÃ©lation clinique.");
            }
        }

        function addDoctorAlert(agent, text, type = 'info') {
            const list = document.getElementById('doc-notif-list');
            if (!list) return;

            const div = document.createElement('div');
            const colorClass = type === 'critical' ? 'text-rose-400' : type === 'warning' ? 'text-amber-400' : 'text-cyan-400';
            div.className = "bg-indigo-950/20 p-1.5 rounded border border-slate-800/60";
            div.innerHTML = `
                <span class="${colorClass} block font-semibold text-left">${agent}</span>
                <span class="text-slate-400 block text-left">${text}</span>
            `;
            list.insertBefore(div, list.firstChild);

            while (list.children.length > 8) {
                list.removeChild(list.lastChild);
            }

            const badge = document.getElementById('doc-notif-badge');
            if (badge) {
                const count = parseInt(badge.textContent) || 0;
                badge.textContent = count + 1;
            }
        }

        function updateSessionInfo() {
            const d = new Date();
            document.getElementById('session-date').textContent = d.toLocaleDateString('fr-FR', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            });
            const total = data.length;
            const segPerMin = 60;
            const mins = total > 0 ? Math.round(total / 19 / segPerMin) : 0;
            document.getElementById('session-duration').textContent = mins > 0 ? mins + ' min' : 'â€”';
        }

        document.getElementById("btn-presentation")?.addEventListener('click', () => {
            document.body.classList.toggle('presentation-mode');
            const isPres = document.body.classList.contains('presentation-mode');
            if (!document.fullscreenElement && isPres) {
                document.documentElement.requestFullscreen?.();
            } else if (document.fullscreenElement && !isPres) {
                document.exitFullscreen?.();
            }
        });
        document?.addEventListener('fullscreenchange', () => {
            if (!document.fullscreenElement) document.body.classList.remove('presentation-mode');
        });

        document.getElementById("btn-export")?.addEventListener('click', () => window.print());

        // DonnÃ©es de simulation intÃ©grÃ©es (fallback si le serveur Flask n'est pas lancÃ©)
        const SIMULATION_DATA = [
            { "urgence": "CRITIQUE", "probabilite": 0.91, "canal": "Fp1-F3", "compression": 0.72 },
            { "urgence": "CRITIQUE", "probabilite": 0.88, "canal": "F3-C3", "compression": 0.68 },
            { "urgence": "MOYEN", "probabilite": 0.61, "canal": "C3-P3", "compression": 0.55 },
            { "urgence": "MOYEN", "probabilite": 0.58, "canal": "P3-O1", "compression": 0.51 },
            { "urgence": "NORMAL", "probabilite": 0.12, "canal": "Fp2-F4", "compression": 0.30 },
            { "urgence": "NORMAL", "probabilite": 0.09, "canal": "F4-C4", "compression": 0.28 },
            { "urgence": "CRITIQUE", "probabilite": 0.95, "canal": "C4-P4", "compression": 0.80 },
            { "urgence": "MOYEN", "probabilite": 0.55, "canal": "P4-O2", "compression": 0.48 },
            { "urgence": "NORMAL", "probabilite": 0.18, "canal": "Fz-Cz", "compression": 0.32 },
            { "urgence": "NORMAL", "probabilite": 0.07, "canal": "Cz-Pz", "compression": 0.25 }
        ];

        // ============================================
        // TOGGLE CLINIQUE / PARENT
        // ============================================
        const btnMedecin = document.getElementById('btn-medecin');
        const btnParent = document.getElementById('btn-parent');
        const viewParent = document.getElementById('view-parent');
        let miniBrainInitialized = false;
        let parentChartInitialized = false;

        function setMode(mode) {
            try {
                const vrBtn = document.getElementById('VRButton');
                if (mode === 'parent') {
                    if (!viewParent) {
                        alert("Erreur: L'interface parent est introuvable !");
                        return;
                    }
                    viewParent.classList.remove('hidden');
                    viewParent.classList.add('flex');
                    viewParent.style.display = 'flex';
                    document.body.classList.add('parent-mode');
                    if (btnParent) btnParent.classList.add('active');
                    if (btnMedecin) btnMedecin.classList.remove('active');
                    if (vrBtn) vrBtn.style.display = 'none';

                    // Lazy init the premium parent visuals
                    if (!miniBrainInitialized) {
                        try {
                            initMiniBrain();
                            miniBrainInitialized = true;
                        } catch (e) {
                            console.error("Error in initMiniBrain:", e);
                        }
                    }
                    if (!parentChartInitialized) {
                        try {
                            initParentChart();
                            parentChartInitialized = true;
                        } catch (e) {
                            console.error("Error in initParentChart:", e);
                        }
                    }
                } else {
                    if (viewParent) {
                        viewParent.style.display = 'none';
                        viewParent.classList.add('hidden');
                        viewParent.classList.remove('flex');
                    }
                    document.body.classList.remove('parent-mode');
                    if (btnMedecin) btnMedecin.classList.add('active');
                    if (btnParent) btnParent.classList.remove('active');
                    if (vrBtn) vrBtn.style.display = '';
                }
            } catch (err) {
                alert("Erreur lors du changement de mode: " + err.message);
                console.error(err);
            }
        }
        if (btnMedecin && btnParent) {
            btnMedecin?.addEventListener('click', () => setMode('medecin'));
            btnParent?.addEventListener('click', () => setMode('parent'));
        }

        // Bind Advanced Clinical Workstation Events
        const btnAutoRotate = document.getElementById('btn-auto-rotate');
        if (btnAutoRotate) btnAutoRotate.onclick = toggleAutoRotation;

        const btnResetView = document.getElementById('btn-reset-view');
        if (btnResetView) btnResetView.onclick = resetCameraView;

        const btnWireframe = document.getElementById('btn-wireframe');
        if (btnWireframe) btnWireframe.onclick = toggleWireframeMode;

        const btnSliceNone = document.getElementById('slice-none');
        if (btnSliceNone) btnSliceNone.onclick = () => setSliceMode('none');
        const btnSliceAxial = document.getElementById('slice-axial');
        if (btnSliceAxial) btnSliceAxial.onclick = () => setSliceMode('axial');
        const btnSliceCoronal = document.getElementById('slice-coronal');
        if (btnSliceCoronal) btnSliceCoronal.onclick = () => setSliceMode('coronal');
        const btnSliceSagittal = document.getElementById('slice-sagittal');
        if (btnSliceSagittal) btnSliceSagittal.onclick = () => setSliceMode('sagittal');

        const btnClosePopup = document.getElementById('btn-close-region-popup');
        if (btnClosePopup) btnClosePopup.onclick = clearBrainSelection;

        const btnImmersive = document.getElementById('btn-immersive-trigger');
        if (btnImmersive) btnImmersive.onclick = toggleImmersiveAnalysis;

        const btnMonPlay = document.getElementById('btn-monitor-play');
        if (btnMonPlay) btnMonPlay.onclick = toggleMonitorPlayback;
        const btnMonZoom = document.getElementById('btn-monitor-zoom');
        if (btnMonZoom) btnMonZoom.onclick = zoomMonitorSignal;

        const btnTimelinePlay = document.getElementById('btn-timeline-autoplay');
        if (btnTimelinePlay) btnTimelinePlay.onclick = toggleTimelineAutoplay;

        const btnExpPdf = document.getElementById('btn-export-pdf');
        if (btnExpPdf) btnExpPdf.onclick = () => exportClinicalData('pdf');
        const btnExpCsv = document.getElementById('btn-export-csv');
        if (btnExpCsv) btnExpCsv.onclick = () => exportClinicalData('csv');
        const btnCap3d = document.getElementById('btn-capture-3d');
        if (btnCap3d) btnCap3d.onclick = () => exportClinicalData('screenshot');
        const btnAiExp = document.getElementById('btn-ai-explainability');
        if (btnAiExp) btnAiExp.onclick = () => exportClinicalData('ai');

        // ============================================
        // VUE PARENT - ENTRÃ‰ES ET GRAPHES DYNAMIQUES
        // ============================================
        let miniScene, miniCamera, miniRenderer, miniBrainMesh;
        function initMiniBrain() {
            const canvas = document.getElementById('mini-brain-canvas');
            if (!canvas) return;
            const width = canvas.clientWidth || 250;
            const height = canvas.clientHeight || 176;

            miniScene = new THREE.Scene();

            miniCamera = new THREE.PerspectiveCamera(40, width / height, 0.1, 10);
            miniCamera.position.z = 2.5;

            miniRenderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
            miniRenderer.setSize(width, height, false);
            miniRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

            const particleCount = 1500;
            const geo = new THREE.BufferGeometry();
            const pos = new Float32Array(particleCount * 3);
            const colors = new Float32Array(particleCount * 3);

            const color1 = new THREE.Color(0x8b5cf6);
            const color2 = new THREE.Color(0x06b6d4);

            for (let i = 0; i < particleCount; i++) {
                const u = Math.random();
                const v = Math.random();
                const theta = u * 2.0 * Math.PI;
                const phi = Math.acos(2.0 * v - 1.0);

                let r = 0.8;
                const hemisphereGap = Math.abs(Math.cos(theta)) < 0.08 ? 0.8 : 1.0;
                const gyri = 1.0 + 0.06 * Math.sin(theta * 10) * Math.sin(phi * 10);
                const zScale = 1.2;

                r = r * hemisphereGap * gyri;

                const x = r * Math.sin(phi) * Math.cos(theta);
                const y = r * Math.sin(phi) * Math.sin(theta);
                const z = r * Math.cos(phi) * zScale;

                pos[i * 3] = x;
                pos[i * 3 + 1] = y;
                pos[i * 3 + 2] = z;

                const mixedColor = color1.clone().lerp(color2, Math.random());
                colors[i * 3] = mixedColor.r;
                colors[i * 3 + 1] = mixedColor.g;
                colors[i * 3 + 2] = mixedColor.b;
            }

            geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

            const mat = new THREE.PointsMaterial({
                size: 0.035,
                vertexColors: true,
                transparent: true,
                opacity: 0.8,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });

            miniBrainMesh = new THREE.Points(geo, mat);
            miniScene.add(miniBrainMesh);

            function animateMini() {
                if (document.body.classList.contains('parent-mode')) {
                    miniBrainMesh.rotation.y += 0.005;
                    miniRenderer.render(miniScene, miniCamera);
                }
                requestAnimationFrame(animateMini);
            }
            animateMini();
        }

        let countdownSec = 15 * 60;
        function initCountdown() {
            setInterval(() => {
                if (countdownSec > 0) {
                    countdownSec--;
                } else {
                    countdownSec = 15 * 60;
                }
                const min = Math.floor(countdownSec / 60).toString().padStart(2, '0');
                const sec = (countdownSec % 60).toString().padStart(2, '0');
                const el = document.getElementById('parent-countdown');
                if (el) el.textContent = `${min}:${sec}`;
            }, 1000);
        }

        function initParentListeners() {
            // Parent Mode notifications overlay
            const btnNotif = document.getElementById('btn-parent-notif');
            const notifModal = document.getElementById('parent-notif-modal');
            const notifBox = document.getElementById('parent-notif-box');
            const btnCloseNotif = document.getElementById('btn-close-parent-notif');

            if (btnNotif && notifModal && notifBox && btnCloseNotif) {
                btnNotif.onclick = () => {
                    notifModal.classList.remove('hidden');
                    setTimeout(() => {
                        notifBox.classList.remove('scale-95', 'opacity-0');
                        notifBox.classList.add('scale-100', 'opacity-100');
                    }, 50);
                };
                btnCloseNotif.onclick = () => {
                    notifBox.classList.add('scale-95', 'opacity-0');
                    notifBox.classList.remove('scale-100', 'opacity-100');
                    setTimeout(() => {
                        notifModal.classList.add('hidden');
                    }, 300);
                };
                notifModal.onclick = (e) => {
                    if (e.target === notifModal) btnCloseNotif.onclick();
                };
            }



            // Language Selector
            const langSel = document.getElementById('parent-lang');
            if (langSel) {
                window.i18nDict = {
                    fr: {
                        "Surveillance Continue de votre BÃ©bÃ©": "Surveillance Continue de votre BÃ©bÃ©",
                        "Chambre 104": "Chambre 104",
                        "Age:": "Age:",
                        "jours": "jours",
                        "Poids:": "Poids:",
                        "Ã‰TAT EEG EN DIRECT": "Ã‰TAT EEG EN DIRECT",
                        "Calme": "Calme",
                        "Ã€ surveiller": "Ã€ surveiller",
                        "Alertes": "Alertes",
                        "Ã‰volution de l'activitÃ©": "Ã‰volution de l'activitÃ©",
                        "HEURES": "HEURES",
                        "Cerveau 3D Interactif": "Cerveau 3D Interactif",
                        "Actif": "Actif",
                        "Vue Mini 3D": "Vue Mini 3D",
                        "Zones Actives": "Zones Actives",
                        "Zoomer": "Zoomer",
                        "Pivoter": "Pivoter",
                        "Historique des Ã‰vÃ©nements": "Historique des Ã‰vÃ©nements",
                        "Tout est normal": "Tout est normal",
                        "Surveillance JADE confirmÃ©e.": "Surveillance JADE confirmÃ©e.",
                        "Analyse IA complÃ©tÃ©e": "Analyse IA complÃ©tÃ©e",
                        "Aucune onde atypique relevÃ©e.": "Aucune onde atypique relevÃ©e.",
                        "ActivitÃ© stable": "ActivitÃ© stable",
                        "Sommeil calme dÃ©tectÃ©.": "Sommeil calme dÃ©tectÃ©.",
                        "InterprÃ©tation IA": "InterprÃ©tation IA",
                        "Aucune activitÃ© EEG anormale dÃ©tectÃ©e.": "Aucune activitÃ© EEG anormale dÃ©tectÃ©e.",
                        "L'activitÃ© cÃ©rÃ©brale semble normale.": "L'activitÃ© cÃ©rÃ©brale semble normale.",
                        "Le bÃ©bÃ© dort paisiblement.": "Le bÃ©bÃ© dort paisiblement.",
                        "Confiance de l'IA": "Confiance de l'IA",
                        "Tout va bien": "Tout va bien",
                        "Votre bÃ©bÃ© est calme. La surveillance continue en arriÃ¨re-plan.": "Votre bÃ©bÃ© est calme. La surveillance continue en arriÃ¨re-plan.",
                        "Petite activitÃ© dÃ©tectÃ©e": "Petite activitÃ© dÃ©tectÃ©e",
                        "Rien d'inquiÃ©tant pour le moment â€” le systÃ¨me reste attentif.": "Rien d'inquiÃ©tant pour le moment â€” le systÃ¨me reste attentif.",
                        "Une alerte a Ã©tÃ© dÃ©tectÃ©e": "Une alerte a Ã©tÃ© dÃ©tectÃ©e",
                        "Restez calme. L'Ã©quipe mÃ©dicale a Ã©tÃ© prÃ©venue automatiquement.": "Restez calme. L'Ã©quipe mÃ©dicale a Ã©tÃ© prÃ©venue automatiquement.",
                        "Score Bien-Ãªtre": "Score Bien-Ãªtre",
                        "Excellent": "Excellent",
                        "PROCHAINE ANALYSE IA": "PROCHAINE ANALYSE IA",
                        "Surveillance continue": "Surveillance continue",
                        "Compte Ã  rebours": "Compte Ã  rebours",
                        "Comprendre les rÃ©sultats": "Comprendre les rÃ©sultats",
                        "DÃ©couvrez ce que signifient les mesures et comment fonctionne l'EEG nÃ©onatal": "DÃ©couvrez ce que signifient les mesures et comment fonctionne l'EEG nÃ©onatal",
                        "Pourquoi surveiller ?": "Pourquoi surveiller ?",
                        "Que veut dire 'Calme' ?": "Que veut dire 'Calme' ?",
                        "Qu'est-ce que l'EEG ?": "Qu'est-ce que l'EEG ?",
                        "Rapports EEG et Historique": "Rapports EEG et Historique",
                        "TÃ©lÃ©chargez le rapport formel gÃ©nÃ©rÃ© par le systÃ¨me d'agents cliniques": "TÃ©lÃ©chargez le rapport formel gÃ©nÃ©rÃ© par le systÃ¨me d'agents cliniques",
                        "Partager": "Partager",
                        "Historique": "Historique",
                        "PDF": "PDF",
                        "Note du MÃ©decin": "Note du MÃ©decin",
                        "Votre bÃ©bÃ© progresse bien. Aucune intervention n'est requise actuellement": "Votre bÃ©bÃ© progresse bien. Aucune intervention n'est requise actuellement",
                        "SCORE BIEN-ÃŠTRE": "SCORE BIEN-ÃŠTRE",
                        "Ã‰tat EEG en Direct": "Ã‰tat EEG en Direct",
                        "Matin": "Matin",
                        "AprÃ¨s-midi": "AprÃ¨s-midi",
                        "SoirÃ©e": "SoirÃ©e",
                        "Nuit": "Nuit",
                        "24 HEURES": "24 HEURES",
                        "BÃ©bÃ© Lucas": "BÃ©bÃ© Lucas"
                    },
                    en: {
                        "Surveillance Continue de votre BÃ©bÃ©": "Continuous Monitoring of your Baby",
                        "Chambre 104": "Room 104",
                        "Age:": "Age:",
                        "jours": "days",
                        "Poids:": "Weight:",
                        "Ã‰TAT EEG EN DIRECT": "LIVE EEG STATUS",
                        "Calme": "Calm",
                        "Ã€ surveiller": "Monitor",
                        "Alertes": "Alerts",
                        "Ã‰volution de l'activitÃ©": "Activity Evolution",
                        "HEURES": "HOURS",
                        "Cerveau 3D Interactif": "Interactive 3D Brain",
                        "Actif": "Active",
                        "Vue Mini 3D": "Mini 3D View",
                        "Zones Actives": "Active Zones",
                        "Zoomer": "Zoom",
                        "Pivoter": "Rotate",
                        "Historique des Ã‰vÃ©nements": "Event History",
                        "Tout est normal": "Everything is normal",
                        "Surveillance JADE confirmÃ©e.": "JADE monitoring confirmed.",
                        "Analyse IA complÃ©tÃ©e": "AI Analysis completed",
                        "Aucune onde atypique relevÃ©e.": "No atypical waves detected.",
                        "ActivitÃ© stable": "Stable activity",
                        "Sommeil calme dÃ©tectÃ©.": "Calm sleep detected.",
                        "InterprÃ©tation IA": "AI Interpretation",
                        "Aucune activitÃ© EEG anormale dÃ©tectÃ©e.": "No abnormal EEG activity detected.",
                        "L'activitÃ© cÃ©rÃ©brale semble normale.": "Brain activity seems normal.",
                        "Le bÃ©bÃ© dort paisiblement.": "Baby is sleeping peacefully.",
                        "Confiance de l'IA": "AI Confidence",
                        "Tout va bien": "Everything is fine",
                        "Votre bÃ©bÃ© est calme. La surveillance continue en arriÃ¨re-plan.": "Your baby is calm. Monitoring continues in the background.",
                        "Petite activitÃ© dÃ©tectÃ©e": "Slight activity detected",
                        "Rien d'inquiÃ©tant pour le moment â€” le systÃ¨me reste attentif.": "Nothing worrying for now â€” system remains attentive.",
                        "Une alerte a Ã©tÃ© dÃ©tectÃ©e": "An alert has been detected",
                        "Restez calme. L'Ã©quipe mÃ©dicale a Ã©tÃ© prÃ©venue automatiquement.": "Stay calm. Medical team has been notified automatically.",
                        "Score Bien-Ãªtre": "Wellness Score",
                        "Excellent": "Excellent",
                        "PROCHAINE ANALYSE IA": "NEXT AI ANALYSIS",
                        "Surveillance continue": "Continuous monitoring",
                        "Compte Ã  rebours": "Countdown",
                        "Comprendre les rÃ©sultats": "Understanding the results",
                        "DÃ©couvrez ce que signifient les mesures et comment fonctionne l'EEG nÃ©onatal": "Discover what the measures mean and how neonatal EEG works",
                        "Pourquoi surveiller ?": "Why monitor?",
                        "Que veut dire 'Calme' ?": "What does 'Calm' mean?",
                        "Qu'est-ce que l'EEG ?": "What is an EEG?",
                        "Rapports EEG et Historique": "EEG Reports and History",
                        "TÃ©lÃ©chargez le rapport formel gÃ©nÃ©rÃ© par le systÃ¨me d'agents cliniques": "Download the formal report generated by the clinical agent system",
                        "Partager": "Share",
                        "Historique": "History",
                        "PDF": "PDF",
                        "Note du MÃ©decin": "Doctor's Note",
                        "Votre bÃ©bÃ© progresse bien. Aucune intervention n'est requise actuellement": "Your baby is progressing well. No intervention required currently",
                        "SCORE BIEN-ÃŠTRE": "WELLNESS SCORE",
                        "Ã‰tat EEG en Direct": "Live EEG Status",
                        "Matin": "Morning",
                        "AprÃ¨s-midi": "Afternoon",
                        "SoirÃ©e": "Evening",
                        "Nuit": "Night",
                        "24 HEURES": "24 HOURS",
                        "BÃ©bÃ© Lucas": "Baby Lucas",
                        "Ã‰quipe de Garde": "Medical Team",
                        "En ligne": "Online",
                        "Bonjour, je suis l'infirmiÃ¨re de garde. Comment puis-je vous aider pour BÃ©bÃ© Lucas ?": "Hello, I am the nurse on duty. How can I help you with Baby Lucas?",
                        "Alerte DÃ©clenchÃ©e": "Alert Triggered",
                        "Transmission de l'urgence Ã  l'Ã©quipe de rÃ©animation nÃ©onatale...": "Transmitting emergency to the neonatal team...",
                        "L'Ã©quipe a reÃ§u l'alerte et est en route.": "The team has received the alert and is on the way.",
                        "Fermer": "Close"
                    },
                    ar: {
                        "Surveillance Continue de votre BÃ©bÃ©": "Ø§Ù„Ù…Ø±Ø§Ù‚Ø¨Ø© Ø§Ù„Ù…Ø³ØªÙ…Ø±Ø© Ù„Ø·ÙÙ„Ùƒ",
                        "Chambre 104": "ØºØ±ÙØ© 104",
                        "Age:": "Ø§Ù„Ø¹Ù…Ø±:",
                        "jours": "Ø£ÙŠØ§Ù…",
                        "Poids:": "Ø§Ù„ÙˆØ²Ù†:",
                        "Ã‰TAT EEG EN DIRECT": "Ø­Ø§Ù„Ø© ØªØ®Ø·ÙŠØ· Ø§Ù„Ø¯Ù…Ø§Øº Ø§Ù„Ù…Ø¨Ø§Ø´Ø±",
                        "Calme": "Ù‡Ø§Ø¯Ø¦",
                        "Ã€ surveiller": "Ù„Ù„Ù…Ø±Ø§Ù‚Ø¨Ø©",
                        "Alertes": "ØªÙ†Ø¨ÙŠÙ‡Ø§Øª",
                        "Ã‰volution de l'activitÃ©": "ØªØ·ÙˆØ± Ø§Ù„Ù†Ø´Ø§Ø·",
                        "HEURES": "Ø³Ø§Ø¹Ø§Øª",
                        "Cerveau 3D Interactif": "Ø¯Ù…Ø§Øº Ø«Ù„Ø§Ø«ÙŠ Ø§Ù„Ø£Ø¨Ø¹Ø§Ø¯ ØªÙØ§Ø¹Ù„ÙŠ",
                        "Actif": "Ù†Ø´Ø·",
                        "Vue Mini 3D": "Ø¹Ø±Ø¶ Ø«Ù„Ø§Ø«ÙŠ Ø§Ù„Ø£Ø¨Ø¹Ø§Ø¯ Ù…ØµØºØ±",
                        "Zones Actives": "Ø§Ù„Ù…Ù†Ø§Ø·Ù‚ Ø§Ù„Ù†Ø´Ø·Ø©",
                        "Zoomer": "ØªÙƒØ¨ÙŠØ±",
                        "Pivoter": "ØªØ¯ÙˆÙŠØ±",
                        "Historique des Ã‰vÃ©nements": "Ø³Ø¬Ù„ Ø§Ù„Ø£Ø­Ø¯Ø§Ø«",
                        "Tout est normal": "ÙƒÙ„ Ø´ÙŠØ¡ Ø·Ø¨ÙŠØ¹ÙŠ",
                        "Surveillance JADE confirmÃ©e.": "ØªÙ… ØªØ£ÙƒÙŠØ¯ Ù…Ø±Ø§Ù‚Ø¨Ø© JADE.",
                        "Analyse IA complÃ©tÃ©e": "Ø§ÙƒØªÙ…Ù„ ØªØ­Ù„ÙŠÙ„ Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ",
                        "Aucune onde atypique relevÃ©e.": "Ù„Ù… ÙŠØªÙ… Ø§ÙƒØªØ´Ø§Ù Ù…ÙˆØ¬Ø§Øª ØºÙŠØ± Ù†Ù…Ø·ÙŠØ©.",
                        "ActivitÃ© stable": "Ù†Ø´Ø§Ø· Ù…Ø³ØªÙ‚Ø±",
                        "Sommeil calme dÃ©tectÃ©.": "ØªÙ… Ø§ÙƒØªØ´Ø§Ù Ù†ÙˆÙ… Ù‡Ø§Ø¯Ø¦.",
                        "InterprÃ©tation IA": "ØªÙØ³ÙŠØ± Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ",
                        "Aucune activitÃ© EEG anormale dÃ©tectÃ©e.": "Ù„Ù… ÙŠØªÙ… Ø§ÙƒØªØ´Ø§Ù Ø£ÙŠ Ù†Ø´Ø§Ø· ØºÙŠØ± Ø·Ø¨ÙŠØ¹ÙŠ.",
                        "L'activitÃ© cÃ©rÃ©brale semble normale.": "Ù†Ø´Ø§Ø· Ø§Ù„Ø¯Ù…Ø§Øº ÙŠØ¨Ø¯Ùˆ Ø·Ø¨ÙŠØ¹ÙŠØ§.",
                        "Le bÃ©bÃ© dort paisiblement.": "Ø§Ù„Ø·ÙÙ„ ÙŠÙ†Ø§Ù… Ø¨Ø³Ù„Ø§Ù….",
                        "Confiance de l'IA": "Ø«Ù‚Ø© Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ",
                        "Tout va bien": "ÙƒÙ„ Ø´ÙŠØ¡ Ø¹Ù„Ù‰ Ù…Ø§ ÙŠØ±Ø§Ù…",
                        "Votre bÃ©bÃ© est calme. La surveillance continue en arriÃ¨re-plan.": "Ø·ÙÙ„Ùƒ Ù‡Ø§Ø¯Ø¦. ØªØ³ØªÙ…Ø± Ø§Ù„Ù…Ø±Ø§Ù‚Ø¨Ø© ÙÙŠ Ø§Ù„Ø®Ù„ÙÙŠØ©.",
                        "Petite activitÃ© dÃ©tectÃ©e": "ØªÙ… Ø§ÙƒØªØ´Ø§Ù Ù†Ø´Ø§Ø· Ø·ÙÙŠÙ",
                        "Rien d'inquiÃ©tant pour le moment â€” le systÃ¨me reste attentif.": "Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ù…Ø§ ÙŠØ¯Ø¹Ùˆ Ù„Ù„Ù‚Ù„Ù‚ ÙÙŠ Ø§Ù„ÙˆÙ‚Øª Ø§Ù„Ø­Ø§Ù„ÙŠ â€” ÙŠØ¸Ù„ Ø§Ù„Ù†Ø¸Ø§Ù… ÙŠÙ‚Ø¸Ù‹Ø§.",
                        "Une alerte a Ã©tÃ© dÃ©tectÃ©e": "ØªÙ… Ø§ÙƒØªØ´Ø§Ù ØªÙ†Ø¨ÙŠÙ‡",
                        "Restez calme. L'Ã©quipe mÃ©dicale a Ã©tÃ© prÃ©venue automatiquement.": "Ø§Ø¨Ù‚ Ù‡Ø§Ø¯Ø¦Ø§Ù‹. ØªÙ… Ø¥Ø®Ø·Ø§Ø± Ø§Ù„ÙØ±ÙŠÙ‚ Ø§Ù„Ø·Ø¨ÙŠ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹.",
                        "Score Bien-Ãªtre": "Ù†Ù‚Ø§Ø· Ø§Ù„Ø±ÙØ§Ù‡ÙŠØ©",
                        "Excellent": "Ù…Ù…ØªØ§Ø²",
                        "PROCHAINE ANALYSE IA": "Ø§Ù„ØªØ­Ù„ÙŠÙ„ Ø§Ù„Ù‚Ø§Ø¯Ù… Ù„Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ",
                        "Surveillance continue": "Ù…Ø±Ø§Ù‚Ø¨Ø© Ù…Ø³ØªÙ…Ø±Ø©",
                        "Compte Ã  rebours": "Ø¹Ø¯ ØªÙ†Ø§Ø²Ù„ÙŠ",
                        "Comprendre les rÃ©sultats": "ÙÙ‡Ù… Ø§Ù„Ù†ØªØ§Ø¦Ø¬",
                        "DÃ©couvrez ce que signifient les mesures et comment fonctionne l'EEG nÃ©onatal": "Ø§ÙƒØªØ´Ù Ù…Ø§ ØªØ¹Ù†ÙŠÙ‡ Ø§Ù„Ù‚ÙŠØ§Ø³Ø§Øª ÙˆÙƒÙŠÙ ÙŠØ¹Ù…Ù„ ØªØ®Ø·ÙŠØ· Ø§Ù„Ø¯Ù…Ø§Øº Ù„Ø­Ø¯ÙŠØ«ÙŠ Ø§Ù„ÙˆÙ„Ø§Ø¯Ø©",
                        "Pourquoi surveiller ?": "Ù„Ù…Ø§Ø°Ø§ Ø§Ù„Ù…Ø±Ø§Ù‚Ø¨Ø© ØŸ",
                        "Que veut dire 'Calme' ?": "Ù…Ø§Ø°Ø§ ÙŠØ¹Ù†ÙŠ 'Ù‡Ø§Ø¯Ø¦' ØŸ",
                        "Qu'est-ce que l'EEG ?": "Ù…Ø§ Ù‡Ùˆ ØªØ®Ø·ÙŠØ· Ø§Ù„Ø¯Ù…Ø§Øº ØŸ",
                        "Rapports EEG et Historique": "ØªÙ‚Ø§Ø±ÙŠØ± ÙˆØªØ§Ø±ÙŠØ® ØªØ®Ø·ÙŠØ· Ø§Ù„Ø¯Ù…Ø§Øº",
                        "TÃ©lÃ©chargez le rapport formel gÃ©nÃ©rÃ© par le systÃ¨me d'agents cliniques": "Ù‚Ù… Ø¨ØªÙ†Ø²ÙŠÙ„ Ø§Ù„ØªÙ‚Ø±ÙŠØ± Ø§Ù„Ø±Ø³Ù…ÙŠ Ø§Ù„Ø°ÙŠ ØªÙ… Ø¥Ù†Ø´Ø§Ø¤Ù‡ Ø¨ÙˆØ§Ø³Ø·Ø© Ù†Ø¸Ø§Ù… Ø§Ù„ÙˆÙƒÙ„Ø§Ø¡ Ø§Ù„Ø³Ø±ÙŠØ±ÙŠÙŠÙ†",
                        "Partager": "Ù…Ø´Ø§Ø±ÙƒØ©",
                        "Historique": "Ø³Ø¬Ù„ Ø§Ù„ØªØ§Ø±ÙŠØ®",
                        "PDF": "Ù…Ù„Ù PDF",
                        "Note du MÃ©decin": "Ù…Ù„Ø§Ø­Ø¸Ø© Ø§Ù„Ø·Ø¨ÙŠØ¨",
                        "Votre bÃ©bÃ© progresse bien. Aucune intervention n'est requise actuellement": "Ø·ÙÙ„Ùƒ ÙŠØªÙ‚Ø¯Ù… Ø¨Ø´ÙƒÙ„ Ø¬ÙŠØ¯. Ù„Ø§ ÙŠÙˆØ¬Ø¯ ØªØ¯Ø®Ù„ Ù…Ø·Ù„ÙˆØ¨ Ø­Ø§Ù„ÙŠØ§",
                        "SCORE BIEN-ÃŠTRE": "Ù†Ù‚Ø§Ø· Ø§Ù„Ø±ÙØ§Ù‡ÙŠØ©",
                        "Ã‰tat EEG en Direct": "Ø­Ø§Ù„Ø© ØªØ®Ø·ÙŠØ· Ø§Ù„Ø¯Ù…Ø§Øº Ø§Ù„Ù…Ø¨Ø§Ø´Ø±",
                        "Matin": "Ø§Ù„ØµØ¨Ø§Ø­",
                        "AprÃ¨s-midi": "Ø¨Ø¹Ø¯ Ø§Ù„Ø¸Ù‡Ø±",
                        "SoirÃ©e": "Ø§Ù„Ù…Ø³Ø§Ø¡",
                        "Nuit": "Ø§Ù„Ù„ÙŠÙ„",
                        "24 HEURES": "24 Ø³Ø§Ø¹Ø©",
                        "BÃ©bÃ© Lucas": "Ø§Ù„Ø·ÙÙ„ Ù„ÙˆÙƒØ§Ø³",
                        "Ã‰quipe de Garde": "Ø§Ù„ÙØ±ÙŠÙ‚ Ø§Ù„Ø·Ø¨ÙŠ",
                        "En ligne": "Ù…ØªØµÙ„",
                        "Bonjour, je suis l'infirmiÃ¨re de garde. Comment puis-je vous aider pour BÃ©bÃ© Lucas ?": "Ù…Ø±Ø­Ø¨Ø§Ù‹ØŒ Ø£Ù†Ø§ Ø§Ù„Ù…Ù…Ø±Ø¶Ø© Ø§Ù„Ù…Ù†Ø§ÙˆØ¨Ø©. ÙƒÙŠÙ ÙŠÙ…ÙƒÙ†Ù†ÙŠ Ù…Ø³Ø§Ø¹Ø¯ØªÙƒ Ø¨Ø®ØµÙˆØµ Ø§Ù„Ø·ÙÙ„ Ù„ÙˆÙƒØ§Ø³ØŸ",
                        "Alerte DÃ©clenchÃ©e": "ØªÙ… Ø¥Ø·Ù„Ø§Ù‚ Ø§Ù„Ø¥Ù†Ø°Ø§Ø±",
                        "Transmission de l'urgence Ã  l'Ã©quipe de rÃ©animation nÃ©onatale...": "Ù†Ù‚Ù„ Ø­Ø§Ù„Ø© Ø§Ù„Ø·ÙˆØ§Ø±Ø¦ Ø¥Ù„Ù‰ ÙØ±ÙŠÙ‚ Ø¥Ù†Ø¹Ø§Ø´ Ø­Ø¯ÙŠØ«ÙŠ Ø§Ù„ÙˆÙ„Ø§Ø¯Ø©...",
                        "L'Ã©quipe a reÃ§u l'alerte et est en route.": "ØªÙ„Ù‚Ù‰ Ø§Ù„ÙØ±ÙŠÙ‚ Ø§Ù„ØªÙ†Ø¨ÙŠÙ‡ ÙˆÙ‡Ùˆ ÙÙŠ Ø§Ù„Ø·Ø±ÙŠÙ‚.",
                        "Fermer": "Ø¥ØºÙ„Ø§Ù‚"
                    }
                };

                langSel.onchange = (e) => {
                    const l = e.target.value;
                    const t = window.i18nDict[l];
                    if (!t) return;

                    // Change direction for Arabic
                    if (l === 'ar') {
                        document.body.setAttribute('dir', 'rtl');
                        document.body.style.fontFamily = "'Cairo', sans-serif";
                    } else {
                        document.body.setAttribute('dir', 'ltr');
                        document.body.style.fontFamily = "'Nunito', sans-serif";
                    }

                    // Build reverse map if not exists
                    if (!window.i18nRevMap) {
                        window.i18nRevMap = {};
                        for (let langKey in window.i18nDict) {
                            for (let frKey in window.i18nDict[langKey]) {
                                window.i18nRevMap[window.i18nDict[langKey][frKey].trim()] = frKey;
                            }
                        }
                    }

                    // Translate all text nodes
                    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
                    let node;
                    while ((node = walker.nextNode())) {
                        let txt = node.nodeValue.trim();
                        if (txt.length === 0) continue;

                        // Clean up some whitespace issues for lookup
                        txt = txt.replace(/\s+/g, ' ');

                        let frKey = window.i18nRevMap[txt];
                        if (frKey && t[frKey]) {
                            node.nodeValue = node.nodeValue.replace(node.nodeValue.trim(), t[frKey]);
                        }
                    }

                    // Also translate parentMessages to keep dynamic updates correct
                    if (typeof parentMessages !== 'undefined') {
                        for (let key in parentMessages) {
                            let msg = parentMessages[key];
                            let headOrig = window.i18nRevMap[msg.headline.trim()] || msg.headline.trim();
                            if (t[headOrig]) msg.headline = t[headOrig];

                            let subOrig = window.i18nRevMap[msg.sub.trim()] || msg.sub.trim();
                            if (t[subOrig]) msg.sub = t[subOrig];
                        }
                        // Trigger update to refresh current UI
                        const urg = document.getElementById('eeg-canvas')?.dataset?.urgence || 'normal';
                        if (typeof updateParentUI === 'function') updateParentUI(urg.toLowerCase());
                    }
                };
            }

            // Floating Contacts
            const fabAssistance = document.getElementById('fab-assistance');
            if (fabAssistance) {
                fabAssistance.onclick = () => {
                    alert("ðŸš¨ APPEL D'URGENCE LANCIÃ‰ : L'Ã©quipe de garde en nÃ©onatologie est notifiÃ©e de votre demande d'assistance immÃ©diate.");
                };
            }
            const fabDoctor = document.getElementById('fab-doctor');
            if (fabDoctor) {
                fabDoctor.onclick = () => {
                    alert("ðŸ’¬ Liaison avec le mÃ©decin : vous allez Ãªtre mis en relation avec le pÃ©diatre de garde de la NICU.");
                };
            }

            // PDF/History/Share
            const btnPdf = document.getElementById('btn-parent-pdf');
            if (btnPdf) {
                btnPdf.onclick = () => {
                    alert("ðŸ“¥ TÃ©lÃ©chargement du rapport d'activitÃ© EEG en cours...");
                };
            }
            const btnHistory = document.getElementById('btn-parent-history');
            if (btnHistory) {
                btnHistory.onclick = () => {
                    alert("ðŸ•’ Chargement de l'historique complet des 24 derniÃ¨res heures...");
                };
            }
            const btnShare = document.getElementById('btn-parent-share');
            if (btnShare) {
                btnShare.onclick = () => {
                    alert("ðŸ”— Lien sÃ©curisÃ© partagÃ© avec le mÃ©decin traitant.");
                };
            }

            // Mini brain controls
            const btnMiniRotate = document.getElementById('mini-btn-rotate');
            if (btnMiniRotate) {
                btnMiniRotate.onclick = () => {
                    if (miniBrainMesh) miniBrainMesh.rotation.y += 1.5;
                };
            }
            const btnMiniZoom = document.getElementById('mini-btn-zoom');
            if (btnMiniZoom) {
                btnMiniZoom.onclick = () => {
                    if (miniCamera) {
                        miniCamera.position.z = miniCamera.position.z === 2.5 ? 1.8 : 2.5;
                    }
                };
            }
            const btnMiniDoctor = document.getElementById('mini-btn-doctor');
            if (btnMiniDoctor) {
                btnMiniDoctor.onclick = () => {
                    setMode('medecin');
                };
            }
        }

        let parentChart = null;
        function initParentChart() {
            const ctx = document.getElementById('parent-eeg-chart');
            if (!ctx) return;

            const labels = ['', '', '', '', '', '', '', '', '', ''];
            const dataVals = [95, 96, 94, 97, 95, 96, 96, 95, 97, 96];

            parentChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'EEG Activity',
                        data: dataVals,
                        borderColor: '#a855f7',
                        backgroundColor: 'rgba(168, 85, 247, 0.04)',
                        borderWidth: 3,
                        pointRadius: 0,
                        tension: 0.45,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        x: { display: false },
                        y: {
                            min: 40,
                            max: 100,
                            grid: { color: 'rgba(0,0,0,0.03)', drawBorder: false },
                            ticks: { font: { size: 9 }, color: '#94a3b8' }
                        }
                    }
                }
            });
        }

        function updateParentChart(uKey, pctNormal, pctMoyen, pctCrit) {
            if (!parentChart) return;

            // Score weighted composite index
            let score = Math.round((pctNormal * 100 + pctMoyen * 70 + pctCrit * 30) / 100);
            if (score > 100) score = 100;
            if (score < 0) score = 0;

            // Text indicator
            const wScoreText = document.getElementById('wellness-score-text');
            if (wScoreText) {
                if (score >= 90) wScoreText.textContent = 'Excellent';
                else if (score >= 70) wScoreText.textContent = 'Stable';
                else wScoreText.textContent = 'Ã€ surveiller';
            }

            const wScoreVal = document.querySelector('#wellness-ring + span');
            if (wScoreVal) wScoreVal.textContent = score + '%';

            const ring = document.getElementById('wellness-ring');
            if (ring) {
                ring.setAttribute('stroke-dasharray', `${score}, 100`);
                if (uKey === 'critique') {
                    ring.setAttribute('class', 'text-[#f87171] transition-all duration-1000');
                } else if (uKey === 'moyen') {
                    ring.setAttribute('class', 'text-[#fbbf24] transition-all duration-1000');
                } else {
                    ring.setAttribute('class', 'text-[#2ee6a6] transition-all duration-1000');
                }
            }

            parentChart.data.datasets[0].data.push(score);
            parentChart.data.datasets[0].data.shift();
            parentChart.update('none');
        }

        // ============================================
        // CONNEXION WEBSOCKET â†’ AgentVR (JADE, port 8887)
        // ============================================
        let critiqueCount = 0, moyenCount = 0, normalCount = 0;

        function connectWebSocket() {
            const ws = new WebSocket('ws://127.0.0.1:8887');
            const liveBadge = document.getElementById('live-badge');

            ws.onopen = () => {
                if (liveBadge) {
                    liveBadge.style.background = 'rgba(52, 211, 153, 0.15)';
                    liveBadge.style.borderColor = 'rgba(52, 211, 153, 0.4)';
                    liveBadge.style.color = '#6ee7b7';
                    liveBadge.innerHTML = '<span class="pulse"></span> Flux EEG';
                }
            };

            ws.onmessage = (event) => {
                try {
                    const msg = JSON.parse(event.data);

                    const urgence = (msg.urgence || 'NORMAL').toUpperCase();
                    const prob = msg.probability || 0;

                    if (msg.critiqueCount !== undefined) critiqueCount = msg.critiqueCount;
                    if (msg.moyenCount !== undefined) moyenCount = msg.moyenCount;
                    if (msg.normalCount !== undefined) normalCount = msg.normalCount;

                    const newSeg = {
                        "urgence": urgence,
                        "probabilite": prob,
                        "canal": msg.canal || "Fp1-F3",
                        "compression": msg.compressed ? 0.72 : 0.0
                    };

                    data.push(newSeg);
                    if (data.length > 200) data.shift();

                    updateCliniqueUI(urgence, prob);
                    createZoneSpheres();
                    updateParentUI(urgence.toLowerCase());

                    if (microscopeOpen) {
                        const canvas = document.getElementById('eeg-canvas');
                        if (canvas) canvas.dataset.urgence = urgence;
                        document.getElementById('micro-state').textContent = consensusState(urgence, prob).state;
                        document.getElementById('micro-prob').textContent = consensusState(urgence, prob).probLine;
                    }

                } catch (e) {
                    console.error('Erreur parsing websocket msg', e);
                }
            };

            ws.onclose = () => {
                if (liveBadge) {
                    liveBadge.style.background = 'rgba(239, 68, 68, 0.15)';
                    liveBadge.style.borderColor = 'rgba(239, 68, 68, 0.4)';
                    liveBadge.style.color = '#fca5a5';
                    liveBadge.innerHTML = '<span class="pulse" style="background:#ef4444"></span> DÃ©connectÃ©';
                }
                setTimeout(connectWebSocket, 3000);
            };

            ws.onerror = () => {
                if (liveBadge) {
                    liveBadge.style.color = '#f87171';
                }
            };
        }

        function updateCliniqueUI(urgence, prob) {
            const total = critiqueCount + moyenCount + normalCount;
            const elTotal = document.getElementById('kpi-total');
            if (elTotal) elTotal.textContent = total.toLocaleString();
            const elCrit = document.getElementById('kpi-crit');
            if (elCrit) elCrit.textContent = critiqueCount.toLocaleString();
            const elMoy = document.getElementById('kpi-moy');
            if (elMoy) elMoy.textContent = moyenCount.toLocaleString();
            const elNorm = document.getElementById('kpi-norm');
            if (elNorm) elNorm.textContent = normalCount.toLocaleString();

            const alert = document.getElementById('alert-banner');
            if (alert) {
                if (urgence === 'CRITIQUE') {
                    alert.textContent = 'ðŸš¨ CRISE DÃ‰TECTÃ‰E';
                    alert.className = 'critique';
                } else if (urgence === 'MOYEN') {
                    alert.textContent = 'âš ï¸ ActivitÃ© suspecte';
                    alert.className = 'moyen';
                } else {
                    alert.textContent = 'âœ… ActivitÃ© normale';
                    alert.className = 'normal';
                }
            }

            // Sync doc advanced dashboard
            const badge = document.getElementById('doc-risk-badge');
            if (badge) {
                badge.textContent = urgence;
                if (urgence === 'CRITIQUE') {
                    badge.className = 'text-rose-400 font-bold';
                } else if (urgence === 'MOYEN') {
                    badge.className = 'text-amber-400 font-bold';
                } else {
                    badge.className = 'text-emerald-400 font-bold';
                }
            }

            const elEvents = document.getElementById('doc-events-count');
            if (elEvents) elEvents.textContent = (critiqueCount + moyenCount).toString();

            const elConf = document.getElementById('doc-ai-conf');
            if (elConf) elConf.textContent = (prob * 100).toFixed(1) + '%';

            const elCritRegs = document.getElementById('doc-crit-regions');
            if (elCritRegs) {
                if (typeof clinicalPatients !== 'undefined' && currentClinicalPatient) {
                    const data = clinicalPatients[currentClinicalPatient];
                    if (data.localization) {
                        elCritRegs.textContent = data.localization;
                        elCritRegs.className = "med-value status-critical";
                    } else {
                        elCritRegs.textContent = "Aucune (absence de crise)";
                        elCritRegs.className = "med-value status-normal";
                    }

                    // Also subtly update patient diagnosis in UI somewhere if possible, 
                    // or just show in console for now.
                } else {
                    elCritRegs.textContent = urgence === 'CRITIQUE' ? 'Temporel' : urgence === 'MOYEN' ? 'Frontal' : 'Aucune';
                }
            }

            // Sync JADE Alert agent node
            const alertAgent = document.getElementById('agent-alert');
            if (alertAgent) {
                if (urgence === 'CRITIQUE') {
                    alertAgent.className = "agent-node active";
                    alertAgent.querySelector('span:last-child').textContent = "ALERTING";
                    alertAgent.querySelector('span:last-child').className = "text-[9px] px-1.5 bg-red-500/10 text-red-400 border border-red-500/30 rounded-md uppercase font-mono";
                } else {
                    alertAgent.className = "agent-node shadow-sm";
                    alertAgent.querySelector('span:last-child').textContent = "WAITING";
                    alertAgent.querySelector('span:last-child').className = "text-[9px] px-1.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 rounded-md uppercase font-mono";
                }
            }
        }

        const parentMessages = {
            normal: { headline: 'Tout va bien', sub: 'Votre bÃ©bÃ© est calme. La surveillance continue en arriÃ¨re-plan.', icon: 'ðŸŒ™', color: '#10b981', ringColor: '#d1ece6', action: false },
            moyen: { headline: 'Petite activitÃ© dÃ©tectÃ©e', sub: 'Rien d\'inquiÃ©tant pour le moment â€” le systÃ¨me reste attentif.', icon: 'ðŸŒ¤ï¸', color: '#d97706', ringColor: '#fef3c7', action: false },
            critique: { headline: 'Une alerte a Ã©tÃ© dÃ©tectÃ©e', sub: 'Restez calme. L\'Ã©quipe mÃ©dicale a Ã©tÃ© prÃ©venue automatiquement.', icon: 'ðŸ’—', color: '#ef4444', ringColor: '#fee2e2', action: true }
        };

        function updateParentUI(uKey) {
            const m = parentMessages[uKey] || parentMessages.normal;

            // Title & description
            const titleEl = document.getElementById('parent-status-title');
            if (titleEl) {
                titleEl.textContent = m.headline;
                titleEl.style.color = m.color;
            }
            const descEl = document.getElementById('parent-status-desc');
            if (descEl) descEl.textContent = m.sub;

            // Icon
            const iconEl = document.getElementById('parent-status-icon');
            if (iconEl) iconEl.textContent = m.icon;

            // Rings
            const ringOuter = document.getElementById('parent-status-ring');
            if (ringOuter) ringOuter.style.backgroundColor = m.ringColor;
            const ringBg = document.getElementById('parent-status-bg');
            if (ringBg) ringBg.style.backgroundColor = m.ringColor;

            // Session counters in parent cards
            const paNorm = document.getElementById('pa-count-normal');
            if (paNorm) paNorm.textContent = normalCount;
            const paMoy = document.getElementById('pa-count-moyen');
            if (paMoy) paMoy.textContent = moyenCount;
            const paCrit = document.getElementById('pa-count-critique');
            if (paCrit) paCrit.textContent = critiqueCount;

            // Highlighting active card based on current status
            const cardNorm = document.getElementById('parent-card-normal');
            const cardMoy = document.getElementById('parent-card-moyen');
            const cardCrit = document.getElementById('parent-card-critique');

            if (cardNorm) cardNorm.className = "bg-white/70 backdrop-blur-md rounded-2xl p-4 border border-white/40 shadow-sm flex items-center justify-between hover:scale-[1.02] transition-all duration-300";
            if (cardMoy) cardMoy.className = "bg-white/70 backdrop-blur-md rounded-2xl p-4 border border-white/40 shadow-sm flex items-center justify-between hover:scale-[1.02] transition-all duration-300";
            if (cardCrit) cardCrit.className = "bg-white/70 backdrop-blur-md rounded-2xl p-4 border border-white/40 shadow-sm flex items-center justify-between hover:scale-[1.02] transition-all duration-300";

            const critPing = document.getElementById('parent-crit-ping');
            const obsPing = document.getElementById('parent-obs-ping');
            if (critPing) critPing.className = "absolute inset-0 rounded-full bg-red-400/20 hidden";
            if (obsPing) obsPing.className = "absolute inset-0 rounded-full bg-amber-400/20 hidden";

            if (uKey === 'critique') {
                if (cardCrit) cardCrit.className = "bg-red-50/80 border-2 border-red-300 rounded-2xl p-4 shadow-sm flex items-center justify-between hover:scale-[1.02] transition-all duration-300";
                if (critPing) critPing.className = "absolute inset-0 rounded-full bg-red-400/20 animate-ping";
            } else if (uKey === 'moyen') {
                if (cardMoy) cardMoy.className = "bg-amber-50/80 border-2 border-amber-300 rounded-2xl p-4 shadow-sm flex items-center justify-between hover:scale-[1.02] transition-all duration-300";
                if (obsPing) obsPing.className = "absolute inset-0 rounded-full bg-amber-400/20 animate-ping";
            } else {
                if (cardNorm) cardNorm.className = "bg-green-50/80 border-2 border-green-300 rounded-2xl p-4 shadow-sm flex items-center justify-between hover:scale-[1.02] transition-all duration-300";
            }

            // Live percentages calculation
            let total = critiqueCount + moyenCount + normalCount;
            if (total === 0) total = 1;
            const pctNormal = Math.round((normalCount / total) * 100);
            const pctMoyen = Math.round((moyenCount / total) * 100);
            const pctCrit = 100 - pctNormal - pctMoyen;

            const pctNormEl = document.getElementById('parent-pct-normal');
            if (pctNormEl) pctNormEl.textContent = pctNormal + '%';
            const pctMoyEl = document.getElementById('parent-pct-moyen');
            if (pctMoyEl) pctMoyEl.textContent = pctMoyen + '%';
            const pctCritEl = document.getElementById('parent-pct-critique');
            if (pctCritEl) pctCritEl.textContent = pctCrit + '%';

            // Dynamically update Chart
            updateParentChart(uKey, pctNormal, pctMoyen, pctCrit);
        }

        loadData().then(() => {
            if (!data || data.length === 0) data = SIMULATION_DATA;
            updateSessionInfo();
            init();
            initCountdown();
            initParentListeners();
            connectWebSocket();
        }).catch(() => {
            data = SIMULATION_DATA;
            updateSessionInfo();
            init();
            connectWebSocket();
        });

        // SÃ©curitÃ© : cacher le splash aprÃ¨s 2s si init() ne l'a pas fait
        setTimeout(() => {
            const splash = document.getElementById('splash');
            if (splash) splash.classList.add('hidden');
        }, 2000);
    
