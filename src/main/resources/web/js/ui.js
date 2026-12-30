/**
 * Mengelola layar UI:
 * - Title & Setup (2-kolom full-viewport + Hero Showcase + Stat Bars + partikel kosmik)
 * - Intro Cutscene sinematik unik per karakter (letterbox, Ken Burns, typewriter)
 * - Peta Tata Surya dengan 5 planet hasil ekstrak circular yang mengorbit & berotasi mengelilingi Planet 6
 */
const INTRO_STORIES = {
    WARRIOR: [
        {
            bg: '/images/bg_title.jpeg',
            showBoss: false,
            text: 'Selama berabad-abad, Ordo Bintang menjaga keseimbangan galaksi dengan kehormatan. Namun langit terbelah ketika bayangan The Singularity Throne menelan cahaya bintang.'
        },
        {
            bg: '/images/bg_realm_6.jpeg',
            showBoss: true,
            text: 'Oblivion Sovereign meluluhlantakkan benteng Ordo dalam satu malam. Dari balik puing-puing yang membara, sang Aether Warrior bangkit sebagai ksatria terakhir yang selamat.'
        },
        {
            bg: '/images/bg_title.jpeg',
            showBoss: true,
            text: '"Demi saudara-saudaraku yang gugur, aku bersumpah mengumpulkan 5 Cosmic Stones dan menebas takhta kegelapan dengan pedangku sendiri!"'
        }
    ],
    MAGE: [
        {
            bg: '/images/bg_title.jpeg',
            showBoss: false,
            text: 'Di puncak Menara Waktu, sang Chrono Mage menyaksikan retakan kronologi—seluruh galaksi perlahan tersedot menuju pusat singularitas yang tak terelakkan.'
        },
        {
            bg: '/images/bg_realm_6.jpeg',
            showBoss: true,
            text: 'Dalam penglihatan masa depan, Oblivion Sovereign duduk di The Singularity Throne sementara aliran waktu berhenti membeku untuk selamanya.'
        },
        {
            bg: '/images/bg_title.jpeg',
            showBoss: true,
            text: '"Hanya dengan menyatukan 5 Cosmic Stones aku bisa menembus pusat orbit dan mematahkan paradoks ini sebelum semesta musnah."'
        }
    ],
    ASSASSIN: [
        {
            bg: '/images/bg_realm_6.jpeg',
            showBoss: false,
            text: 'Dahulu ia adalah bayangan terkuat—algojo tanpa nama yang ditempa langsung oleh kegelapan The Singularity Throne.'
        },
        {
            bg: '/images/bg_realm_6.jpeg',
            showBoss: true,
            text: 'Namun setelah dikhianati dan dibuang ke kehampaan oleh Oblivion Sovereign, ia memutus rantai kesetiaannya dengan luka abadi.'
        },
        {
            bg: '/images/bg_title.jpeg',
            showBoss: true,
            text: '"Aku memburu 5 Cosmic Stones bukan demi menjadi pahlawan—melainkan untuk membunuh sang pencipta rantai dan membuktikan tak ada penguasa yang abadi."'
        }
    ],
    PALADIN: [
        {
            bg: '/images/bg_title.jpeg',
            showBoss: false,
            text: 'Dari menara matahari tertinggi, sang Solar Paladin menjaga gerbang cahaya yang menjadi benteng terakhir peradaban kosmik.'
        },
        {
            bg: '/images/bg_realm_6.jpeg',
            showBoss: true,
            text: 'Oblivion Sovereign telah memadamkan cahaya planet demi planet, namun tameng dan pedang suci sang Paladin tetap tegak.'
        },
        {
            bg: '/images/bg_title.jpeg',
            showBoss: true,
            text: '"Dengan kehormatan sebagai perisaiku dan matahari sebagai pedangku, aku akan menyatukan 5 Cosmic Stones!"'
        }
    ]
};

export class UIManager {
    constructor(assets, audio = null, voice = null) {
        this.assets = assets;
        this.audio = audio;
        this.voice = voice;
        this.planetNodes = [];
        this.hoveredRealmId = null;
        this.mapAnimId = null;
        this.mapResizeHandler = null;
        this.mapTime = 0;
        this.orbitPhase = 0;
        this.selectedRealmId = null;
        this.mapCamera = { x: 0, y: 0, z: 1 };
        this.onSelectRealm = null;
        this.cutsceneCleanup = null;
        this.setupAnimId = null;
        this.setupResizeHandler = null;
        this.setupSpriteUrlCache = new Map();
        this.showcaseBuilt = false;
        this.titleAnimId = null;
        this.titleResizeHandler = null;
        this.titleAssetsReady = false;
        this.pinnedStoneId = null;
        this.stonePopoverBound = false;
    }

    showScreen(name) {
        document.querySelectorAll('.screen').forEach((el) => el.classList.remove('active'));
        const target = document.getElementById(`screen-${name}`);
        if (target) target.classList.add('active');
        if (name === 'title') {
            this.startTitleAmbient();
        } else {
            this.stopTitleAmbient();
        }
        if (name === 'setup') {
            this.startSetupParticles();
        } else {
            this.stopSetupParticles();
        }
        if (name !== 'cutscene') {
            if (this.cutsceneCleanup) {
                this.cutsceneCleanup();
            }
            if (this.voice) {
                this.voice.stop();
            }
        }
        if (name !== 'map') {
            this.stopFallbackMap();
            this.hideStonePopover();
        }
        if (this.audio && ['title', 'setup', 'cutscene', 'map'].includes(name)) {
            this.audio.playBgm(name);
        }
        const mapFrame = document.getElementById('planet-map-frame');
        if (mapFrame && mapFrame.contentWindow && typeof mapFrame.contentWindow.setMapActive === 'function') {
            mapFrame.contentWindow.setMapActive(name === 'map');
        }
    }

    populateTitleAssets() {
        if (this.titleAssetsReady) return;
        this.titleAssetsReady = true;

        for (const side of ['left', 'right']) {
            const ledgeEl = document.getElementById(`title-ledge-${side}`);
            if (!ledgeEl) continue;
            const ledgeSprite = this.assets.getSprite(`title_ledge_${side}`);
            if (ledgeSprite) {
                ledgeEl.src = ledgeSprite.toDataURL('image/png');
                ledgeEl.classList.add('is-ready');
            }
        }

        const heroIds = ['WARRIOR', 'MAGE', 'ASSASSIN', 'PALADIN'];
        for (const id of heroIds) {
            const img = document.getElementById(`title-hero-${id}`);
            if (!img) continue;
            const sprite = this.assets.getSprite(`title_hero_${id}`) || this.assets.getSprite(`hero_${id}`);
            if (sprite) {
                img.src = sprite.toDataURL('image/png');
                img.classList.add('is-ready');
            }
        }

        const stoneIds = ['POWER', 'SPACE', 'TIME', 'REALITY', 'MIND'];
        for (const id of stoneIds) {
            const img = document.getElementById(`title-stone-${id}`);
            if (!img) continue;
            const sprite = this.assets.getSprite(`title_stone_${id}`);
            if (sprite) {
                img.src = sprite.toDataURL('image/png');
                img.classList.add('is-ready');
            }
        }
    }

