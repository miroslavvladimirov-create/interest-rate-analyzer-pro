document.addEventListener('DOMContentLoaded', () => {
    // -------------------------------------------------------------
    // 1. DYNAMIC CANVAS BACKGROUND (Highly Readable Clean Rates Dark Cosmos)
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

        // Floating Rates/Percentages (Clean indices only - no bank names or names)
        const itemsList = [
            '%', '€', '30г', '25г', '15г', 
            'EURIBOR 1M', 'EURIBOR 3M', 'EURIBOR 6M', 'EURIBOR 9M', 'EURIBOR 12M',
            'DFR: 3.25%', 'MLF: 3.75%', 'ЛИХВА', 'АНАЛИЗ', 'ПОРТФЕЙЛ'
        ];

        const particles = [];
        const particleCount = Math.min(100, Math.floor((width * height) / 12000));

        class Particle {
            constructor(isDot = false) {
                this.x = Math.random() * width;
                this.y = Math.random() * height;
                
                // Depth (Z-axis simulation)
                this.z = Math.random() * 0.8 + 0.2; // 0.2 (background) to 1.0 (foreground)
                
                this.vx = (Math.random() - 0.5) * 0.4 * this.z;
                this.vy = (Math.random() - 0.5) * 0.4 * this.z;
                
                this.isDot = isDot;
                if (this.isDot) {
                    this.size = Math.random() * 2.5 + 0.5; // Small dots
                    this.text = '';
                    this.opacity = Math.random() * 0.4 + 0.1;
                } else {
                    this.size = (Math.random() * 10 + 14) * this.z; // Text particles
                    this.text = itemsList[Math.floor(Math.random() * itemsList.length)];
                    this.opacity = (Math.random() * 0.25 + 0.22) * this.z;
                }
                
                // Colors: Dots are mostly green, text is mixed
                if (this.isDot) {
                    this.color = Math.random() > 0.3 ? '#13b15b' : '#ffffff';
                } else {
                    this.color = Math.random() > 0.6 ? '#13b15b' : '#ffffff';
                }
            }

            update(mouseX, mouseY) {
                this.x += this.vx;
                this.y += this.vy;

                // Screen wrap instead of hard bounce for smoother constellation flow
                if (this.x < -50) this.x = width + 50;
                if (this.x > width + 50) this.x = -50;
                if (this.y < -50) this.y = height + 50;
                if (this.y > height + 50) this.y = -50;

                // Mouse interaction with easing (organic repulsion)
                const dx = mouseX - this.x;
                const dy = mouseY - this.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > 0.001 && dist < 150) {
                    const force = (150 - dist) / 150;
                    this.vx -= (dx / dist) * force * 0.02;
                    this.vy -= (dy / dist) * force * 0.02;
                }
                
                // Friction / Return to base speed
                const baseSpeed = 0.4 * this.z;
                const currentSpeed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
                if (currentSpeed > baseSpeed) {
                    this.vx *= 0.98;
                    this.vy *= 0.98;
                }
            }

            draw() {
                ctx.save();
                ctx.globalAlpha = this.opacity;
                ctx.fillStyle = this.color;
                ctx.shadowColor = this.color === '#13b15b' ? 'rgba(19, 177, 91, 0.5)' : 'rgba(255, 255, 255, 0.3)';
                ctx.shadowBlur = this.isDot ? 4 : 8;
                
                if (this.isDot) {
                    ctx.beginPath();
                    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.font = `800 ${this.size}px 'Inter', sans-serif`;
                    // Adjust drawing anchor to center for better lines
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.fillText(this.text, this.x, this.y);
                }
                ctx.restore();
            }
        }

        // Initialize particles (70% dots, 30% text)
        for (let i = 0; i < particleCount; i++) {
            particles.push(new Particle(Math.random() < 0.7));
        }

        let mouseX = -1000;
        let mouseY = -1000;
        window.addEventListener('mousemove', (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
        });
        
        // Scatter effect on click
        window.addEventListener('click', (e) => {
            particles.forEach(p => {
                const dx = p.x - e.clientX;
                const dy = p.y - e.clientY;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > 0.001 && dist < 300) {
                    const force = (300 - dist) / 300;
                    p.vx += (dx / dist) * force * 4;
                    p.vy += (dy / dist) * force * 4;
                }
            });
        });

        // Animation Loop
        function animate() {
            ctx.fillStyle = '#07080a';
            ctx.fillRect(0, 0, width, height);

            // Subtle dark green grid
            ctx.strokeStyle = 'rgba(19, 177, 91, 0.012)';
            ctx.lineWidth = 1;
            const gridSize = 100;
            for (let x = 0; x < width; x += gridSize) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, height);
                ctx.stroke();
            }
            for (let y = 0; y < height; y += gridSize) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(width, y);
                ctx.stroke();
            }

            // Draw connections
            ctx.lineWidth = 0.5;
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const p1 = particles[i];
                    const p2 = particles[j];
                    const dx = p1.x - p2.x;
                    const dy = p1.y - p2.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist < 180) {
                        // Softer premium lines
                        const alpha = Math.pow(Math.max(0, (180 - dist) / 180), 1.5) * 0.15;
                        // Determine line color based on depth
                        const avgZ = (p1.z + p2.z) / 2;
                        ctx.strokeStyle = `rgba(19, 177, 91, ${alpha * avgZ})`;
                        ctx.beginPath();
                        ctx.moveTo(p1.x, p1.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.stroke();
                    }
                }
            }

            // Update & draw particles
            particles.forEach(p => {
                p.update(mouseX, mouseY);
                p.draw();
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
    // 5. DYNAMIC FIRESTORE MARKET RATES TICKER
    // -------------------------------------------------------------
    if (typeof db !== 'undefined') {
        db.collection('marketRates').orderBy('sortOrder').get()
            .then(querySnapshot => {
                const rates = [];
                querySnapshot.forEach(doc => {
                    rates.push({ id: doc.id, ...doc.data() });
                });
                if (rates.length > 0) {
                    updateLandingRatesTicker(rates);
                }
            })
            .catch(error => {
                console.error("Error loading rates from Firestore on landing page:", error);
            });
    }

    function formatBgRate(val) {
        const num = Number(val);
        if (!Number.isFinite(num)) return '—';
        return `${num.toFixed(2).replace('.', ',')}%`;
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
                btnHero.style.transform = `translate(${pullX}px, ${pullY}px) scale(1.04)`;
                btnHero.style.boxShadow = '0 0 20px rgba(0, 177, 64, 0.4)';
                btnHero.style.transition = 'transform 0.08s ease-out, box-shadow 0.2s';
            } else {
                // Reset to default state
                btnHero.style.transform = 'translate(0, 0) scale(1)';
                btnHero.style.boxShadow = '';
                btnHero.style.transition = 'transform 0.3s ease, box-shadow 0.3s';
            }
        });
    }

    // -------------------------------------------------------------
    // 7. 3D PARALLAX EFFECT FOR MOCKUP CARD
    // -------------------------------------------------------------
    const mockupCard = document.getElementById('mockup-card');
    if (mockupCard) {
        document.addEventListener('mousemove', (e) => {
            // Only perform calculation if width is larger than mobile (600px)
            if (window.innerWidth > 600) {
                const rect = mockupCard.getBoundingClientRect();
                const cardX = rect.left + rect.width / 2;
                const cardY = rect.top + rect.height / 2;
                const distX = e.clientX - cardX;
                const distY = e.clientY - cardY;

                // Max angle rotation limits (approx +/- 15 degrees)
                const maxRotationX = 14;
                const maxRotationY = 14;

                // Calculate tilt based on mouse position relative to card center
                const tiltX = (distY / (window.innerHeight / 2)) * -maxRotationX;
                const tiltY = (distX / (window.innerWidth / 2)) * maxRotationY;

                // Combine with a base static angle for premium default display
                const finalTiltX = tiltX + 10; // offset X angle
                const finalTiltY = tiltY - 8;  // offset Y angle

                mockupCard.style.transform = `rotateX(${finalTiltX}deg) rotateY(${finalTiltY}deg) rotateZ(3deg)`;
            }
        });

        // Reset to default on mouseleave of the container
        const container = document.querySelector('.hero-mockup-container');
        if (container) {
            container.addEventListener('mouseleave', () => {
                mockupCard.style.transform = 'rotateX(12deg) rotateY(-10deg) rotateZ(3deg)';
                mockupCard.style.transition = 'transform 0.5s ease-out';
            });
            container.addEventListener('mouseenter', () => {
                mockupCard.style.transition = 'none'; // snappy response on enter
            });
        }
    }

    // -------------------------------------------------------------
    // 8. DYNAMIC MOCKUP CHART & METRICS ANIMATION
    // -------------------------------------------------------------
    const mockupBarsGroup = document.getElementById('mockup-bars-group');
    
    if (mockupBarsGroup) {
        // Base values and IDs for the bar chart
        const bars = [
            { id: 'bg', baseVal: 2.40 },
            { id: 'ez', baseVal: 3.40 },
            { id: 'de', baseVal: 3.60 },
            { id: 'fr', baseVal: 3.50 },
            { id: 'it', baseVal: 3.50 }
        ];

        // Retrieve DOM elements
        bars.forEach(bar => {
            bar.rectEl = document.getElementById(`bar-${bar.id}`);
            bar.textEl = document.getElementById(`val-${bar.id}`);
            // Random parameters for "racing" erratic movement
            bar.noisePhase1 = Math.random() * Math.PI * 2;
            bar.noisePhase2 = Math.random() * Math.PI * 2;
            bar.noiseSpeed1 = 0.5 + Math.random() * 1.5;
            bar.noiseSpeed2 = 1.5 + Math.random() * 2.0;
        });
        
        let animTime = 0;
        
        function animateMockupChart() {
            animTime += 0.016; // Time increment for ~60fps
            
            // Global trend swings slowly from 0.0 to 1.6 (so Eurozone hits ~5.0%)
            const globalTrend = 0.8 + Math.sin(animTime * 0.3) * 0.8;
            
            bars.forEach(bar => {
                if (!bar.rectEl || !bar.textEl) return;
                
                // Calculate proportional increase based on Eurozone (base 3.40)
                const proportionalTrend = globalTrend * (bar.baseVal / 3.40);
                
                // Random walk / racing noise to make them fight each other
                const noise = Math.sin(animTime * bar.noiseSpeed1 + bar.noisePhase1) * 0.25 +
                              Math.sin(animTime * bar.noiseSpeed2 + bar.noisePhase2) * 0.15;
                
                // Prevent negative drops below base minus some buffer
                let currentVal = bar.baseVal + proportionalTrend + noise;
                if (currentVal < bar.baseVal - 0.5) currentVal = bar.baseVal - 0.5;
                
                // Scale value to pixel height (approx 15px per 1.0%)
                const currentHeight = currentVal * 15;
                const currentY = 110 - currentHeight; // Bottom is at y=110
                
                // Update rect
                bar.rectEl.setAttribute('height', currentHeight.toFixed(1));
                bar.rectEl.setAttribute('y', currentY.toFixed(1));
                
                // Update text position and value (6px above bar)
                bar.textEl.setAttribute('y', (currentY - 6).toFixed(1));
                bar.textEl.textContent = currentVal.toFixed(2) + '%';
            });
            
            requestAnimationFrame(animateMockupChart);
        }
        
        // Start animation
        if (bars[0].rectEl) {
            animateMockupChart();
        }
    }
    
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
