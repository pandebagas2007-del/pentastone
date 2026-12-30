import { CHARACTER_STRIP_REGISTRY, DEFAULT_TIMING_TABLES } from './animation.js';

/**
 * Loader aset & pemroses sprite Hybrid Animation Engine:
 * - Memuat atlas animasi Hero dari PNG + metadata JSON
 * - Mendukung opt-in multi-strip horizontal (60-75 frame) lewat CHARACTER_STRIP_REGISTRY tanpa 404 spam
 * - Auto-Center & Foot-Baseline Alignment per frame agar animasi bebas jitter
 * - Memuat Boss/Minion dari enemies_planet_1..6.jpeg
 */
export class WebAssetLoader {
    constructor() {
        this.images = new Map();
        this.videos = new Map();
        this.sprites = new Map();
        this.sheets = new Map();
        this.strips = new Map();
        this.sheetMetadata = new Map();
        this.activeStageVideo = null;
    }

    loadImage(key, src) {
        return new Promise((resolve) => {
            if (!src) {
                resolve(null);
                return;
            }
            const img = new Image();
            img.onload = () => {
                this.images.set(key, img);
                resolve(img);
            };
            img.onerror = () => resolve(null);
            img.src = src;
        });
    }

    loadVideo(key, src) {
        if (this.videos.has(key)) {
            return Promise.resolve(this.videos.get(key));
        }
        return new Promise((resolve) => {
            const video = document.createElement('video');
            video.muted = true;
            video.loop = true;
            video.playsInline = true;
            video.preload = 'metadata';

            let settled = false;
            const finish = (result) => {
                if (settled) return;
                settled = true;
                clearTimeout(timeoutId);
                video.removeEventListener('loadeddata', onReady);
                video.removeEventListener('canplay', onReady);
                video.removeEventListener('error', onError);
                resolve(result);
            };
            const onReady = () => {
                this.videos.set(key, video);
                finish(video);
            };
            const onError = () => {
                console.warn(`Failed to load stage background video ${src}`, video.error);
                finish(null);
            };
            const timeoutId = setTimeout(() => {
                // Never hang asset preloading if browser defers off-DOM video decoding
                this.videos.set(key, video);
                finish(video);
            }, 4000);

            video.addEventListener('loadeddata', onReady, { once: true });
            video.addEventListener('canplay', onReady, { once: true });
            video.addEventListener('error', onError, { once: true });
            video.src = src;
            video.load();
            if (video.readyState >= 2) {
                onReady();
            }
        });
    }

    async loadJson(key, src) {
        const response = await fetch(src);
        if (!response.ok) {
            throw new Error(`Failed to load animation metadata ${src}: ${response.status}`);
        }
        const metadata = await response.json();
        this.sheetMetadata.set(key, metadata);
        return metadata;
    }

    async preloadTitleAssets(config) {
        const titleAtlasMap = {
            WARRIOR: { src: '/images/animations/knight/knight.png', rect: [880, 460, 440, 460] },
            MAGE: { src: '/images/animations/mage/mage.png', rect: [440, 1380, 440, 460] },
            ASSASSIN: { src: '/images/animations/rogue/rogue.png', rect: [880, 460, 440, 460] },
            PALADIN: { src: '/images/animations/paladin/paladin.png', rect: [880, 460, 440, 460] }
        };

        const tasks = [
            this.loadImage('bg_title', '/images/bg_title.jpeg'),
            this.loadImage('batu_pijakan', '/images/batu_pijakan.png')
        ];

        for (const [id, info] of Object.entries(titleAtlasMap)) {
            tasks.push(this.loadImage(`hero_sheet_${id}`, info.src));
        }
        for (const h of config.heroes) {
            tasks.push(this.loadImage(`hero_${h.id}`, h.image));
        }
        for (const s of config.stones) {
            tasks.push(this.loadImage(`stone_${s.id}`, s.image));
        }

        await Promise.all(tasks);

        const rockImg = this.images.get('batu_pijakan');
        if (rockImg) {
            const halfW = Math.floor(rockImg.width / 2);
            if (!this.sprites.has('title_ledge_left')) {
                this.sprites.set('title_ledge_left', this.extractTrimmedRegion(rockImg, 0, 0, halfW, rockImg.height));
            }
            if (!this.sprites.has('title_ledge_right')) {
                this.sprites.set('title_ledge_right', this.extractTrimmedRegion(rockImg, halfW, 0, rockImg.width - halfW, rockImg.height));
            }
        }

        for (const [id, info] of Object.entries(titleAtlasMap)) {
            if (!this.sprites.has(`title_hero_${id}`)) {
                const atlasImg = this.images.get(`hero_sheet_${id}`);
                if (atlasImg) {
                    const [sx, sy, sw, sh] = info.rect;
                    this.sprites.set(`title_hero_${id}`, this.extractTrimmedRegion(atlasImg, sx, sy, sw, sh));
                }
            }
        }

        // Ekstrak portrait transparan bersih untuk Setup Screen (tanpa kotak abu-abu)
        for (const h of config.heroes) {
            if (!this.sprites.has(`setup_hero_${h.id}`)) {
                const img = this.images.get(`hero_${h.id}`);
                if (img) {
                    this.sprites.set(
                        `setup_hero_${h.id}`,
                        this.extractTitleCutout(img, {
                            tolerance: 18,
                            featherTol: 38,
                            maxDim: 760,
                            radialSoftEdge: false
                        })
                    );
                }
            }
        }

        for (const s of config.stones) {
            if (!this.sprites.has(`title_stone_${s.id}`)) {
                const stoneImg = this.images.get(`stone_${s.id}`);
                if (stoneImg) {
                    this.sprites.set(
                        `title_stone_${s.id}`,
                        this.extractTitleCutout(stoneImg, {
                            tolerance: 18,
                            featherTol: 52,
                            maxDim: 260,
                            radialSoftEdge: true
                        })
                    );
                }
            }
        }
    }