    startTitleAmbient() {
        const canvas = document.getElementById('title-particles');
        const screen = document.getElementById('screen-title');
        if (!canvas || !screen || this.titleAnimId !== null) return;

        const ctx = canvas.getContext('2d');
        const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const emberPalette = [
            'rgba(77, 238, 234, ',
            'rgba(255, 209, 102, ',
            'rgba(192, 132, 252, ',
            'rgba(255, 110, 82, ',
            'rgba(74, 222, 128, '
        ];

        const stars = Array.from({ length: 78 }, (_, i) => ({
            x: Math.random(),
            y: Math.random(),
            r: 0.7 + Math.random() * 1.9,
            speedY: 0.004 + Math.random() * 0.012,
            speedX: (Math.random() - 0.5) * 0.004,
            phase: Math.random() * Math.PI * 2,
            twinkle: 0.9 + Math.random() * 1.8,
            color: i % 3 === 0 ? emberPalette[i % emberPalette.length] : 'rgba(226, 238, 255, '
        }));

        const shootingStars = [];
        let shootCooldown = 2.8 + Math.random() * 2.5;
        let lastTime = performance.now();

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = window.innerWidth;
            const h = window.innerHeight;
            canvas.width = Math.max(1, Math.round(w * dpr));
            canvas.height = Math.max(1, Math.round(h * dpr));
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();
        this.titleResizeHandler = resize;
        window.addEventListener('resize', resize);

        const drawFrame = (dt, animate) => {
            const w = window.innerWidth;
            const h = window.innerHeight;
            ctx.clearRect(0, 0, w, h);

            for (const s of stars) {
                if (animate) {
                    s.y -= s.speedY * dt;
                    s.x += s.speedX * dt;
                    s.phase += s.twinkle * dt;
                    if (s.y < -0.02) { s.y = 1.02; s.x = Math.random(); }
                    if (s.x < -0.02) s.x = 1.02;
                    if (s.x > 1.02) s.x = -0.02;
                }
                const alpha = 0.22 + 0.62 * (0.5 + 0.5 * Math.sin(s.phase));
                const px = s.x * w;
                const py = s.y * h;
                ctx.fillStyle = `${s.color}${alpha.toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(px, py, s.r, 0, Math.PI * 2);
                ctx.fill();
            }

            if (!animate) return;

            shootCooldown -= dt;
            if (shootCooldown <= 0 && shootingStars.length < 2) {
                shootingStars.push({
                    x: Math.random() * w * 0.8 + w * 0.1,
                    y: Math.random() * h * 0.35,
                    vx: 380 + Math.random() * 240,
                    vy: 120 + Math.random() * 110,
                    life: 0,
                    maxLife: 0.7 + Math.random() * 0.45,
                    len: 75 + Math.random() * 55
                });
                shootCooldown = 3.2 + Math.random() * 3.8;
            }

            for (let i = shootingStars.length - 1; i >= 0; i--) {
                const st = shootingStars[i];
                st.life += dt;
                if (st.life >= st.maxLife) {
                    shootingStars.splice(i, 1);
                    continue;
                }
                st.x += st.vx * dt;
                st.y += st.vy * dt;
                const progress = st.life / st.maxLife;
                const alpha = Math.sin(progress * Math.PI) * 0.78;
                const mag = Math.hypot(st.vx, st.vy);
                const tx = st.x - (st.vx / mag) * st.len;
                const ty = st.y - (st.vy / mag) * st.len;

                const grad = ctx.createLinearGradient(st.x, st.y, tx, ty);
                grad.addColorStop(0, `rgba(255, 248, 220, ${alpha.toFixed(2)})`);
                grad.addColorStop(0.35, `rgba(125, 238, 255, ${(alpha * 0.65).toFixed(2)})`);
                grad.addColorStop(1, 'rgba(125, 238, 255, 0)');
                ctx.strokeStyle = grad;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(st.x, st.y);
                ctx.lineTo(tx, ty);
                ctx.stroke();
            }
        };

        if (reducedMotion) {
            drawFrame(0, false);
            return;
        }

        const tick = (now) => {
            if (!screen.classList.contains('active')) {
                this.stopTitleAmbient();
                return;
            }
            const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
            lastTime = now;
            drawFrame(dt, true);
            this.titleAnimId = requestAnimationFrame(tick);
        };
        this.titleAnimId = requestAnimationFrame(tick);
    }

    stopTitleAmbient() {
        if (this.titleAnimId !== null) {
            cancelAnimationFrame(this.titleAnimId);
            this.titleAnimId = null;
        }
        if (this.titleResizeHandler) {
            window.removeEventListener('resize', this.titleResizeHandler);
            this.titleResizeHandler = null;
        }
    }

    startSetupParticles() {
        const canvas = document.getElementById('setup-particles');
        const screen = document.getElementById('screen-setup');
        if (!canvas || !screen || this.setupAnimId !== null) return;

        const ctx = canvas.getContext('2d');
        const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const stars = Array.from({ length: 54 }, (_, i) => ({
            x: Math.random(),
            y: Math.random(),
            r: 0.7 + Math.random() * 1.8,
            vy: 0.005 + Math.random() * 0.014,
            phase: Math.random() * Math.PI * 2,
            color: i % 4 === 0 ? 'rgba(255, 209, 102, ' : 'rgba(125, 226, 255, '
        }));

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
            canvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();
        this.setupResizeHandler = resize;
        window.addEventListener('resize', resize);

        let lastTime = performance.now();
        const draw = (dt, animate) => {
            const w = window.innerWidth;
            const h = window.innerHeight;
            ctx.clearRect(0, 0, w, h);
            for (const s of stars) {
                if (animate) {
                    s.y -= s.vy * dt;
                    s.phase += 1.4 * dt;
                    if (s.y < -0.02) { s.y = 1.02; s.x = Math.random(); }
                }
                const a = 0.2 + 0.55 * (0.5 + 0.5 * Math.sin(s.phase));
                ctx.fillStyle = `${s.color}${a.toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
                ctx.fill();
            }
        };

        if (reducedMotion) {
            draw(0, false);
            return;
        }

        const tick = (now) => {
            if (!screen.classList.contains('active')) {
                this.stopSetupParticles();
                return;
            }
            const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
            lastTime = now;
            draw(dt, true);
            this.setupAnimId = requestAnimationFrame(tick);
        };
        this.setupAnimId = requestAnimationFrame(tick);
    }

    stopSetupParticles() {
        if (this.setupAnimId !== null) {
            cancelAnimationFrame(this.setupAnimId);
            this.setupAnimId = null;
        }
        if (this.setupResizeHandler) {
            window.removeEventListener('resize', this.setupResizeHandler);
            this.setupResizeHandler = null;
        }
    }

    getSetupHeroArtUrl(hero) {
        const sprite = this.assets.getSprite(`setup_hero_${hero.id}`) || this.assets.getSprite(`hero_${hero.id}`);
        if (!sprite) return hero.image;
        const cacheKey = `setup_hero_${hero.id}_${sprite.width}x${sprite.height}`;
        if (!this.setupSpriteUrlCache.has(cacheKey)) {
            this.setupSpriteUrlCache.set(cacheKey, sprite.toDataURL('image/png'));
        }
        return this.setupSpriteUrlCache.get(cacheKey);
    }

    getSetupPedestalUrl() {
        const ledge = this.assets.getSprite('title_ledge_left');
        if (!ledge) return null;
        if (!this.setupSpriteUrlCache.has('setup_pedestal')) {
            this.setupSpriteUrlCache.set('setup_pedestal', ledge.toDataURL('image/png'));
        }
        return this.setupSpriteUrlCache.get('setup_pedestal');
    }

    renderSetup(config, selectedDifficulty, selectedHeroId, onPickDiff, onPickHero) {
        const checkSvg = `
            <span class="card-check" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 13l4 4L19 7"/>
                </svg>
            </span>
        `;

        // 1. Difficulty 4-Column Row
        const diffGrid = document.getElementById('difficulty-grid');
        diffGrid.innerHTML = '';
        for (const d of config.difficulties) {
            const isSelected = d.id === selectedDifficulty;
            const card = document.createElement('button');
            card.type = 'button';
            card.className = `diff-card diff-tier-${d.id} ${isSelected ? 'selected' : ''}`;
            card.setAttribute('aria-pressed', String(isSelected));
            card.innerHTML = `
                ${checkSvg}
                <span class="diff-badge diff-badge-${d.id}">${d.label}</span>
                <span class="diff-title">${d.label}</span>
                <p class="diff-desc">${d.description}</p>
            `;
            card.addEventListener('click', () => {
                this.audio?.playUi('select');
                onPickDiff(d.id);
            });
            diffGrid.appendChild(card);
        }

        // 2. Hero 2x2 Cinematic Banner Cards
        const heroThemes = {
            WARRIOR: { accent: '#f5c85c', secondary: '#4deeea', cardTint: 'rgba(245, 200, 92, 0.14)', glow: 'rgba(77, 238, 234, 0.42)' },
            MAGE: { accent: '#38bdf8', secondary: '#818cf8', cardTint: 'rgba(56, 189, 248, 0.16)', glow: 'rgba(56, 189, 248, 0.46)' },
            ASSASSIN: { accent: '#c084fc', secondary: '#a855f7', cardTint: 'rgba(168, 85, 247, 0.18)', glow: 'rgba(192, 132, 252, 0.48)' },
            PALADIN: { accent: '#fde047', secondary: '#f59e0b', cardTint: 'rgba(250, 204, 21, 0.16)', glow: 'rgba(253, 224, 71, 0.48)' }
        };

        const heroGrid = document.getElementById('hero-grid');
        heroGrid.innerHTML = '';
        for (const h of config.heroes) {
            const isSelected = h.id === selectedHeroId;
            const theme = heroThemes[h.id] || heroThemes.WARRIOR;
            const artUrl = this.getSetupHeroArtUrl(h);
            const card = document.createElement('button');
            card.type = 'button';
            card.className = `hero-card hero-card-${h.id} ${isSelected ? 'selected' : ''}`;
            card.setAttribute('aria-pressed', String(isSelected));
            card.style.setProperty('--card-accent', theme.accent);
            card.style.setProperty('--card-tint', theme.cardTint);
            card.innerHTML = `
                ${checkSvg}
                <div class="hero-card-copy">
                    <h4>${h.title}</h4>
                    <div class="hero-stats">HP ${h.maxHp} &bull; ATK ${h.attack}</div>
                </div>
                <div class="hero-card-art" aria-hidden="true">
                    <img src="${artUrl}" alt="">
                </div>
            `;
            card.addEventListener('click', () => {
                this.voice?.speakHeroSelect(h.id);
                onPickHero(h.id);
            });
            heroGrid.appendChild(card);
        }

        // 3. Left Column: Hero Showcase Panel (Persistent DOM for smooth 320ms stat bar transitions)
        const selected = config.heroes.find((h) => h.id === selectedHeroId) || config.heroes[0];
        const theme = heroThemes[selected.id] || heroThemes.WARRIOR;
        const showcase = document.getElementById('hero-showcase');
        const artSrc = this.getSetupHeroArtUrl(selected);
        const pedestalSrc = this.getSetupPedestalUrl();

        if (!this.showcaseBuilt) {
            this.showcaseBuilt = true;
            showcase.innerHTML = `
                <div class="showcase-top-badge">HERO SHOWCASE &bull; COSMIC GUARDIAN</div>
                <span class="showcase-corners" aria-hidden="true"></span>

                <div class="showcase-stage">
                    <button id="btn-showcase-voice-preview" type="button" class="showcase-voice-btn" title="Putar suara karakter">
                        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
                            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
                        </svg>
                        <span id="showcase-voice-label">Tes Suara</span>
                    </button>
                    <div class="showcase-aura"></div>
                    <svg class="showcase-rune-ring" viewBox="0 0 260 260" aria-hidden="true">
                        <circle class="rune-outer" cx="130" cy="130" r="118"/>
                        <circle class="rune-dashed" cx="130" cy="130" r="102"/>
                        <circle class="rune-inner" cx="130" cy="130" r="82"/>
                        <polygon class="rune-hex" points="130,22 223,76 223,184 130,238 37,184 37,76"/>
                        <polygon class="rune-hex rune-hex-alt" points="130,36 211,83 211,177 130,224 49,177 49,83"/>
                    </svg>
                    <div class="showcase-pedestal-wrap">
                        <div class="showcase-pedestal-glow"></div>
                        <img id="showcase-pedestal-img" class="showcase-pedestal-img" alt="">
                        <div class="showcase-hero-shadow"></div>
                    </div>
                    <img id="showcase-hero-img" class="showcase-hero-img" alt="">
                </div>

                <div class="showcase-info">
                    <div class="showcase-identity">
                        <h3 id="showcase-hero-title"></h3>
                        <p id="showcase-hero-desc" class="showcase-desc"></p>
                        <p id="showcase-hero-motivation" class="showcase-motivation"></p>
                    </div>

                    <div class="stat-bars">
                        <div class="stat-bar-row stat-hp">
                            <span class="stat-icon" aria-hidden="true">
                                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7-4.35-9.33-8.55C.72 8.95 2.75 4.5 7 4.5c2.1 0 3.74 1.15 5 2.75 1.26-1.6 2.9-2.75 5-2.75 4.25 0 6.28 4.45 4.33 7.95C19 16.65 12 21 12 21z"/></svg>
                            </span>
                            <span class="stat-label">HP</span>
                            <div class="stat-bar-track"><div id="stat-fill-hp" class="stat-bar-fill fill-hp"></div></div>
                            <span id="stat-val-hp" class="stat-val"></span>
                        </div>
                        <div class="stat-bar-row stat-mp">
                            <span class="stat-icon" aria-hidden="true">
                                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5C12 2.5 5.5 10.1 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10.1 12 2.5 12 2.5z"/></svg>
                            </span>
                            <span class="stat-label">MP</span>
                            <div class="stat-bar-track"><div id="stat-fill-mp" class="stat-bar-fill fill-mp"></div></div>
                            <span id="stat-val-mp" class="stat-val"></span>
                        </div>
                        <div class="stat-bar-row stat-atk">
                            <span class="stat-icon" aria-hidden="true">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/></svg>
                            </span>
                            <span class="stat-label">ATK</span>
                            <div class="stat-bar-track"><div id="stat-fill-atk" class="stat-bar-fill fill-atk"></div></div>
                            <span id="stat-val-atk" class="stat-val"></span>
                        </div>
                        <div class="stat-bar-row stat-def">
                            <span class="stat-icon" aria-hidden="true">
                                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L4 5.5v6.2c0 5.1 3.4 9.7 8 11.3 4.6-1.6 8-6.2 8-11.3V5.5L12 2z"/></svg>
                            </span>
                            <span class="stat-label">DEF</span>
                            <div class="stat-bar-track"><div id="stat-fill-def" class="stat-bar-fill fill-def"></div></div>
                            <span id="stat-val-def" class="stat-val"></span>
                        </div>
                        <div class="stat-bar-row stat-spd">
                            <span class="stat-icon" aria-hidden="true">
                                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/></svg>
                            </span>
                            <span class="stat-label">SPD</span>
                            <div class="stat-bar-track"><div id="stat-fill-spd" class="stat-bar-fill fill-spd"></div></div>
                            <span id="stat-val-spd" class="stat-val"></span>
                        </div>
                    </div>

                    <div id="showcase-skill-pill" class="showcase-skill-pill"></div>
                </div>
            `;
        }

        showcase.style.setProperty('--hero-accent', theme.accent);
        showcase.style.setProperty('--hero-secondary', theme.secondary);
        showcase.style.setProperty('--hero-glow', theme.glow);

        const pedestalImg = document.getElementById('showcase-pedestal-img');
        if (pedestalImg && pedestalSrc) {
            if (pedestalImg.src !== pedestalSrc) pedestalImg.src = pedestalSrc;
            pedestalImg.classList.add('is-ready');
        }

        const heroImg = document.getElementById('showcase-hero-img');
        if (heroImg) {
            if (heroImg.src !== artSrc) {
                heroImg.classList.remove('hero-swap-in');
                heroImg.src = artSrc;
                heroImg.alt = selected.title;
                void heroImg.offsetWidth;
                heroImg.classList.add('hero-swap-in');
            }
        }

        document.getElementById('showcase-hero-title').textContent = selected.title;
        document.getElementById('showcase-hero-desc').textContent = selected.description;
        document.getElementById('showcase-hero-motivation').textContent = `"${selected.motivation}"`;

        const setStat = (key, val, max) => {
            const pct = Math.min(100, Math.max(8, Math.round((val / max) * 100)));
            const fill = document.getElementById(`stat-fill-${key}`);
            const label = document.getElementById(`stat-val-${key}`);
            if (fill) fill.style.width = `${pct}%`;
            if (label) label.textContent = String(val);
        };
        setStat('hp', selected.maxHp, 200);
        setStat('mp', selected.maxMp, 140);
        setStat('atk', selected.attack, 45);
        setStat('def', selected.defense, 26);
        setStat('spd', selected.speed, 26);

        const skillName = selected.skillName || 'Cosmic Ultimate';
        const skillCost = selected.skillCost != null ? `${selected.skillCost} MP` : `${selected.maxMp} MP`;
        const skillMult = selected.skillMultiplier || '2x ATK';
        document.getElementById('showcase-skill-pill').innerHTML =
            `<span class="skill-tag">SKILL:</span> <strong>${skillName}</strong> <span class="skill-meta">(${skillCost} / ${skillMult})</span>`;

        const voicePreviewBtn = document.getElementById('btn-showcase-voice-preview');
        const voicePreviewLabel = document.getElementById('showcase-voice-label');
        if (voicePreviewBtn) {
            const hasRecordedUlt = Boolean(this.voice && this.voice.hasRecordedClip(selected.id, 'ultimate_line'));
            if (voicePreviewLabel) {
                voicePreviewLabel.textContent = hasRecordedUlt ? 'Suara Ult' : 'Tes Suara';
            }
            voicePreviewBtn.title = hasRecordedUlt
                ? `Putar suara ultimate ${selected.title}`
                : `Putar suara ${selected.title}`;
            voicePreviewBtn.onclick = () => {
                this.audio?.unlock();
                this.voice?.speakSignaturePreview(selected.id);
            };
        }
    }

    playIntroCutscene(heroClassId, heroName, config, onComplete) {
        if (this.cutsceneCleanup) {
            this.cutsceneCleanup();
        }
        const scenes = INTRO_STORIES[heroClassId] || INTRO_STORIES.WARRIOR;
        const heroCfg = config.heroes.find((h) => h.id === heroClassId);
        const heroSprite = this.assets.getSprite(`hero_${heroClassId}`);
        const bossSprite = this.assets.getSprite('boss_6');

        const bgEl = document.getElementById('cutscene-bg');
        const heroImg = document.getElementById('cutscene-hero-img');
        const bossImg = document.getElementById('cutscene-boss-img');
        const speakerEl = document.getElementById('cutscene-speaker');
        const waveEl = document.getElementById('cutscene-voice-wave');
        const dotsEl = document.getElementById('cutscene-dots');
        const textEl = document.getElementById('cutscene-text');
        const nextBtn = document.getElementById('btn-cutscene-next');
        const skipBtn = document.getElementById('btn-cutscene-skip');
        const replayBtn = document.getElementById('btn-cutscene-replay-voice');

        heroImg.src = heroSprite ? heroSprite.toDataURL() : heroCfg.image;
        if (bossSprite) {
            bossImg.src = bossSprite.toDataURL();
        }
        speakerEl.textContent = `${heroName.toUpperCase()} — ${heroCfg.title.toUpperCase()}`;

        let idx = 0;
        let charIdx = 0;
        let typeTimer = null;
        let finished = false;
        let blipTick = 0;

        const updateSpeakingVisual = (isSpeaking) => {
            if (waveEl) waveEl.classList.toggle('is-speaking', Boolean(isSpeaking));
            heroImg.classList.toggle('is-speaking', Boolean(isSpeaking));
        };

        if (this.voice) {
            this.voice.onSpeakingChange = (isSpeaking) => {
                if (!finished) updateSpeakingVisual(isSpeaking);
            };
        }

        const speakCurrentScene = () => {
            const sc = scenes[idx];
            if (!sc) return;
            const isQuote = sc.text.trim().startsWith('"');
            if (this.voice) {
                this.voice.speakBackstoryScene(heroClassId, idx, sc.text, { isQuote, heroName });
            }
        };

        const cleanupCutscene = () => {
            clearInterval(typeTimer);
            window.removeEventListener('keydown', keyHandler);
            if (this.cutsceneCleanup === cleanupCutscene) {
                this.cutsceneCleanup = null;
            }
            if (this.voice) {
                this.voice.stop();
                this.voice.onSpeakingChange = null;
            }
            updateSpeakingVisual(false);
        };

        const finish = () => {
            if (finished) return;
            finished = true;
            cleanupCutscene();
            onComplete();
        };

        const renderScene = () => {
            const sc = scenes[idx];
            const sceneIndex = idx;
            const isQuote = sc.text.trim().startsWith('"');
            const background = new Image();
            background.onload = () => {
                if (!finished && idx === sceneIndex) {
                    bgEl.style.backgroundImage = `url("${sc.bg}")`;
                }
            };
            background.onerror = () => {
                if (!finished && idx === sceneIndex) {
                    console.error(`Gagal memuat background story: ${sc.bg}`);
                }
            };
            background.src = sc.bg;
            bossImg.classList.toggle('hidden', !sc.showBoss);

            dotsEl.innerHTML = scenes.map((_, i) =>
                `<span class="cutscene-dot ${i === idx ? 'active' : ''}"></span>`
            ).join('');

            nextBtn.textContent = idx === scenes.length - 1 ? 'Masuki Tata Surya ›' : 'Lanjut ›';

            speakCurrentScene();

            clearInterval(typeTimer);
            charIdx = 0;
            blipTick = 0;
            textEl.textContent = '';
            typeTimer = setInterval(() => {
                charIdx += 2;
                blipTick += 1;
                textEl.textContent = sc.text.slice(0, charIdx);
                const hasRecordedVoice = Boolean(
                    this.voice && this.voice.hasRecordedClip(heroClassId, `cutscene_${idx + 1}`) && !this.audio?.getSettings().muted
                );
                if (this.audio && !hasRecordedVoice && (!this.voice || !this.voice.isTtsActive()) && blipTick % 3 === 1) {
                    this.audio.playTypewriterVoiceBlip(heroClassId, isQuote);
                    updateSpeakingVisual(true);
                }
                if (charIdx >= sc.text.length) {
                    clearInterval(typeTimer);
                    if (!this.voice || !this.voice.isSpeaking()) {
                        updateSpeakingVisual(false);
                    }
                }
            }, 22);
        };

        const advance = () => {
            const sc = scenes[idx];
            if (charIdx < sc.text.length) {
                clearInterval(typeTimer);
                charIdx = sc.text.length;
                textEl.textContent = sc.text;
                if (!this.voice || !this.voice.isSpeaking()) {
                    updateSpeakingVisual(false);
                }
                return;
            }
            this.audio?.playUi('click');
            if (idx < scenes.length - 1) {
                this.voice?.stop();
                idx += 1;
                renderScene();
            } else {
                finish();
            }
        };

        const keyHandler = (e) => {
            if (!document.getElementById('screen-cutscene').classList.contains('active')) return;
            if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                advance();
            } else if (e.key === 'Escape') {
                finish();
            }
        };

        this.showScreen('cutscene');
        this.cutsceneCleanup = cleanupCutscene;
        window.addEventListener('keydown', keyHandler);
        nextBtn.onclick = advance;
        skipBtn.onclick = () => {
            this.audio?.playUi('back');
            finish();
        };
        if (replayBtn) {
            replayBtn.onclick = () => {
                this.audio?.unlock();
                speakCurrentScene();
            };
        }

        renderScene();
    }

