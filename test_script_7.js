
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
    