    async preloadConfigAssets(config) {
        const tasks = [
            this.loadImage('bg_title', '/images/bg_title.jpeg'),
            this.loadImage('bg_solar_map', '/images/bg_solar_map.jpeg'),
            this.loadImage('planet_1', '/images/planet_1.png'),
            this.loadImage('planet_2', '/images/planet_2.png'),
            this.loadImage('planet_3', '/images/planet_3.png'),
            this.loadImage('planet_4', '/images/planet_4.png'),
            this.loadImage('planet_5', '/images/planet_5.png'),
            this.loadImage('planet_6', '/images/planet_6.png'),
            this.loadImage('warrior_titan_ultimate', '/images/warrior_titan_ultimate.png'),
            this.loadImage('mage_meteor', '/images/meteor.png'),
            this.loadImage('mage_fireball', '/images/mage_fireball.png'),
            this.loadImage('paladin_ultimate_sprite', '/images/paladin_ultimate.png')
        ];

        const animationMap = {
            WARRIOR: 'animations/knight/knight',
            MAGE: 'animations/mage/mage',
            ASSASSIN: 'animations/rogue/rogue',
            PALADIN: 'animations/paladin/paladin'
        };

        for (const h of config.heroes) {
            tasks.push(this.loadImage(`hero_${h.id}`, h.image));
            const base = animationMap[h.id];
            if (base) {
                tasks.push(this.loadImage(`hero_sheet_${h.id}`, `/images/${base}.png`));
                tasks.push(this.loadJson(`hero_sheet_metadata_${h.id}`, `/images/${base}.json`));
            }
        }
        for (const s of config.stones) {
            tasks.push(this.loadImage(`stone_${s.id}`, s.image));
        }
        for (const r of config.realms) {
            tasks.push(this.loadImage(`realm_bg_${r.id}`, r.backgroundImage));
            tasks.push(this.loadImage(`enemies_planet_${r.id}`, `/images/enemies_planet_${r.id}.jpeg`));
        }
        // Only fetch optional multi-frame horizontal strips explicitly registered in animation.js
        tasks.push(this.loadRegisteredStrips());
        await Promise.all(tasks);

        // Preload stage background MP4 videos in the background without ever blocking battle entry
        for (const r of config.realms) {
            if (r.id >= 1 && r.id <= 5 && !this.videos.has(`stage_bg_${r.id}`)) {
                this.loadVideo(`stage_bg_${r.id}`, `/videos/stage_${r.id}_hidup.mp4`);
            }
        }
        if (!this.images.has('warrior_titan_ultimate')) {
            throw new Error('Failed to load the Warrior Titan ultimate sprite');
        }
        if (!this.images.has('mage_meteor')) {
            throw new Error('Failed to load the Mage meteor sprite');
        }
        const paladinUltimateSprite = this.images.get('paladin_ultimate_sprite');
        if (!paladinUltimateSprite || paladinUltimateSprite.width !== 272 || paladinUltimateSprite.height !== 288) {
            throw new Error('Paladin ultimate sprite must be 272x288 pixels');
        }
        const fireballSheet = this.images.get('mage_fireball');
        if (!fireballSheet || fireballSheet.width % 4 !== 0 || fireballSheet.height % 4 !== 0) {
            throw new Error('Mage fireball sprite must be a 4x4 frame atlas');
        }

        // Proses Hero portrait & Sprite Sheet
        for (const h of config.heroes) {
            const img = this.images.get(`hero_${h.id}`);
            if (img) {
                this.sprites.set(`hero_${h.id}`, this.extractTransparentSprite(img, 0, 0, img.width, img.height));
                if ((h.id === 'WARRIOR' || h.id === 'MAGE' || h.id === 'ASSASSIN' || h.id === 'PALADIN') && !this.sprites.has(`title_hero_${h.id}`)) {
                    this.sprites.set(
                        `title_hero_${h.id}`,
                        this.extractTitleCutout(img, {
                            tolerance: 16,
                            featherTol: 34,
                            maxDim: 760,
                            radialSoftEdge: false
                        })
                    );
                }
            }
            const sheetImg = this.images.get(`hero_sheet_${h.id}`);
            if (sheetImg) {
                const metadata = this.sheetMetadata.get(`hero_sheet_metadata_${h.id}`);
                this.sheets.set(`hero_${h.id}`, this.extractSpriteSheet(sheetImg, metadata));
            }
        }

        // Proses 5 Cosmic Stones untuk Title Screen (tanpa kotak background gelap)
        for (const s of config.stones) {
            if (this.sprites.has(`title_stone_${s.id}`)) continue;
            const stoneImg = this.images.get(`stone_${s.id}`);
            if (stoneImg) {
                this.sprites.set(
                    `title_stone_${s.id}`,
                    this.extractTitleCutout(stoneImg, {
                        tolerance: 18,
                        featherTol: 52,
                        maxDim: 260,
                        radialSoftEdge: true
                    })
                );
            }
        }

        // Proses Boss & Minion dari enemies_planet_X.jpeg (strip opsional dimuat via CHARACTER_STRIP_REGISTRY)
        for (const r of config.realms) {
            const sheet = this.images.get(`enemies_planet_${r.id}`);
            if (sheet) {
                const splitX = Math.floor(sheet.width * 0.52);
                this.sprites.set(`boss_${r.id}`, this.extractTransparentSprite(sheet, 0, 0, splitX, sheet.height));
                this.sprites.set(`minion_${r.id}`, this.extractTransparentSprite(sheet, splitX, 0, sheet.width - splitX, sheet.height));
            }
        }

        // Gunakan aset 3D transparan planet_1.png .. planet_6.png (fallback crop jika gagal)
        const solarMap = this.images.get('bg_solar_map');
        const planetCrops = {
            1: { u: 0.238, v: 0.340, r: 0.082 },
            2: { u: 0.500, v: 0.215, r: 0.070 },
            3: { u: 0.758, v: 0.345, r: 0.078 },
            4: { u: 0.728, v: 0.720, r: 0.080 },
            5: { u: 0.270, v: 0.720, r: 0.080 },
            6: { u: 0.500, v: 0.455, r: 0.105 }
        };
        for (const [id, c] of Object.entries(planetCrops)) {
            const planetPng = this.images.get(`planet_${id}`);
            if (planetPng) {
                this.sprites.set(`planet_${id}`, planetPng);
            } else if (solarMap) {
                this.sprites.set(`planet_${id}`, this.extractCircularPlanet(solarMap, c.u, c.v, c.r));
            }
        }
    }

