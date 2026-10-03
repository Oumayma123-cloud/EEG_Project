
            // Clinical Data from Helsinki Dataset
            const clinicalPatients = {
    'eeg1': { diagnosis: 'mild/moderate asphyxia', localization: 'both hemispheres; alternating', weight: '< 2500g', age: '37 to 38 sem.' },
    'eeg2': { diagnosis: 'prematurity', localization: '', weight: '< 2500g', age: '37 to 38 sem.' },
    'eeg3': { diagnosis: 'N/A', localization: '', weight: 'N/A', age: '41 to 42 sem.' },
    'eeg4': { diagnosis: 'mild/moderate asphyxia', localization: 'right centro-parietal', weight: '3000 to 3500g', age: '39 to 40 sem.' },
    'eeg5': { diagnosis: 'asphyxia (undefined grade); neonatal convulsions', localization: 'left hemisphere', weight: '2500 to 3000g', age: '39 to 40 sem.' },
    'eeg6': { diagnosis: 'mild asphyxia', localization: '', weight: '2500 to 3000g', age: '39 to 40 sem.' },
    'eeg7': { diagnosis: 'infarction', localization: 'right hemisphere', weight: '2500 to 3000g', age: '38 to 39 sem.' },
    'eeg8': { diagnosis: 'severe asphyxia', localization: '', weight: '2500 to 3000g', age: '36 to 37 sem.' },
    'eeg9': { diagnosis: 'mild/moderate asphyxia', localization: 'left fronto-central', weight: '> 4000g', age: '40 to 41 sem.' },
    'eeg10': { diagnosis: 'severe asphyxia', localization: '', weight: '3000 to 3500g', age: '42 to 43 sem.' },
    'eeg11': { diagnosis: 'kernicterus', localization: 'right posterior quadrant', weight: '3000 to 3500g', age: '39 to 40 sem.' },
    'eeg12': { diagnosis: 'N/A', localization: '', weight: 'N/A', age: '38 to 39 sem.' },
    'eeg13': { diagnosis: 'cardiac anomalies', localization: 'bilateral', weight: '3500 to 4000g', age: '39 to 40 sem.' },
    'eeg14': { diagnosis: 'developmental brain anomaly', localization: 'right; posterior quadrant', weight: '3000 to 3500g', age: '38 to 39 sem.' },
    'eeg15': { diagnosis: 'asphyxia', localization: 'near vertex; central', weight: '2500 to 3000g', age: '36 to 37 sem.' },
    'eeg16': { diagnosis: 'mild/moderate asphyxia', localization: 'right hemisphere', weight: '3000 to 3500g', age: '41 to 42 sem.' },
    'eeg17': { diagnosis: 'drug withdrawal syndrome; prematurity', localization: 'near vertex; central', weight: '< 2500g', age: '36 to 37 sem.' },
    'eeg18': { diagnosis: 'N/A', localization: '', weight: 'N/A', age: '43 to 44 sem.' },
    'eeg19': { diagnosis: 'N/A', localization: 'left hemisphere; alternating location', weight: 'N/A', age: '44 to 45 sem.' },
    'eeg20': { diagnosis: 'severe asphyxia', localization: 'left fronto-central', weight: '2500 to 3000g', age: '38 to 39 sem.' },
    'eeg21': { diagnosis: 'hypoplastic left heart syndrome', localization: 'right hemisphere', weight: '< 2500g', age: '40 to 41 sem.' },
    'eeg22': { diagnosis: 'meningitis', localization: 'both posterior hemispheres; alternating', weight: '3500 to 4000g', age: '43 to 44 sem.' },
    'eeg23': { diagnosis: 'congenital kidney illness; prematurity', localization: '', weight: '2500 to 3000g', age: '36 to 37 sem.' },
    'eeg24': { diagnosis: 'respiratory distress; sepsis suspected', localization: '', weight: '3500 to 4000g', age: '42 to 43 sem.' },
    'eeg25': { diagnosis: 'N/A', localization: 'both hemispheres; alternating', weight: 'N/A', age: '40 to 41 sem.' },
    'eeg26': { diagnosis: 'nonketotic hyperglycinemia', localization: '', weight: '3500 to 4000g', age: '41 to 42 sem.' },
    'eeg27': { diagnosis: 'mild prematurity; abdominal anomalies', localization: '', weight: '2500 to 3000g', age: '38 to 39 sem.' },
    'eeg28': { diagnosis: 'not known', localization: '', weight: 'N/A', age: '39 to 40 sem.' },
    'eeg29': { diagnosis: 'respiratory distress; hypoglycemia', localization: '', weight: '3500 to 4000g', age: '38 to 39 sem.' },
    'eeg30': { diagnosis: 'infarction', localization: '', weight: '> 4000g', age: '41 to 42 sem.' },
    'eeg31': { diagnosis: 'brain infarction; haemorrhage', localization: 'right hemisphere', weight: '> 4000g', age: '41 to 42 sem.' },
    'eeg32': { diagnosis: 'undefined brain development disorder', localization: '', weight: '3500 to 4000g', age: '41 to 42 sem.' },
    'eeg33': { diagnosis: 'congenital toxoplasmosis; newborn hypoglycemia', localization: '', weight: '3000 to 3500g', age: '37 to 38 sem.' },
    'eeg34': { diagnosis: 'severe asphyxia; infarction', localization: 'right hemisphere', weight: '3500 to 4000g', age: '41 to 42 sem.' },
    'eeg35': { diagnosis: 'N/A', localization: '', weight: '3500 to 4000g', age: '41 to 42 sem.' },
    'eeg36': { diagnosis: 'status post cardiac operation', localization: 'bilateral', weight: '3500 to 4000g', age: '40 to 41 sem.' },
    'eeg37': { diagnosis: 'status post resuscitation; cardiac cause', localization: '', weight: '3500 to 4000g', age: '39 to 40 sem.' },
    'eeg38': { diagnosis: 'mild asphyxia; neonatal convulsions', localization: 'left fronto-central; parietal', weight: '> 4000g', age: '42 to 43 sem.' },
    'eeg39': { diagnosis: 'moderate asphyxia', localization: 'left hemisphere', weight: '3500 to 4000g', age: '41 to 42 sem.' },
    'eeg40': { diagnosis: 'severe asphyxia', localization: 'left parieto-occipital', weight: '> 4000g', age: '40 to 41 sem.' },
    'eeg41': { diagnosis: 'mild/moderate asphyxia', localization: 'right hemisphere', weight: '2500 to 3000g', age: '38 to 39 sem.' },
    'eeg42': { diagnosis: 'asphyxia', localization: '', weight: '2500 to 3000g', age: '39 to 40 sem.' },
    'eeg43': { diagnosis: 'newborn apnea and hypotonia', localization: '', weight: '2500 to 3000g', age: '38 to 39 sem.' },
    'eeg44': { diagnosis: 'severe asphyxia', localization: 'bilateral', weight: '3500 to 4000g', age: '41 to 42 sem.' },
    'eeg45': { diagnosis: 'fetal severe intraventricular haemorrhage', localization: '', weight: '2500 to 3000g', age: '40 to 41 sem.' },
    'eeg46': { diagnosis: 'severe asphyxia', localization: '', weight: '2500 to 3000g', age: '36 to 37 sem.' },
    'eeg47': { diagnosis: 'severe asphyxia; neonatal convulsions', localization: 'bilateral', weight: '3000 to 3500g', age: '41 to 42 sem.' },
    'eeg48': { diagnosis: 'not known', localization: '', weight: 'N/A', age: '39 to 40 sem.' },
    'eeg49': { diagnosis: 'undefined epilepsy', localization: '', weight: '3000 to 3500g', age: '39 to 40 sem.' },
    'eeg50': { diagnosis: 'brain haemorrhage', localization: 'right hemisphere', weight: '3500 to 4000g', age: '39 to 40 sem.' },
    'eeg51': { diagnosis: 'severe asphyxia', localization: 'left hemisphere', weight: '2500 to 3000g', age: '40 to 41 sem.' },
    'eeg52': { diagnosis: 'N/A', localization: 'bilateral', weight: 'N/A', age: '43 to 44 sem.' },
    'eeg53': { diagnosis: 'severe asphyxia', localization: '', weight: '3500 to 4000g', age: '40 to 41 sem.' },
    'eeg54': { diagnosis: 'N/A', localization: '', weight: 'N/A', age: '40 to 41 sem.' },
    'eeg55': { diagnosis: 'neonatal withdrawal symptoms', localization: '', weight: '3500 to 4000g', age: '42 to 43 sem.' },
    'eeg56': { diagnosis: 'severe asphyxia', localization: '', weight: '3500 to 4000g', age: '40 to 41 sem.' },
    'eeg57': { diagnosis: 'cranial anomaly; syndromic', localization: '', weight: '3500 to 4000g', age: '42 to 43 sem.' },
    'eeg58': { diagnosis: 'N/A', localization: '', weight: 'N/A', age: '42 to 43 sem.' },
    'eeg59': { diagnosis: 'not known', localization: '', weight: 'N/A', age: '43 to 44 sem.' },
    'eeg60': { diagnosis: 'mild asphyxia; infarction', localization: '', weight: '3500 to 4000g', age: '42 to 43 sem.' },
    'eeg61': { diagnosis: 'not known', localization: '', weight: 'N/A', age: '42 to 43 sem.' },
    'eeg62': { diagnosis: 'severe asphyxia', localization: 'bilateral', weight: '3500 to 4000g', age: '40 to 41 sem.' },
    'eeg63': { diagnosis: 'severe asphyxia', localization: 'right hemisphere', weight: '> 4000g', age: '39 to 40 sem.' },
    'eeg64': { diagnosis: 'severe asphyxia', localization: '', weight: '2500 to 3000g', age: '35 to 36 sem.' },
    'eeg65': { diagnosis: 'N/A', localization: '', weight: 'N/A', age: '39 to 40 sem.' },
    'eeg66': { diagnosis: 'infarction; neonatal convulsions', localization: 'right centro-parietal; occipital', weight: '2500 to 3000g', age: '43 to 44 sem.' },
    'eeg67': { diagnosis: 'severe asphyxia', localization: 'both hemispheres; alternating', weight: '3000 to 3500g', age: '40 to 41 sem.' },
    'eeg68': { diagnosis: 'infarction', localization: '', weight: '> 4000g', age: '40 to 41 sem.' },
    'eeg69': { diagnosis: 'sepsis', localization: 'both hemispheres; alternating', weight: 'N/A', age: '42 to 43 sem.' },
    'eeg70': { diagnosis: 'asphyxia', localization: '', weight: '> 4000g', age: '40 to 41 sem.' },
    'eeg71': { diagnosis: 'hypothalamic hamartoma; developmental syndrome', localization: 'bilateral', weight: '< 2500g', age: '39 to 40 sem.' },
    'eeg72': { diagnosis: 'N/A', localization: '', weight: 'N/A', age: '37 to 38 sem.' },
    'eeg73': { diagnosis: 'severe asphyxia', localization: 'left fronto-central', weight: '3500 to 4000g', age: '39 to 40 sem.' },
    'eeg74': { diagnosis: 'severe asphyxia', localization: '', weight: '2500 to 3000g', age: '35 to 36 sem.' },
    'eeg75': { diagnosis: 'mild/moderate asphyxia', localization: 'left fronto-central;parietal', weight: '> 4000g', age: '38 to 39 sem.' },
    'eeg76': { diagnosis: 'ischaemia (classifies to HIE); infarction', localization: 'right; posterior quadrant', weight: '3500 to 4000g', age: '41 to 42 sem.' },
    'eeg77': { diagnosis: 'mild/moderate asphyxia', localization: 'left centro-parietal', weight: '3000 to 3500g', age: '41 to 42 sem.' },
    'eeg78': { diagnosis: 'acute ischaemia; infarction', localization: 'right hemisphere', weight: '3500 to 4000g', age: '41 to 42 sem.' },
    'eeg79': { diagnosis: 'severe asphyxia; neonatal convulsions', localization: 'right fronto-central; parietal', weight: '2500 to 3000g', age: '41 to 42 sem.' }
};

            let currentClinicalPatient = 'eeg50';
            let clinicalHaloMesh = null;

            window.updatePatientSelection = function() {
    const selector = document.getElementById('patient-selector');
    if (selector) {
        currentClinicalPatient = selector.value;
        if(typeof updateClinicalHalo === 'function') updateClinicalHalo();

        // UPDATE AGE AND WEIGHT
        if (typeof clinicalPatients !== 'undefined') {
            const data = clinicalPatients[currentClinicalPatient];
            if (data) {
                const elAge = document.getElementById('doc-age');
                const elWeight = document.getElementById('doc-weight');
                
                if (elAge) {
                    elAge.textContent = data.age;
                    // Highlight effect to show it updated
                    elAge.style.backgroundColor = '#d1ece6';
                    setTimeout(() => { elAge.style.backgroundColor = 'transparent'; }, 500);
                }
                if (elWeight) {
                    elWeight.textContent = data.weight;
                    elWeight.style.backgroundColor = '#d1ece6';
                    setTimeout(() => { elWeight.style.backgroundColor = 'transparent'; }, 500);
                }
            }
        }
    }
}

