import { WebAssetLoader } from './assets.js';
import { UIManager } from './ui.js';
import { AudioManager, VoiceAudioEngine } from './audio.js';
import { CharacterVoiceDirector } from './voice.js';
import { Fighter, ARENA_WIDTH } from './fighter.js';
import { CombatSystem } from './combat.js';
import { EnemyAI } from './ai.js';
import { ArenaRenderer } from './renderer.js';
import { DualInput } from './input.js';
import { CinematicController } from './cinematic.js';
import { createWarriorUltimate } from './warrior_ultimate.js';
import { createMageMeteor } from './mage_meteor.js';
import { createAssassinUltimate } from './assassin_ultimate.js';
import { createPaladinUltimate, PALADIN_FALL_DAMAGE } from './paladin_ultimate.js';

const MAGE_METEOR_MP_COST = 60;
const STONE_COLORS = Object.freeze({
    POWER: '#ff6a2a',
    SPACE: '#38bdf8',
    REALITY: '#22c55e',
    TIME: '#a855f7',
    MIND: '#facc15'
});

class PentastoneApp {
    constructor() {
        this.config = null;
        this.assets = new WebAssetLoader();
        this.audio = new AudioManager();
        this.voiceEngine = new VoiceAudioEngine(this.audio);
        this.voice = new CharacterVoiceDirector(this.audio, this.voiceEngine);
        this.ui = new UIManager(this.assets, this.audio, this.voice);
        this.input = new DualInput();
        this.renderer = new ArenaRenderer(this.assets);

        this.selectedDifficulty = 'MEDIUM';
        this.selectedHero = 'WARRIOR';
        this.touchModeOverride = null; // null = auto, true = on, false = off

        this.state = null;
        this.battle = null;
        this.battleAnimId = null;
        this.battleResizeHandler = null;
        this.battleViewport = { width: window.innerWidth, height: window.innerHeight, dpr: 1 };
        this.lastFrameTime = 0;
        this.planetWarping = false;
        this.planetWarpSoundPlayedAt = 0;
    }

    async init() {
        const resp = await fetch('/api/config');
        this.config = await resp.json();

        this.bindEvents();
        this.ui.showScreen('title');
        this.audio.preloadGameTracks();
        this.voiceEngine.preloadHeroClips('WARRIOR');
        this.voiceEngine.preloadHeroClips('ASSASSIN');

        this.assetsReadyPromise = (async () => {
            await this.assets.preloadTitleAssets(this.config);
            this.ui.populateTitleAssets();
            this.refreshSetup();

            await this.assets.preloadConfigAssets(this.config);
            this.refreshSetup();
        })();
        await this.assetsReadyPromise;
    }

