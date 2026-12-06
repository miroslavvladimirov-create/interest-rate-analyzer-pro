document.addEventListener('DOMContentLoaded', () => {
    // -------------------------------------------------------------
    // 1. SUBTLE LIGHT BACKGROUND LABELS (No numbers, no particles)
    // -------------------------------------------------------------
    const canvas = document.getElementById('bg-canvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let width = canvas.width = window.innerWidth;
        let height = canvas.height = window.innerHeight;

        window.addEventListener('resize', () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        });

        const itemsList = [
            'EURIBOR 6M', 'DFR', 'MRO', 'MLF', '€STR',
            'ГПР', '25 г.', '30 г.', '15 г.', 'ЛИХВА',
            'EURIBOR 1M', 'EURIBOR 3M', 'EURIBOR 12M', 'ЕЦБ', 'БНБ'
        ];

        const labels = [];
        const labelCount = Math.min(18, Math.max(10, Math.floor((width * height) / 85000)));

        class FloatingLabel {
            constructor(index) {
                this.x = Math.random() * width;
                this.y = 64 + Math.random() * Math.max(200, height - 80);
                this.vx = (Math.random() - 0.5) * 0.16;
                this.vy = (Math.random() - 0.5) * 0.12;
                this.size = 12 + Math.random() * 8;
                this.text = itemsList[index % itemsList.length];
                this.opacity = 0.45 + Math.random() * 0.35;
            }

            update() {
                this.x += this.vx;
                this.y += this.vy;

                if (this.x < -80) this.x = width + 80;
                if (this.x > width + 80) this.x = -80;
                if (this.y < 56) this.y = height + 40;
                if (this.y > height + 40) this.y = 56;
            }

            draw() {
                ctx.save();
                ctx.globalAlpha = this.opacity;
                ctx.fillStyle = '#DCDAD1';
                ctx.font = `500 ${this.size.toFixed(0)}px 'IBM Plex Mono', monospace`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(this.text, this.x, this.y);
                ctx.restore();
            }
        }

        for (let i = 0; i < labelCount; i++) {
            labels.push(new FloatingLabel(i));
        }

        function animate() {
            ctx.clearRect(0, 0, width, height);
            labels.forEach(item => {
                item.update();
                item.draw();
            });
            requestAnimationFrame(animate);
        }
        animate();
    }


    // -------------------------------------------------------------
    // 3. INTERACTIVE ACCORDION (FAQ Preview)
    // -------------------------------------------------------------
    const accordionHeaders = document.querySelectorAll('.accordion-header');
    accordionHeaders.forEach(header => {
        header.addEventListener('click', () => {
            const item = header.parentElement;
            const isActive = item.classList.contains('active');

            // Collapse all items
            document.querySelectorAll('.accordion-item').forEach(i => i.classList.remove('active'));

            // If it wasn't active, open it
            if (!isActive) {
                item.classList.add('active');
            }
        });
    });

    // -------------------------------------------------------------
    // 4. AUTH MODAL MANAGEMENT
    // -------------------------------------------------------------
    const modal = document.getElementById('auth-modal');
    const btnOpenLogin = document.getElementById('btn-open-login');
    const btnOpenHero = document.getElementById('btn-open-hero');
    const btnCloseModal = document.getElementById('btn-close-modal');
    
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const authErrorMsg = document.getElementById('auth-error-msg');
    
    const showRegisterLink = document.getElementById('show-register-link');
    const showLoginLink = document.getElementById('show-login-link');

    function openModal(mode = 'login') {
        if (!modal) return;
        modal.classList.add('active');
        authErrorMsg.style.display = 'none';
        
        const modalTitle = document.getElementById('modal-title-text');
        if (mode === 'login') {
            loginForm.style.display = 'block';
            registerForm.style.display = 'none';
            if (showRegisterLink) showRegisterLink.style.display = 'block';
            if (showLoginLink) showLoginLink.style.display = 'none';
            if (modalTitle) modalTitle.textContent = 'Вход';
        } else {
            loginForm.style.display = 'none';
            registerForm.style.display = 'block';
            if (showRegisterLink) showRegisterLink.style.display = 'none';
            if (showLoginLink) showLoginLink.style.display = 'block';
            if (modalTitle) modalTitle.textContent = 'Регистрация';
        }
    }

    function closeModal() {
        if (!modal) return;
        modal.classList.remove('active');
    }

    if (btnOpenLogin) btnOpenLogin.addEventListener('click', () => openModal('login'));
    if (btnOpenHero) btnOpenHero.addEventListener('click', () => openModal('register'));
    if (btnCloseModal) btnCloseModal.addEventListener('click', closeModal);

    // Close on overlay click
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
    }

    // Auto-open modal if hash is #login or #register
    if (window.location.hash === '#login') {
        openModal('login');
    } else if (window.location.hash === '#register') {
        openModal('register');
    }

    // Toggle links
    if (showRegisterLink) {
        showRegisterLink.addEventListener('click', () => {
            loginForm.style.display = 'none';
            registerForm.style.display = 'block';
            authErrorMsg.style.display = 'none';
            showRegisterLink.style.display = 'none';
            if (showLoginLink) showLoginLink.style.display = 'block';
            const modalTitle = document.getElementById('modal-title-text');
            if (modalTitle) modalTitle.textContent = 'Регистрация';
        });
    }

    if (showLoginLink) {
        showLoginLink.addEventListener('click', () => {
            loginForm.style.display = 'block';
            registerForm.style.display = 'none';
            authErrorMsg.style.display = 'none';
            showLoginLink.style.display = 'none';
            if (showRegisterLink) showRegisterLink.style.display = 'block';
            const modalTitle = document.getElementById('modal-title-text');
            if (modalTitle) modalTitle.textContent = 'Вход';
        });
    }

    // -------------------------------------------------------------
    // 5. FIREBASE AUTH INTEGRATION & REDIRECTS
    // -------------------------------------------------------------
    firebase.auth().onAuthStateChanged((user) => {
        if (user) {
            window.location.href = "/app/";
        }
    });



    // Handle Login Submit
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value.trim();
            const pass = document.getElementById('login-pass').value;
            const submitBtn = loginForm.querySelector('button[type="submit"]');
            
            submitBtn.disabled = true;
            submitBtn.textContent = 'Влизане...';
            authErrorMsg.style.display = 'none';

            firebase.auth().signInWithEmailAndPassword(email, pass)
                .then(() => {
                    window.location.href = "/app/";
                })
                .catch((error) => {
                    authErrorMsg.textContent = `${AuthService.getBulgarianError(error.code)} (${error.code})`;
                    authErrorMsg.style.display = 'block';
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Вход';
                });
        });
    }

    // Handle Register Submit
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('register-email').value.trim();
            const pass = document.getElementById('register-pass').value;
            const passConfirm = document.getElementById('register-pass-confirm').value;
            const submitBtn = registerForm.querySelector('button[type="submit"]');

            if (pass !== passConfirm) {
                authErrorMsg.textContent = 'Паролите не съвпадат!';
                authErrorMsg.style.display = 'block';
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = 'Регистриране...';
            authErrorMsg.style.display = 'none';

            firebase.auth().createUserWithEmailAndPassword(email, pass)
                .then((userCredential) => {
                    const user = userCredential.user;
                    db.collection('users').doc(user.uid).set({
                        email: email,
                        displayName: null,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                        plan: "free"
                    }).then(() => {
                        window.location.href = "/app/";
                    }).catch(() => {
                        window.location.href = "/app/";
                    });
                })
                .catch((error) => {
                    authErrorMsg.textContent = `${AuthService.getBulgarianError(error.code)} (${error.code})`;
                    authErrorMsg.style.display = 'block';
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Регистрация';
                });
        });
    }

    // Handle Google Login
    const btnGoogleLogin = document.getElementById('btn-google-login');
    if (btnGoogleLogin) {
        btnGoogleLogin.addEventListener('click', () => {
            const provider = new firebase.auth.GoogleAuthProvider();
            btnGoogleLogin.disabled = true;
            btnGoogleLogin.innerHTML = 'Зареждане...';
            authErrorMsg.style.display = 'none';

            firebase.auth().signInWithPopup(provider)
                .then((result) => {
                    const user = result.user;
                    const userRef = db.collection('users').doc(user.uid);
                    userRef.get().then((docSnapshot) => {
                        if (!docSnapshot.exists) {
                            userRef.set({
                                email: user.email,
                                displayName: user.displayName || null,
                                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                                plan: "free"
                            }).then(() => {
                                window.location.href = "/app/";
                            }).catch(() => {
                                window.location.href = "/app/";
                            });
                        } else {
                            window.location.href = "/app/";
                        }
                    }).catch((err) => {
                        console.error("Error checking user in Firestore:", err);
                        window.location.href = "/app/";
                    });
                })
                .catch((error) => {
                    if (error.code !== 'auth/popup-closed-by-user') {
                        authErrorMsg.textContent = `${AuthService.getBulgarianError(error.code)} (${error.code})`;
                        authErrorMsg.style.display = 'block';
                    }
                    btnGoogleLogin.disabled = false;
                    btnGoogleLogin.innerHTML = `
                        <svg style="width: 18px; height: 18px;" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                        </svg>
                        Влез с Google
                    `;
                });
        });
    }

    // -------------------------------------------------------------
    // 5. LIVE FIRESTORE DATA FOR TICKER & "MY ANALYZER" CARD
    // -------------------------------------------------------------
    function formatBgDecimal(val) {
        const num = Number(val);
        if (!Number.isFinite(num)) return '—';
        return num.toFixed(2).replace('.', ',');
    }

    function formatBgRate(val) {
        const num = Number(val);
        if (!Number.isFinite(num)) return '—';
        return `${num.toFixed(2).replace('.', ',')}%`;
    }

    function formatDateDdMmYyyy(isoStr) {
        if (!isoStr || typeof isoStr !== 'string') return '';
        const parts = isoStr.slice(0, 10).split('-');
        if (parts.length !== 3) return isoStr;
        return `${parts[2]}.${parts[1]}.${parts[0]}`;
    }

    function getDocRows(docSnap) {
        if (!docSnap || !docSnap.exists) return [];
        const data = docSnap.data();
        if (!data) return [];
        return Array.isArray(data.rows) ? data.rows : (Array.isArray(data.data) ? data.data : []);
    }

    function extractLatestU2(docSnap) {
        const rows = getDocRows(docSnap);
        for (let i = rows.length - 1; i >= 0; i--) {
            const r = rows[i];
            if (r && r.U2 !== null && r.U2 !== undefined && Number.isFinite(Number(r.U2))) {
                return { date: r.date || null, value: Number(r.U2) };
            }
        }
        return null;
    }

    function extractLatestMortgageSnapshot(docSnap) {
        const rows = getDocRows(docSnap);
        const codes = ['BG', 'U2', 'DE', 'FR', 'IT'];
        for (let i = rows.length - 1; i >= 0; i--) {
            const r = rows[i];
            if (!r || !r.date) continue;
            const hasAny = codes.some(c => r[c] !== null && r[c] !== undefined && Number.isFinite(Number(r[c])));
            if (hasAny) {
                const values = {};
                codes.forEach(c => {
                    const v = r[c];
                    values[c] = (v !== null && v !== undefined && Number.isFinite(Number(v))) ? Number(v) : null;
                });
                return { date: r.date, values };
            }
        }
        return null;
    }

    function parseTickerMeta(item) {
        if (item.tag && item.shortLabel) {
            return { tag: item.tag, tagClass: item.tagClass || 'ticker-tag--ecb', label: item.shortLabel };
        }
        const raw = String(item.label || '')
            .replace(/^[\u{1F300}-\u{1FAFF}\u26A1🏛️📈⚡\s]+/u, '')
            .replace(/\s*\(\d{1,2}[./]\d{1,2}(?:[./]\d{2,4})?\)\s*$/, '')
            .trim();
        const lower = raw.toLowerCase();
        if (lower.includes('euribor')) {
            return {
                tag: 'EURIBOR',
                tagClass: 'ticker-tag--euribor',
                label: raw.replace(/euribor/i, '').trim() || raw
            };
        }
        if (lower.includes('€str') || lower.includes('estr')) {
            return { tag: 'ПАЗАР', tagClass: 'ticker-tag--market', label: '€STR' };
        }
        const cleanedEcb = raw
            .replace(/^ЕЦБ\s+/i, '')
            .replace('Основни операции по рефинансиране (MRO)', 'Основни операции (MRO)')
            .replace('Пределно кредитно улеснение (MLF)', 'Пределно улеснение (MLF)');
        return { tag: 'ЕЦБ', tagClass: 'ticker-tag--ecb', label: cleanedEcb || raw };
    }

    function updateLandingRatesTicker(rates) {
        const ticker = document.getElementById('rates-ticker');
        if (!ticker || !Array.isArray(rates) || rates.length === 0) return;

        ticker.innerHTML = '';

        const appendItems = () => {
            rates.forEach(item => {
                const meta = parseTickerMeta(item);
                const itemDiv = document.createElement('div');
                itemDiv.className = 'ticker-item';

                const tagSpan = document.createElement('span');
                tagSpan.className = `ticker-tag ${meta.tagClass}`;
                tagSpan.textContent = meta.tag;

                const labelSpan = document.createElement('span');
                labelSpan.className = 'ticker-label';
                labelSpan.textContent = meta.label;

                const valSpan = document.createElement('span');
                valSpan.className = 'ticker-val';
                valSpan.textContent = formatBgRate(item.rate);

                itemDiv.appendChild(tagSpan);
                itemDiv.appendChild(labelSpan);
                itemDiv.appendChild(valSpan);
                ticker.appendChild(itemDiv);
            });
        };

        // Append twice for infinite smooth scrolling
        appendItems();
        appendItems();
    }

    function updateMockupCardData(kpis, mortgageSnap, latestIsoDate) {
        const euriborEl = document.getElementById('mockup-euribor6m');
        const mroEl = document.getElementById('mockup-mro');
        const dfrEl = document.getElementById('mockup-dfr');
        const dateEl = document.getElementById('mockup-date-label');

        if (euriborEl) euriborEl.textContent = kpis.euribor6m !== null ? formatBgDecimal(kpis.euribor6m) : '—';
        if (mroEl) mroEl.textContent = kpis.mro !== null ? formatBgDecimal(kpis.mro) : '—';
        if (dfrEl) dfrEl.textContent = kpis.dfr !== null ? formatBgDecimal(kpis.dfr) : '—';
        if (dateEl) {
            const formattedDate = formatDateDdMmYyyy(latestIsoDate);
            dateEl.textContent = formattedDate ? `Данни към ${formattedDate}` : 'Актуални данни';
        }

        const mapping = [
            { code: 'BG', valId: 'val-bg', barId: 'bar-bg' },
            { code: 'U2', valId: 'val-ez', barId: 'bar-ez' },
            { code: 'DE', valId: 'val-de', barId: 'bar-de' },
            { code: 'FR', valId: 'val-fr', barId: 'bar-fr' },
            { code: 'IT', valId: 'val-it', barId: 'bar-it' }
        ];

        const vals = mortgageSnap ? mortgageSnap.values : {};
        const numericVals = mapping
            .map(m => vals[m.code])
            .filter(v => typeof v === 'number' && Number.isFinite(v) && v > 0);
        const maxScale = numericVals.length > 0 ? Math.max(5, Math.ceil(Math.max(...numericVals) * 1.12)) : 5;

        mapping.forEach(m => {
            const valEl = document.getElementById(m.valId);
            const barEl = document.getElementById(m.barId);
            const v = vals[m.code];
            if (typeof v === 'number' && Number.isFinite(v)) {
                if (valEl) valEl.textContent = formatBgRate(v);
                if (barEl) {
                    const pct = Math.min(100, Math.max(6, (v / maxScale) * 100));
                    barEl.style.height = `${pct.toFixed(1)}%`;
                }
            } else {
                if (valEl) valEl.textContent = '—';
                if (barEl) barEl.style.height = '0%';
            }
        });
    }

    async function loadLandingLiveData() {
        let tickerPopulated = false;

        if (typeof ecbDb !== 'undefined') {
            try {
                const [
                    dfrSnap,
                    mroSnap,
                    mlfSnap,
                    estrSnap,
                    e1mSnap,
                    e3mSnap,
                    e6mSnap,
                    e1ySnap,
                    hpNewBusSnap
                ] = await Promise.all([
                    ecbDb.collection('ecb_indicators').doc('ECB Policy DFR').get(),
                    ecbDb.collection('ecb_indicators').doc('ECB Policy MRO').get(),
                    ecbDb.collection('ecb_indicators').doc('ECB Policy MLF').get(),
                    ecbDb.collection('ecb_indicators').doc('ESTR Daily').get(),
                    ecbDb.collection('ecb_indicators').doc('EURIBOR 1M').get(),
                    ecbDb.collection('ecb_indicators').doc('EURIBOR 3M').get(),
                    ecbDb.collection('ecb_indicators').doc('EURIBOR 6M').get(),
                    ecbDb.collection('ecb_indicators').doc('EURIBOR 1Y').get(),
                    ecbDb.collection('ecb_indicators').doc('HP New Business').get()
                ]);

                const dfr = extractLatestU2(dfrSnap);
                const mro = extractLatestU2(mroSnap);
                const mlf = extractLatestU2(mlfSnap);
                const estr = extractLatestU2(estrSnap);
                const e1m = extractLatestU2(e1mSnap);
                const e3m = extractLatestU2(e3mSnap);
                const e6m = extractLatestU2(e6mSnap);
                const e1y = extractLatestU2(e1ySnap);
                const hpSnap = extractLatestMortgageSnapshot(hpNewBusSnap);

                const tickerItems = [
                    { tag: 'ЕЦБ', tagClass: 'ticker-tag--ecb', shortLabel: 'Депозитно улеснение (DFR)', rate: dfr?.value ?? null },
                    { tag: 'ЕЦБ', tagClass: 'ticker-tag--ecb', shortLabel: 'Основни операции (MRO)', rate: mro?.value ?? null },
                    { tag: 'ЕЦБ', tagClass: 'ticker-tag--ecb', shortLabel: 'Пределно улеснение (MLF)', rate: mlf?.value ?? null },
                    { tag: 'ПАЗАР', tagClass: 'ticker-tag--market', shortLabel: '€STR', rate: estr?.value ?? null },
                    { tag: 'EURIBOR', tagClass: 'ticker-tag--euribor', shortLabel: '1M', rate: e1m?.value ?? null },
                    { tag: 'EURIBOR', tagClass: 'ticker-tag--euribor', shortLabel: '3M', rate: e3m?.value ?? null },
                    { tag: 'EURIBOR', tagClass: 'ticker-tag--euribor', shortLabel: '6M', rate: e6m?.value ?? null },
                    { tag: 'EURIBOR', tagClass: 'ticker-tag--euribor', shortLabel: '12M', rate: e1y?.value ?? null }
                ].filter(item => item.rate !== null);

                if (tickerItems.length > 0) {
                    updateLandingRatesTicker(tickerItems);
                    tickerPopulated = true;
                }

                const candidateDates = [dfr?.date, mro?.date, e6m?.date, hpSnap?.date].filter(Boolean).sort();
                const latestDate = candidateDates.length > 0 ? candidateDates[candidateDates.length - 1] : '';

                updateMockupCardData(
                    {
                        euribor6m: e6m?.value ?? null,
                        mro: mro?.value ?? null,
                        dfr: dfr?.value ?? null
                    },
                    hpSnap,
                    latestDate
                );
            } catch (err) {
                console.error('Error loading ECB indicators on landing page:', err);
            }
        }

        if (!tickerPopulated && typeof db !== 'undefined') {
            try {
                const querySnapshot = await db.collection('marketRates').orderBy('sortOrder').get();
                const rates = [];
                querySnapshot.forEach(doc => {
                    rates.push({ id: doc.id, ...doc.data() });
                });
                if (rates.length > 0) {
                    updateLandingRatesTicker(rates);
                }
            } catch (error) {
                console.error("Error loading rates from Firestore on landing page:", error);
            }
        }
    }

    loadLandingLiveData();

    // -------------------------------------------------------------
    // 6. MAGNETIC CTA BUTTON EFFECT
    // -------------------------------------------------------------
    const btnHero = document.getElementById('btn-open-hero');
    if (btnHero) {
        document.addEventListener('mousemove', (e) => {
            const rect = btnHero.getBoundingClientRect();
            const btnX = rect.left + rect.width / 2;
            const btnY = rect.top + rect.height / 2;
            const distX = e.clientX - btnX;
            const distY = e.clientY - btnY;
            const distance = Math.sqrt(distX * distX + distY * distY);

            // Proximity threshold of 80px
            if (distance < 80) {
                // Gentle magnetic pull (scale up slightly, translate towards cursor)
                const pullX = distX * 0.22;
                const pullY = distY * 0.22;
                btnHero.style.transform = `translate(${pullX}px, ${pullY}px) scale(1.03)`;
                btnHero.style.boxShadow = '0 8px 24px rgba(11, 110, 79, 0.32)';
                btnHero.style.transition = 'transform 0.08s ease-out, box-shadow 0.2s';
            } else {
                // Reset to default state
                btnHero.style.transform = 'translate(0, 0) scale(1)';
                btnHero.style.boxShadow = '';
                btnHero.style.transition = 'transform 0.3s ease, box-shadow 0.3s';
            }
        });
    }

    // Old 3D parallax and synthetic racing chart removed; real Firestore values load in section 5.
    
    // --- MICRO-ANIMATIONS (FADE-IN ON SCROLL) ---
    const faders = document.querySelectorAll('.story-section, .faq-item, .hero-content, .hero-mockup');
    
    // Add base class for elements that should animate
    faders.forEach(el => {
        el.classList.add('fade-in-section');
    });

    const appearOptions = {
        threshold: 0.15,
        rootMargin: "0px 0px -50px 0px"
    };

    const appearOnScroll = new IntersectionObserver(function(entries, observer) {
        entries.forEach(entry => {
            if (!entry.isIntersecting) {
                return;
            } else {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, appearOptions);

    faders.forEach(fader => {
        appearOnScroll.observe(fader);
    });
});