// Call it once on load to initialize correctly!
setTimeout(() => {
    if(window.updatePatientSelection) {
        window.updatePatientSelection();
    }
}, 1000);



            
            function createClinicalHaloTexture() {
                const canvas = document.createElement('canvas');
                canvas.width = 128; canvas.height = 128;
                const context = canvas.getContext('2d');
                const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
                gradient.addColorStop(0, 'rgba(255, 60, 100, 0.9)');
                gradient.addColorStop(0.2, 'rgba(255, 60, 100, 0.6)');
                gradient.addColorStop(0.5, 'rgba(255, 60, 100, 0.2)');
                gradient.addColorStop(1, 'rgba(255, 60, 100, 0)');
                context.fillStyle = gradient;
                context.fillRect(0, 0, 128, 128);
                return new THREE.CanvasTexture(canvas);
            }

            function initClinicalHalo() {
                if (!brainGroup) return;
                const texture = createClinicalHaloTexture();
                const material = new THREE.SpriteMaterial({ map: texture, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
                clinicalHaloMesh = new THREE.Sprite(material);
                clinicalHaloMesh.scale.set(0, 0, 0); // hidden initially
                brainGroup.add(clinicalHaloMesh);
                updateClinicalHalo();
            }

            function updateClinicalHalo() {
                if (!clinicalHaloMesh) return;
                const data = clinicalPatients[currentClinicalPatient];
                const loc = data.localization.toLowerCase();

                let scale = 0;
                let pos = new THREE.Vector3(0, 0, 0);

                // Approximations of 3D coordinates on the brain point cloud:
                if (loc.includes('both') || loc.includes('bilateral')) {
                    // Bilateral: center but large
                    scale = 2.0;
                    pos.set(0, 0.2, 0);
                } else if (loc.includes('right hemisphere')) {
                    scale = 1.5;
                    pos.set(-0.6, 0.1, 0); // X is inverted or not? Usually right is -x in some systems. Let's assume -0.6
                } else if (loc.includes('left hemisphere')) {
                    scale = 1.5;
                    pos.set(0.6, 0.1, 0);
                } else if (loc.includes('left parieto-occipital')) {
                    scale = 0.8;
                    pos.set(0.5, 0.3, -0.6); // left, up, back (assuming -z is back)
                } else if (loc.includes('right centro-parietal')) {
                    scale = 0.8;
                    pos.set(-0.5, 0.5, -0.2);
                } else if (loc.includes('left fronto-central')) {
                    scale = 0.8;
                    pos.set(0.5, 0.4, 0.5); // left, up, front
                } else if (loc.includes('right posterior quadrant')) {
                    scale = 1.0;
                    pos.set(-0.5, 0.2, -0.7);
                }

                if (loc === '') {
                    scale = 0; // hide
                }

                clinicalHaloMesh.position.copy(pos);
                // Animate scale transition using tween or just set it
                clinicalHaloMesh.scale.set(scale, scale, scale);
            }

            // We will inject a hook into loadNeonatalBrain's callback
            const originalLoadNeonatalBrain = window.loadNeonatalBrain;
            if (originalLoadNeonatalBrain && !window.hookedLoadNeonatalBrain) {
                window.hookedLoadNeonatalBrain = true;
                window.loadNeonatalBrain = function (cb) {
                    originalLoadNeonatalBrain(() => {
                        if (cb) cb();
                        setTimeout(initClinicalHalo, 500); // init after a short delay
                    });
                };
            }

            // =========================================================
            // AUTHENTICATION STUB LOGIC (DEMO ONLY)
            // Note pÃ©dagogique: Ceci est un stub d'authentification 
            // pour illustrer le contrÃ´le d'accÃ¨s en dÃ©monstration. 
            // Ne pas utiliser en production.
            // =========================================================
            let currentSelectedRole = null;
            
            function selectRole(role) {
                currentSelectedRole = role;
                document.getElementById('auth-screen-1').style.display = 'none';
                document.getElementById('auth-screen-2').style.display = 'flex';
                document.getElementById('auth-form-container').style.display = 'block';
                document.getElementById('auth-error-msg').style.display = 'none';
                document.getElementById('auth-code').value = '';
                document.getElementById('auth-name').value = '';
                
                const submitBtn = document.getElementById('auth-submit-btn');
                const title = document.getElementById('auth-form-title');
                
                if (role === 'medecin') {
                    submitBtn.className = 'auth-btn-submit';
                    title.innerText = 'AccÃ¨s MÃ©decin';
                } else {
                    submitBtn.className = 'auth-btn-submit parent-theme';
                    title.innerText = 'AccÃ¨s Parent';
                }
            }
            
            function backToRoles() {
                currentSelectedRole = null;
                document.getElementById('auth-screen-2').style.display = 'none';
                document.getElementById('auth-screen-1').style.display = 'flex';
            }
            
            function authenticate() {
                const code = document.getElementById('auth-code').value;
                const errorMsg = document.getElementById('auth-error-msg');
                
                // STUB VALIDATION
                let isValid = false;
                if (currentSelectedRole === 'medecin' && code === 'MED2026') isValid = true;
                if (currentSelectedRole === 'parent' && code === 'PARENT2026') isValid = true;
                
                if (isValid) {
                    // Success
                    sessionStorage.setItem('activeRole', currentSelectedRole);
                    document.getElementById('auth-overlay').classList.add('hidden');
                    document.getElementById('btn-logout').style.display = 'flex';
                    
                    applyRoleRestrictions(currentSelectedRole);
                } else {
                    // Fail
                    errorMsg.style.display = 'block';
                }
            }
            
            function applyRoleRestrictions(role) {
                const btnMedecin = document.getElementById('btn-medecin');
                const btnParent = document.getElementById('btn-parent');
                
                if (role === 'parent') {
                    // Parent: go directly to parent mode and disable toggle to medecin
                    setMode('parent');
                    if (btnMedecin) {
                        btnMedecin.style.display = 'none'; // hide doc toggle
                        btnMedecin.disabled = true;
                    }
                    if (btnParent) {
                        btnParent.style.display = 'none';
                    }
                } else {
                    // Medecin: Ensure doctor mode is default, keep toggles active
                    setMode('medecin');
                    if (btnMedecin) {
                        btnMedecin.style.display = 'inline-flex';
                        btnMedecin.disabled = false;
                    }
                    if (btnParent) {
                        btnParent.style.display = 'inline-flex';
                    }
                }
            }
            
            function logout() {
                sessionStorage.removeItem('activeRole');
                document.getElementById('auth-overlay').classList.remove('hidden');
                document.getElementById('btn-logout').style.display = 'none';
                backToRoles();
            }
            
            // On load check session
            window.addEventListener('DOMContentLoaded', () => {
                const activeRole = sessionStorage.getItem('activeRole');
                if (activeRole) {
                    document.getElementById('auth-overlay').classList.add('hidden');
                    document.getElementById('btn-logout').style.display = 'flex';
                    // We need a small delay to ensure setMode works after initializations
                    setTimeout(() => applyRoleRestrictions(activeRole), 100);
                } else {
                    // Show auth
                    document.getElementById('auth-overlay').classList.remove('hidden');
                }
            });
        
