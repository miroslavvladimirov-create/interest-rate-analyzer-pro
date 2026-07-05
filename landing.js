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
            'EURIBOR 1M', 'EURIBOR 3M', 'EURIBOR 6M', 'EURIBOR 12M',
            'DFR: 3.25%', 'MLF: 3.75%', 'ОПТИМИЗАЦИЯ', 'ЛИХВА', 'АНАЛИЗ', 'ПОРТФЕЙЛ'
        ];

        const particles = [];
        const particleCount = Math.min(50, Math.floor((width * height) / 25000));

        class Particle {
            constructor() {
                this.x = Math.random() * width;
                this.y = Math.random() * height;
                this.vx = (Math.random() - 0.5) * 0.28; // Slower, more stable drift
                this.vy = (Math.random() - 0.5) * 0.28;
                this.size = Math.random() * 12 + 16; // 16px to 28px
                this.text = itemsList[Math.floor(Math.random() * itemsList.length)];
                // Highly readable opacity
                this.opacity = Math.random() * 0.25 + 0.22; // 0.22 to 0.47
                // Bright green or white
                this.color = Math.random() > 0.5 ? '#00b140' : '#ffffff';
            }

            update(mouseX, mouseY) {
                this.x += this.vx;
                this.y += this.vy;

                // Bounce off boundaries
                if (this.x < 15 || this.x > width - 15) this.vx *= -1;
                if (this.y < 15 || this.y > height - 15) this.vy *= -1;

                // Mouse interaction
                const dx = mouseX - this.x;
                const dy = mouseY - this.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 180) {
                    const force = (180 - dist) / 180;
                    this.x -= (dx / dist) * force * 1.8;
                    this.y -= (dy / dist) * force * 1.8;
                }
            }

            draw() {
                ctx.save();
                ctx.globalAlpha = this.opacity;
                ctx.fillStyle = this.color;
                ctx.shadowColor = this.color === '#00b140' ? 'rgba(0, 177, 64, 0.4)' : 'rgba(255, 255, 255, 0.2)';
                ctx.shadowBlur = 8;
                ctx.font = `800 ${this.size}px 'Inter', sans-serif`;
                ctx.fillText(this.text, this.x, this.y);
                ctx.restore();
            }
        }

        // Initialize particles
        for (let i = 0; i < particleCount; i++) {
            particles.push(new Particle());
        }

        let mouseX = -1000;
        let mouseY = -1000;
        window.addEventListener('mousemove', (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
        });

        // Animation Loop
        function animate() {
            ctx.fillStyle = '#07080a';
            ctx.fillRect(0, 0, width, height);

            // Subtle dark green grid
            ctx.strokeStyle = 'rgba(0, 177, 64, 0.012)';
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

                    if (dist < 200) {
                        const alpha = (200 - dist) / 200 * 0.04;
                        ctx.strokeStyle = `rgba(0, 177, 64, ${alpha})`;
                        ctx.beginPath();
                        ctx.moveTo(p1.x, p1.y - p1.size / 3);
                        ctx.lineTo(p2.x, p2.y - p2.size / 3);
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
        
        if (mode === 'login') {
            loginForm.style.display = 'block';
            registerForm.style.display = 'none';
        } else {
            loginForm.style.display = 'none';
            registerForm.style.display = 'block';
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
        });
    }

    if (showLoginLink) {
        showLoginLink.addEventListener('click', () => {
            loginForm.style.display = 'block';
            registerForm.style.display = 'none';
            authErrorMsg.style.display = 'none';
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

    function updateLandingRatesTicker(rates) {
        const ticker = document.getElementById('rates-ticker');
        if (!ticker) return;
        
        ticker.innerHTML = '';
        
        const appendItems = () => {
            rates.forEach(item => {
                const itemDiv = document.createElement('div');
                itemDiv.className = 'ticker-item';
                const cleanLabel = item.label.replace(/\s*\(\d{1,2}[./]\d{1,2}(?:[./]\d{2,4})?\)\s*$/, '');
                itemDiv.innerHTML = `${cleanLabel}: <strong>${parseFloat(item.rate).toFixed(2)}%</strong> <span class="trend-dot">${item.trend || '🔵'}</span>`;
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
    // 8. DYNAMIC MOCKUP CHART & METRICS ANIMATION (ECB & EURIBOR)
    // -------------------------------------------------------------
    const ecbPath = document.getElementById('mockup-path-ecb');
    const euriborPath = document.getElementById('mockup-path-euribor');
    const euriborFill = document.getElementById('mockup-path-euribor-fill');
    const startCircle = document.getElementById('mockup-start-circle');
    const endCircle = document.getElementById('mockup-end-circle');
    const rateValEl = document.getElementById('mockup-rate');
    const paymentValEl = document.getElementById('mockup-payment');
    const dueValEl = document.getElementById('mockup-due');
    
    // Year label elements for the scrolling timeline
    const year0 = document.getElementById('mockup-year-0');
    const year1 = document.getElementById('mockup-year-1');
    const year2 = document.getElementById('mockup-year-2');
    const year3 = document.getElementById('mockup-year-3');

    if (euriborPath && euriborFill) {
        let animTime = 0;
        
        // Helper to get ECB stepped rate Y coordinate (based on absolute timeline u = x + scrollOffset)
        function getEcbY(x, scrollOffset) {
            const u = x + scrollOffset;
            const stepIndex = Math.floor(u / 100);
            
            let baseECBY = 65; // final step (3.25%)
            if (stepIndex % 3 === 0) {
                baseECBY = 95; // first step (2.42%)
            } else if (stepIndex % 3 === 1) {
                baseECBY = 75; // second step (2.97%)
            }
            return baseECBY;
        }

        // Helper to get EURIBOR rate Y coordinate (tracks above ECB with jagged daily noise)
        function getEuriborY(x, scrollOffset) {
            const ecbY = getEcbY(x, scrollOffset);
            const baseEuriborY = ecbY - 9; // Align exactly 9px above ECB
            
            const u = x + scrollOffset;
            // High-frequency components create a sharp, jagged visual profile rather than a smooth snake
            const jaggedRipple = -25 * (
                0.6 * Math.sin(u * 0.015) + 
                0.3 * Math.sin(u * 0.08) + 
                0.1 * Math.sin(u * 0.2)
            );
            return baseEuriborY + jaggedRipple;
        }
        
        function animateMockupChart() {
            animTime += 0.012; // Slow, smooth time increment
            const scrollOffset = animTime * 15.0; // Scrolling speed (pixels per second)
            
            // 1. Draw ECB Stepped Line dynamically (scrolling left with step boundaries)
            if (ecbPath) {
                const boundaries = [];
                const minK = Math.ceil((10 + scrollOffset) / 100);
                const maxK = Math.floor((230 + scrollOffset) / 100);
                for (let k = minK; k <= maxK; k++) {
                    boundaries.push(k * 100 - scrollOffset);
                }
                
                let ecbD = `M 10 ${getEcbY(10, scrollOffset)}`;
                for (const bx of boundaries) {
                    ecbD += ` L ${bx} ${getEcbY(bx - 0.1, scrollOffset)}`;
                    ecbD += ` L ${bx} ${getEcbY(bx + 0.1, scrollOffset)}`;
                }
                ecbD += ` L 230 ${getEcbY(230, scrollOffset)}`;
                ecbPath.setAttribute('d', ecbD);
            }
            
            // 2. Draw EURIBOR Jagged Line dynamically (scrolling left in sync)
            const points = [];
            for (let x = 10; x <= 230; x += 5) {
                points.push({ x, y: getEuriborY(x, scrollOffset) });
            }
            
            let pathD = `M ${points[0].x} ${points[0].y}`;
            for (let i = 1; i < points.length; i++) {
                pathD += ` L ${points[i].x} ${points[i].y}`;
            }
            
            const fillD = `${pathD} L 230 110 L 10 110 Z`;
            
            euriborPath.setAttribute('d', pathD);
            euriborFill.setAttribute('d', fillD);
            
            // 3. Update scrolling Year labels at the bottom in perfect sync
            const baseYear = 2024;
            const yearSpacing = 80; // 80 pixels represents 1 year
            const firstYearIndex = Math.floor(scrollOffset / yearSpacing);
            const firstYearX = 10 - (scrollOffset % yearSpacing);
            
            if (year0) {
                year0.textContent = baseYear + firstYearIndex;
                year0.setAttribute('x', firstYearX);
            }
            if (year1) {
                year1.textContent = baseYear + firstYearIndex + 1;
                year1.setAttribute('x', firstYearX + yearSpacing);
            }
            if (year2) {
                year2.textContent = baseYear + firstYearIndex + 2;
                year2.setAttribute('x', firstYearX + yearSpacing * 2);
            }
            if (year3) {
                year3.textContent = baseYear + firstYearIndex + 3;
                year3.setAttribute('x', firstYearX + yearSpacing * 3);
            }
            
            // 4. Update start/end highlight circles
            if (startCircle) {
                startCircle.setAttribute('cx', points[0].x);
                startCircle.setAttribute('cy', points[0].y);
            }
            if (endCircle) {
                endCircle.setAttribute('cx', points[points.length - 1].x);
                endCircle.setAttribute('cy', points[points.length - 1].y);
            }
            
            // 5. Financial calculations based on the active (rightmost) Euribor rate
            const activeY = points[points.length - 1].y;
            const euriborRate = 2.0 + (110 - activeY) / 36;
            
            if (rateValEl) {
                rateValEl.textContent = `${euriborRate.toFixed(2)}%`;
            }
            
            // Loan math: 210,000 € loan, 240 months (20 years)
            const L = 210000;
            const n = 240;
            const r = (euriborRate / 100) / 12;
            const payment = L * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
            const totalDue = payment * n;
            
            if (paymentValEl) {
                paymentValEl.textContent = `${Math.round(payment).toLocaleString('bg-BG')} €`;
            }
            if (dueValEl) {
                dueValEl.textContent = `${Math.round(totalDue).toLocaleString('bg-BG')} €`;
            }

            // Dynamic color transition to red as Euribor rate rises above 3.0%
            if (rateValEl && paymentValEl && dueValEl) {
                if (euriborRate > 3.0) {
                    const t = Math.min(1, (euriborRate - 3.0) / 1.2); // transition span from 3.0% to 4.2%
                    
                    // Interpolate green (0, 255, 102) to pure warning red (255, 10, 10)
                    const rColor = Math.round(0 + (255 - 0) * t);
                    const gColor = Math.round(255 + (10 - 255) * t);
                    const bColor = Math.round(102 + (10 - 102) * t);
                    const rgbGreenToRed = `rgb(${rColor}, ${gColor}, ${bColor})`;
                    
                    // Interpolate white (255, 255, 255) to pure warning red (255, 10, 10)
                    const rWhiteColor = 255;
                    const gWhiteColor = Math.round(255 + (10 - 255) * t);
                    const bWhiteColor = Math.round(255 + (10 - 255) * t);
                    const rgbWhiteToRed = `rgb(${rWhiteColor}, ${gWhiteColor}, ${bWhiteColor})`;
                    
                    // Apply to rate and payment
                    rateValEl.style.color = rgbGreenToRed;
                    rateValEl.style.textShadow = `0 0 15px rgba(${rColor}, ${gColor}, ${bColor}, 0.35)`;
                    
                    paymentValEl.style.color = rgbGreenToRed;
                    paymentValEl.style.textShadow = `0 0 15px rgba(${rColor}, ${gColor}, ${bColor}, 0.35)`;
                    
                    // Apply to total due
                    dueValEl.style.color = rgbWhiteToRed;
                    dueValEl.style.textShadow = `0 0 15px rgba(${rWhiteColor}, ${gWhiteColor}, ${bWhiteColor}, 0.3)`;
                } else {
                    // Reset to default styling (CSS definitions)
                    rateValEl.style.color = '';
                    rateValEl.style.textShadow = '';
                    paymentValEl.style.color = '';
                    paymentValEl.style.textShadow = '';
                    dueValEl.style.color = '';
                    dueValEl.style.textShadow = '';
                }
            }
            
            requestAnimationFrame(animateMockupChart);
        }
        
        animateMockupChart();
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
