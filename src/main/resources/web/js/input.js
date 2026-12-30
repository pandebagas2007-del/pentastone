/**
 * Kontrol Dual-Mode:
 * - Desktop Keyboard: W/A/S/D, Double-tap A/D atau Shift (Dash), J/K/L/U/I, 1/2
 * - Mobile Multi-Touch: Virtual Joystick (kiri bawah) + tombol aksi sirkular (kanan bawah)
 */
export class DualInput {
    constructor() {
        this.keys = new Set();
        this.queuedActions = [];
        this.lastTapKey = null;
        this.lastTapTime = 0;

        this.joyX = 0;
        this.joyY = 0;
        this.joyTouchId = null;
        this.touchBlockHeld = false;

        this.bindKeyboard();
        this.bindTouchControls();
    }

    _isBattleInputActive() {
        const battle = document.getElementById('screen-battle');
        if (!battle || !battle.classList.contains('active')) return false;
        const infoModal = document.getElementById('info-modal');
        if (infoModal && !infoModal.classList.contains('hidden')) return false;
        const battleOverlay = document.getElementById('battle-overlay');
        if (battleOverlay && !battleOverlay.classList.contains('hidden')) return false;
        return true;
    }

    bindKeyboard() {
        window.addEventListener('keydown', (e) => {
            if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (!this._isBattleInputActive()) return;
            const k = e.key.toLowerCase();
            if (!this.keys.has(k)) {
                this.keys.add(k);
                const now = performance.now();
                if ((k === 'a' || k === 'd') && this.lastTapKey === k && now - this.lastTapTime < 260) {
                    this.queuedActions.push({ type: 'dash', dir: k === 'd' ? 1 : -1 });
                    this.lastTapKey = null;
                } else if (k === 'a' || k === 'd') {
                    this.lastTapKey = k;
                    this.lastTapTime = now;
                }

                if (k === 'shift') this.queuedActions.push({ type: 'dash' });
                if (k === 'j') this.queuedActions.push({ type: 'light' });
                if (k === 'k') this.queuedActions.push({ type: 'heavy' });
                if (k === 'l') this.queuedActions.push({ type: 'special' });
                if (k === 'i') this.queuedActions.push({ type: 'meteor' });
                if (k === '1') this.queuedActions.push({ type: 'potionHp' });
                if (k === '2') this.queuedActions.push({ type: 'potionMp' });
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys.delete(e.key.toLowerCase());
        });

        window.addEventListener('blur', () => this.reset());
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.reset();
        });
    }

    bindTouchControls() {
        const joyBase = document.getElementById('virtual-joystick');
        const joyKnob = document.getElementById('joystick-knob');
        if (joyBase && joyKnob) {
            const updateJoy = (touch) => {
                const rect = joyBase.getBoundingClientRect();
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;
                const maxDist = rect.width * 0.36;
                let dx = touch.clientX - cx;
                let dy = touch.clientY - cy;
                const dist = Math.hypot(dx, dy);
                if (dist > maxDist) {
                    dx = (dx / dist) * maxDist;
                    dy = (dy / dist) * maxDist;
                }
                joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
                this.joyX = dx / maxDist;
                this.joyY = dy / maxDist;
            };

            joyBase.addEventListener('touchstart', (e) => {
                if (!this._isBattleInputActive()) return;
                e.preventDefault();
                if (this.joyTouchId === null && e.changedTouches.length > 0) {
                    const t = e.changedTouches[0];
                    this.joyTouchId = t.identifier;
                    updateJoy(t);
                }
            }, { passive: false });

            joyBase.addEventListener('touchmove', (e) => {
                if (!this._isBattleInputActive()) return;
                e.preventDefault();
                for (const t of e.changedTouches) {
                    if (t.identifier === this.joyTouchId) {
                        updateJoy(t);
                    }
                }
            }, { passive: false });

            const resetJoy = (e) => {
                for (const t of e.changedTouches) {
                    if (t.identifier === this.joyTouchId) {
                        this.joyTouchId = null;
                        this.joyX = 0;
                        this.joyY = 0;
                        joyKnob.style.transform = 'translate(0px, 0px)';
                    }
                }
            };
            joyBase.addEventListener('touchend', resetJoy);
            joyBase.addEventListener('touchcancel', resetJoy);
        }

        document.querySelectorAll('#touch-controls .touch-btn').forEach((btn) => {
            const action = btn.dataset.action;
            const press = (e) => {
                if (!this._isBattleInputActive()) return;
                if (e.type === 'mousedown' && e.button !== 0) return;
                if (e.cancelable) e.preventDefault();
                btn.classList.add('pressed');
                if (action === 'block') {
                    this.touchBlockHeld = true;
                } else {
                    this.queuedActions.push({ type: action });
                }
            };
            const release = (e) => {
                if (e.cancelable && e.type.startsWith('touch')) e.preventDefault();
                btn.classList.remove('pressed');
                if (action === 'block') {
                    this.touchBlockHeld = false;
                }
            };
            btn.addEventListener('touchstart', press, { passive: false });
            btn.addEventListener('touchend', release, { passive: false });
            btn.addEventListener('touchcancel', release, { passive: false });
            btn.addEventListener('mousedown', press);
            btn.addEventListener('mouseup', release);
            btn.addEventListener('mouseleave', release);
        });
    }

    consumeActions() {
        const list = this.queuedActions.slice();
        this.queuedActions.length = 0;
        return list;
    }

    clearQueuedActions() {
        this.queuedActions.length = 0;
    }

    reset() {
        this.keys.clear();
        this.queuedActions.length = 0;
        this.lastTapKey = null;
        this.lastTapTime = 0;
        this.joyX = 0;
        this.joyY = 0;
        this.joyTouchId = null;
        this.touchBlockHeld = false;
        const joyKnob = document.getElementById('joystick-knob');
        if (joyKnob) {
            joyKnob.style.transform = 'translate(0px, 0px)';
        }
        document.querySelectorAll('#touch-controls .touch-btn.pressed').forEach((btn) => {
            btn.classList.remove('pressed');
        });
    }

    getMoveX() {
        let mx = 0;
        if (this.keys.has('a') || this.keys.has('arrowleft')) mx -= 1;
        if (this.keys.has('d') || this.keys.has('arrowright')) mx += 1;
        if (Math.abs(this.joyX) > 0.25) mx = this.joyX > 0 ? 1 : -1;
        return mx;
    }

    isJumpHeld() {
        return this.keys.has('w') || this.keys.has('arrowup') || this.joyY < -0.55;
    }

    isCrouchHeld() {
        return this.keys.has('s') || this.keys.has('arrowdown') || this.joyY > 0.55;
    }

    isBlockHeld() {
        return this.keys.has('u') || this.touchBlockHeld;
    }
}