    /**
     * Uses atlas metadata when available; otherwise extracts a legacy 4-column sheet.
     */
    extractSpriteSheet(img, metadata = null) {
        if (metadata) {
            return this.extractAtlasSpriteSheet(img, metadata);
        }

        const cols = 4;
        const rows = img.height > img.width ? 4 : 3;
        const cellW = Math.floor(img.width / cols);
        const cellH = Math.floor(img.height / rows);
        const frames = [];

        for (let r = 0; r < rows; r++) {
            const rowFrames = [];
            for (let c = 0; c < cols; c++) {
                rowFrames.push(this.processGreenScreenCell(img, c * cellW, r * cellH, cellW, cellH));
            }
            frames.push(rowFrames);
        }

        const referenceFrame = frames[rows === 4 ? 0 : 2]?.[0];
        const baseHeight = referenceFrame ? referenceFrame.contentH : 200;
        const scaledFrames = frames.map((rowFrames) => rowFrames.map((frame) => {
            const scale = baseHeight / Math.max(1, frame.contentH);
            const width = Math.max(1, Math.round(frame.contentW * scale));
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = baseHeight;
            canvas.getContext('2d').drawImage(frame.canvas, 0, 0, width, baseHeight);
            return { canvas, width };
        }));
        const frameWidth = Math.max(...scaledFrames.flat().map((frame) => frame.width));
        const normalizedFrames = scaledFrames.map((rowFrames) => rowFrames.map((frame) => {
            const canvas = document.createElement('canvas');
            canvas.width = frameWidth;
            canvas.height = baseHeight;
            canvas.getContext('2d').drawImage(frame.canvas, (frameWidth - frame.width) / 2, 0);
            return {
                canvas,
                anchorX: frameWidth / 2,
                footY: baseHeight,
                contentW: frameWidth,
                contentH: baseHeight
            };
        }));

        return { frames: normalizedFrames, baseHeight };
    }

