
        class VRButton {
            static createButton(renderer) {
                const button = document.createElement('button');
                function showEnterVR() {
                    let currentSession = null;
                    async function onSessionStarted(session) {
                        session?.addEventListener('end', onSessionEnded);
                        await renderer.xr.setSession(session);
                        button.textContent = 'EXIT VR';
                        currentSession = session;
                    }
                    function onSessionEnded() {
                        currentSession.removeEventListener('end', onSessionEnded);
                        button.textContent = 'ENTER VR';
                        currentSession = null;
                    }
                    button.style.display = '';
                    button.style.cursor = 'pointer';
                    button.style.left = 'calc(50% - 50px)';
                    button.style.width = '100px';
                    button.textContent = 'ENTER VR';
                    button.onmouseenter = function () { button.style.opacity = '1.0'; };
                    button.onmouseleave = function () { button.style.opacity = '0.5'; };
                    button.onclick = function () {
                        if (currentSession === null) {
                            const sessionInit = { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] };
                            navigator.xr.requestSession('immersive-vr', sessionInit).then(onSessionStarted);
                        } else {
                            currentSession.end();
                        }
                    };
                }
                function disableButton() {
                    button.style.display = '';
                    button.style.cursor = 'auto';
                    button.style.left = 'calc(50% - 75px)';
                    button.style.width = '150px';
                    button.onmouseenter = null;
                    button.onmouseleave = null;
                    button.onclick = null;
                }
                function showWebXRNotFound() {
                    disableButton();
                    button.textContent = 'VR NOT SUPPORTED';
                }
                function stylizeElement(element) {
                    element.style.position = 'absolute';
                    element.style.bottom = '20px';
                    element.style.padding = '12px 6px';
                    element.style.border = '1px solid #fff';
                    element.style.borderRadius = '4px';
                    element.style.background = 'rgba(0,0,0,0.1)';
                    element.style.color = '#fff';
                    element.style.font = 'normal 13px sans-serif';
                    element.style.textAlign = 'center';
                    element.style.opacity = '0.5';
                    element.style.outline = 'none';
                    element.style.zIndex = '999';
                }
                if ('xr' in navigator) {
                    button.id = 'VRButton';
                    button.style.display = 'none';
                    stylizeElement(button);
                    navigator.xr.isSessionSupported('immersive-vr').then(function (supported) {
                        supported ? showEnterVR() : showWebXRNotFound();
                    });
                    return button;
                } else {
                    const message = document.createElement('a');
                    if (window.isSecureContext === false) {
                        message.href = document.location.href.replace(/^http:/, 'https:');
                        message.innerHTML = 'WEBXR NEEDS HTTPS';
                    } else {
                        message.href = 'https://immersiveweb.dev/';
                        message.innerHTML = 'WEBXR NOT AVAILABLE';
                    }
                    message.style.left = 'calc(50% - 90px)';
                    message.style.width = '180px';
                    message.style.textDecoration = 'none';
                    stylizeElement(message);
                    return message;
                }
            }
        }
    
    <link
        href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&amp;family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&amp;family=Inter:wght@400;500;600;700&amp;display=swap"
        rel="stylesheet">

    <style>
        /* ========================================================= */
        /* HIGH-END MEDICAL DASHBOARD THEME (CLEAN, VIBRANT, READABLE) */
        /* ========================================================= */
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Inter', system-ui, sans-serif;
            overflow: hidden;
            background: #F4F7FB;
            color: #1E293B;
            width: 100vw;
            height: 100vh;
            margin: 0;
            overflow: hidden;
        }

        #canvas-container {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            z-index: 0;
        }

        /* Splash Screen */
        #splash {
            position: fixed;
            inset: 0;
            background: #F8FAFC;
            z-index: 1000;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            transition: opacity 0.85s ease, visibility 0.85s;
        }

        #splash.hidden {
            opacity: 0;
            visibility: hidden;
            pointer-events: none;
        }

        #splash h1 {
            font-size: 1.75rem;
            font-weight: 700;
            color: #1E293B;
            margin-bottom: 10px;
            letter-spacing: -0.02em;
        }

        #splash .sub {
            font-size: 1rem;
            color: #2563EB;
            font-weight: 600;
            margin-bottom: 24px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }

        #splash .loader {
            width: 180px;
            height: 4px;
            background: #E2E8F0;
            overflow: hidden;
            border-radius: 4px;
        }

        #splash .loader-bar {
            height: 100%;
            width: 40%;
            background: linear-gradient(90deg, #3B82F6, #8B5CF6);
            border-radius: 4px;
            animation: load 1.4s ease-in-out infinite;
        }

        @keyframes load {
            0% {
                transform: translateX(-120%);
            }

            50% {
                transform: translateX(280%);
            }

            100% {
                transform: translateX(-120%);
            }
        }

        /* Master Medical Overlay Grid */
        #medical-grid {
            position: fixed;
            inset: 0;
            z-index: 10;
            pointer-events: none;
            display: grid;
            grid-template-columns: 340px 1fr 360px;
            grid-template-rows: 70px 1fr 260px;
            gap: 20px;
            padding: 24px;
        }

        #medical-grid>* {
            pointer-events: auto;
        }

        .grid-header {
            grid-column: 1 / -1;
            grid-row: 1;
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
        }

        .grid-left {
            grid-column: 1;
            grid-row: 2;
            display: flex;
            flex-direction: column;
            gap: 20px;
        }

        .grid-right {
            grid-column: 3;
            grid-row: 2;
            display: flex;
            flex-direction: column;
            gap: 20px;
        }

        .grid-bottom {
            grid-column: 2 / -1;
            grid-row: 3;
            display: flex;
            gap: 20px;
            align-items: flex-end;
            justify-content: flex-end;
        }

        .grid-bottom-center {
            grid-column: 2;
            grid-row: 3;
            width: 100%;
            display: flex;
            align-items: flex-end;
        }

        .grid-bottom-right {
            grid-column: 3;
            grid-row: 3;
            width: 100%;
            display: flex;
            align-items: flex-end;
        }

        /* Base Panels (Clean White Cards with Soft Shadows) */
        .med-panel {
            background: rgba(255, 255, 255, 0.65);
            backdrop-filter: blur(24px);
            -webkit-backdrop-filter: blur(24px);
            border: 1px solid rgba(255, 255, 255, 0.4);
            border-radius: 12px;
            padding: 20px;
            color: #334155;
            box-shadow: 0 8px 32px rgba(15, 23, 42, 0.04), 0 2px 8px rgba(15, 23, 42, 0.02);

            transition: transform 0.2s, box-shadow 0.2s;
        }

        .med-panel:hover {
            box-shadow: 0 15px 35px rgba(15, 23, 42, 0.08), 0 5px 10px rgba(15, 23, 42, 0.04);
        }

        .med-panel-header {
            font-size: 0.85rem;
            color: #64748B;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            margin-bottom: 16px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 2px solid #F1F5F9;
            padding-bottom: 12px;
        }

        /* Buttons */
        .med-btn {
            background: #F8FAFC;
            border: 1px solid #E2E8F0;
            color: #2563EB;
            padding: 6px 12px;
            border-radius: 8px;
            font-size: 0.75rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.02);
        }

        .med-btn:hover {
            background: #EFF6FF;
            border-color: #BFDBFE;
            color: #1D4ED8;
            transform: translateY(-1px);
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.04);
        }

        .med-btn.primary {
            background: linear-gradient(135deg, #3B82F6, #6366F1);
            color: white;
            border: none;
            box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
        }

        .med-btn.primary:hover {
            filter: brightness(1.1);
            transform: translateY(-2px);
            box-shadow: 0 6px 16px rgba(59, 130, 246, 0.4);
        }

        .med-btn-icon {
            width: 36px;
            height: 36px;
            padding: 0;
            border-radius: 8px;
            background: #F8FAFC;
            border: 1px solid #E2E8F0;
            color: #64748B;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.1rem;
        }

        .med-btn-icon:hover {
            background: #EFF6FF;
            border-color: #BFDBFE;
            color: #2563EB;
            transform: translateY(-1px);
        }

        /* Typography & Data */
        .med-label {
            font-size: 0.75rem;
            color: #64748B;
            font-weight: 500;
            text-transform: uppercase;
            letter-spacing: 0.02em;
            margin-bottom: 4px;
        }

        .med-value {
            font-size: 1rem;
            font-weight: 700;
            color: #1E293B;
        }

        .med-value.mono {
            font-family: 'IBM Plex Mono', 'Courier New', monospace;
            font-size: 1.1rem;
        }

        /* Status Colors */
        .status-critical {
            color: #EF4444 !important;
        }

        .status-warning {
            color: #F59E0B !important;
        }

        .status-normal {
            color: #10B981 !important;
        }

        .status-info {
            color: #3B82F6 !important;
        }

        .status-ai {
            color: #8B5CF6 !important;
        }

        /* JADE Nodes */
        .med-agent-node {
            background: #FFFFFF;
            border: 1px solid #E2E8F0;
            border-radius: 8px;
            padding: 10px 14px;
            font-size: 0.75rem;
            font-weight: 600;
            color: #475569;
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 8px;
            transition: all 0.3s;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.02);
        }

        .med-agent-node.active {
            border-color: #10B981;
            border-left: 4px solid #10B981;
        }

        .med-agent-node .badge {
            font-size: 0.65rem;
            padding: 3px 8px;
            border-radius: 4px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            font-weight: 700;
        }

        .med-agent-node.active .badge {
            background: #ECFDF5;
            color: #10B981;
        }

        .med-agent-node:not(.active) .badge {
            background: #F1F5F9;
            color: #94A3B8;
        }

        /* Custom Scrollbar for Panels */
        .med-scroll {
            overflow-y: auto;
            padding-right: 8px;
        }

        .med-scroll::-webkit-scrollbar {
            width: 6px;
        }

        .med-scroll::-webkit-scrollbar-track {
            background: #F1F5F9;
            border-radius: 6px;
        }

        .med-scroll::-webkit-scrollbar-thumb {
            background: #CBD5E1;
            border-radius: 6px;
        }

        .med-scroll::-webkit-scrollbar-thumb:hover {
            background: #94A3B8;
        }

        /* Range Sliders */
        input[type="range"].med-slider {
            -webkit-appearance: none;
            width: 100%;
            height: 6px;
            background: #E2E8F0;
            outline: none;
            border-radius: 3px;
        }

        input[type="range"].med-slider::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            width: 16px;
            height: 16px;
            border-radius: 50%;
            background: #3B82F6;
            cursor: pointer;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        }

        /* Top Header Area */
        .med-header-bar {
            display: flex;
            gap: 12px;
        }

        /* Hide Doctor Elements in Parent Mode */
        body.parent-mode .doctor-only {
            display: none !important;
        }

        /* Parent Mode Overrides */
        #view-parent {
            position: fixed;
            inset: 0;
            z-index: 100;
            display: none;
            background: linear-gradient(135deg, #F8FAFC 0%, #EFF6FF 100%);
            color: #1E293B;
            flex-direction: column;
            overflow-y: auto;
            font-family: 'Inter', sans-serif;
        }

        body.parent-mode #canvas-container,
        body.parent-mode #header,
        body.parent-mode #hint,
        body.parent-mode #microscope-overlay,
        body.parent-mode #panel,
        body.parent-mode #multi-agent,
        body.parent-mode #patient-info,
        body.parent-mode #live-badge,
        body.parent-mode #header-actions {
            display: none !important;
        }

        /* Microscope Overlay Redesign */
        #microscope-overlay {
            position: fixed;
            inset: 0;
            z-index: 200;
            display: none;
            background: rgba(15, 23, 42, 0.4);
            backdrop-filter: blur(12px);
            align-items: center;
            justify-content: center;
            padding: 24px;
        }

        #microscope-overlay.open {
            display: flex;
        }

        /* Drawer Styles */
        .drawer-overlay {
            position: fixed;
            inset: 0;
            background: rgba(15, 23, 42, 0.5);
            backdrop-filter: blur(4px);
            z-index: 999;
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.3s ease;
        }

        .drawer-overlay.open {
            opacity: 1;
            pointer-events: auto;
        }

        .drawer {
            position: fixed;
            top: 0;
            left: 0;
            width: 380px;
            max-width: 90vw;
            height: 100vh;
            background: #F8FAFC;
            box-shadow: 4px 0 24px rgba(0, 0, 0, 0.15);
            z-index: 1000;
            padding: 32px 24px;
            overflow-y: auto;
            transform: translateX(-100%);
            transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .drawer.open {
            transform: translateX(0);
        }

        .drawer-close-btn {
            position: absolute;
            top: 24px;
            right: 24px;
            background: none;
            border: none;
            font-size: 1.5rem;
            color: #64748B;
            cursor: pointer;
            transition: color 0.2s;
        }

        .drawer-close-btn:hover {
            color: #EF4444;
        }

        @media print {

            #medical-grid,
            #splash {
                display: none !important;
            }
        }

        /* ========================================================= */
        /* AUTHENTICATION STUB (DEMO PURPOSE ONLY) */
        /* ========================================================= */
        #auth-overlay {
            position: fixed;
            inset: 0;
            background: #F4F7FB;
            z-index: 9999;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: 'Inter', sans-serif;
            transition: opacity 0.5s ease, visibility 0.5s;
        }

        #auth-overlay.hidden {
            opacity: 0;
            visibility: hidden;
            pointer-events: none;
        }

        .auth-container {
            max-width: 800px;
            width: 100%;
            padding: 40px;
            display: flex;
            flex-direction: column;
            align-items: center;
        }

        .auth-title {
            font-size: 2rem;
            font-weight: 700;
            color: #1E293B;
            margin-bottom: 40px;
            text-align: center;
        }

        .role-cards {
            display: flex;
            gap: 30px;
            width: 100%;
            justify-content: center;
        }

        .role-card {
            flex: 1;
            max-width: 320px;
            background: #FFFFFF;
            border-radius: 16px;
            padding: 40px 20px;
            text-align: center;
            cursor: pointer;
            box-shadow: 0 10px 25px rgba(15, 23, 42, 0.05);
            border: 2px solid transparent;
            transition: all 0.3s ease;
            display: flex;
            flex-direction: column;
            align-items: center;
        }

        .role-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 20px 40px rgba(15, 23, 42, 0.1);
        }

        .role-card.medecin {
            border-color: #E2E8F0;
        }
        .role-card.medecin:hover {
            border-color: #3B82F6;
        }
        
        .role-card.parent {
            border-color: #E2E8F0;
        }
        .role-card.parent:hover {
            border-color: #10B981; /* green hue for parent */
        }

        .role-icon {
            font-size: 3rem;
            margin-bottom: 20px;
        }

        .role-name {
            font-size: 1.5rem;
            font-weight: 600;
            color: #334155;
            margin-bottom: 10px;
        }
        
        .role-desc {
            font-size: 0.9rem;
            color: #64748B;
        }

        #auth-form-container {
            display: none;
            background: #FFFFFF;
            padding: 40px;
            border-radius: 16px;
            box-shadow: 0 10px 25px rgba(15, 23, 42, 0.05);
            width: 100%;
            max-width: 400px;
            text-align: center;
            animation: fadeIn 0.3s ease;
        }

        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }

        .auth-input-group {
            margin-bottom: 20px;
            text-align: left;
        }

        .auth-input-group label {
            display: block;
            font-size: 0.85rem;
            color: #64748B;
            font-weight: 600;
            margin-bottom: 8px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }

        .auth-input-group input {
            width: 100%;
            padding: 12px 16px;
            border: 1px solid #E2E8F0;
            border-radius: 8px;
            font-size: 1rem;
            outline: none;
            transition: border-color 0.2s;
        }

        .auth-input-group input:focus {
            border-color: #3B82F6;
            box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .auth-error {
            color: #EF4444;
            font-size: 0.85rem;
            margin-bottom: 20px;
            display: none;
            font-weight: 500;
        }

        .auth-btn-submit {
            width: 100%;
            background: linear-gradient(135deg, #3B82F6, #6366F1);
            color: white;
            border: none;
            padding: 14px;
            border-radius: 8px;
            font-size: 1rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
            margin-bottom: 15px;
        }
        
        .auth-btn-submit.parent-theme {
            background: linear-gradient(135deg, #10B981, #059669);
        }

        .auth-btn-submit:hover {
            filter: brightness(1.1);
        }

        .auth-btn-back {
            background: none;
            border: none;
            color: #64748B;
            font-size: 0.9rem;
            cursor: pointer;
            text-decoration: underline;
            transition: color 0.2s;
        }

        .auth-btn-back:hover {
            color: #334155;
        }
        
        #btn-logout {
            position: fixed;
            bottom: 24px;
            right: 24px;
            z-index: 100;
            background: rgba(255, 255, 255, 0.8);
            backdrop-filter: blur(10px);
            border: 1px solid #E2E8F0;
            color: #64748B;
            padding: 8px 16px;
            border-radius: 20px;
            font-size: 0.85rem;
            font-weight: 600;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
            transition: all 0.2s;
            display: flex;
            align-items: center;
            gap: 6px;
        }
        
        #btn-logout:hover {
            color: #EF4444;
            border-color: #FCA5A5;
            background: #FEF2F2;
        }
    </style>

</head>

<body>
    <!-- AUTHENTICATION STUB (DEMONSTRATION ONLY) -->
    <div id="auth-overlay">
        <div class="auth-container" id="auth-screen-1">
            <h2 class="auth-title">Qui Ãªtes-vous ?</h2>
            <div class="role-cards">
                <div class="role-card medecin" onclick="selectRole('medecin')">
                    <div class="role-icon">ðŸ‘©â€âš•ï¸</div>
                    <div class="role-name">Je suis mÃ©decin</div>
                    <div class="role-desc">AccÃ¨s clinique avancÃ©</div>
                </div>
                <div class="role-card parent" onclick="selectRole('parent')">
                    <div class="role-icon">ðŸ‘¨â€ðŸ‘©â€ðŸ‘¦</div>
                    <div class="role-name">Je suis parent</div>
                    <div class="role-desc">Vue simplifiÃ©e et rassurante</div>
                </div>
            </div>
        </div>

        <div class="auth-container" id="auth-screen-2" style="display: none;">
            <div id="auth-form-container">
                <h2 class="auth-title" id="auth-form-title" style="margin-bottom: 24px; font-size: 1.5rem;">Authentification</h2>
                
                <div class="auth-input-group">
                    <label for="auth-name">Nom complet</label>
                    <input type="text" id="auth-name" placeholder="Votre nom" />
                </div>
                
                <div class="auth-input-group">
                    <label for="auth-code">Code d'accÃ¨s</label>
                    <input type="password" id="auth-code" placeholder="Entrez le code" />
                </div>
                
                <div class="auth-error" id="auth-error-msg">Code d'accÃ¨s incorrect. Veuillez rÃ©essayer.</div>
                
                <button class="auth-btn-submit" id="auth-submit-btn" onclick="authenticate()">Se connecter</button>
                <button class="auth-btn-back" onclick="backToRoles()">â† Retour aux rÃ´les</button>
            </div>
        </div>
    </div>
    
    <button id="btn-logout" onclick="logout()" style="display: none;">
        <span>ðŸšª</span> Se dÃ©connecter
    </button>

    <div id="splash">
        <div class="orbit"></div>
        <h1>Cocon NICU â€” Visualisation EEG NÃ©onatal</h1>
        <p class="sub">Orchestration multi-agent Â· Carte 3D</p>
        <div class="loader">
            <div class="loader-bar"></div>
        </div>
    </div>

    <div id="canvas-container"></div>







    <!-- ============ MEDICAL COMMAND CENTER GRID ============ -->

    <div id="floating-toolbar"
        style="position: fixed; left: 24px; top: 50%; transform: translateY(-50%); display: flex; flex-direction: column; gap: 12px; z-index: 100;">
        <button onclick="openDrawer('drawer-advanced')" class="med-btn-icon" title="Advanced Settings"
            style="width: 44px; height: 44px; border-radius: 50%; background: rgba(255,255,255,0.8); backdrop-filter: blur(10px); box-shadow: 0 4px 12px rgba(0,0,0,0.05); display: flex; align-items: center; justify-content: center; font-size: 1.2rem;">âš™</button>
        <button onclick="openDrawer('drawer-agents')" class="med-btn-icon" title="View AI Agents"
            style="width: 44px; height: 44px; border-radius: 50%; background: rgba(255,255,255,0.8); backdrop-filter: blur(10px); box-shadow: 0 4px 12px rgba(0,0,0,0.05); display: flex; align-items: center; justify-content: center; font-size: 1.2rem;">ðŸ¤–</button>
    </div>

    <div id="medical-grid" class="doctor-only">

        <!-- HEADER (Top Left & Top Right) -->
        <div class="grid-header">
            <div class="med-header-bar">
                <a href="index.html" class="med-btn" id="btn-dashboard">â—€ Retour</a>
                <button id="btn-medecin" class="med-btn primary" style="">Mode MÃ©decin</button>
                <button id="btn-parent" class="med-btn">Mode Parent</button>
                <div id="live-badge" class="med-btn" style="border-color: rgba(34,197,94,0.4); color: #22C55E;">
                    <span
                        style="width:6px;height:6px;border-radius:50%;background:#22C55E;animation:pulse 1s infinite;"></span>
                    Flux EEG
                </div>
            </div>
            <div class="med-header-bar">
                <a href="interface_medical.html" class="med-btn">Vue Adulte</a>
                <select id="vr-usecase" class="med-panel"
                    style="padding: 6px 12px; cursor: pointer; border-radius: 4px; flex-direction:row;">
                    <option value="diag">Diagnostic 3D</option>
                    <option value="tele">TÃ©lÃ©mÃ©decine</option>
                </select>
                <button class="med-btn-icon" id="btn-presentation" title="Plein Ã©cran">â›¶</button>
                <button class="med-btn-icon" id="btn-export" title="Imprimer">âŽ™</button>
            </div>
        </div>

        <!-- LEFT SIDEBAR -->
        <div class="grid-left">
            <!-- Patient Info -->
            <div class="med-panel">
                <div class="med-panel-header"><span>Patient Information</span><span
                        class="status-normal">LIV-8766</span></div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px;">
                    <div>
                        <div class="med-label">ID Patient</div>
                        <div class="med-value">
                            <select id="patient-selector" onchange="window.updatePatientSelection()" style="background:transparent; border: 1px solid #E2E8F0; border-radius: 4px; padding: 2px 4px; font-weight:bold; color: #1E293B; cursor:pointer;">
                                <option value="eeg1">eeg1 (Helsinki)</option>
                                <option value="eeg2">eeg2 (Helsinki)</option>
                                <option value="eeg3">eeg3 (Helsinki)</option>
                                <option value="eeg4">eeg4 (Helsinki)</option>
                                <option value="eeg5">eeg5 (Helsinki)</option>
                                <option value="eeg6">eeg6 (Helsinki)</option>
                                <option value="eeg7">eeg7 (Helsinki)</option>
                                <option value="eeg8">eeg8 (Helsinki)</option>
                                <option value="eeg9">eeg9 (Helsinki)</option>
                                <option value="eeg10">eeg10 (Helsinki)</option>
                                <option value="eeg11">eeg11 (Helsinki)</option>
                                <option value="eeg12">eeg12 (Helsinki)</option>
                                <option value="eeg13">eeg13 (Helsinki)</option>
                                <option value="eeg14">eeg14 (Helsinki)</option>
                                <option value="eeg15">eeg15 (Helsinki)</option>
                                <option value="eeg16">eeg16 (Helsinki)</option>
                                <option value="eeg17">eeg17 (Helsinki)</option>
                                <option value="eeg18">eeg18 (Helsinki)</option>
                                <option value="eeg19">eeg19 (Helsinki)</option>
                                <option value="eeg20">eeg20 (Helsinki)</option>
                                <option value="eeg21">eeg21 (Helsinki)</option>
                                <option value="eeg22">eeg22 (Helsinki)</option>
                                <option value="eeg23">eeg23 (Helsinki)</option>
                                <option value="eeg24">eeg24 (Helsinki)</option>
                                <option value="eeg25">eeg25 (Helsinki)</option>
                                <option value="eeg26">eeg26 (Helsinki)</option>
                                <option value="eeg27">eeg27 (Helsinki)</option>
                                <option value="eeg28">eeg28 (Helsinki)</option>
                                <option value="eeg29">eeg29 (Helsinki)</option>
                                <option value="eeg30">eeg30 (Helsinki)</option>
                                <option value="eeg31">eeg31 (Helsinki)</option>
                                <option value="eeg32">eeg32 (Helsinki)</option>
                                <option value="eeg33">eeg33 (Helsinki)</option>
                                <option value="eeg34">eeg34 (Helsinki)</option>
                                <option value="eeg35">eeg35 (Helsinki)</option>
                                <option value="eeg36">eeg36 (Helsinki)</option>
                                <option value="eeg37">eeg37 (Helsinki)</option>
                                <option value="eeg38">eeg38 (Helsinki)</option>
                                <option value="eeg39">eeg39 (Helsinki)</option>
                                <option value="eeg40">eeg40 (Helsinki)</option>
                                <option value="eeg41">eeg41 (Helsinki)</option>
                                <option value="eeg42">eeg42 (Helsinki)</option>
                                <option value="eeg43">eeg43 (Helsinki)</option>
                                <option value="eeg44">eeg44 (Helsinki)</option>
                                <option value="eeg45">eeg45 (Helsinki)</option>
                                <option value="eeg46">eeg46 (Helsinki)</option>
                                <option value="eeg47">eeg47 (Helsinki)</option>
                                <option value="eeg48">eeg48 (Helsinki)</option>
                                <option value="eeg49">eeg49 (Helsinki)</option>
                                <option value="eeg50" selected>eeg50 (Helsinki)</option>
                                <option value="eeg51">eeg51 (Helsinki)</option>
                                <option value="eeg52">eeg52 (Helsinki)</option>
                                <option value="eeg53">eeg53 (Helsinki)</option>
                                <option value="eeg54">eeg54 (Helsinki)</option>
                                <option value="eeg55">eeg55 (Helsinki)</option>
                                <option value="eeg56">eeg56 (Helsinki)</option>
                                <option value="eeg57">eeg57 (Helsinki)</option>
                                <option value="eeg58">eeg58 (Helsinki)</option>
                                <option value="eeg59">eeg59 (Helsinki)</option>
                                <option value="eeg60">eeg60 (Helsinki)</option>
                                <option value="eeg61">eeg61 (Helsinki)</option>
                                <option value="eeg62">eeg62 (Helsinki)</option>
                                <option value="eeg63">eeg63 (Helsinki)</option>
                                <option value="eeg64">eeg64 (Helsinki)</option>
                                <option value="eeg65">eeg65 (Helsinki)</option>
                                <option value="eeg66">eeg66 (Helsinki)</option>
                                <option value="eeg67">eeg67 (Helsinki)</option>
                                <option value="eeg68">eeg68 (Helsinki)</option>
                                <option value="eeg69">eeg69 (Helsinki)</option>
                                <option value="eeg70">eeg70 (Helsinki)</option>
                                <option value="eeg71">eeg71 (Helsinki)</option>
                                <option value="eeg72">eeg72 (Helsinki)</option>
                                <option value="eeg73">eeg73 (Helsinki)</option>
                                <option value="eeg74">eeg74 (Helsinki)</option>
                                <option value="eeg75">eeg75 (Helsinki)</option>
                                <option value="eeg76">eeg76 (Helsinki)</option>
                                <option value="eeg77">eeg77 (Helsinki)</option>
                                <option value="eeg78">eeg78 (Helsinki)</option>
                                <option value="eeg79">eeg79 (Helsinki)</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <div class="med-label">Ã‚ge Clinique</div>
                        <div class="med-value" id="doc-age">5 Jours</div>
                    </div>
                    <div>
                        <div class="med-label">Poids</div>
                        <div class="med-value" id="doc-weight">3.2 kg</div>
                    </div>
                    <div>
                        <div class="med-label">Risque Actuel</div>
                        <div class="med-value status-normal" id="doc-risk-badge">NORMAL</div>
                    </div>
                </div>

                <div class="med-panel-header" style="margin-top: 8px;"><span>Clinical Statistics</span></div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                    <span class="med-label">Temps d'Enregistrement</span>
                    <span class="med-value mono text-sm" id="doc-recording-time">00:00:00</span>
                </div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                    <span class="med-label">Ã‰vÃ©nements DÃ©tectÃ©s</span>
                    <span class="med-value status-warning mono" id="doc-events-count">0</span>
                </div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                    <span class="med-label">Confiance IA</span>
                    <span class="med-value status-info mono" id="doc-ai-conf">98.4%</span>
                </div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                    <div style="display:flex; align-items:center; gap:8px;"><span class="med-label"
                            style="margin:0;">RÃ©gions Critiques</span> <span
                            style="font-size: 0.6rem; background: #E0E7FF; color: #4338CA; padding: 2px 4px; border-radius: 4px; font-weight: bold; text-transform:uppercase;"
                            title="DonnÃ©e clinique rÃ©elle (dataset Helsinki)">DonnÃ©e Clinique</span></div>
                    <span class="med-value status-critical" id="doc-crit-regions"
                        style="font-size:0.8rem; text-align:right;">Aucune</span>
                </div>


            </div>

            <div class="med-panel">
                <div class="med-panel-header">Urgence par Ã‰lectrode</div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                    <div>
                        <div class="med-label">Total</div>
                        <div class="med-value mono" id="kpi-total">0</div>
                    </div>
                    <div>
                        <div class="med-label">Normal</div>
                        <div class="med-value mono status-normal" id="kpi-norm">0</div>
                    </div>
                    <div>
                        <div class="med-label">Moyen</div>
                        <div class="med-value mono status-warning" id="kpi-moy">0</div>
                    </div>
                    <div>
                        <div class="med-label">Critique</div>
                        <div class="med-value mono status-critical" id="kpi-crit">0</div>
                    </div>
                </div>
            </div>


        </div>

        <!-- RIGHT SIDEBAR -->
        <div class="grid-right">
            <div id="micro-consensus" class="med-panel"
                style="background: #EEF2FF; border: 2px solid #8B5CF6; align-items: center; text-align: center;">
                <div class="med-label">SynthÃ¨se Multi-Agent</div>
                <div id="micro-state" class="med-value" style="font-size: 1.1rem;">â€”</div>
                <div id="micro-prob" class="med-value status-critical">â€”</div>



            </div>

            <!-- Active Region Popup (Repurposed as Right Panel item) -->
            <div class="med-panel hidden" id="doc-region-popup">
                <div class="med-panel-header">
                    <span id="region-popup-title">Active Region</span>
                    <button onclick="clearBrainSelection()" class="med-btn-icon"
                        style="width:24px;height:24px;border:none;">âœ•</button>
                </div>
                <div><span class="med-label">Region:</span> <span id="region-name"
                        class="med-value status-info">â€”</span></div>
                <div id="region-desc" class="med-label" style="text-transform:none; margin-bottom:12px;">â€”</div>

                <div class="med-label">EEG Band Analysis</div>
                <div
                    style="display: flex; justify-content: space-between; margin-bottom:12px; background: #F8FAFC; padding: 8px; border-radius: 4px;">
                    <div style="text-align:center;">
                        <div class="med-label" style="margin:0;">Î´</div>
                        <div id="band-delta" class="med-value mono" style="font-size:0.75rem;">â€”</div>
                    </div>
                    <div style="text-align:center;">
                        <div class="med-label" style="margin:0;">Î¸</div>
                        <div id="band-theta" class="med-value mono" style="font-size:0.75rem;">â€”</div>
                    </div>
                    <div style="text-align:center;">
                        <div class="med-label" style="margin:0;">Î±</div>
                        <div id="band-alpha" class="med-value mono" style="font-size:0.75rem;">â€”</div>
                    </div>
                    <div style="text-align:center;">
                        <div class="med-label" style="margin:0;">Î²</div>
                        <div id="band-beta" class="med-value mono" style="font-size:0.75rem;">â€”</div>
                    </div>
                    <div style="text-align:center;">
                        <div class="med-label" style="margin:0;">Î³</div>
                        <div id="band-gamma" class="med-value mono" style="font-size:0.75rem;">â€”</div>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px;">
                    <div>
                        <div class="med-label">Amplitude</div>
                        <div id="region-amplitude" class="med-value mono text-sm">â€”</div>
                    </div>
                    <div>
                        <div class="med-label">FrÃ©quence</div>
                        <div id="region-freq" class="med-value mono text-sm">â€”</div>
                    </div>
                    <div>
                        <div class="med-label">ActivitÃ©</div>
                        <div id="region-activity" class="med-value mono text-sm">â€”</div>
                    </div>
                    <div>
                        <div class="med-label">Risque</div>
                        <div id="region-risk" class="med-value mono status-normal text-sm">â€”</div>
                    </div>
                </div>

                <div class="med-label">XAI Explication <span id="region-ai-conf" class="status-info right">â€”</span>
                </div>
                <div id="region-explanation" class="med-label"
                    style="text-transform:none; line-height: 1.4; margin-bottom:12px;">â€”</div>

                <div class="med-label status-critical">Recommandation</div>
                <div id="region-action" class="med-value" style="font-size:0.8rem;">â€”</div>
            </div>

            <!-- Notifications (Alerts) -->
            <div class="med-panel" id="doc-notifications" style="flex-grow: 1;">
                <div class="med-panel-header">
                    <span>Centre d'Alertes</span>
                    <span id="doc-notif-badge"
                        style="background: rgba(79,140,255,0.2); color:#4F8CFF; padding: 2px 6px; border-radius: 4px;">3</span>
                </div>
                <div id="doc-notif-list" class="med-scroll">
                    <div
                        style="margin-bottom: 8px; background: #F8FAFC; padding: 8px; border-radius: 4px; border-left: 2px solid #4F8CFF;">
                        <div class="med-value" style="font-size: 0.75rem; color: #4F8CFF;">SystÃ¨me initialisÃ©</div>
                        <div class="med-label" style="text-transform:none;">Agent Acquisition connectÃ©</div>
                    </div>
                    <div
                        style="margin-bottom: 8px; background: #F8FAFC; padding: 8px; border-radius: 4px; border-left: 2px solid #A855F7;">
                        <div class="med-value" style="font-size: 0.75rem; color: #A855F7;">Analyse de fond active</div>
                        <div class="med-label" style="text-transform:none;">ModÃ¨le CNN-LSTM en cours</div>
                    </div>
                    <div
                        style="margin-bottom: 8px; background: #F8FAFC; padding: 8px; border-radius: 4px; border-left: 2px solid #22C55E;">
                        <div class="med-value" style="font-size: 0.75rem; color: #22C55E;">Liaison VR Ã©tablie</div>
                        <div class="med-label" style="text-transform:none;">Rendu WebGL stable Ã  60 FPS</div>
                    </div>
                </div>
            </div>
        </div>

        <!-- BOTTOM CENTER: Monitor -->
        <div class="grid-bottom-center">
            <div class="med-panel" id="doc-bottom-monitor" style="width: 100%; margin-right: 16px;">
                <div class="med-panel-header" style="margin-bottom: 8px;">
                    <span id="monitor-channel-title">LIVE EEG MONITOR (LIV-8766)</span>

                    <div style="display: flex; gap: 8px;">
                        <button onclick="toggleMonitorPlayback()" id="btn-monitor-play" class="med-icon-btn"
                            title="Play/Pause">â¸</button>
                        <button onclick="zoomMonitorSignal()" class="med-icon-btn" title="Zoom">ðŸ”</button>
                        <select onchange="changeMonitorTimescale(this)" class="med-btn"
                            style="appearance: none; background: transparent; padding-right: 12px;">
                            <option value="8">8S</option>
                            <option value="15">15S</option>
                            <option value="30">30S</option>
                        </select>
                    </div>

                </div>
                <div
                    style="height: 80px; background: #000000; border-radius: 4px; border: 1px solid #E2E8F0; box-shadow: inset 0 2px 4px rgba(0,0,0,0.02); position: relative; overflow: hidden;">
                    <canvas id="monitor-eeg-canvas" style="width: 100%; height: 100%; display: block;"></canvas>
                    <div style="position: absolute; top: 8px; left: 12px; display: flex; gap: 16px;">
                        <span class="med-label">Scale: <span class="med-value"
                                id="monitor-zoom-label">1.0x</span></span>
                        <span class="med-label">Signal: <span class="med-value status-normal">EXCELLENT</span></span>
                    </div>
                </div>
                <div style="display: flex; align-items: center; gap: 12px; margin-top: 12px;">
                    <span class="med-label" style="margin:0;">TIMELINE</span>
                    <input type="range" id="timeline-slider" min="0" max="100" value="100"
                        oninput="handleTimelineScrub(this)" class="med-slider" style="flex-grow: 1;">
                    <span class="med-label status-info" id="timeline-time-label" style="margin:0;">LIVE</span>
                    <button onclick="toggleTimelineAutoplay()" id="btn-timeline-autoplay"
                        class="med-btn">AUTOPLAY</button>
                </div>
            </div>
        </div>
    </div>

    <div id="view-parent"
        class="hidden fixed inset-0 z-[100] bg-gradient-to-tr from-[#f3e8ff]/60 via-[#e0f2fe]/40 to-[#e6f4f1]/60 text-slate-800 font-sans overflow-y-auto pb-12 flex-col">

        <!-- Floating Assistant buttons -->
        <div id="parent-floating-buttons" class="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
            <button id="fab-assistance" onclick="triggerEmergency()"
                class="flex items-center gap-2 bg-gradient-to-r from-red-500 to-red-600 text-white font-bold py-3 px-5 rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300">
                <span>ðŸš¨</span> Assistance Urgente
            </button>
            <button id="fab-doctor" onclick="openChat()"
                class="flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold py-3 px-5 rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300">
                <span>ðŸ’¬</span> Contacter le Service
            </button>
        </div>

        <!-- Soft animated floating background particles -->
        <div id="parent-bg-glow" class="absolute inset-0 pointer-events-none overflow-hidden z-0">
            <div class="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-[#f3e8ff] opacity-40 blur-3xl animate-pulse"
                style="animation-duration: 8s;"></div>
            <div class="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-[#e6f4f1] opacity-50 blur-3xl animate-pulse"
                style="animation-duration: 10s;"></div>
            <div class="absolute top-1/2 left-1/3 w-80 h-80 rounded-full bg-[#e0f2fe] opacity-35 blur-3xl animate-pulse"
                style="animation-duration: 12s;"></div>
        </div>

        <!-- Dashboard Container -->
        <div class="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 mt-24 relative z-10">

            <!-- Parent Header Panel -->
            <div
                class="flex flex-col md:flex-row md:items-center md:justify-between p-6 bg-white/70 backdrop-blur-md rounded-3xl border border-white/40 shadow-sm gap-4 mb-8">
                <!-- Left: Baby Avatar & Info -->
                <div class="flex items-center gap-4">
                    <div class="relative">
                        <div class="w-16 h-16 rounded-full bg-gradient-to-tr from-purple-300 to-indigo-300 flex items-center justify-center text-white text-3xl shadow-inner animate-bounce"
                            style="animation-duration: 4s;">
                            ðŸ‘¶
                        </div>
                        <span
                            class="absolute bottom-0 right-0 w-4 h-4 bg-green-400 border-2 border-white rounded-full"></span>
                    </div>
                    <div>
                        <div class="flex items-center gap-2">
                            <h2 class="text-xl font-bold text-slate-800">BÃ©bÃ© Lucas</h2>
                            <span
                                class="px-2 py-0.5 text-xs font-semibold bg-indigo-50 text-indigo-600 rounded-full">Chambre
                                104</span>
                        </div>
                        <p class="text-xs text-slate-500 mt-1">Age: <span class="font-medium text-slate-700">5
                                jours</span> &nbsp;|&nbsp; <span id="i18n-weight">Poids: 3.2 kg</span>
                        </p>
                    </div>
                </div>

                <!-- Center/Title -->
                <div class="text-center hidden md:block">
                    <h1 class="text-sm font-semibold tracking-wide text-slate-500 uppercase">Surveillance Continue de
                        votre BÃ©bÃ©</h1>
                </div>

                <!-- Right Actions: Notifications, Lang, Profile -->
                <div class="flex items-center justify-end gap-3">
                    <!-- Notification Bell -->
                    <div class="relative">
                        <button id="btn-parent-notif"
                            class="p-2.5 bg-white/80 hover:bg-white rounded-full border border-slate-100 shadow-sm transition-all duration-300 relative">
                            ðŸ””
                            <span class="absolute top-1 right-1 w-2 h-2 bg-red-400 rounded-full animate-ping"></span>
                            <span class="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                        </button>
                    </div>

                    <!-- Language Selector -->
                    <select id="parent-lang"
                        class="bg-white/80 border border-slate-100 rounded-xl px-3 py-1.5 text-sm font-medium text-slate-600 shadow-sm outline-none cursor-pointer hover:bg-white transition-all">
                        <option value="fr">ðŸ‡«ðŸ‡· FR</option>
                        <option value="en">ðŸ‡¬ðŸ‡§ EN</option>
                        <option value="ar">ðŸ‡©ðŸ‡¿ AR</option>
                    </select>

                    <!-- Parent profile -->
                    <div
                        class="w-10 h-10 rounded-full bg-slate-200 border-2 border-white shadow-sm flex items-center justify-center font-bold text-indigo-500 cursor-pointer">
                        M
                    </div>
                </div>
            </div>

            <!-- Dashboard Grid -->
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">

                <!-- Left Column: Main Hero and AI Interpreter -->
                <div class="lg:col-span-1 flex flex-col gap-8">

                    <!-- Main Hero Card (Status & Wellness Score) -->
                    <div
                        class="bg-white/70 backdrop-blur-md rounded-3xl p-8 border border-white/40 shadow-sm flex flex-col items-center text-center relative overflow-hidden group hover:shadow-md transition-all duration-500">
                        <div
                            class="absolute -top-12 -right-12 w-24 h-24 rounded-full bg-[#e6f4f1] opacity-50 group-hover:scale-125 transition-transform duration-700">
                        </div>

                        <!-- Circular Status Indicator -->
                        <div class="relative w-44 h-44 flex items-center justify-center mb-6">
                            <!-- Outer pulsing breathe ring -->
                            <div id="parent-status-ring"
                                class="absolute inset-0 rounded-full bg-[#d1ece6]/40 animate-ping"
                                style="animation-duration: 3s;"></div>
                            <div id="parent-status-bg"
                                class="absolute inset-4 rounded-full bg-[#d1ece6] transition-all duration-1000"></div>
                            <div
                                class="absolute inset-8 rounded-full bg-white shadow-md flex items-center justify-center z-10">
                                <span id="parent-status-icon" class="text-5xl transition-all duration-500">ðŸŒ™</span>
                            </div>
                        </div>

                        <!-- Status Label -->
                        <h3 id="parent-status-title"
                            class="text-2xl font-bold text-[#2ee6a6] transition-all duration-500">Tout va bien</h3>
                        <p id="parent-status-desc" class="text-sm text-slate-500 mt-2 px-4 leading-relaxed">Votre bÃ©bÃ©
                            est calme. La surveillance continue en arriÃ¨re-plan.</p>

                        <!-- Wellness Score Progress Circle -->
                        <div class="mt-8 pt-6 border-t border-slate-100 w-full flex items-center justify-around">
                            <div class="flex items-center gap-3">
                                <div class="relative w-14 h-14 flex items-center justify-center">
                                    <!-- Simple SVG progress ring -->
                                    <svg class="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                                        <path class="text-slate-100" stroke-width="3" stroke="currentColor" fill="none"
                                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831">
                                        </path>
                                        <path id="wellness-ring" class="text-[#2ee6a6] transition-all duration-1000"
                                            stroke-dasharray="96, 100" stroke-width="3" stroke-linecap="round"
                                            stroke="currentColor" fill="none"
                                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831">
                                        </path>
                                    </svg>
                                    <span class="absolute text-sm font-bold text-slate-700">96%</span>
                                </div>
                                <div class="text-left">
                                    <span class="text-[10px] text-slate-400 block font-semibold uppercase">Score
                                        Bien-Ãªtre</span>
                                    <span id="wellness-score-text"
                                        class="text-xs font-bold text-slate-700">Excellent</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- AI Interpretation Card -->
                    <div
                        class="bg-white/70 backdrop-blur-md rounded-3xl p-6 border border-white/40 shadow-sm flex flex-col hover:shadow-md transition-all duration-300">
                        <div class="flex items-center gap-2 mb-4">
                            <span class="text-lg">ðŸ¤–</span>
                            <h3 class="font-bold text-slate-800">InterprÃ©tation IA</h3>
                        </div>
                        <div class="space-y-3 flex-1">
                            <div class="flex items-start gap-2.5">
                                <span class="text-green-500 mt-0.5">âœ“</span>
                                <p class="text-sm text-slate-600">Aucune activitÃ© EEG anormale dÃ©tectÃ©e.</p>
                            </div>
                            <div class="flex items-start gap-2.5">
                                <span class="text-green-500 mt-0.5">âœ“</span>
                                <p class="text-sm text-slate-600">L'activitÃ© cÃ©rÃ©brale semble normale.</p>
                            </div>
                            <div class="flex items-start gap-2.5">
                                <span class="text-green-500 mt-0.5">âœ“</span>
                                <p class="text-sm text-slate-600">Le bÃ©bÃ© dort paisiblement.</p>
                            </div>
                        </div>

                        <!-- Confidence Progress -->
                        <div class="mt-6 pt-4 border-t border-slate-100">
                            <div class="flex items-center justify-between text-xs mb-2">
                                <span class="text-slate-400 uppercase font-semibold">Confiance de l'IA</span>
                                <strong id="parent-confidence" class="text-indigo-600 font-bold">98%</strong>
                            </div>
                            <div class="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                <div id="parent-confidence-bar"
                                    class="bg-gradient-to-r from-indigo-400 to-purple-500 h-full rounded-full transition-all duration-1000"
                                    style="width: 98%;"></div>
                            </div>
                        </div>
                    </div>

                </div>

                <!-- Center Column: Real-time status cards, next analysis, 3D Brain & FAQ -->
                <div class="lg:col-span-1 flex flex-col gap-8">

                    <!-- Real-Time EEG Status Cards -->
                    <div class="flex flex-col gap-4">
                        <h3 class="text-xs font-semibold text-slate-400 uppercase tracking-wider px-2">Ã‰tat EEG en
                            Direct</h3>

                        <!-- Calm Card -->
                        <div id="parent-card-normal"
                            class="bg-white/70 backdrop-blur-md rounded-2xl p-4 border border-white/40 shadow-sm flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
                            <div class="flex items-center gap-3">
                                <div
                                    class="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center text-green-500 relative">
                                    <span class="absolute inset-0 rounded-full bg-green-400/20 animate-ping"></span>
                                    ðŸŸ¢
                                </div>
                                <span class="font-bold text-slate-700">Calme</span>
                            </div>
                            <div class="flex items-center gap-2">
                                <span id="parent-pct-normal" class="text-lg font-bold text-green-500">98%</span>
                                <span class="text-xs text-slate-400">(<span id="pa-count-normal">0</span>)</span>
                            </div>
                        </div>

                        <!-- Under Observation Card -->
                        <div id="parent-card-moyen"
                            class="bg-white/70 backdrop-blur-md rounded-2xl p-4 border border-white/40 shadow-sm flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
                            <div class="flex items-center gap-3">
                                <div
                                    class="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center text-amber-500 relative">
                                    <span id="parent-obs-ping"
                                        class="absolute inset-0 rounded-full bg-amber-400/20 hidden"></span>
                                    ðŸŸ¡
                                </div>
                                <span class="font-bold text-slate-700">Ã€ surveiller</span>
                            </div>
                            <div class="flex items-center gap-2">
                                <span id="parent-pct-moyen" class="text-lg font-bold text-amber-500">2%</span>
                                <span class="text-xs text-slate-400">(<span id="pa-count-moyen">0</span>)</span>
                            </div>
                        </div>

                        <!-- Alerts Card -->
                        <div id="parent-card-critique"
                            class="bg-white/70 backdrop-blur-md rounded-2xl p-4 border border-white/40 shadow-sm flex items-center justify-between hover:scale-[1.02] transition-all duration-300">
                            <div class="flex items-center gap-3">
                                <div
                                    class="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-red-500 relative">
                                    <span id="parent-crit-ping"
                                        class="absolute inset-0 rounded-full bg-red-400/20 hidden"></span>
                                    ðŸ”´
                                </div>
                                <span class="font-bold text-slate-700">Alertes</span>
                            </div>
                            <div class="flex items-center gap-2">
                                <span id="parent-pct-critique" class="text-lg font-bold text-red-500">0%</span>
                                <span class="text-xs text-slate-400">(<span id="pa-count-critique">0</span>)</span>
                            </div>
                        </div>
                    </div>

                    <!-- Glowing Mini 3D Brain Card -->
                    <div
                        class="bg-white/70 backdrop-blur-md rounded-3xl p-6 border border-white/40 shadow-sm flex flex-col relative overflow-hidden group hover:shadow-md transition-all duration-300">
                        <div class="flex items-center justify-between mb-4">
                            <div class="flex items-center gap-2">
                                <span class="text-lg">ðŸ§ </span>
                                <h3 class="font-bold text-slate-800">Cerveau 3D Interactif</h3>
                            </div>
                            <span
                                class="px-2 py-0.5 text-xs font-medium bg-emerald-50 text-emerald-600 rounded-full">Actif</span>
                        </div>

                        <!-- Miniature Brain Canvas Container -->
                        <div
                            class="h-44 w-full bg-slate-950/20 rounded-2xl relative overflow-hidden mb-4 border border-slate-100 flex items-center justify-center">
                            <canvas id="mini-brain-canvas"
                                class="w-full h-full absolute inset-0 cursor-pointer"></canvas>
                            <!-- Mini overlay guides -->
                            <div
                                class="absolute bottom-2 left-2 text-[10px] text-slate-400 bg-white/70 px-2 py-0.5 rounded-md pointer-events-none">
                                Vue Mini-3D</div>
                        </div>

                        <!-- Mini brain controls -->
                        <div class="grid grid-cols-3 gap-2">
                            <button id="mini-btn-rotate"
                                class="py-1.5 px-2 bg-white/90 hover:bg-indigo-50 border border-slate-100 hover:border-indigo-100 text-xs font-semibold text-slate-600 hover:text-indigo-600 rounded-xl transition-all">
                                ðŸ”„ Pivoter
                            </button>
                            <button id="mini-btn-zoom"
                                class="py-1.5 px-2 bg-white/90 hover:bg-indigo-50 border border-slate-100 hover:border-indigo-100 text-xs font-semibold text-slate-600 hover:text-indigo-600 rounded-xl transition-all">
                                ðŸ” Zoomer
                            </button>
                            <button id="mini-btn-doctor"
                                class="py-1.5 px-2 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold rounded-xl transition-all">
                                ðŸ©º Zones Actives
                            </button>
                        </div>
                    </div>

                    <!-- Next AI Analysis Countdown -->
                    <div
                        class="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-3xl p-6 text-white shadow-sm flex items-center justify-between relative overflow-hidden group hover:shadow-md transition-all duration-300">
                        <!-- BG glow -->
                        <div
                            class="absolute -right-6 -bottom-6 w-20 h-20 bg-white/10 rounded-full group-hover:scale-150 transition-all duration-700">
                        </div>

                        <div>
                            <span class="text-xs uppercase text-indigo-100 font-semibold block">Prochaine Analyse
                                IA</span>
                            <span class="text-sm text-indigo-200 mt-0.5 block">Surveillance continue</span>
                        </div>
                        <div class="text-right">
                            <div id="parent-countdown" class="text-3xl font-extrabold tracking-wider font-mono">14:59
                            </div>
                            <span class="text-[10px] text-indigo-100/70">Compte Ã  rebours</span>
                        </div>
                    </div>

                </div>

                <!-- Right Column: Evolution Chart, Timeline, Doc message & Reports -->
                <div class="lg:col-span-1 flex flex-col gap-8">

                    <!-- EEG Evolution Chart -->
                    <div
                        class="bg-white/70 backdrop-blur-md rounded-3xl p-6 border border-white/40 shadow-sm flex flex-col hover:shadow-md transition-all duration-300">
                        <div class="flex items-center justify-between mb-4">
                            <div class="flex items-center gap-2">
                                <span class="text-lg">ðŸ“ˆ</span>
                                <h3 class="font-bold text-slate-800">Ã‰volution de l'activitÃ©</h3>
                            </div>
                            <span
                                class="text-[10px] uppercase font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">24
                                heures</span>
                        </div>

                        <div class="h-44 w-full relative">
                            <canvas id="parent-eeg-chart"></canvas>
                        </div>

                        <div class="flex justify-between text-[10px] text-slate-400 mt-4 px-2">
                            <span>Matin</span>
                            <span>AprÃ¨s-midi</span>
                            <span>SoirÃ©e</span>
                            <span>Nuit</span>
                        </div>
                    </div>

                    <!-- Vertical Timeline -->
                    <div
                        class="bg-white/70 backdrop-blur-md rounded-3xl p-6 border border-white/40 shadow-sm flex flex-col hover:shadow-md transition-all duration-300">
                        <h3 class="font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <span>ðŸ•’</span> Historique des Ã‰vÃ©nements
                        </h3>

                        <div class="relative border-l border-slate-100 ml-3 pl-6 space-y-5">
                            <!-- Event 1 -->
                            <div class="relative">
                                <div
                                    class="absolute -left-[31px] top-0.5 w-5 h-5 rounded-full border-4 border-white bg-green-400 shadow-sm flex items-center justify-center text-[8px] text-white">
                                    âœ“</div>
                                <div class="flex justify-between items-baseline">
                                    <h4 class="text-sm font-bold text-slate-700 font-semibold">Tout est normal</h4>
                                    <span class="text-xs text-slate-400 font-mono">14:30</span>
                                </div>
                                <p class="text-xs text-slate-500 mt-0.5">Surveillance JADE confirmÃ©e.</p>
                            </div>
                            <!-- Event 2 -->
                            <div class="relative">
                                <div
                                    class="absolute -left-[31px] top-0.5 w-5 h-5 rounded-full border-4 border-white bg-indigo-400 shadow-sm flex items-center justify-center text-[8px] text-white">
                                    âœ“</div>
                                <div class="flex justify-between items-baseline">
                                    <h4 class="text-sm font-bold text-slate-700 font-semibold">Analyse IA complÃ©tÃ©e</h4>
                                    <span class="text-xs text-slate-400 font-mono">13:00</span>
                                </div>
                                <p class="text-xs text-slate-500 mt-0.5">Aucune onde atypique relevÃ©e.</p>
                            </div>
                            <!-- Event 3 -->
                            <div class="relative">
                                <div
                                    class="absolute -left-[31px] top-0.5 w-5 h-5 rounded-full border-4 border-white bg-purple-400 shadow-sm flex items-center justify-center text-[8px] text-white">
                                    âœ“</div>
                                <div class="flex justify-between items-baseline">
                                    <h4 class="text-sm font-bold text-slate-700 font-semibold">ActivitÃ© stable</h4>
                                    <span class="text-xs text-slate-400 font-mono">11:15</span>
                                </div>
                                <p class="text-xs text-slate-500 mt-0.5">Sommeil calme dÃ©tectÃ©.</p>
                            </div>
                        </div>
                    </div>

                    <!-- Doctor's Note -->
                    <div
                        class="bg-indigo-50/50 backdrop-blur-md rounded-3xl p-6 border border-indigo-100 shadow-sm flex items-start gap-4 hover:shadow-md transition-all duration-300">
                        <div class="text-3xl">ðŸ‘¨â€âš•ï¸</div>
                        <div>
                            <h4 class="font-bold text-indigo-900 text-sm">Note du MÃ©decin</h4>
                            <p id="parent-doctor-note" class="text-xs text-indigo-700 mt-1 leading-relaxed">"Votre bÃ©bÃ©
                                progresse bien. Aucune intervention n'est requise actuellement."</p>
                        </div>
                    </div>

                </div>

            </div>

            <!-- Bottom Row: Reports, Educational & Actions -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">

                <!-- Reports Card -->
                <div
                    class="bg-white/70 backdrop-blur-md rounded-3xl p-6 border border-white/40 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-300">
                    <div>
                        <h3 class="font-bold text-slate-800 mb-2 flex items-center gap-2">
                            <span>ðŸ“„</span> Rapports EEG et Historique
                        </h3>
                        <p class="text-xs text-slate-500 mb-4">TÃ©lÃ©chargez le rapport formel gÃ©nÃ©rÃ© par le systÃ¨me
                            d'agents cliniques.</p>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <button id="btn-parent-pdf"
                            class="py-2 px-4 bg-white border border-slate-100 hover:bg-slate-50 text-xs font-semibold text-slate-600 rounded-xl shadow-sm transition-all">
                            ðŸ“¥ PDF
                        </button>
                        <button id="btn-parent-history"
                            class="py-2 px-4 bg-white border border-slate-100 hover:bg-slate-50 text-xs font-semibold text-slate-600 rounded-xl shadow-sm transition-all">
                            ðŸ•’ Historique
                        </button>
                        <button id="btn-parent-share"
                            class="py-2 px-4 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold rounded-xl shadow-sm transition-all">
                            ðŸ”— Partager
                        </button>
                    </div>
                </div>

                <!-- Educational Card -->
                <div
                    class="bg-white/70 backdrop-blur-md rounded-3xl p-6 border border-white/40 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-300">
                    <div>
                        <h3 class="font-bold text-slate-800 mb-2 flex items-center gap-2">
                            <span>ðŸ“š</span> Comprendre les rÃ©sultats
                        </h3>
                        <p class="text-xs text-slate-500 mb-4">DÃ©couvrez ce que signifient les mesures et comment
                            fonctionne l'EEG nÃ©onatal.</p>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <button
                            onclick="alert('L\'EEG (Ã‰lectroencÃ©phalogramme) enregistre l\'activitÃ© Ã©lectrique du cerveau. Chez le nouveau-nÃ©, elle permet de s\'assurer du bon dÃ©veloppement cÃ©rÃ©bral.')"
                            class="py-2 px-3 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-600 rounded-xl transition-all">
                            Qu'est-ce que l'EEG?
                        </button>
                        <button
                            onclick="alert('\'Calme\' indique que l\'activitÃ© du cerveau correspond Ã  un sommeil ou Ã  une veille calme sans anomalie ni dÃ©charges de crise.')"
                            class="py-2 px-3 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-600 rounded-xl transition-all">
                            Que veut dire "Calme"?
                        </button>
                        <button
                            onclick="alert('Le cerveau d\'un nouveau-nÃ© est trÃ¨s rÃ©actif. Une surveillance en continu permet de dÃ©tecter la moindre anomalie en temps rÃ©el pour agir vite si besoin.')"
                            class="py-2 px-3 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-600 rounded-xl transition-all">
                            Pourquoi surveiller?
                        </button>
                    </div>
                </div>

            </div>



        </div>

        <!-- Buttons moved to view-parent -->

        <!-- Notification Center Modal/Popover -->
        <div id="parent-notif-modal"
            class="hidden fixed inset-0 z-[300] bg-slate-900/20 backdrop-blur-sm flex items-center justify-center p-4">
            <div class="bg-white rounded-3xl max-w-sm w-full p-6 shadow-xl border border-slate-100 transform scale-95 opacity-0 transition-all duration-300"
                id="parent-notif-box">
                <div class="flex items-center justify-between pb-4 border-b border-slate-100">
                    <h3 class="font-bold text-slate-800">Notifications rÃ©centes</h3>
                    <button id="btn-close-parent-notif" class="text-slate-400 hover:text-slate-600 font-bold">âœ•</button>
                </div>

                <div class="med-scroll" style="max-height: 200px;">
                    <div class="alert-item critical">
                        <div>
                            <div class="alert-title">Spike Event Detected</div>
                            <div class="alert-time">T7-T8 â€¢ 98.2% Confidence</div>
                        </div>
                        <span class="badge status-critical">CRIT</span>
                    </div>
                    <div class="alert-item warning">
                        <div>
                            <div class="alert-title">High Impedance</div>
                            <div class="alert-time">Electrode Pz</div>
                        </div>
                        <span class="badge status-warning">WARN</span>
                    </div>
                    <div class="alert-item">
                        <div>
                            <div class="alert-title">Agent Sync</div>
                            <div class="alert-time">System nominal</div>
                        </div>
                        <span class="badge">NORM</span>
                    </div>
                </div>

            </div>

        </div>

    </div>




    <div class="text-center text-xs text-slate-400/70 mt-12 mb-6">Cocon NICU Â· Mis Ã  jour en direct via JADE Â· Pavillon
        RV</div>


    <!-- FLOATING TOOLBAR -->
    <div class="floating-toolbar">
        <button onclick="toggleAutoRotation()" class="med-icon-btn" title="Rotate (Auto)">ðŸ”„</button>
        <button onclick="zoomCamera()" class="med-icon-btn" title="Zoom In">ðŸ”</button>
        <button onclick="resetCameraView()" class="med-icon-btn" title="Reset View">ðŸŽ¯</button>
        <button onclick="toggleWireframeMode()" class="med-icon-btn" title="Wireframe">ðŸ•¸</button>
        <button onclick="openDrawer('drawer-settings')" class="med-icon-btn"
            title="Transparence &amp; Settings">ðŸŒ—</button>
        <div style="position: relative;">
            <select onchange="setSliceMode(this.value)" class="med-icon-btn"
                style="appearance: none; padding-right:0; width: 32px; background: transparent; border: none; cursor:pointer;"
                title="Slice Mode">
                <option value="none">ðŸ”ª</option>
                <option value="none">None</option>
                <option value="axial">Axial</option>
                <option value="coronal">Coronal</option>
                <option value="sagittal">Sagittal</option>
            </select>
        </div>
        <button onclick="openDrawer('drawer-agents')" class="med-icon-btn" title="Multi-Agent Details">ðŸ¤–</button>
    </div>

    <!-- DRAWERS -->
    <div class="drawer-overlay" id="main-drawer-overlay" onclick="closeAllDrawers()"></div>

    <!-- Settings Drawer -->
    <div class="drawer" id="drawer-settings">
        <button class="drawer-close-btn" onclick="closeAllDrawers()">âœ•</button>
        <h2 style="font-size: 1.2rem; font-weight: 300; margin-bottom: 24px; color: var(--accent-blue);">Visual Settings
        </h2>

        <div class="med-label">Transparence du ModÃ¨le</div>
        <input type="range" min="10" max="100" value="80" oninput="changeBrainOpacity(this)" class="med-slider"
            style="margin-bottom: 24px;">

        <div id="slice-slider-container" class="hidden" style="margin-bottom: 24px;">
            <div class="med-label">Ajuster la coupe (Slice)</div>
            <input type="range" min="-1" max="1" step="0.01" value="0" oninput="updateSlicePlane(this.value)"
                class="med-slider">
        </div>
    </div>

    <!-- Advanced Drawer -->
    <div class="drawer" id="drawer-advanced">
        <button class="drawer-close-btn" onclick="closeAllDrawers()">âœ•</button>
        <h2 style="font-size: 1.2rem; font-weight: 300; margin-bottom: 24px; color: var(--accent-blue);">Advanced
            Clinical Stats</h2>

        <!-- General Stats / Urgency by Electrode -->
        <div class="med-panel" id="panel">
            <div class="med-panel-header"><span>Urgence par Ã‰lectrode</span></div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px;">
                <div>
                    <div class="med-label">Total</div>
                    <div class="med-value mono" id="kpi-total">0</div>
                </div>
                <br>
                <div class="med-panel" style="background: transparent; border-color: rgba(255,255,255,0.1);">
                    <div class="med-panel-header" style="margin-top: 16px;"><span>Data Export</span></div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                        <button onclick="exportClinicalData('pdf')" class="med-btn">PDF</button>
                        <button onclick="exportClinicalData('csv')" class="med-btn">CSV</button>
                        <button onclick="exportClinicalData('screenshot')" class="med-btn">IMG</button>
                        <button onclick="exportClinicalData('ai')" class="med-btn">XAI</button>
                    </div>
                </div>
            </div>
        </div>
    </div> <!-- END drawer-advanced -->

    <!-- Agents Drawer -->
    <div class="drawer" id="drawer-agents">
        <button class="drawer-close-btn" onclick="closeAllDrawers()">âœ•</button>
        <h2 style="font-size: 1.2rem; font-weight: 300; margin-bottom: 24px; color: var(--accent-blue);">JADE
            Analysis Details</h2>

        <div style="display: flex; justify-content: space-between; margin-bottom: 16px;">
            <div class="med-label" style="text-transform:none;">Clinical comparison of raw signals</div>
            <div id="micro-channel" class="med-value status-info" style="font-size: 1.2rem;">â€”</div>
        </div>

        <div id="eeg-wrap"
            style="background: #020617; border: 1px solid var(--panel-border); border-radius: 8px; padding: 8px; margin-bottom: 16px; overflow: hidden; background-image: linear-gradient(rgba(94, 234, 212, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(94, 234, 212, 0.05) 1px, transparent 1px); background-size: 20px 20px;">
            <canvas id="eeg-canvas" width="340" height="150" style="width: 100%; height: 150px;"></canvas>
        </div>

        <div id="micro-agents" style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px;">
            <div class="med-panel" style="background: #F8FAFC; border-color: var(--panel-border); padding: 12px;">
                <div class="med-label">Agent Analyse</div>
                <div id="agent-analyse-txt" class="med-value" style="font-size:0.85rem; font-weight:normal;">â€”</div>
                <div id="agent-analyse-score" class="med-value status-critical" style="margin-top:8px;">â€”</div>
            </div>
            <div class="med-panel" style="background: #F8FAFC; border-color: var(--panel-border); padding: 12px;">
                <div class="med-label">Agent Carto</div>
                <div id="agent-carto-txt" class="med-value" style="font-size:0.85rem; font-weight:normal;">â€”</div>
            </div>
            <div class="med-panel" style="background: #F8FAFC; border-color: var(--panel-border); padding: 12px;">
                <div class="med-label">Agent Alerte</div>
                <div id="agent-alerte-txt" class="med-value" style="font-size:0.85rem; font-weight:normal;">â€”</div>
            </div>
        </div>

        <div id="micro-consensus" class="med-panel"
            style="background: rgba(79, 140, 255, 0.1); border: 1px solid var(--accent-blue); align-items: center; text-align: center;">
            <div class="med-label">SynthÃ¨se Multi-Agent</div>
            <div id="micro-state" class="med-value" style="font-size: 1.1rem; color: var(--text-main);">â€”</div>
            <div id="micro-prob" class="med-value status-critical">â€”</div>
        </div>
    </div> <!-- END drawer-agents -->

    <!-- Drawer JS Logic -->
    
        function openDrawer(drawerId) {
            document.getElementById('main-drawer-overlay').classList.add('open');
            document.getElementById(drawerId).classList.add('open');
        }
        function closeAllDrawers() {
            document.getElementById('main-drawer-overlay').classList.remove('open');
            document.querySelectorAll('.drawer').forEach(d => d.classList.remove('open'));
        }
        function zoomCamera() {
            if (camera.position.z > 1.5) camera.position.z -= 0.5;
            else camera.position.z += 1.5;
        }
        function triggerEmergency() { alert("ðŸš¨ APPEL D'URGENCE LANCIÃ‰"); }
        function openChat() { alert("ðŸ’¬ Ouverture du chat avec l'Ã©quipe mÃ©dicale..."); }
    

