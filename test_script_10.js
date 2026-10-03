
    function openChat() {
        const modal = document.getElementById('chat-modal');
        const content = document.getElementById('chat-modal-content');
        modal.classList.remove('hidden');
        modal.classList.add('flex');

        const lang = document.getElementById('parent-lang')?.value;
        const container = document.getElementById('chat-input-container');
        if (container) {
            if (lang === 'ar') {
                container.setAttribute('dir', 'rtl');
                document.getElementById('chat-input').placeholder = "Ø§ÙƒØªØ¨ Ø±Ø³Ø§Ù„ØªÙƒ...";
            } else if (lang === 'en') {
                container.setAttribute('dir', 'ltr');
                document.getElementById('chat-input').placeholder = "Type your message...";
            } else {
                container.setAttribute('dir', 'ltr');
                document.getElementById('chat-input').placeholder = "Ã‰crivez votre message...";
            }
        }

        // ensure text translates dynamically by calling trigger for i18n
        const dummyEvent = new Event('change');
        document.getElementById('parent-lang')?.dispatchEvent(dummyEvent);

        setTimeout(() => {
            content.classList.remove('scale-95', 'opacity-0');
            content.classList.add('scale-100', 'opacity-100');
            document.getElementById('chat-input').focus();
        }, 10);
    }

    function closeChat() {
                const modal = document.getElementById('chat-modal');
                const content = document.getElementById('chat-modal-content');
                content.classList.remove('scale-100', 'opacity-100');
                content.classList.add('scale-95', 'opacity-0');
                setTimeout(() => {
                    modal.classList.add('hidden');
                    modal.classList.remove('flex');
                }, 300);
            }

            function sendChatMessage() {
                const input = document.getElementById('chat-input');
                const msg = input.value.trim();
                if (!msg) return;

                const messages = document.getElementById('chat-messages');

                messages.innerHTML += '<div class="flex items-end justify-end gap-2 mt-2"><div class="bg-indigo-600 p-3 rounded-2xl rounded-br-none shadow-sm text-sm text-white max-w-[80%]">' + msg + '</div></div>';
                input.value = '';
                messages.scrollTop = messages.scrollHeight;

                setTimeout(() => {
                    const id = 'typing-' + Date.now();
                    messages.innerHTML += '<div id="' + id + '" class="flex items-end gap-2 mt-2"><div class="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-sm shrink-0">ðŸ‘©â€âš•ï¸</div><div class="bg-white p-3 rounded-2xl rounded-bl-none shadow-sm border border-slate-100 text-sm text-slate-400 max-w-[80%]">...</div></div>';
                    messages.scrollTop = messages.scrollHeight;

                    setTimeout(() => {
                        const el = document.getElementById(id);
                        if (el) el.remove();

                        let responseTxt = "L'Ã©quipe de garde a bien reÃ§u votre message. Nous venons voir Lucas dans quelques minutes.";
                        const lang = document.getElementById('parent-lang')?.value;
                        if (lang === 'ar') responseTxt = "ØªÙ„Ù‚Ù‰ Ø§Ù„ÙØ±ÙŠÙ‚ Ø§Ù„Ø·Ø¨ÙŠ Ø±Ø³Ø§Ù„ØªÙƒ. Ø³Ù†Ø£ØªÙŠ Ù„Ø±Ø¤ÙŠØ© Ù„ÙˆÙƒØ§Ø³ ÙÙŠ ØºØ¶ÙˆÙ† Ø¯Ù‚Ø§Ø¦Ù‚.";
                        if (lang === 'en') responseTxt = "The medical team has received your message. We will come see Lucas in a few minutes.";

                        messages.innerHTML += '<div class="flex items-end gap-2 mt-2"><div class="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-sm shrink-0">ðŸ‘©â€âš•ï¸</div><div class="bg-white p-3 rounded-2xl rounded-bl-none shadow-sm border border-slate-100 text-sm text-slate-700 max-w-[80%]">' + responseTxt + '</div></div>';
                        messages.scrollTop = messages.scrollHeight;
                    }, 1500);
                }, 500);
            }

            function triggerEmergency() {
                const modal = document.getElementById('emergency-modal');
                const content = document.getElementById('emergency-modal-content');
                modal.classList.remove('hidden');
                modal.classList.add('flex');

                // translate text
                const dummyEvent = new Event('change');
                document.getElementById('parent-lang')?.dispatchEvent(dummyEvent);

                setTimeout(() => {
                    content.classList.remove('scale-95', 'opacity-0');
                    content.classList.add('scale-100', 'opacity-100');
                }, 10);

                const progress = document.getElementById('emergency-progress');
                const spinner = document.getElementById('emergency-spinner');
                const success = document.getElementById('emergency-success');
                const btn = document.getElementById('btn-close-emergency');

                progress.style.width = '0%';
                spinner.classList.remove('hidden');
                success.classList.add('hidden');
                success.classList.remove('flex');
                btn.disabled = true;

                setTimeout(() => {
                    progress.style.width = '100%';
                }, 100);

                setTimeout(() => {
                    spinner.classList.add('hidden');
                    success.classList.remove('hidden');
                    success.classList.add('flex');
                    btn.disabled = false;

                    try {
                        const ctx = new (window.AudioContext || window.webkitAudioContext)();
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.type = 'square';
                        osc.frequency.setValueAtTime(880, ctx.currentTime);
                        osc.frequency.setValueAtTime(1100, ctx.currentTime + 0.2);
                        gain.gain.setValueAtTime(0.05, ctx.currentTime);
                        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
                        osc.start();
                        osc.stop(ctx.currentTime + 0.5);
                    } catch (e) { }
                }, 3100);
            }

            function closeEmergency() {
                const modal = document.getElementById('emergency-modal');
                const content = document.getElementById('emergency-modal-content');
                content.classList.remove('scale-100', 'opacity-100');
                content.classList.add('scale-95', 'opacity-0');
                setTimeout(() => {
                    modal.classList.add('hidden');
                    modal.classList.remove('flex');
                }, 300);
            }
        