    extractAtlasSpriteSheet(img, metadata) {
        if (!metadata.frames || !metadata.animations) {
            throw new Error('Animation atlas metadata must define frames and animations');
        }

        const frames = {};
        for (const [name, entry] of Object.entries(metadata.frames)) {
            const rect = entry.frame;
            const sourceSize = entry.sourceSize;
            const spriteSourceSize = entry.spriteSourceSize;
            if (!rect || !sourceSize || !spriteSourceSize || entry.rotated) {
                throw new Error(`Unsupported or incomplete atlas frame: ${name}`);
            }
            if (rect.x < 0 || rect.y < 0 || rect.w <= 0 || rect.h <= 0
                || rect.x + rect.w > img.width || rect.y + rect.h > img.height) {
                throw new Error(`Atlas frame is outside the image: ${name}`);
            }

            const canvas = document.createElement('canvas');
            canvas.width = sourceSize.w;
            canvas.height = sourceSize.h;
            canvas.getContext('2d').drawImage(
                img,
                rect.x, rect.y, rect.w, rect.h,
                spriteSourceSize.x, spriteSourceSize.y, spriteSourceSize.w, spriteSourceSize.h
            );
            frames[name] = {
                canvas,
                contentW: sourceSize.w,
                contentH: sourceSize.h,
                anchorX: (entry.pivot?.x ?? 0.5) * sourceSize.w,
                footY: (entry.pivot?.y ?? 1) * sourceSize.h
            };
        }

        const animations = {};
        for (const [name, clip] of Object.entries(metadata.animations)) {
            if (!Array.isArray(clip.frames) || clip.frames.length === 0 || clip.frames.some((frame) => !frames[frame])) {
                throw new Error(`Animation references missing atlas frames: ${name}`);
            }
            if (!Number.isFinite(clip.fps) || clip.fps <= 0) {
                throw new Error(`Animation has an invalid frame rate: ${name}`);
            }
            animations[name] = { frames: clip.frames, fps: clip.fps, loop: Boolean(clip.loop) };
        }

        const firstFrame = Object.values(frames)[0];
        if (!firstFrame) {
            throw new Error('Animation atlas does not contain any frames');
        }
        const idleFrame = frames[animations.idle?.frames[0]] || firstFrame;
        const visibleHeight = this.getVisibleFrameHeight(idleFrame.canvas);
        return { frames, animations, baseHeight: visibleHeight || idleFrame.contentH };
    }