    hideStonePopover() {
        this.pinnedStoneId = null;
        const pop = document.getElementById('map-stone-popover');
        if (pop) pop.classList.add('hidden');
        document.querySelectorAll('#map-stones-bar .stone-slot.is-inspecting').forEach((el) => {
            el.classList.remove('is-inspecting');
            el.setAttribute('aria-expanded', 'false');
        });
    }

    showStonePopover(stone, acquired, realm, color, stoneSrc) {
        const pop = document.getElementById('map-stone-popover');
        if (!pop || !stone) return;

        pop.style.setProperty('--stone-color', color || '#ffd166');
        const imgEl = document.getElementById('stone-pop-img');
        if (imgEl) {
            imgEl.src = stoneSrc || stone.image;
            imgEl.alt = stone.name;
        }
        const nameEl = document.getElementById('stone-pop-name');
        if (nameEl) nameEl.textContent = stone.name;

        const statusEl = document.getElementById('stone-pop-status');
        if (statusEl) {
            statusEl.textContent = acquired ? '✓ BUFF AKTIF' : 'BELUM DIPEROLEH';
            statusEl.classList.toggle('is-acquired', acquired);
        }

        const originEl = document.getElementById('stone-pop-origin');
        if (originEl) {
            originEl.textContent = realm
                ? `Planet ${realm.id} • ${realm.name}`
                : 'Cosmic Guardian Realm';
        }

        const descEl = document.getElementById('stone-pop-desc');
        if (descEl) descEl.textContent = stone.description || '';

        const effectsEl = document.getElementById('stone-pop-effects');
        if (effectsEl) {
            const effects = Array.isArray(stone.buffEffects) && stone.buffEffects.length > 0
                ? stone.buffEffects
                : [stone.buffSummary || stone.description, 'Bonus Permanen Batu: +20 Max HP, +11 ATK, +3 DEF'];
            effectsEl.innerHTML = effects.map((line) => `<li>${line}</li>`).join('');
        }

        pop.classList.toggle('is-acquired', acquired);
        pop.classList.remove('hidden');

        document.querySelectorAll('#map-stones-bar .stone-slot').forEach((btn) => {
            const isMatch = btn.dataset.stoneId === stone.id;
            btn.classList.toggle('is-inspecting', isMatch);
            btn.setAttribute('aria-expanded', String(isMatch));
        });
    }