    bindAudioMixerUi() {
        const popover = document.getElementById('audio-mixer-popover');
        const closeBtn = document.getElementById('btn-close-audio-mixer');
        const muteAllBtn = document.getElementById('btn-audio-mute-all');
        const muteStatus = document.getElementById('audio-mute-status');
        const ttsToggle = document.getElementById('audio-tts-toggle');
        const toggleButtons = Array.from(document.querySelectorAll('.audio-toggle-btn'));
        const sliders = {
            master: { input: document.getElementById('audio-slider-master'), val: document.getElementById('audio-val-master') },
            bgm: { input: document.getElementById('audio-slider-bgm'), val: document.getElementById('audio-val-bgm') },
            sfx: { input: document.getElementById('audio-slider-sfx'), val: document.getElementById('audio-val-sfx') },
            voice: { input: document.getElementById('audio-slider-voice'), val: document.getElementById('audio-val-voice') }
        };

        const syncUi = (settings) => {
            for (const btn of toggleButtons) {
                btn.classList.toggle('is-muted', settings.muted);
                btn.setAttribute('aria-pressed', String(!settings.muted));
            }
            if (muteAllBtn) {
                muteAllBtn.classList.toggle('is-muted', settings.muted);
            }
            if (muteStatus) {
                muteStatus.textContent = settings.muted
                    ? 'Audio Dimatikan (Muted) — Klik untuk Aktifkan [M]'
                    : 'Audio Aktif — Klik untuk Mute [M]';
            }
            for (const [channel, refs] of Object.entries(sliders)) {
                const pct = Math.round((settings[channel] ?? 0) * 100);
                if (refs.input && Number(refs.input.value) !== pct) refs.input.value = String(pct);
                if (refs.val) refs.val.textContent = `${pct}%`;
            }
            if (ttsToggle) {
                ttsToggle.checked = Boolean(settings.ttsEnabled);
            }
        };

        this.audio.subscribe(syncUi);
        syncUi(this.audio.getSettings());

        const closePopover = () => popover?.classList.add('hidden');
        for (const btn of toggleButtons) {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.audio.unlock();
                this.audio.playUi('open');
                popover?.classList.toggle('hidden');
            });
        }
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.audio.playUi('back');
                closePopover();
            });
        }
        if (muteAllBtn) {
            muteAllBtn.addEventListener('click', () => {
                this.audio.unlock();
                const muted = this.audio.toggleMute();
                if (!muted) this.audio.playUi('click');
            });
        }
        for (const [channel, refs] of Object.entries(sliders)) {
            if (!refs.input) continue;
            refs.input.addEventListener('input', () => {
                this.audio.unlock();
                this.audio.setVolume(channel, Number(refs.input.value) / 100);
            });
        }
        if (ttsToggle) {
            ttsToggle.addEventListener('change', () => {
                this.audio.unlock();
                this.audio.setTtsEnabled(ttsToggle.checked);
                this.audio.playUi('select');
            });
        }
        document.addEventListener('click', (e) => {
            if (!popover || popover.classList.contains('hidden')) return;
            if (!popover.contains(e.target) && !e.target.closest('.audio-toggle-btn')) {
                closePopover();
            }
        });
    }

    bindEvents() {
        const unlockAudio = () => {
            this.audio.unlock();
        };
        window.addEventListener('pointerdown', unlockAudio, { passive: true });
        window.addEventListener('keydown', unlockAudio);
        window.addEventListener('touchstart', unlockAudio, { passive: true });
        this.bindAudioMixerUi();

        document.getElementById('btn-start-game').onclick = () => {
            this.audio.unlock();
            this.audio.playUi('confirm');
            this.refreshSetup();
            this.ui.showScreen('setup');
        };

        document.getElementById('btn-exit-game').onclick = async () => {
            if (!window.confirm('Keluar dari Pentastone dan tutup server game?')) {
                return;
            }

            const exitButton = document.getElementById('btn-exit-game');
            exitButton.disabled = true;
            exitButton.textContent = 'MENUTUP GAME...';

            try {
                await fetch('/api/exit', { method: 'POST' });
            } catch (_) {
                // The server may already have started shutting down.
            }

            document.body.innerHTML = `
                <div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;
                            background:#070914;color:#f1f5ff;font-family:Segoe UI,sans-serif;">
                    <h2>Pentastone telah ditutup.</h2>
                </div>
            `;
        };

        document.getElementById('btn-back-title').onclick = () => {
            this.voice.stop();
            this.audio.playUi('back');
            this.ui.showScreen('title');
        };

        document.getElementById('btn-confirm-setup').onclick = () => {
            this.audio.unlock();
            this.audio.playUi('confirm');
            const nameInput = document.getElementById('hero-name-input').value.trim();
            this.startNewCampaign(nameInput || 'Nova', this.selectedHero, this.selectedDifficulty);
        };

        document.getElementById('btn-start-practice').onclick = () => {
            this.audio.unlock();
            this.audio.playUi('confirm');
            const nameInput = document.getElementById('hero-name-input').value.trim();
            this.startPractice(nameInput || 'Nova', this.selectedHero);
        };

        document.getElementById('btn-close-planet').onclick = () => {
            this.audio.playUi('back');
            this.ui.hidePlanetCard();
        };

        window.addEventListener('message', (event) => {
            const mapFrame = document.getElementById('planet-map-frame');
            if (!mapFrame || event.source !== mapFrame.contentWindow || event.origin !== window.location.origin) {
                return;
            }
            if (!event.data) return;
            if (event.data.type === 'map-interact') {
                this.audio.unlock();
                if (!this.planetWarping && document.getElementById('screen-map')?.classList.contains('active')) {
                    this.audio.playBgm('map');
                }
                return;
            }
            if (event.data.type === 'map-meteor') {
                if (!this.planetWarping && document.getElementById('screen-map')?.classList.contains('active')) {
                    this.audio.playMeteorStreak();
                }
                return;
            }
            if (event.data.type === 'planet-warp-start') {
                this.audio.unlock();
                this.planetWarping = true;
                this.planetWarpSoundPlayedAt = performance.now();
                this.audio.stopBgm(0);
                this.audio.playPlanetEnterTransition();
                return;
            }
            if (event.data.type === 'planet-warp-cancel') {
                this.planetWarping = false;
                this.audio.stopPlanetEnterTransition();
                if (document.getElementById('screen-map')?.classList.contains('active')) {
                    this.audio.playBgm('map');
                }
                return;
            }
            if (event.data.type !== 'planet-selected') {
                return;
            }

            this.planetWarping = false;
            const realmId = Number(event.data.id);
            const realm = this.config.realms.find((candidate) => candidate.id === realmId);
            if (!realm) return;
            this.audio.unlock();
            if (this.ui.onSelectRealm) {
                this.ui.onSelectRealm(realm);
            } else if (this.state) {
                this.startRealmStages(realm);
            }
        });

        document.getElementById('btn-map-heal').onclick = () => {
            if (!this.state || this.state.potions.hp <= 0 || this.state.hp >= this.state.maxHp) {
                this.audio.playUi('error');
                return;
            }
            this.state.potions.hp -= 1;
            this.state.hp = Math.min(this.state.maxHp, this.state.hp + 60);
            this.audio.playPotion('hp');
            this.ui.updateMapHud(this.state, this.config);
        };

        document.getElementById('btn-map-restart').onclick = () => {
            this.voice.stop();
            this.audio.playUi('back');
            this.ui.showScreen('setup');
        };

        const toggleTouch = () => {
            this.audio.playUi('click');
            const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
            const current = this.touchModeOverride === null ? isTouchDevice : this.touchModeOverride;
            this.touchModeOverride = !current;
            this.syncTouchOverlay();
        };
        document.getElementById('btn-toggle-touch-map').onclick = toggleTouch;
        document.getElementById('btn-toggle-touch').onclick = toggleTouch;

        document.getElementById('btn-flee-battle').onclick = () => {
            this.audio.playUi('back');
            this.voice.stop();
            if (this.battle && this.battle.practiceMode) {
                this.stopBattleLoop();
                this.input.reset();
                this.battle = null;
                this.assets.stopStageVideo();
                this.refreshSetup();
                this.ui.showScreen('setup');
                return;
            }
            this.exitBattleToMap();
        };

        const openInfo = () => {
            this.audio.playUi('open');
            if (this.battle && !this.battle.ended) {
                this.battle.infoPaused = true;
                this.input.clearQueuedActions();
            }
            document.getElementById('info-modal').classList.remove('hidden');
        };
        const closeInfo = () => {
            this.audio.playUi('back');
            document.getElementById('info-modal').classList.add('hidden');
            this.input.clearQueuedActions();
            if (this.battle) {
                this.battle.infoPaused = false;
            }
        };
        document.getElementById('btn-info-title').onclick = openInfo;
        document.getElementById('btn-info-map').onclick = openInfo;
        document.getElementById('btn-info-battle').onclick = openInfo;
        document.getElementById('btn-close-info').onclick = closeInfo;
        document.getElementById('btn-close-info-bottom').onclick = closeInfo;

        window.addEventListener('keydown', (e) => {
            if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
            const key = e.key.toLowerCase();
            if (key === 'm') {
                const muted = this.audio.toggleMute();
                if (!muted) this.audio.playUi('click');
            } else if (key === 'h' && document.getElementById('screen-battle').classList.contains('active')) {
                document.querySelector('.battle-keyboard-controls')?.classList.toggle('is-collapsed');
            }
        });
    }

    refreshSetup() {
        this.ui.renderSetup(
            this.config,
            this.selectedDifficulty,
            this.selectedHero,
            (diffId) => { this.selectedDifficulty = diffId; this.refreshSetup(); },
            (heroId) => { this.selectedHero = heroId; this.refreshSetup(); }
        );
    }

    startNewCampaign(heroName, heroClassId, diffId) {
        const heroCfg = this.config.heroes.find((h) => h.id === heroClassId);
        this.state = {
            heroName,
            heroClass: heroClassId,
            motivation: heroCfg.motivation,
            difficulty: diffId,
            level: 1,
            exp: 0,
            nextExp: 100,
            maxHp: heroCfg.maxHp,
            hp: heroCfg.maxHp,
            maxMp: heroClassId === 'MAGE' ? heroCfg.maxMp : 0,
            mp: heroClassId === 'MAGE' ? heroCfg.maxMp : 0,
            attack: heroCfg.attack,
            defense: heroCfg.defense,
            speed: heroCfg.speed,
            potions: { hp: 3, mp: heroClassId === 'MAGE' ? 2 : 0 },
            collectedStones: [],
            clearedRealms: []
        };

        this.ui.hidePlanetCard();
        this.ui.updateMapHud(this.state, this.config);

        this.ui.playIntroCutscene(heroClassId, heroName, this.config, () => {
            this.ui.showScreen('map');
            this.ui.startSolarSystemMap(this.state, this.config, (realm) => this.startRealmStages(realm));
            this.syncTouchOverlay();
        });
    }

    startPractice(heroName, heroClassId) {
        const heroCfg = this.config.heroes.find((h) => h.id === heroClassId);
        this.state = {
            heroName,
            heroClass: heroClassId,
            motivation: heroCfg.motivation,
            difficulty: 'EASY',
            level: 1,
            exp: 0,
            nextExp: 100,
            maxHp: heroCfg.maxHp,
            hp: heroCfg.maxHp,
            maxMp: heroClassId === 'MAGE' ? heroCfg.maxMp : 0,
            mp: heroClassId === 'MAGE' ? heroCfg.maxMp : 0,
            attack: heroCfg.attack,
            defense: heroCfg.defense,
            speed: heroCfg.speed,
            potions: { hp: 999, mp: heroClassId === 'MAGE' ? 999 : 0 },
            collectedStones: [],
            clearedRealms: []
        };
        this.runStage(this.config.realms[0], 0, true);
    }

    syncTouchOverlay() {
        const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
        const show = this.touchModeOverride === null ? isTouchDevice : this.touchModeOverride;
        const el = document.getElementById('touch-controls');
        el.classList.toggle('hidden', !show);
        const battleScreen = document.getElementById('screen-battle');
        if (battleScreen) {
            battleScreen.classList.toggle('touch-active', show);
        }
        const meteorButton = document.querySelector('#touch-controls [data-action="meteor"]');
        meteorButton.classList.toggle('hidden', !this.battle || this.battle.player.heroClass !== 'MAGE');
        const hasMageMp = this.battle
            ? this.battle.player.heroClass === 'MAGE'
            : this.state && this.state.heroClass === 'MAGE';
        document.querySelector('#touch-controls [data-action="potionMp"]').classList.toggle('hidden', !hasMageMp);
        document.getElementById('btn-toggle-touch-map').textContent = `Mode Touch: ${show ? 'ON' : 'OFF'}`;
        if (this.state) {
            const potionCount = this.battle && this.battle.practiceMode ? '∞' : null;
            document.getElementById('touch-hp-cnt').textContent = potionCount || this.state.potions.hp;
            document.getElementById('touch-mp-cnt').textContent = potionCount || this.state.potions.mp;
        }
    }

    startRealmStages(realm) {
        if (!this.state || !realm) return;
        if (realm.requiresAllStones && this.state.collectedStones.length < 5) {
            this.planetWarping = false;
            const mapFrame = document.getElementById('planet-map-frame');
            mapFrame?.contentWindow?.setMapActive?.(true);
            return;
        }
        // Fallback transition audio if entered without 3D iframe warp-start
        if (performance.now() - this.planetWarpSoundPlayedAt > 3000) {
            this.audio.stopBgm(0);
            this.audio.playPlanetEnterTransition();
            this.planetWarpSoundPlayedAt = performance.now();
        }
        this.planetWarping = false;
        this.runStage(realm, 0).catch((err) => {
            console.error('Gagal memulai arena planet:', err);
            const mapFrame = document.getElementById('planet-map-frame');
            mapFrame?.contentWindow?.setMapActive?.(true);
        });
    }

    async runStage(realm, stageIndex, practiceMode = false) {
        if (this.assetsReadyPromise) {
            try {
                await this.assetsReadyPromise;
            } catch (err) {
                console.warn('Sebagian aset gagal dimuat, tetap melanjutkan ke arena:', err);
            }
        }
        this.input.reset();
        this.assets.playStageVideo(realm.id);
        const isBossStage = !practiceMode && stageIndex >= 2;
        const enemyCfg = practiceMode
            ? { ...realm.minions[0], name: 'TRAINING DUMMY', isBoss: false, finalBoss: false, maxPhases: 1 }
            : isBossStage
            ? { ...realm.boss, isBoss: true }
            : { ...(realm.minions[stageIndex] || realm.minions[0]), isBoss: false, finalBoss: false, maxPhases: 1 };

        const diffCfg = this.config.difficulties.find((d) => d.id === this.state.difficulty);
        const extremeScale = diffCfg.id === 'EXTREME' ? 1 + (realm.id - 1) * 0.14 : 1;

        const player = new Fighter({
            name: this.state.heroName,
            isPlayer: true,
            heroClass: this.state.heroClass,
            maxHp: this.state.maxHp,
            hp: this.state.hp,
            maxMp: this.state.maxMp,
            mp: this.state.mp,
            attack: this.state.attack,
            defense: this.state.defense,
            speed: this.state.speed,
            stones: [...this.state.collectedStones],
            x: 280,
            facing: 1
        });

        const enemy = new Fighter({
            name: enemyCfg.name,
            isPlayer: false,
            realmId: realm.id,
            isBoss: enemyCfg.isBoss,
            isFinalBoss: enemyCfg.finalBoss,
            maxPhases: enemyCfg.maxPhases || 1,
            maxHp: practiceMode ? 2500 : Math.round(enemyCfg.maxHp * diffCfg.enemyHpMultiplier * extremeScale),
            maxMp: 100,
            attack: practiceMode ? 0 : Math.round(enemyCfg.attack * diffCfg.enemyAtkMultiplier * extremeScale),
            defense: practiceMode ? 0 : enemyCfg.defense,
            speed: enemyCfg.speed,
            x: ARENA_WIDTH - 280,
            facing: -1,
            spawnAnim: !practiceMode
        });

        const combat = new CombatSystem();
        const ai = new EnemyAI(diffCfg, realm.id);
        const cinematic = new CinematicController();
        const safeCreateUltimate = (factory, label) => {
            try {
                return factory();
            } catch (err) {
                console.warn(`Ultimate ${label} tidak tersedia (aset belum siap):`, err.message);
                return null;
            }
        };
        const warriorUltimate = player.heroClass === 'WARRIOR'
            ? safeCreateUltimate(() => createWarriorUltimate(this.assets.get('warrior_titan_ultimate'), 0.72), 'Warrior')
            : null;
        const mageMeteor = player.heroClass === 'MAGE'
            ? safeCreateUltimate(() => createMageMeteor(this.assets.get('mage_meteor'), 1), 'Mage Meteor')
            : null;
        const assassinUltimate = player.heroClass === 'ASSASSIN'
            ? createAssassinUltimate()
            : null;
        const paladinUltimate = player.heroClass === 'PALADIN'
            ? safeCreateUltimate(() => createPaladinUltimate(this.assets.get('paladin_ultimate_sprite')), 'Paladin')
            : null;

        this.battle = {
            realm,
            stageIndex,
            enemyCfg,
            player,
            enemy,
            combat,
            ai,
            cinematic,
            warriorUltimate,
            mageMeteor,
            assassinUltimate,
            paladinUltimate,
            timer: 99,
            paused: true,
            ended: false,
            practiceMode,
            config: this.config,
            state: this.state
        };

        combat.onFireball = () => {
            this.audio.playFireball();
        };
        combat.onParry = (defender) => {
            this.audio.playHit('parry');
            this.audio.playBattleVoice(defender, 'parry');
            if (defender.isPlayer) {
                this.voice.speakBattleCallout(defender.heroClass, 'parry');
            }
        };
        combat.onBlock = () => {
            this.audio.playHit('block');
        };
        combat.onHit = ({ defender, attackState, isComboFinisher, unblockable }) => {
            const hitKind = attackState === 'special'
                ? 'special'
                : (attackState === 'heavy' ? 'heavy' : (isComboFinisher ? 'finisher' : 'light'));
            this.audio.playHit(hitKind, { unblockable });
            this.audio.playBattleVoice(defender, 'hurt');
        };
        combat.onKo = (defender, attacker, meta = {}) => {
            this.audio.playHit('ko');
            this.audio.playBattleVoice(defender, 'ko');
            if (defender.isPlayer) {
                this.voice.speakBattleCallout(defender.heroClass, 'ko');
            }
            this.triggerBattleKoSequence(defender, attacker, meta);
        };
        combat.onPhaseTwoTriggered = () => {
            this.battle.paused = true;
            this.audio.playBanner('phase2');
            this.audio.playBgm('boss_phase2', realm.id);
            this.voice.speakBossLine(
                realm.id,
                'Kekuatan lima batu takkan cukup menghentikan kehampaan!',
                enemy.isFinalBoss
            );
            this.showOverlay(
                'FASE 2: COSMIC ENRAGED!',
                `${enemy.name} MELEPASKAN SINGULARITAS!`,
                `"Kekuatan lima batu takkan cukup menghentikan kehampaan!"\nSerangan & kecepatan ${enemy.name} meningkat drastis!`,
                () => { this.battle.paused = false; }
            );
        };

        ai.onAttackStart = (en, type, unblockable) => {
            this.audio.playAttackSwing(null, type, { isBoss: en.isBoss, realmId: en.realmId, unblockable });
            this.audio.playBattleVoice(en, type);
        };
        ai.onDash = (en) => {
            this.audio.playMove('dash', { isBoss: en.isBoss });
        };

        this.ui.showScreen('battle');
        this.audio.playBgm(isBossStage ? 'boss' : 'battle', realm.id);
        document.getElementById('btn-flee-battle').textContent = practiceMode ? 'Keluar Latihan' : 'Mundur ke Peta';
        this.syncTouchOverlay();
        this.startBattleLoop();

        if (practiceMode) {
            const practiceHero = this.config.heroes.find((hero) => hero.id === this.state.heroClass);
            this.showOverlay(
                'MODE LATIHAN',
                `UJI GERAKAN ${practiceHero.title.toUpperCase()}`,
                'Dummy tidak menyerang. HP dan MP pulih otomatis, dan potion tidak akan habis.',
                () => { this.battle.paused = false; },
                'MULAI LATIHAN'
            );
        } else if (isBossStage) {
            this.audio.playBanner('boss_warning');
            const preLine = enemyCfg.finalBoss
                ? `${this.state.heroName}: "${this.state.motivation}"\n\n${enemy.name}: "Datanglah, Cosmic Guardian. Saksikan akhir dari segala realitas!"`
                : `${enemy.name} menghadang di ${realm.name}!`;
            if (enemyCfg.finalBoss) {
                if (this.voiceEngine.hasClip(player.heroClass, 'ultimate_line')) {
                    this.voice.speakSignaturePreview(player.heroClass);
                } else {
                    this.voice.speakBossLine(6, 'Datanglah, Cosmic Guardian. Saksikan akhir dari segala realitas!', true);
                }
            } else {
                this.audio.playBattleVoice(enemy, 'enrage');
            }
            this.showOverlay(
                `STAGE 3 / 3 — ${realm.name.toUpperCase()}`,
                'WARNING: GUARDIAN BOSS APPROACHING!',
                preLine,
                () => { this.battle.paused = false; }
            );
        } else {
            this.showOverlay(
                `STAGE ${stageIndex + 1} / 3 — ${realm.name.toUpperCase()}`,
                `GELOMBANG MINION: ${enemy.name}`,
                `Kalahkan ${enemy.name} untuk membuka jalan menuju Guardian Boss!`,
                () => { this.battle.paused = false; }
            );
        }
    }

    showOverlay(badge, title, text, onContinue, btnLabel = 'LANJUTKAN', options = null) {
        const ov = document.getElementById('battle-overlay');
        document.getElementById('overlay-badge').textContent = badge;
        document.getElementById('overlay-title').textContent = title;
        document.getElementById('overlay-text').textContent = text;

        const stoneCard = document.getElementById('overlay-stone-card');
        if (stoneCard) {
            const reward = options?.stoneReward || null;
            if (reward && reward.stone) {
                const st = reward.stone;
                const color = STONE_COLORS[st.id] || '#ffd166';
                stoneCard.style.setProperty('--stone-color', color);
                const stoneSprite = this.assets.getSprite(`title_stone_${st.id}`);
                const imgEl = document.getElementById('overlay-stone-img');
                if (imgEl) {
                    imgEl.src = stoneSprite ? stoneSprite.toDataURL('image/png') : st.image;
                    imgEl.alt = st.name;
                }
                const progressEl = document.getElementById('overlay-stone-progress');
                if (progressEl) {
                    const count = reward.collectedCount ?? 1;
                    const total = reward.totalStones ?? 5;
                    progressEl.textContent = count >= total
                        ? `${count} / ${total} BATU • SINGULARITY THRONE TERBUKA!`
                        : `${count} / ${total} BATU KOSMIK TERKUMPUL`;
                }
                const nameEl = document.getElementById('overlay-stone-name');
                if (nameEl) nameEl.textContent = st.name;
                const tagEl = document.getElementById('overlay-stone-tag');
                if (tagEl) tagEl.textContent = st.buffTag || 'BUFF KOSMIK AKTIF';
                const listEl = document.getElementById('overlay-stone-effects');
                if (listEl) {
                    const effects = Array.isArray(st.buffEffects) && st.buffEffects.length > 0
                        ? st.buffEffects
                        : [st.buffSummary || st.description, 'Bonus Permanen Batu: +20 Max HP, +11 ATK, +3 DEF'];
                    listEl.innerHTML = effects.map((line) => `<li>${line}</li>`).join('');
                }
                stoneCard.classList.remove('hidden');
            } else {
                stoneCard.classList.add('hidden');
            }
        }

        const btn = document.getElementById('btn-overlay-continue');
        btn.textContent = btnLabel;
        btn.onclick = () => {
            this.audio.unlock();
            this.audio.playUi('confirm');
            this.voice.stop();
            ov.classList.add('hidden');
            stoneCard?.classList.add('hidden');
            this.input.clearQueuedActions();
            if (onContinue) onContinue();
        };
        ov.classList.remove('hidden');
    }

    stopBattleLoop() {
        if (this.battleAnimId) {
            cancelAnimationFrame(this.battleAnimId);
            this.battleAnimId = null;
        }
        if (this.battleResizeHandler) {
            window.removeEventListener('resize', this.battleResizeHandler);
            this.battleResizeHandler = null;
        }
        this.battle?.assassinUltimate?.interrupt?.();
        this.battle?.paladinUltimate?.interrupt?.();
        this.battle?.cinematic?.reset();
        document.getElementById('battle-overlay')?.classList.add('hidden');
        document.getElementById('overlay-stone-card')?.classList.add('hidden');
    }

    startBattleLoop() {
        const canvas = document.getElementById('battle-canvas');
        const ctx = canvas.getContext('2d');
        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const width = Math.max(1, window.innerWidth);
            const height = Math.max(1, window.innerHeight);
            const backingW = Math.round(width * dpr);
            const backingH = Math.round(height * dpr);
            if (canvas.width !== backingW || canvas.height !== backingH) {
                canvas.width = backingW;
                canvas.height = backingH;
            }
            this.battleViewport = { width, height, dpr };
        };
        resize();
        if (this.battleResizeHandler) {
            window.removeEventListener('resize', this.battleResizeHandler);
        }
        this.battleResizeHandler = resize;
        window.addEventListener('resize', resize);

        if (this.battleAnimId) cancelAnimationFrame(this.battleAnimId);
        this.lastFrameTime = performance.now();

        const battleScreen = document.getElementById('screen-battle');
        const tick = (now) => {
            if (!this.battle || !battleScreen || !battleScreen.classList.contains('active')) {
                this.battleAnimId = null;
                return;
            }
            const rawDt = Math.min(0.05, Math.max(0, (now - this.lastFrameTime) / 1000));
            this.lastFrameTime = now;

            this.updateBattle(rawDt);
            if (this.battle) {
                this.renderer.render(ctx, canvas, this.battle, this.battleViewport);
            }
            if (this.battle && battleScreen.classList.contains('active')) {
                this.battleAnimId = requestAnimationFrame(tick);
            } else {
                this.battleAnimId = null;
            }
        };
        this.battleAnimId = requestAnimationFrame(tick);
    }

    triggerBattleKoSequence(defender, attacker, meta = {}) {
        const b = this.battle;
        if (!b || b.ended || !b.cinematic || b.cinematic.isKoActive()) return;

        // Ensure defeated fighter enters knockback KO state cleanly even if triggered outside resolveHit
        if (defender.state !== 'ko') {
            defender.state = 'ko';
            defender.stateTimer = 99;
            defender.paladinUltimateRotation = 0;
            const knockDir = attacker ? (defender.x >= attacker.x ? 1 : -1) : -defender.facing;
            defender.vx = knockDir * (defender.isBoss ? 360 : 410);
            defender.vy = defender.isBoss ? -385 : -430;
        }

        const isUltimateFinish = meta.attackState === 'special'
            || b.cinematic.mode === 'ultimate'
            || Boolean(b.warriorUltimate?.active || b.mageMeteor?.active || b.assassinUltimate?.active || b.paladinUltimate?.active);

        this.input.clearQueuedActions();
        if (!b.practiceMode) {
            // Stop looping in-game battle music cleanly as soon as enemy or player dies
            this.audio.stopBgm(0.35);
        }

        b.cinematic.triggerKo({
            defender,
            attacker,
            isBoss: Boolean(!defender.isPlayer && defender.isBoss),
            isFinalBoss: Boolean(!defender.isPlayer && defender.isFinalBoss),
            isUltimateFinish,
            practiceMode: Boolean(b.practiceMode),
            onComplete: () => {
                if (!this.battle || this.battle !== b || b.ended) return;
                if (b.practiceMode) {
                    // Clean Practice Mode dummy revive after watching full KO fall
                    const dummy = b.enemy;
                    dummy.hp = dummy.maxHp;
                    dummy.delayedHp = dummy.maxHp;
                    dummy.state = 'idle';
                    dummy.stateTimer = 0;
                    dummy.vx = 0;
                    dummy.vy = 0;
                    dummy.y = 585;
                    dummy.koBounced = false;
                    dummy.koBounceCount = 0;
                    dummy.koGrounded = false;
                    dummy.koRestTimer = 0;
                    dummy.koFallAngle = 0;
                    dummy.paladinUltimateRotation = 0;
                    b.player.victoryMode = false;
                    b.combat.spawnShockwave(dummy.x, dummy.y - 70, '#38bdf8', 110, 4, 0.30);
                    b.combat.spawnText(dummy.x, dummy.y - dummy.height - 20, 'DUMMY REVIVED', '#38bdf8');
                    return;
                }
                if (defender === b.enemy) {
                    this.handleStageWin();
                } else {
                    this.handleBattleLose();
                }
            }
        });
    }

    updateBattle(rawDt) {
        const b = this.battle;
        const { player, enemy, combat, ai, cinematic } = b;

        if (b.paused || b.infoPaused || b.ended) {
            this.input.clearQueuedActions();
            return;
        }

        const { rawDt: clampedRawDt, simDt } = cinematic
            ? cinematic.update(rawDt, combat.hitStop)
            : { rawDt, simDt: combat.hitStop > 0 ? 0 : rawDt };

        combat.updateEffects(clampedRawDt, simDt);
        if (combat.hitStop > 0 || simDt <= 0) {
            if (cinematic?.isInputLocked()) this.input.clearQueuedActions();
            return;
        }

        const dt = simDt;

        if (!b.practiceMode && !cinematic?.isTimerFrozen()) {
            b.timer = Math.max(0, b.timer - clampedRawDt);
        }

        const inputLocked = Boolean(cinematic?.isInputLocked());

        // Process player inputs (locked immediately once KO sequence begins)
        const actions = inputLocked ? (this.input.clearQueuedActions(), []) : this.input.consumeActions();
        for (const act of actions) {
            if (act.type === 'light' || act.type === 'heavy' || act.type === 'special') {
                if (act.type === 'special' && player.heroClass === 'WARRIOR' && b.warriorUltimate?.active) {
                    continue;
                }
                if (act.type === 'special' && player.heroClass === 'ASSASSIN' && b.assassinUltimate?.active) {
                    continue;
                }
                if (act.type === 'special' && player.heroClass === 'PALADIN' && b.paladinUltimate?.active) {
                    continue;
                }
                if (act.type === 'special' && player.heroClass !== 'MAGE'
                    && (enemy.state === 'spawning' || enemy.state === 'ko')) {
                    continue;
                }
                const attackStarted = player.startAttack(act.type, false);
                if (attackStarted) {
                    this.audio.playAttackSwing(player.heroClass, act.type, { comboStep: player.comboStep });
                    this.audio.playBattleVoice(player, act.type);
                }
                if (attackStarted && act.type === 'special' && player.heroClass === 'MAGE') {
                    this.voice.speakBattleCallout('MAGE', 'special');
                    combat.spawnFireball(player);
                    cinematic?.triggerUltimate({
                        hero: player,
                        enemy,
                        profileKey: 'MAGE'
                    });
                } else if (attackStarted && act.type === 'special' && player.heroClass === 'WARRIOR' && b.warriorUltimate) {
                    this.voice.speakBattleCallout('WARRIOR', 'special');
                    const targetX = enemy.x;
                    const attackFacing = player.facing;
                    const started = b.warriorUltimate.start(player.x, player.y, attackFacing, targetX, () => {
                        const hurtbox = enemy.getHurtbox();
                        if (!hurtbox) return;
                        combat.resolveHit(player, enemy, {
                            hitbox: {
                                x: targetX - 160,
                                y: hurtbox.y - 16,
                                w: 320,
                                h: hurtbox.h + 32
                            },
                            attackState: 'special',
                            attackFacing,
                            attackUnblockable: false,
                            markAttackHit: false,
                            hitColor: '#b46bff'
                        });
                    }, (phase) => this.audio.playUltimateEvent('WARRIOR', phase));
                    if (started) {
                        cinematic?.triggerUltimate({
                            hero: player,
                            enemy,
                            profileKey: 'WARRIOR',
                            targetFocusGetter: () => ({ x: (player.x * 0.35 + targetX * 0.65), y: player.y - 120 })
                        });
                    }
                } else if (attackStarted && act.type === 'special' && player.heroClass === 'ASSASSIN' && b.assassinUltimate) {
                    this.voice.speakBattleCallout('ASSASSIN', 'special');
                    const started = b.assassinUltimate.start(player, enemy, (attackFacing) => {
                        const hurtbox = enemy.getHurtbox();
                        if (!hurtbox) return;
                        combat.resolveHit(player, enemy, {
                            hitbox: {
                                x: hurtbox.x - 18,
                                y: hurtbox.y - 18,
                                w: hurtbox.w + 36,
                                h: hurtbox.h + 36
                            },
                            attackState: 'special',
                            attackFacing,
                            attackUnblockable: false,
                            markAttackHit: false,
                            hitColor: '#8b5cf6',
                            damageMultiplier: 0.7
                        });
                        if (player.state === 'hitstun') {
                            b.assassinUltimate.interrupt();
                        }
                    }, (phase) => this.audio.playUltimateEvent('ASSASSIN', phase));
                    if (started) {
                        cinematic?.triggerUltimate({
                            hero: player,
                            enemy,
                            profileKey: 'ASSASSIN',
                            targetFocusGetter: () => ({ x: enemy.x, y: enemy.y - 105 })
                        });
                    }
                } else if (attackStarted && act.type === 'special' && player.heroClass === 'PALADIN' && b.paladinUltimate) {
                    this.voice.speakBattleCallout('PALADIN', 'special');
                    const started = b.paladinUltimate.start(player, enemy, () => {
                        const hurtbox = enemy.getHurtbox();
                        if (!hurtbox) return;
                        const damageMultiplier = (PALADIN_FALL_DAMAGE + enemy.defense * 0.45)
                            / Math.max(1, player.getEffectiveAttack());
                        combat.resolveHit(player, enemy, {
                            hitbox: {
                                x: hurtbox.x - 24,
                                y: hurtbox.y - 20,
                                w: hurtbox.w + 48,
                                h: hurtbox.h + 40
                            },
                            attackState: 'special',
                            attackFacing: player.facing,
                            attackUnblockable: false,
                            markAttackHit: false,
                            hitColor: '#ffd66b',
                            damageMultiplier
                        });
                        combat.spawnText(enemy.x, enemy.y - enemy.height - 44, 'FALL DAMAGE', '#ff5a4d');
                        if (player.state === 'hitstun' || enemy.state === 'ko') {
                            b.paladinUltimate.interrupt();
                        }
                    }, (freezeDuration) => {
                        combat.hitStop = Math.max(combat.hitStop, freezeDuration);
                    }, (phase) => this.audio.playUltimateEvent('PALADIN', phase));
                    if (started) {
                        cinematic?.triggerUltimate({
                            hero: player,
                            enemy,
                            profileKey: 'PALADIN',
                            targetFocusGetter: () => ({
                                x: (player.x * 0.4 + enemy.x * 0.6),
                                y: Math.min(player.y - 110, enemy.y - 80)
                            })
                        });
                    }
                }
            } else if (act.type === 'dash') {
                const dir = act.dir || (this.input.getMoveX() || player.facing);
                if (player.startDash(dir)) {
                    this.audio.playMove('dash', { heroClass: player.heroClass });
                    combat.spawnFloorDust(player.x, player.y, 9, dir, 1.15);
                }
            } else if (act.type === 'meteor' && player.heroClass === 'MAGE'
                && b.mageMeteor && !b.mageMeteor.active && player.canAct()
                && player.mp >= MAGE_METEOR_MP_COST) {
                const targetX = enemy.x;
                const attackFacing = player.facing;
                const started = b.mageMeteor.start(targetX, player.y, attackFacing, () => {
                    const hurtbox = enemy.getHurtbox();
                    if (!hurtbox) return;
                    combat.resolveHit(player, enemy, {
                        hitbox: {
                            x: targetX - 180,
                            y: hurtbox.y - 24,
                            w: 360,
                            h: hurtbox.h + 48
                        },
                        attackState: 'special',
                        attackFacing,
                        attackUnblockable: false,
                        markAttackHit: false,
                        hitColor: '#b46bff'
                    });
                }, (phase) => this.audio.playUltimateEvent('MAGE', phase));
                if (started) {
                    player.mp -= MAGE_METEOR_MP_COST;
                    this.audio.playBattleVoice(player, 'special');
                    this.voice.speakBattleCallout('MAGE', 'meteor');
                    combat.spawnText(player.x, player.y - player.height - 18, `METEOR -${MAGE_METEOR_MP_COST} MP`, '#c58bff');
                    cinematic?.triggerUltimate({
                        hero: player,
                        enemy,
                        profileKey: 'MAGE_METEOR',
                        targetFocusGetter: () => ({ x: targetX, y: player.y - 125 })
                    });
                }
            } else if (act.type === 'potionHp' && (b.practiceMode || this.state.potions.hp > 0) && player.hp < player.maxHp) {
                if (!b.practiceMode) this.state.potions.hp -= 1;
                player.hp = Math.min(player.maxHp, player.hp + 60);
                this.audio.playPotion('hp');
                combat.spawnText(player.x, player.y - player.height - 14, '+60 HP', '#10b981');
                this.syncTouchOverlay();
            } else if (act.type === 'potionMp' && player.heroClass === 'MAGE'
                && (b.practiceMode || this.state.potions.mp > 0) && player.mp < player.maxMp) {
                if (!b.practiceMode) this.state.potions.mp -= 1;
                player.mp = Math.min(player.maxMp, player.mp + 40);
                this.audio.playPotion('mp');
                combat.spawnText(player.x, player.y - player.height - 14, '+40 MP', '#38bdf8');
                this.syncTouchOverlay();
            }
        }

        if (!inputLocked && (player.canAct() || player.state === 'block')) {
            if (this.input.isBlockHeld()) {
                player.startBlock();
            } else if (this.input.isCrouchHeld() && player.isGrounded()) {
                player.state = 'crouch';
                player.moveHorizontal(0, dt);
            } else {
                const mx = this.input.getMoveX();
                player.moveHorizontal(mx, dt);
                if (mx !== 0) {
                    if (player.isGrounded()) {
                        player.state = 'walk';
                    }
                } else if (player.isGrounded() && Math.abs(player.vx) < 10) {
                    player.state = 'idle';
                }
                if (this.input.isJumpHeld() && player.jump()) {
                    this.audio.playMove('jump', { heroClass: player.heroClass });
                    combat.spawnFloorDust(player.x, player.y, 7, 0, 1.05);
                }
            }
        } else if (inputLocked && player.state !== 'ko' && player.isGrounded()) {
            // Smoothly decelerate victorious player during KO sequence
            player.moveHorizontal(0, dt);
            if (Math.abs(player.vx) < 12 && player.canAct()) {
                player.state = 'idle';
            }
        }

        if (!b.practiceMode && !inputLocked) {
            ai.update(dt, enemy, player);
        } else if (inputLocked && enemy.state !== 'ko' && enemy.isGrounded()) {
            enemy.moveHorizontal(0, dt);
            if (Math.abs(enemy.vx) < 12 && enemy.canAct()) {
                enemy.state = 'idle';
            }
        }

        player.update(dt, enemy);
        enemy.update(dt, player);

        // KO ground-slam dust burst, shockwave ring, floor skid dust, and camera thud shake
        for (const f of [player, enemy]) {
            if (f.justKoImpacted) {
                const str = f.koImpactStrength || 0.8;
                combat.spawnFloorDust(f.x, f.y, Math.round(12 + str * 14), 0, 1.2 + str * 0.6);
                combat.spawnShockwave(f.x, f.y - 4, f.isPlayer ? '#fb7185' : '#fde047', 85 + str * 75, 4 + str * 2.5, 0.34);
                combat.shakeTimer = Math.max(combat.shakeTimer, 0.14 + str * 0.08);
                combat.shakeMagnitude = Math.max(combat.shakeMagnitude, 5 + str * 5);
                this.audio.playMove('land', { heroClass: f.heroClass, isBoss: f.isBoss, impact: 1.35 * str });
            } else if (f.justKoSkidded) {
                combat.spawnFloorDust(f.x, f.y, 2, Math.sign(f.vx) || 1, 0.85);
            }
        }

        if (b.practiceMode) {
            if (player.heroClass === 'MAGE') {
                player.mp = Math.min(player.maxMp, player.mp + 45 * dt);
            }
            if (player.hp <= 0) {
                player.hp = player.maxHp;
                player.state = 'idle';
                player.stateTimer = 0;
                player.vx = 0;
                player.vy = 0;
            }
        }
        if (b.warriorUltimate) {
            b.warriorUltimate.update(dt);
        }
        if (b.mageMeteor) {
            b.mageMeteor.update(dt);
        }
        if (b.assassinUltimate) {
            b.assassinUltimate.update(dt);
        }
        if (b.paladinUltimate) {
            b.paladinUltimate.update(dt);
        }
        combat.updateProjectiles(dt);
        if (player.justStepped) {
            this.audio.playMove('step', { heroClass: player.heroClass });
            combat.spawnFloorDust(player.x, player.y, 3, player.stepDir, 0.78);
        }
        if (enemy.justStepped) {
            this.audio.playMove('step', { isBoss: enemy.isBoss });
            combat.spawnFloorDust(enemy.x, enemy.y, 3, enemy.stepDir, enemy.isBoss ? 1.05 : 0.8);
        }
        if (player.justSkidded) {
            this.audio.playMove('skid', { heroClass: player.heroClass });
            combat.spawnFloorDust(player.x, player.y, 6, Math.sign(player.vx) || player.facing, 1.05);
        }
        if (player.justLanded && !player.justKoImpacted) {
            const impact = player.landingImpact || 1;
            this.audio.playMove('land', { heroClass: player.heroClass, impact });
            combat.spawnFloorDust(player.x, player.y, Math.round(6 + impact * 5), 0, impact);
        }
        if (enemy.justLanded && !enemy.justKoImpacted) {
            const impact = enemy.landingImpact || 1;
            this.audio.playMove('land', { isBoss: enemy.isBoss, impact });
            combat.spawnFloorDust(enemy.x, enemy.y, Math.round(6 + impact * 6), 0, enemy.isBoss ? impact * 1.25 : impact);
            if (enemy.isBoss && impact > 0.75) {
                combat.shakeTimer = Math.max(combat.shakeTimer, 0.12);
                combat.shakeMagnitude = Math.max(combat.shakeMagnitude, 4.5);
            }
        }

        if (!inputLocked) {
            combat.resolveProjectileHits(enemy);
            if (!cinematic?.isKoActive()) {
                combat.resolveHit(player, enemy);
            }
            if (!cinematic?.isKoActive()) {
                combat.resolveHit(enemy, player);
            }
        }

        // Guarded fallback KO trigger (if HP hit 0 outside resolveHit, or round timer expired)
        if (!cinematic?.isKoActive()) {
            if (enemy.hp <= 0) {
                this.triggerBattleKoSequence(enemy, player, {});
            } else if (!b.practiceMode && player.hp <= 0) {
                this.triggerBattleKoSequence(player, enemy, {});
            } else if (!b.practiceMode && b.timer <= 0) {
                this.handleBattleLose();
            }
        }
    }

    handleStageWin() {
        const b = this.battle;
        b.ended = true;
        b.player.triggerVictory();
        this.state.hp = Math.max(1, Math.round(b.player.hp));
        this.state.mp = b.player.heroClass === 'MAGE' ? Math.round(b.player.mp) : 0;

        const diffCfg = this.config.difficulties.find((d) => d.id === this.state.difficulty);
        if (Math.random() < Math.min(1, 0.55 * diffCfg.dropRateMultiplier)) {
            this.state.potions.hp += 1;
        }

        // Gain EXP & level up
        let leveledUp = false;
        this.state.exp += b.enemyCfg?.expReward ?? (b.stageIndex >= 2 ? 120 : 45);
        while (this.state.exp >= this.state.nextExp) {
            leveledUp = true;
            this.state.exp -= this.state.nextExp;
            this.state.level += 1;
            this.state.nextExp = Math.round(this.state.nextExp * 1.5);
            this.state.maxHp += 25;
            if (this.state.heroClass === 'MAGE') {
                this.state.maxMp += 15;
            }
            this.state.attack += 6;
            this.state.defense += 4;
            this.state.speed += 2;
            this.state.hp = this.state.maxHp;
            this.state.mp = this.state.heroClass === 'MAGE' ? this.state.maxMp : 0;
        }

        if (b.stageIndex < 2) {
            this.audio.playBanner(leveledUp ? 'level_up' : 'victory');
            this.audio.playBattleVoice(b.player, 'victory');
            this.showOverlay(
                `STAGE ${b.stageIndex + 1} SELESAI`,
                `${b.enemy.name} KALAH!`,
                'Bersiap menghadapi gelombang berikutnya...',
                () => this.runStage(b.realm, b.stageIndex + 1)
            );
            return;
        }

        this.assets.stopStageVideo();

        // Boss defeated!
        if (!this.state.clearedRealms.includes(b.realm.id)) {
            this.state.clearedRealms.push(b.realm.id);
        }

        if (b.realm.stoneId && !this.state.collectedStones.includes(b.realm.stoneId)) {
            this.state.collectedStones.push(b.realm.stoneId);
            this.state.maxHp += 20;
            this.state.hp = Math.min(this.state.maxHp, this.state.hp + 20);
            this.state.attack += 5;
            this.state.defense += 3;
            const st = this.config.stones.find((s) => s.id === b.realm.stoneId);
            this.audio.playBanner('stone');
            this.voice.speakBattleCallout(b.player.heroClass, 'victory');
            const totalStones = this.config.stones.length || 5;
            const collectedCount = this.state.collectedStones.length;
            const unlockNote = collectedCount >= totalStones
                ? 'Segel The Singularity Throne (Planet 6) kini terbuka!'
                : 'Klik ikon batu di HUD Tata Surya kapan saja untuk meninjau buff aktif Anda.';
            this.showOverlay(
                'COSMIC STONE DIPEROLEH!',
                `${st.name.toUpperCase()} BERSINAR!`,
                `${st.description}\n${unlockNote}`,
                () => this.exitBattleToMap(),
                'KEMBALI KE PETA',
                {
                    stoneReward: {
                        stone: st,
                        collectedCount,
                        totalStones
                    }
                }
            );
        } else if (b.realm.id === 6) {
            this.audio.playBanner('victory');
            this.voice.speakBattleCallout(b.player.heroClass, 'victory');
            this.showOverlay(
                'KEMENANGAN KOSMIK PARIPURNA!',
                'OBLIVION SOVEREIGN TELAH DIKALAHKAN!',
                `${this.state.heroName}: "${this.state.motivation}"\n\nKeseimbangan alam semesta telah pulih selamanya!`,
                () => {
                    this.stopBattleLoop();
                    this.input.reset();
                    this.battle = null;
                    this.ui.showScreen('setup');
                },
                'MAIN LAGI'
            );
        } else {
            this.audio.playBanner('victory');
            this.voice.speakBattleCallout(b.player.heroClass, 'victory');
            this.exitBattleToMap();
        }
    }

    handleBattleLose() {
        this.battle.ended = true;
        this.audio.stopBgm(0.25);
        this.assets.stopStageVideo();
        this.input.reset();
        this.audio.playBanner('defeat');
        this.showOverlay(
            'GAME OVER',
            'JIWA KOSMIK GUGUR',
            'Anda kalah dalam pertarungan. Kembali ke pemilihan karakter untuk mencoba lagi.',
            () => {
                this.stopBattleLoop();
                this.battle = null;
                this.ui.showScreen('setup');
            },
            'COBA LAGI'
        );
    }

    exitBattleToMap() {
        this.planetWarping = false;
        this.audio.stopPlanetEnterTransition();
        this.stopBattleLoop();
        this.voice.stop();
        this.input.reset();
        this.battle = null;
        this.assets.stopStageVideo();
        this.ui.updateMapHud(this.state, this.config);
        this.ui.showScreen('map');
    }
}

window.addEventListener('DOMContentLoaded', () => {
    const app = new PentastoneApp();
    app.init().catch((err) => console.error('Gagal inisialisasi Pentastone:', err));
});