    getVisibleFrameHeight(canvas) {
        const { width, height } = canvas;
        const pixels = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, width, height).data;
        let minY = height;
        let maxY = -1;
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                if (pixels[(y * width + x) * 4 + 3] > 20) {
                    minY = Math.min(minY, y);
                    maxY = Math.max(maxY, y);
                }
            }
        }
        return maxY >= minY ? maxY - minY + 1 : 0;
    }

    processGreenScreenCell(img, sx, sy, sw, sh) {
        const maxCellDim = 420;
        const scale = Math.min(1, maxCellDim / Math.max(sw, sh));
        const w = Math.max(1, Math.round(sw * scale));
        const h = Math.max(1, Math.round(sh * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const maxRB = Math.max(r, b);
            const greenExcess = g - maxRB;

            if (g > r * 1.25 && g > b * 1.25 && g > 90) {
                data[i + 3] = 0;
            } else if (greenExcess > 24 && g > 70) {
                // Edge feathering + green spill suppression (despill)
                const fade = Math.max(0, 1 - (greenExcess - 24) / 36);
                data[i + 3] = Math.round(data[i + 3] * fade);
                data[i + 1] = Math.min(g, Math.round(maxRB * 1.05));
            } else if (greenExcess > 6) {
                // Despill halus pada tepi armor/jubah
                data[i + 1] = Math.min(g, Math.round(maxRB * 1.08));
            }
        }

        ctx.putImageData(imgData, 0, 0);

        // Scan bounding box non-transparan untuk Auto-Center & Foot-Baseline Alignment
        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                if (data[(y * w + x) * 4 + 3] > 24) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }

        if (maxX <= minX || maxY <= minY) {
            return { canvas, anchorX: w / 2, footY: h, contentW: w, contentH: h };
        }

        const trimW = maxX - minX + 1;
        const trimH = maxY - minY + 1;
        const trimmed = document.createElement('canvas');
        trimmed.width = trimW;
        trimmed.height = trimH;
        trimmed.getContext('2d').drawImage(canvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);

        return {
            canvas: trimmed,
            anchorX: trimW / 2,
            footY: trimH,
            contentW: trimW,
            contentH: trimH
        };
    }

    extractCircularPlanet(img, u, v, rNorm) {
        const radiusPx = Math.round(rNorm * Math.min(img.width, img.height));
        const size = radiusPx * 2;
        const sx = Math.round(u * img.width - radiusPx);
        const sy = Math.round(v * img.height - radiusPx);

        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        ctx.save();
        ctx.beginPath();
        ctx.arc(radiusPx, radiusPx, radiusPx - 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, sx, sy, size, size, 0, 0, size, size);
        ctx.restore();

        const fade = ctx.createRadialGradient(radiusPx, radiusPx, radiusPx * 0.78, radiusPx, radiusPx, radiusPx);
        fade.addColorStop(0, 'rgba(0,0,0,0)');
        fade.addColorStop(1, 'rgba(0,0,0,1)');
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = fade;
        ctx.beginPath();
        ctx.arc(radiusPx, radiusPx, radiusPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';

        return canvas;
    }

    extractTransparentSprite(img, sx, sy, sw, sh) {
        const maxDim = 512;
        const scale = Math.min(1, maxDim / Math.max(sw, sh));
        const w = Math.max(1, Math.round(sw * scale));
        const h = Math.max(1, Math.round(sh * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        const corners = [0, (w - 1) * 4, ((h - 1) * w) * 4, ((h - 1) * w + (w - 1)) * 4];
        let bgR = 0, bgG = 0, bgB = 0;
        for (const idx of corners) {
            bgR += data[idx];
            bgG += data[idx + 1];
            bgB += data[idx + 2];
        }
        bgR /= 4;
        bgG /= 4;
        bgB /= 4;

        const tolerance = 10;
        const featherTol = 32;
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const enqueue = (x, y) => {
            const p = y * w + x;
            if (!visited[p]) {
                visited[p] = 1;
                queue[tail++] = p;
            }
        };

        for (let x = 0; x < w; x++) {
            enqueue(x, 0);
            enqueue(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
            enqueue(0, y);
            enqueue(w - 1, y);
        }

        while (head < tail) {
            const p = queue[head++];
            const idx = p * 4;
            const dr = data[idx] - bgR;
            const dg = data[idx + 1] - bgG;
            const db = data[idx + 2] - bgB;
            const dist = Math.sqrt(dr * dr + dg * dg + db * db);

            if (dist <= featherTol) {
                if (dist <= tolerance) {
                    data[idx + 3] = 0;
                } else {
                    const alphaFactor = Math.max(0.9, (dist - tolerance) / (featherTol - tolerance));
                    data[idx + 3] = Math.round(data[idx + 3] * alphaFactor);
                }

                const x = p % w;
                const y = (p - x) / w;
                if (x > 0) enqueue(x - 1, y);
                if (x < w - 1) enqueue(x + 1, y);
                if (y > 0) enqueue(x, y - 1);
                if (y < h - 1) enqueue(x, y + 1);
            }
        }

        ctx.putImageData(imgData, 0, 0);

        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                if (data[(y * w + x) * 4 + 3] > 20) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }

        if (maxX <= minX || maxY <= minY) {
            return canvas;
        }

        const trimW = maxX - minX + 1;
        const trimH = maxY - minY + 1;
        const trimmed = document.createElement('canvas');
        trimmed.width = trimW;
        trimmed.height = trimH;
        trimmed.getContext('2d').drawImage(canvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
        return trimmed;
    }

    /**
     * Memotong region tertentu dari PNG transparan (atlas pose hero / batu_pijakan)
     * lalu men-trim otomatis ke bounding box pixel non-transparan.
     */
    extractTrimmedRegion(img, sx, sy, sw, sh, alphaThreshold = 15) {
        const w = Math.max(1, Math.min(sw, img.width - sx));
        const h = Math.max(1, Math.min(sh, img.height - sy));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, sx, sy, w, h, 0, 0, w, h);

        const data = ctx.getImageData(0, 0, w, h).data;
        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                if (data[(y * w + x) * 4 + 3] > alphaThreshold) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }

        if (maxX <= minX || maxY <= minY) {
            return canvas;
        }

        const trimW = maxX - minX + 1;
        const trimH = maxY - minY + 1;
        const trimmed = document.createElement('canvas');
        trimmed.width = trimW;
        trimmed.height = trimH;
        trimmed.getContext('2d').drawImage(canvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
        return trimmed;
    }

    /**
     * Ekstraksi cutout transparan beresolusi lebih tinggi & feather halus
     * khusus untuk komposisi AAA Title Screen (hero & 5 Cosmic Stones).
     */
    extractTitleCutout(img, options = {}) {
        const tolerance = options.tolerance ?? 16;
        const featherTol = options.featherTol ?? 36;
        const maxDim = options.maxDim ?? 760;
        const radialSoftEdge = Boolean(options.radialSoftEdge);

        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        const corners = [0, (w - 1) * 4, ((h - 1) * w) * 4, ((h - 1) * w + (w - 1)) * 4];
        let bgR = 0, bgG = 0, bgB = 0;
        for (const idx of corners) {
            bgR += data[idx];
            bgG += data[idx + 1];
            bgB += data[idx + 2];
        }
        bgR /= 4;
        bgG /= 4;
        bgB /= 4;

        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const enqueue = (x, y) => {
            const p = y * w + x;
            if (!visited[p]) {
                visited[p] = 1;
                queue[tail++] = p;
            }
        };

        for (let x = 0; x < w; x++) {
            enqueue(x, 0);
            enqueue(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
            enqueue(0, y);
            enqueue(w - 1, y);
        }

        const span = Math.max(1, featherTol - tolerance);
        while (head < tail) {
            const p = queue[head++];
            const idx = p * 4;
            const dr = data[idx] - bgR;
            const dg = data[idx + 1] - bgG;
            const db = data[idx + 2] - bgB;
            const dist = Math.sqrt(dr * dr + dg * dg + db * db);

            if (dist <= featherTol) {
                if (dist <= tolerance) {
                    data[idx + 3] = 0;
                } else {
                    const alphaFactor = (dist - tolerance) / span;
                    data[idx + 3] = Math.round(data[idx + 3] * alphaFactor * alphaFactor);
                }

                const x = p % w;
                const y = (p - x) / w;
                if (x > 0) enqueue(x - 1, y);
                if (x < w - 1) enqueue(x + 1, y);
                if (y > 0) enqueue(x, y - 1);
                if (y < h - 1) enqueue(x, y + 1);
            }
        }

        ctx.putImageData(imgData, 0, 0);

        if (radialSoftEdge) {
            const cx = w / 2;
            const cy = h / 2;
            const outerR = Math.min(w, h) * 0.49;
            const innerR = outerR * 0.62;
            const mask = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
            mask.addColorStop(0, 'rgba(0,0,0,0)');
            mask.addColorStop(1, 'rgba(0,0,0,1)');
            ctx.globalCompositeOperation = 'destination-out';
            ctx.fillStyle = mask;
            ctx.fillRect(0, 0, w, h);
            ctx.globalCompositeOperation = 'source-over';
        }

        const finalData = ctx.getImageData(0, 0, w, h).data;
        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                if (finalData[(y * w + x) * 4 + 3] > 20) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }

        if (maxX <= minX || maxY <= minY) {
            return canvas;
        }

        const trimW = maxX - minX + 1;
        const trimH = maxY - minY + 1;
        const trimmed = document.createElement('canvas');
        trimmed.width = trimW;
        trimmed.height = trimH;
        trimmed.getContext('2d').drawImage(canvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
        return trimmed;
    }

    get(key) {
        return this.images.get(key) || null;
    }

    getVideo(key) {
        return this.videos.get(key) || null;
    }

    playStageVideo(realmId) {
        const key = `stage_bg_${realmId}`;
        let video = this.videos.get(key);
        for (const [videoKey, loadedVideo] of this.videos) {
            if (videoKey !== key) loadedVideo.pause();
        }
        if (!video && realmId >= 1 && realmId <= 5) {
            this.loadVideo(key, `/videos/stage_${realmId}_hidup.mp4`).then((loaded) => {
                if (loaded && this.activeStageVideo === null) {
                    this.activeStageVideo = loaded;
                    loaded.play?.().catch(() => {});
                }
            });
            this.activeStageVideo = null;
            return;
        }
        if (!video) {
            this.activeStageVideo = null;
            return;
        }

        if (this.activeStageVideo !== video) {
            video.currentTime = 0;
            this.activeStageVideo = video;
        }
        if (video.paused) {
            const playback = video.play();
            if (playback) {
                playback.catch((error) => {
                    console.warn(`Unable to play stage background video ${key}`, error);
                });
            }
        }
    }

    stopStageVideo() {
        for (const video of this.videos.values()) video.pause();
        this.activeStageVideo = null;
    }

    getSprite(key) {
        return this.sprites.get(key) || null;
    }

    /**
     * Loads only horizontal sprite strips explicitly declared in CHARACTER_STRIP_REGISTRY.
     * Deduplicates image loads by URL (so shared strips like `hurt_ko.png` load once)
     * and normalizes every strip's `baseHeight` to the character's `idle` strip height.
     */
    async loadRegisteredStrips() {
        const urlCache = new Map();
        const loadCached = (src) => {
            if (!urlCache.has(src)) {
                urlCache.set(src, this.loadImage(`strip_src_${src}`, src));
            }
            return urlCache.get(src);
        };

        const jobs = [];
        for (const [charKey, entry] of Object.entries(CHARACTER_STRIP_REGISTRY)) {
            const available = entry?.availableStrips;
            if (!available || typeof available !== 'object') continue;
            jobs.push((async () => {
                const loadedActions = {};
                const actionJobs = Object.entries(available).map(async ([action, cfg]) => {
                    if (!cfg || !cfg.src) return;
                    const img = await loadCached(cfg.src);
                    if (!img) return;
                    const extracted = this.extractHorizontalStrip(img, action, cfg);
                    if (extracted) {
                        loadedActions[action] = extracted;
                    }
                });
                await Promise.all(actionJobs);

                const keys = Object.keys(loadedActions);
                if (keys.length === 0) return;

                // Normalize baseHeight across all strips of this character using its `idle` strip
                const refStrip = loadedActions.idle || loadedActions[keys[0]];
                const normalizedBaseHeight = refStrip?.baseHeight || 200;
                for (const actionKey of keys) {
                    loadedActions[actionKey].baseHeight = normalizedBaseHeight;
                }
                this.strips.set(charKey, loadedActions);
            })());
        }
        await Promise.all(jobs);
    }

    /**
     * Slices a horizontal multi-frame sprite strip (left-to-right cells) with optional:
     *   - `chromaKeyColor`: 'green' (#00FF00 despill), 'magenta' (#FF00FF despill), or false (alpha PNG)
     *   - `frameRange`: [startIdx, endIdx] inclusive slice (e.g. [0,1] hurt / [2,3] ko from one sheet)
     *   - Auto tight-crop & foot-baseline alignment (`anchorX`, `footY`, `baseHeight`)
     */
    extractHorizontalStrip(img, action, cfg) {
        const totalCount = Math.max(1, Math.floor(cfg.frames || 1));
        const cellW = Math.floor(img.width / totalCount);
        const cellH = img.height;
        if (cellW <= 0 || cellH <= 0) return null;

        const startIdx = Array.isArray(cfg.frameRange) ? Math.max(0, Math.min(totalCount - 1, cfg.frameRange[0])) : 0;
        const endIdx = Array.isArray(cfg.frameRange) ? Math.max(startIdx, Math.min(totalCount - 1, cfg.frameRange[1])) : (totalCount - 1);
        const keyMode = cfg.chromaKeyColor || (cfg.chromaKey ? 'green' : false);

        const frames = [];
        let maxContentH = 0;
        for (let i = startIdx; i <= endIdx; i++) {
            let frame;
            if (keyMode === 'green') {
                frame = this.processGreenScreenCell(img, i * cellW, 0, cellW, cellH);
            } else if (keyMode === 'magenta') {
                frame = this.processMagentaScreenCell(img, i * cellW, 0, cellW, cellH);
            } else {
                frame = this.processAlphaTrimmedCell(img, i * cellW, 0, cellW, cellH);
            }
            frames.push(frame);
            if (frame.contentH > maxContentH) maxContentH = frame.contentH;
        }

        const sliceCount = frames.length;
        const defaultSpec = DEFAULT_TIMING_TABLES[action] || DEFAULT_TIMING_TABLES.idle;
        const frameDurationsMs = Array.isArray(cfg.frameDurationsMs) && cfg.frameDurationsMs.length === sliceCount
            ? cfg.frameDurationsMs
            : Array.from({ length: sliceCount }, (_, idx) => {
                const fallback = defaultSpec.frameDurationsMs;
                return fallback[idx % fallback.length] || 85;
            });

        return {
            frames,
            frameDurationsMs,
            loop: cfg.loop !== undefined ? Boolean(cfg.loop) : Boolean(defaultSpec.loop),
            baseHeight: Math.max(1, cfg.baseHeight || maxContentH || cellH),
            footOffsetY: cfg.footOffsetY || 0,
            hasRealKoPose: action === 'ko'
        };
    }

    /**
     * Chroma-key processor for magenta (#FF00FF) backdrops — preserves emerald/jade green characters
     * (Planet 3 Mirage Citadel) while stripping magenta spill cleanly.
     */
    processMagentaScreenCell(img, sx, sy, sw, sh) {
        const maxCellDim = 420;
        const scale = Math.min(1, maxCellDim / Math.max(sw, sh));
        const w = Math.max(1, Math.round(sw * scale));
        const h = Math.max(1, Math.round(sh * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const minRB = Math.min(r, b);
            const magentaExcess = minRB - g;

            if (r > g * 1.25 && b > g * 1.25 && minRB > 90) {
                data[i + 3] = 0;
            } else if (magentaExcess > 24 && minRB > 70) {
                const fade = Math.max(0, 1 - (magentaExcess - 24) / 36);
                data[i + 3] = Math.round(data[i + 3] * fade);
                data[i] = Math.min(r, Math.round(g * 1.06 + 10));
                data[i + 2] = Math.min(b, Math.round(g * 1.06 + 10));
            } else if (magentaExcess > 12 && Math.abs(r - b) < 40) {
                data[i] = Math.min(r, Math.round(g * 1.1 + 12));
                data[i + 2] = Math.min(b, Math.round(g * 1.1 + 12));
            }
        }
        ctx.putImageData(imgData, 0, 0);

        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                if (data[(y * w + x) * 4 + 3] > 24) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }
        if (maxX <= minX || maxY <= minY) {
            return { canvas, anchorX: w / 2, footY: h, contentW: w, contentH: h };
        }
        const trimW = maxX - minX + 1;
        const trimH = maxY - minY + 1;
        const trimmed = document.createElement('canvas');
        trimmed.width = trimW;
        trimmed.height = trimH;
        trimmed.getContext('2d').drawImage(canvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
        return {
            canvas: trimmed,
            anchorX: trimW / 2,
            footY: trimH,
            contentW: trimW,
            contentH: trimH
        };
    }

    /**
     * Extracts and tightly crops a transparent PNG strip cell while anchoring footY cleanly.
     */
    processAlphaTrimmedCell(img, sx, sy, sw, sh) {
        const canvas = document.createElement('canvas');
        canvas.width = sw;
        canvas.height = sh;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

        const data = ctx.getImageData(0, 0, sw, sh).data;
        let minX = sw, minY = sh, maxX = -1, maxY = -1;
        for (let y = 0; y < sh; y++) {
            for (let x = 0; x < sw; x++) {
                if (data[(y * sw + x) * 4 + 3] > 20) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }
        if (maxX <= minX || maxY <= minY) {
            return { canvas, anchorX: sw / 2, footY: sh, contentW: sw, contentH: sh };
        }
        const trimW = maxX - minX + 1;
        const trimH = maxY - minY + 1;
        const trimmed = document.createElement('canvas');
        trimmed.width = trimW;
        trimmed.height = trimH;
        trimmed.getContext('2d').drawImage(canvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
        return {
            canvas: trimmed,
            anchorX: trimW / 2,
            footY: trimH,
            contentW: trimW,
            contentH: trimH
        };
    }

    getSheet(key) {
        return this.sheets.get(key) || null;
    }

    getStrips(key) {
        return this.strips.get(key) || null;
    }
}