    bindStonePopoverDismiss() {
        if (this.stonePopoverBound) return;
        this.stonePopoverBound = true;
        const closeBtn = document.getElementById('btn-close-stone-pop');
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.audio?.playUi('back');
                this.hideStonePopover();
            });
        }
        document.addEventListener('click', (e) => {
            const pop = document.getElementById('map-stone-popover');
            if (!pop || pop.classList.contains('hidden')) return;
            if (!pop.contains(e.target) && !e.target.closest('#map-stones-bar')) {
                this.hideStonePopover();
            }
        });
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideStonePopover();
            }
        });
    }

    updateMapHud(state, config) {
        this.bindStonePopoverDismiss();
        const heroCfg = config.heroes.find((h) => h.id === state.heroClass);
        const portraitEl = document.getElementById('map-hero-portrait');
        if (portraitEl) {
            portraitEl.src = heroCfg ? this.getSetupHeroArtUrl(heroCfg) : '/images/hero_warrior.jpeg';
        }
        document.getElementById('map-hero-name').textContent = `${state.heroName} (${heroCfg.title})`;
        const mpLabel = state.heroClass === 'MAGE' ? ` • MP ${Math.ceil(state.mp)}/${state.maxMp}` : '';
        document.getElementById('map-hero-stats').textContent =
            `Lv.${state.level} • HP ${Math.ceil(state.hp)}/${state.maxHp}${mpLabel} • ${state.difficulty}`;
        document.getElementById('map-hp-pot').textContent = state.potions.hp;

        const stoneColors = {
            POWER: '#ff6a2a',
            SPACE: '#38bdf8',
            REALITY: '#22c55e',
            TIME: '#a855f7',
            MIND: '#facc15'
        };
        const stonesBar = document.getElementById('map-stones-bar');
        stonesBar.innerHTML = '';
        for (const st of config.stones) {
            const slot = document.createElement('button');
            slot.type = 'button';
            const acquired = state.collectedStones.includes(st.id);
            const color = stoneColors[st.id] || '#ffd166';
            const realm = config.realms?.find((r) => r.stoneId === st.id) || null;
            const stoneSprite = this.assets.getSprite(`title_stone_${st.id}`);
            const stoneSrc = stoneSprite ? stoneSprite.toDataURL('image/png') : st.image;

            slot.className = `stone-slot ${acquired ? 'acquired' : ''}`;
            slot.dataset.stoneId = st.id;
            slot.style.setProperty('--stone-color', color);
            slot.setAttribute('aria-label', `${st.name} (${acquired ? 'Aktif' : 'Belum Diperoleh'}): ${st.buffSummary || st.description}`);
            slot.setAttribute('aria-expanded', 'false');
            slot.title = `${st.name} (${acquired ? 'AKTIF' : 'Belum Diperoleh'}) — ${st.buffSummary || st.description}`;
            slot.innerHTML = `<img src="${stoneSrc}" alt="${st.name}">${acquired ? '<span class="stone-slot-check" aria-hidden="true">✓</span>' : ''}`;

            slot.addEventListener('mouseenter', () => {
                if (!this.pinnedStoneId) {
                    this.showStonePopover(st, acquired, realm, color, stoneSrc);
                }
            });
            slot.addEventListener('mouseleave', () => {
                if (!this.pinnedStoneId) {
                    this.hideStonePopover();
                }
            });
            slot.addEventListener('click', (e) => {
                e.stopPropagation();
                this.audio?.playUi('click');
                if (this.pinnedStoneId === st.id) {
                    this.hideStonePopover();
                } else {
                    this.pinnedStoneId = st.id;
                    this.showStonePopover(st, acquired, realm, color, stoneSrc);
                }
            });
            stonesBar.appendChild(slot);
        }

        if (this.pinnedStoneId) {
            const st = config.stones.find((s) => s.id === this.pinnedStoneId);
            if (st) {
                const acquired = state.collectedStones.includes(st.id);
                const color = stoneColors[st.id] || '#ffd166';
                const realm = config.realms?.find((r) => r.stoneId === st.id) || null;
                const stoneSprite = this.assets.getSprite(`title_stone_${st.id}`);
                const stoneSrc = stoneSprite ? stoneSprite.toDataURL('image/png') : st.image;
                this.showStonePopover(st, acquired, realm, color, stoneSrc);
            } else {
                this.hideStonePopover();
            }
        }

        const mapFrame = document.getElementById('planet-map-frame');
        if (mapFrame && mapFrame.contentWindow) {
            if (typeof mapFrame.contentWindow.setMapConfig === 'function') {
                mapFrame.contentWindow.setMapConfig(config);
            }
            if (typeof mapFrame.contentWindow.setClearedPlanets === 'function') {
                mapFrame.contentWindow.setClearedPlanets(state.clearedRealms);
            }
        }
    }

    startSolarSystemMap(state, config, onPickPlanet) {
        this.onSelectRealm = onPickPlanet;
        const mapFrame = document.getElementById('planet-map-frame');
        if (mapFrame) {
            const syncClearedPlanets = () => {
                if (mapFrame.contentWindow) {
                    if (typeof mapFrame.contentWindow.setMapConfig === 'function') {
                        mapFrame.contentWindow.setMapConfig(config);
                    }
                    if (typeof mapFrame.contentWindow.setClearedPlanets === 'function') {
                        mapFrame.contentWindow.setClearedPlanets(state.clearedRealms);
                    }
                    if (typeof mapFrame.contentWindow.setMapActive === 'function') {
                        mapFrame.contentWindow.setMapActive(true);
                    }
                    const ResizeEvent = mapFrame.contentWindow.Event;
                    mapFrame.contentWindow.dispatchEvent(new ResizeEvent('resize'));
                }
            };
            mapFrame.onload = syncClearedPlanets;
            syncClearedPlanets();
            return;
        }

        const canvas = document.getElementById('map-canvas');
        const ctx = canvas.getContext('2d');

        this.stopFallbackMap();
        const resize = () => {
            const rect = canvas.parentElement.getBoundingClientRect();
            canvas.width = Math.max(320, rect.width);
            canvas.height = Math.max(320, rect.height);
        };
        resize();
        this.mapResizeHandler = resize;
        window.addEventListener('resize', resize);

        const findNodeAt = (clientX, clientY) => {
            const rect = canvas.getBoundingClientRect();
            const x = (clientX - rect.left - canvas.width / 2) / this.mapCamera.z + this.mapCamera.x;
            const y = (clientY - rect.top - canvas.height / 2) / this.mapCamera.z + this.mapCamera.y;
            for (const node of this.planetNodes) {
                if (Math.hypot(x - node.x, y - node.y) <= node.r + 16) {
                    return node;
                }
            }
            return null;
        };

        canvas.onmousemove = (e) => {
            const hit = findNodeAt(e.clientX, e.clientY);
            this.hoveredRealmId = hit ? hit.realm.id : null;
            canvas.style.cursor = hit ? 'pointer' : 'default';
        };
        canvas.onmouseleave = () => {
            this.hoveredRealmId = null;
            canvas.style.cursor = 'default';
        };
        canvas.onclick = (e) => {
            const hit = findNodeAt(e.clientX, e.clientY);
            if (hit && this.onSelectRealm) this.onSelectRealm(hit.realm);
        };
        canvas.ontouchend = (e) => {
            if (e.changedTouches.length > 0) {
                const t = e.changedTouches[0];
                const hit = findNodeAt(t.clientX, t.clientY);
                if (hit && this.onSelectRealm) this.onSelectRealm(hit.realm);
            }
        };

        const planetColors = {
            1: '#ff7a3d',
            2: '#4cc3ff',
            3: '#3ddc97',
            4: '#c084fc',
            5: '#ffd166',
            6: '#a78bfa'
        };

        const stars = Array.from({ length: 260 }, (_, i) => ({
            u: ((i * 197) % 1000) / 1000,
            v: ((i * 313) % 1000) / 1000,
            z: 0.2 + ((i * 73) % 100) / 125,
            phase: i * 1.73,
            s: i % 3 === 0 ? 2.2 : 1.2
        }));

        let previousTime = performance.now();
        const loop = (now) => {
            if (!document.getElementById('screen-map').classList.contains('active')) {
                this.stopFallbackMap();
                return;
            }
            const dt = Math.min(0.05, Math.max(0, (now - previousTime) / 1000));
            previousTime = now;
            this.mapTime += dt;
            if (!this.hoveredRealmId && this.selectedRealmId === null) {
                this.orbitPhase += dt * 0.07;
            }

            const w = canvas.width;
            const h = canvas.height;
            const cx = w / 2;
            const cy = h / 2;
            const baseScale = Math.min(w / 1000, h / 640);

            this.planetNodes = [];
            for (const realm of config.realms) {
                const isCenter = realm.id === 6;
                const orbitRadius = isCenter ? 0 : (170 + (realm.id - 1) * 62) * baseScale;
                const angle = this.orbitPhase + (realm.id - 1) * Math.PI * 2 / 5;
                this.planetNodes.push({
                    x: isCenter ? 0 : Math.cos(angle) * orbitRadius,
                    y: isCenter ? 0 : Math.sin(angle) * orbitRadius * 0.55 + Math.sin(this.mapTime * 1.4 + realm.id) * 4 * baseScale,
                    r: (isCenter ? 62 : 36) * baseScale,
                    realm,
                    color: planetColors[realm.id]
                });
            }

            const selectedNode = this.planetNodes.find((node) => node.realm.id === this.selectedRealmId);
            const mobile = w < 700;
            const targetZoom = selectedNode ? 2.2 : 1;
            const targetCameraX = selectedNode
                ? selectedNode.x + (mobile ? 0 : Math.min(150, w * 0.17) / targetZoom)
                : 0;
            const targetCameraY = selectedNode
                ? selectedNode.y + (mobile ? h * 0.18 / targetZoom : 0)
                : 0;
            const cameraEase = 1 - Math.exp(-7 * dt);
            this.mapCamera.x += (targetCameraX - this.mapCamera.x) * cameraEase;
            this.mapCamera.y += (targetCameraY - this.mapCamera.y) * cameraEase;
            this.mapCamera.z += (targetZoom - this.mapCamera.z) * cameraEase;
            const project = (node) => ({
                x: cx + (node.x - this.mapCamera.x) * this.mapCamera.z,
                y: cy + (node.y - this.mapCamera.y) * this.mapCamera.z
            });

            // Deep space backdrop + subtle nebula tint
            const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(w, h) * 0.75);
            bg.addColorStop(0, '#1b0b3a');
            bg.addColorStop(0.45, '#090f26');
            bg.addColorStop(1, '#04060e');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, w, h);

            const nebula = ctx.createRadialGradient(w * 0.25, h * 0.3, 0, w * 0.25, h * 0.3, w * 0.45);
            nebula.addColorStop(0, 'rgba(59, 29, 112, 0.35)');
            nebula.addColorStop(1, 'rgba(59, 29, 112, 0)');
            ctx.fillStyle = nebula;
            ctx.fillRect(0, 0, w, h);
            const farNebula = ctx.createRadialGradient(w * 0.8, h * 0.75, 0, w * 0.8, h * 0.75, w * 0.4);
            farNebula.addColorStop(0, 'rgba(11, 74, 107, 0.28)');
            farNebula.addColorStop(1, 'rgba(11, 74, 107, 0)');
            ctx.fillStyle = farNebula;
            ctx.fillRect(0, 0, w, h);

            for (let i = 0; i < stars.length; i++) {
                const st = stars[i];
                const alpha = 0.25 + 0.6 * Math.abs(Math.sin(this.mapTime * 1.4 * st.z + st.phase));
                ctx.fillStyle = `rgba(220, 235, 255, ${alpha.toFixed(2)})`;
                const x = ((st.u * w - this.mapCamera.x * st.z * 0.3 + this.mapTime * st.z * 4) % w + w) % w;
                const y = ((st.v * h - this.mapCamera.y * st.z * 0.3) % h + h) % h;
                ctx.fillRect(x, y, st.s, st.s);
            }

            // Elliptical orbit tracks
            for (let id = 1; id <= 5; id++) {
                const orbitRadius = (170 + (id - 1) * 62) * baseScale * this.mapCamera.z;
                const orbitX = cx - this.mapCamera.x * this.mapCamera.z;
                const orbitY = cy - this.mapCamera.y * this.mapCamera.z;
                ctx.strokeStyle = 'rgba(136, 144, 255, 0.18)';
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.ellipse(orbitX, orbitY, orbitRadius, orbitRadius * 0.55, 0, 0, Math.PI * 2);
                ctx.stroke();
                const angle = this.orbitPhase + (id - 1) * Math.PI * 2 / 5;
                for (let segment = 0; segment < 12; segment++) {
                    ctx.globalAlpha = (1 - segment / 12) * 0.6;
                    ctx.strokeStyle = planetColors[id];
                    ctx.lineWidth = 2.5;
                    ctx.beginPath();
                    ctx.ellipse(
                        orbitX,
                        orbitY,
                        orbitRadius,
                        orbitRadius * 0.55,
                        0,
                        angle - (segment + 1) * 0.05,
                        angle - segment * 0.05
                    );
                    ctx.stroke();
                }
                ctx.globalAlpha = 1;
            }

            // Energy beams from cleared planets to Center Planet 6
            for (const node of this.planetNodes) {
                if (node.realm.id === 6 || !state.clearedRealms.includes(node.realm.id)) continue;
                const point = project(node);
                const center = project({ x: 0, y: 0 });
                ctx.save();
                const grad = ctx.createLinearGradient(point.x, point.y, center.x, center.y);
                grad.addColorStop(0, node.color);
                grad.addColorStop(1, '#a78bfa');
                ctx.strokeStyle = grad;
                ctx.lineWidth = 3.5 * this.mapCamera.z;
                ctx.shadowColor = node.color;
                ctx.shadowBlur = 14 * this.mapCamera.z;
                ctx.setLineDash([12, 8]);
                ctx.lineDashOffset = -this.mapTime * 50;
                ctx.beginPath();
                ctx.moveTo(point.x, point.y);
                ctx.lineTo(center.x, center.y);
                ctx.stroke();
                ctx.restore();
            }

            // Draw extracted circular planets rotating on their axes + aura
            let hoveredNode = null;
            const drawOrder = [...this.planetNodes].sort((a, b) => a.y - b.y);
            for (const node of drawOrder) {
                const { realm, r: baseRadius, color } = node;
                const point = project(node);
                const px = point.x;
                const py = point.y;
                const cleared = state.clearedRealms.includes(realm.id);
                const locked = realm.requiresAllStones && state.collectedStones.length < 5;
                const hovered = this.hoveredRealmId === realm.id;
                if (hovered) hoveredNode = node;

                const planetSprite = this.assets.getSprite(`planet_${realm.id}`);
                const radius = baseRadius * this.mapCamera.z * (hovered ? 1.22 : 1);

                ctx.save();
                const aura = ctx.createRadialGradient(px, py, radius * 0.25, px, py, radius * (realm.id === 6 ? 2.1 : 1.9));
                aura.addColorStop(0, locked ? 'rgba(90, 90, 120, 0.3)' : `${color}88`);
                aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = aura;
                ctx.beginPath();
                ctx.arc(px, py, radius * (realm.id === 6 ? 2.1 : 1.9), 0, Math.PI * 2);
                ctx.fill();

                if (realm.id === 6) {
                    ctx.save();
                    ctx.translate(px, py);
                    ctx.rotate(-this.mapTime * 0.18);
                    ctx.strokeStyle = 'rgba(192, 132, 252, 0.6)';
                    ctx.lineWidth = Math.max(1, 2 * this.mapCamera.z);
                    ctx.setLineDash([5 * this.mapCamera.z, 7 * this.mapCamera.z]);
                    ctx.beginPath();
                    ctx.ellipse(0, 0, radius * 1.42, radius * 0.5, 0, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.setLineDash([]);
                    for (let i = 0; i < 36; i++) {
                        const angle = this.mapTime * (0.5 + (i % 5) * 0.12) + i * 2.4;
                        const orbitRadius = radius * (1.15 + (i % 7) * 0.09);
                        ctx.fillStyle = i % 3 ? color : '#f0abfc';
                        ctx.fillRect(
                            Math.cos(angle) * orbitRadius,
                            Math.sin(angle) * orbitRadius * 0.4,
                            Math.max(1.5, 2.5 * this.mapCamera.z),
                            Math.max(1.5, 2.5 * this.mapCamera.z)
                        );
                    }
                    ctx.restore();
                }

                // Gentle float + pulse for upright 3D planet PNG artwork
                ctx.save();
                ctx.translate(px, py);
                const pulse = 1 + Math.sin(this.mapTime * 2.1 + realm.id) * 0.025;
                if (planetSprite) {
                    const drawR = radius * 1.24 * pulse;
                    ctx.drawImage(planetSprite, -drawR, -drawR, drawR * 2, drawR * 2);
                }
                ctx.restore();

                // Rotating target/atmosphere ring
                const ringR = radius * (hovered ? 1.18 : 1.06);
                ctx.strokeStyle = cleared ? '#ffd166' : (locked ? 'rgba(148, 163, 184, 0.5)' : color);
                ctx.lineWidth = (hovered ? 3.5 : 2) * this.mapCamera.z;
                if (hovered || cleared) {
                    ctx.shadowColor = cleared ? '#ffd166' : color;
                    ctx.shadowBlur = hovered ? 22 : 12;
                }
                ctx.setLineDash(locked
                    ? [6 * this.mapCamera.z, 6 * this.mapCamera.z]
                    : [14 * this.mapCamera.z, 9 * this.mapCamera.z]);
                ctx.lineDashOffset = this.mapTime * (realm.id % 2 === 0 ? 22 : -22) * this.mapCamera.z;
                ctx.beginPath();
                ctx.arc(px, py, ringR, 0, Math.PI * 2);
                ctx.stroke();

                if (this.selectedRealmId === null) {
                    ctx.setLineDash([]);
                    ctx.shadowBlur = 0;
                    ctx.font = `bold ${Math.max(11, 14 * baseScale)}px Segoe UI, sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.strokeStyle = 'rgba(4, 6, 14, 0.9)';
                    ctx.lineWidth = 3;
                    const tag = cleared ? ' ✓' : (locked ? ' 🔒' : '');
                    const labelText = `P${realm.id}: ${realm.name}${tag}`;
                    ctx.strokeText(labelText, px, py + radius + 18);
                    ctx.fillStyle = cleared ? '#ffd166' : (locked ? '#94a3b8' : '#f8fafc');
                    ctx.fillText(labelText, px, py + radius + 18);
                }
                ctx.restore();
            }

            // Aesthetic hover tooltip
            if (hoveredNode && this.selectedRealmId === null) {
                const { realm, r: baseRadius, color } = hoveredNode;
                const point = project(hoveredNode);
                const px = point.x;
                const py = point.y;
                const radius = baseRadius * this.mapCamera.z * 1.22;
                const cleared = state.clearedRealms.includes(realm.id);
                const locked = realm.requiresAllStones && state.collectedStones.length < 5;
                const statusText = cleared ? 'SUDAH DITAKLUKKAN' : (locked ? `TERKUNCI (${state.collectedStones.length}/5 BATU)` : 'KLIK UNTUK MENANTANG');
                const title = `P${realm.id}: ${realm.name}`;
                const sub = `Boss: ${realm.boss.name} • ${statusText}`;

                ctx.save();
                ctx.font = 'bold 13px Segoe UI, sans-serif';
                const tw = Math.max(ctx.measureText(title).width, ctx.measureText(sub).width) + 28;
                const th = 52;
                const tx = Math.max(12, Math.min(w - tw - 12, px - tw / 2));
                let ty = py - radius - th - 16;
                if (ty < 12) ty = py + radius + 30;

                ctx.fillStyle = 'rgba(10, 14, 32, 0.94)';
                ctx.strokeStyle = color;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.roundRect(tx, ty, tw, th, 10);
                ctx.fill();
                ctx.stroke();

                ctx.textAlign = 'center';
                ctx.fillStyle = '#ffd166';
                ctx.fillText(title, tx + tw / 2, ty + 20);
                ctx.font = '12px Segoe UI, sans-serif';
                ctx.fillStyle = '#e2e8f0';
                ctx.fillText(sub, tx + tw / 2, ty + 39);
                ctx.restore();
            }

            this.mapAnimId = requestAnimationFrame(loop);
        };

        if (!this.mapAnimId) {
            this.mapAnimId = requestAnimationFrame(loop);
        }
    }

    showPlanetCard(realm, state) {
        this.selectedRealmId = realm.id;
        const card = document.getElementById('planet-info-card');
        const cleared = state.clearedRealms.includes(realm.id);
        const locked = realm.requiresAllStones && state.collectedStones.length < 5;
        const planetColors = {
            1: '#ff7a3d',
            2: '#4cc3ff',
            3: '#3ddc97',
            4: '#c084fc',
            5: '#ffd166',
            6: '#a78bfa'
        };
        card.style.setProperty('--planet-color', planetColors[realm.id] || '#a78bfa');

        document.getElementById('planet-card-badge').textContent =
            realm.id === 6 ? 'PLANET 6 (PUSAT ORBIT)' : `PLANET ${realm.id}`;
        const previewImg = document.getElementById('planet-card-img');
        if (previewImg) {
            previewImg.src = `/images/planet_${realm.id}.png`;
            previewImg.alt = realm.name;
        }
        document.getElementById('planet-card-title').textContent = realm.name;
        document.getElementById('planet-card-desc').textContent = realm.description;

        const m1 = realm.minions[0]?.name || 'Minion 1';
        const m2 = realm.minions[1]?.name || m1;
        document.getElementById('planet-card-stages').innerHTML = `
            • Stage 1: ${m1}<br>
            • Stage 2: ${m2}<br>
            • Stage 3 (Boss): <strong>${realm.boss.name}</strong>${realm.boss.finalBoss ? ' (2 Fase)' : ''}
        `;

        const btn = document.getElementById('btn-enter-realm');
        if (cleared) {
            btn.textContent = 'SUDAH DITAKLUKKAN';
            btn.disabled = true;
        } else if (locked) {
            btn.textContent = `TERKUNCI (${state.collectedStones.length}/5 BATU)`;
            btn.disabled = true;
        } else {
            btn.textContent = 'MASUKI ARENA';
            btn.disabled = false;
        }
        card.classList.remove('hidden');
    }

    stopFallbackMap() {
        if (this.mapAnimId !== null) {
            cancelAnimationFrame(this.mapAnimId);
            this.mapAnimId = null;
        }
        if (this.mapResizeHandler) {
            window.removeEventListener('resize', this.mapResizeHandler);
            this.mapResizeHandler = null;
        }
    }

    hidePlanetCard() {
        this.selectedRealmId = null;
        document.getElementById('planet-info-card').classList.add('hidden');
    }
}
