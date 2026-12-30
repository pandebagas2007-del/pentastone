/**
 * Pentastone Realistic 60 FPS Fighting Animation Engine (`animation.js`)
 * -------------------------------------------------------------------
 * Dual-Layer Realism Engine:
 *   1. Immediate procedural kinematics, 14-state sub-phase choreography,
 *      hero personality profiles, and dynamic weapon smear descriptors
 *      for existing 4-frame hero atlases and articulated enemy puppets.
 *   2. Opt-in Multi-Strip 60–75 Frame Support with variable per-frame
 *      millisecond durations (e.g. [110, 95, 40, 45, 75, 90]) and zero
 *      404 network noise for unpopulated optional strips.
 *
 * HOW TO ADD FUTURE 60–75 FRAME HORIZONTAL SPRITE STRIPS:
 *   1. Place horizontal strip PNG/JPEG files in `src/main/resources/images/strips/<hero>/`.
 *      (All frames laid out left-to-right with equal cell width).
 *   2. Add entries inside `CHARACTER_STRIP_REGISTRY.<HERO_ID>.availableStrips`, e.g.:
 *
 *      WARRIOR: {
 *          availableStrips: {
 *              walk_forward: {
 *                  src: '/images/strips/warrior/walk_forward.png',
 *                  frames: 8,
 *                  frameDurationsMs: [85, 80, 75, 85, 85, 80, 75, 85],
 *                  loop: true,
 *                  chromaKey: false,   // true if using green-screen backdrop
 *                  footOffsetY: 0
 *              },
 *              heavy: {
 *                  src: '/images/strips/warrior/heavy.png',
 *                  frames: 9,
 *                  frameDurationsMs: [110, 95, 80, 40, 45, 50, 75, 85, 95],
 *                  loop: false,
 *                  chromaKey: false,
 *                  footOffsetY: 0
 *              }
 *          }
 *      }
 *
 *   `assets.js` will automatically slice, optional-despill, auto-tight-crop,
 *   foot-baseline align, and play the strip with zero jitter.
 */

export const ANIMATION_STATES = Object.freeze([
    'idle',
    'walk_forward',
    'walk_backward',
    'dash',
    'jump',
    'crouch',
    'light',
    'heavy',
    'special',
    'block',
    'parry',
    'hurt',
    'ko',
    'victory'
]);

/**
 * Target variable per-frame millisecond schedules for the 14 fighting states.
 * Used both as defaults for future multi-frame strips and as normalized timing
 * references for 4-frame atlases so anticipation, smear, and recovery have
 * authentic non-uniform fighting-game rhythm.
 */
export const DEFAULT_TIMING_TABLES = Object.freeze({
    idle:          { loop: true,  atlasClip: 'idle',   frameDurationsMs: [170, 155, 165, 150] },
    walk_forward:  { loop: true,  atlasClip: 'walk',   frameDurationsMs: [115, 95, 115, 95] },
    walk_backward: { loop: true,  atlasClip: 'walk',   frameDurationsMs: [145, 125, 145, 125] },
    dash:          { loop: false, atlasClip: 'walk',   frameDurationsMs: [45, 55, 65, 75] },
    jump:          { loop: false, atlasClip: 'jump',   frameDurationsMs: [65, 120, 140, 110] },
    crouch:        { loop: false, atlasClip: 'crouch', frameDurationsMs: [65, 160] },
    light:         { loop: false, atlasClip: 'attack', frameDurationsMs: [72, 42, 78, 95] },
    heavy:         { loop: false, atlasClip: 'attack', frameDurationsMs: [165, 55, 115, 155] },
    special:       { loop: false, atlasClip: 'attack', frameDurationsMs: [155, 65, 145, 170] },
    block:         { loop: false, atlasClip: 'defend', frameDurationsMs: [55, 140] },
    parry:         { loop: false, atlasClip: 'attack', frameDurationsMs: [45, 120] },
    hurt:          { loop: false, atlasClip: 'defend', frameDurationsMs: [55, 85, 95, 100] },
    ko:            { loop: false, atlasClip: 'defend', frameDurationsMs: [90, 100, 110, 140] },
    victory:       { loop: true,  atlasClip: 'idle',   frameDurationsMs: [160, 150, 160, 150] }
});

/**
 * Opt-in registry of external horizontal sprite strips per character key.
 * Keep `availableStrips` empty for any character whose high-frame strips
 * have not been added yet so the browser never issues 404 requests.
 */
export const CHARACTER_STRIP_REGISTRY = {
    hero_WARRIOR: { availableStrips: {} },
    hero_MAGE:    { availableStrips: {} },
    hero_ASSASSIN:{ availableStrips: {} },
    hero_PALADIN: { availableStrips: {} },
    boss_1: {
        availableStrips: {
            idle:          { src: '/images/strips/enemies/planet_1/boss_1_idle.png',    frames: 4, frameDurationsMs: [175, 155, 165, 150], loop: true,  chromaKeyColor: false },
            walk_forward:  { src: '/images/strips/enemies/planet_1/boss_1_walk.png',    frames: 6, frameDurationsMs: [105, 85, 95, 105, 85, 95], loop: true,  chromaKeyColor: false },
            walk_backward: { src: '/images/strips/enemies/planet_1/boss_1_walk.png',    frames: 6, frameDurationsMs: [125, 105, 115, 125, 105, 115], loop: true,  chromaKeyColor: false },
            light:         { src: '/images/strips/enemies/planet_1/boss_1_attack.png',  frames: 4, frameDurationsMs: [85, 45, 70, 95], loop: false, chromaKeyColor: false },
            heavy:         { src: '/images/strips/enemies/planet_1/boss_1_heavy.png',   frames: 6, frameDurationsMs: [130, 110, 45, 50, 95, 115], loop: false, chromaKeyColor: false },
            special:       { src: '/images/strips/enemies/planet_1/boss_1_heavy.png',   frames: 6, frameDurationsMs: [120, 100, 45, 50, 90, 110], loop: false, chromaKeyColor: false },
            block:         { src: '/images/strips/enemies/planet_1/boss_1_idle.png',    frames: 4, frameRange: [0, 0], frameDurationsMs: [160], loop: false, chromaKeyColor: false },
            hurt:          { src: '/images/strips/enemies/planet_1/boss_1_hurt_ko.png', frames: 4, frameRange: [0, 1], frameDurationsMs: [60, 110], loop: false, chromaKeyColor: false },
            ko:            { src: '/images/strips/enemies/planet_1/boss_1_hurt_ko.png', frames: 4, frameRange: [2, 3], frameDurationsMs: [110, 160], loop: false, chromaKeyColor: false }
        }
    },
    minion_1: {
        availableStrips: {
            idle:          { src: '/images/strips/enemies/planet_1/minion_1_idle.png',   frames: 4, frameDurationsMs: [175, 155, 165, 150], loop: true,  chromaKeyColor: false },
            walk_forward:  { src: '/images/strips/enemies/planet_1/minion_1_walk.png',   frames: 6, frameDurationsMs: [100, 85, 92, 100, 85, 92], loop: true,  chromaKeyColor: false },
            walk_backward: { src: '/images/strips/enemies/planet_1/minion_1_walk.png',   frames: 6, frameDurationsMs: [120, 100, 110, 120, 100, 110], loop: true,  chromaKeyColor: false },
            light:         { src: '/images/strips/enemies/planet_1/minion_1_attack.png', frames: 4, frameDurationsMs: [80, 45, 70, 90], loop: false, chromaKeyColor: false },
            heavy:         { src: '/images/strips/enemies/planet_1/minion_1_heavy.png',  frames: 6, frameDurationsMs: [125, 105, 45, 50, 90, 110], loop: false, chromaKeyColor: false },
            special:       { src: '/images/strips/enemies/planet_1/minion_1_heavy.png',   frames: 6, frameDurationsMs: [115, 95, 45, 50, 85, 105], loop: false, chromaKeyColor: false },
            block:         { src: '/images/strips/enemies/planet_1/minion_1_idle.png',    frames: 4, frameRange: [0, 0], frameDurationsMs: [160], loop: false, chromaKeyColor: false },
            hurt:          { src: '/images/strips/enemies/planet_1/minion_1_hurt_ko.png', frames: 4, frameRange: [0, 1], frameDurationsMs: [60, 110], loop: false, chromaKeyColor: false },
            ko:            { src: '/images/strips/enemies/planet_1/minion_1_hurt_ko.png', frames: 4, frameRange: [2, 3], frameDurationsMs: [110, 160], loop: false, chromaKeyColor: false }
        }
    },
    boss_2: {
        availableStrips: {
            idle:          { src: '/images/strips/enemies/planet_2/boss_2_idle.png',    frames: 4, frameDurationsMs: [165, 145, 155, 145], loop: true,  chromaKeyColor: false },
            walk_forward:  { src: '/images/strips/enemies/planet_2/boss_2_walk.png',    frames: 6, frameDurationsMs: [92, 78, 86, 92, 78, 86], loop: true,  chromaKeyColor: false },
            walk_backward: { src: '/images/strips/enemies/planet_2/boss_2_walk.png',    frames: 6, frameDurationsMs: [112, 96, 104, 112, 96, 104], loop: true,  chromaKeyColor: false },
            light:         { src: '/images/strips/enemies/planet_2/boss_2_attack.png',  frames: 4, frameDurationsMs: [72, 42, 68, 88], loop: false, chromaKeyColor: false },
            heavy:         { src: '/images/strips/enemies/planet_2/boss_2_heavy.png',   frames: 6, frameDurationsMs: [115, 95, 42, 48, 88, 105], loop: false, chromaKeyColor: false },
            special:       { src: '/images/strips/enemies/planet_2/boss_2_heavy.png',   frames: 6, frameDurationsMs: [108, 88, 42, 48, 84, 100], loop: false, chromaKeyColor: false },
            block:         { src: '/images/strips/enemies/planet_2/boss_2_idle.png',    frames: 4, frameRange: [0, 0], frameDurationsMs: [160], loop: false, chromaKeyColor: false },
            hurt:          { src: '/images/strips/enemies/planet_2/boss_2_hurt_ko.png', frames: 4, frameRange: [0, 1], frameDurationsMs: [60, 110], loop: false, chromaKeyColor: false },
            ko:            { src: '/images/strips/enemies/planet_2/boss_2_hurt_ko.png', frames: 4, frameRange: [2, 3], frameDurationsMs: [110, 160], loop: false, chromaKeyColor: false }
        }
    },
    boss_3: {
        availableStrips: {
            idle:          { src: '/images/strips/enemies/planet_3/boss_3_idle.png',    frames: 4, frameDurationsMs: [170, 155, 165, 150], loop: true,  chromaKeyColor: false },
            walk_forward:  { src: '/images/strips/enemies/planet_3/boss_3_walk.png',    frames: 6, frameDurationsMs: [98, 85, 92, 98, 85, 92], loop: true,  chromaKeyColor: false },
            walk_backward: { src: '/images/strips/enemies/planet_3/boss_3_walk.png',    frames: 6, frameDurationsMs: [118, 102, 110, 118, 102, 110], loop: true,  chromaKeyColor: false },
            light:         { src: '/images/strips/enemies/planet_3/boss_3_attack.png',  frames: 4, frameDurationsMs: [80, 45, 70, 90], loop: false, chromaKeyColor: false },
            heavy:         { src: '/images/strips/enemies/planet_3/boss_3_heavy.png',   frames: 6, frameDurationsMs: [125, 105, 45, 50, 90, 110], loop: false, chromaKeyColor: false },
            special:       { src: '/images/strips/enemies/planet_3/boss_3_heavy.png',   frames: 6, frameDurationsMs: [115, 95, 45, 50, 88, 105], loop: false, chromaKeyColor: false },
            block:         { src: '/images/strips/enemies/planet_3/boss_3_idle.png',    frames: 4, frameRange: [0, 0], frameDurationsMs: [160], loop: false, chromaKeyColor: false },
            hurt:          { src: '/images/strips/enemies/planet_3/boss_3_hurt_ko.png', frames: 4, frameRange: [0, 1], frameDurationsMs: [60, 110], loop: false, chromaKeyColor: false },
            ko:            { src: '/images/strips/enemies/planet_3/boss_3_hurt_ko.png', frames: 4, frameRange: [2, 3], frameDurationsMs: [110, 160], loop: false, chromaKeyColor: false }
        }
    },
    boss_4: {
        availableStrips: {
            idle:          { src: '/images/strips/enemies/planet_4/boss_4_idle.png',    frames: 4, frameDurationsMs: [175, 155, 165, 150], loop: true,  chromaKeyColor: false },
            walk_forward:  { src: '/images/strips/enemies/planet_4/boss_4_walk.png',    frames: 6, frameDurationsMs: [102, 88, 95, 102, 88, 95], loop: true,  chromaKeyColor: false },
            walk_backward: { src: '/images/strips/enemies/planet_4/boss_4_walk.png',    frames: 6, frameDurationsMs: [122, 106, 114, 122, 106, 114], loop: true,  chromaKeyColor: false },
            light:         { src: '/images/strips/enemies/planet_4/boss_4_attack.png',  frames: 4, frameDurationsMs: [80, 44, 70, 92], loop: false, chromaKeyColor: false },
            heavy:         { src: '/images/strips/enemies/planet_4/boss_4_heavy.png',   frames: 6, frameDurationsMs: [128, 108, 45, 50, 92, 112], loop: false, chromaKeyColor: false },
            special:       { src: '/images/strips/enemies/planet_4/boss_4_heavy.png',   frames: 6, frameDurationsMs: [118, 98, 45, 50, 88, 105], loop: false, chromaKeyColor: false },
            block:         { src: '/images/strips/enemies/planet_4/boss_4_idle.png',    frames: 4, frameRange: [0, 0], frameDurationsMs: [160], loop: false, chromaKeyColor: false },
            hurt:          { src: '/images/strips/enemies/planet_4/boss_4_hurt_ko.png', frames: 4, frameRange: [0, 1], frameDurationsMs: [60, 110], loop: false, chromaKeyColor: false },
            ko:            { src: '/images/strips/enemies/planet_4/boss_4_hurt_ko.png', frames: 4, frameRange: [2, 3], frameDurationsMs: [110, 160], loop: false, chromaKeyColor: false }
        }
    },
    boss_5: {
        availableStrips: {
            idle:          { src: '/images/strips/enemies/planet_5/boss_5_idle.png',    frames: 4, frameDurationsMs: [175, 160, 170, 155], loop: true,  chromaKeyColor: false },
            walk_forward:  { src: '/images/strips/enemies/planet_5/boss_5_walk.png',    frames: 6, frameDurationsMs: [96, 84, 90, 96, 84, 90], loop: true,  chromaKeyColor: false },
            walk_backward: { src: '/images/strips/enemies/planet_5/boss_5_walk.png',    frames: 6, frameDurationsMs: [115, 100, 108, 115, 100, 108], loop: true,  chromaKeyColor: false },
            light:         { src: '/images/strips/enemies/planet_5/boss_5_attack.png',  frames: 4, frameDurationsMs: [78, 42, 68, 88], loop: false, chromaKeyColor: false },
            heavy:         { src: '/images/strips/enemies/planet_5/boss_5_heavy.png',   frames: 6, frameDurationsMs: [122, 102, 44, 48, 90, 108], loop: false, chromaKeyColor: false },
            special:       { src: '/images/strips/enemies/planet_5/boss_5_heavy.png',   frames: 6, frameDurationsMs: [112, 94, 44, 48, 86, 102], loop: false, chromaKeyColor: false },
            block:         { src: '/images/strips/enemies/planet_5/boss_5_idle.png',    frames: 4, frameRange: [0, 0], frameDurationsMs: [160], loop: false, chromaKeyColor: false },
            hurt:          { src: '/images/strips/enemies/planet_5/boss_5_hurt_ko.png', frames: 4, frameRange: [0, 1], frameDurationsMs: [60, 110], loop: false, chromaKeyColor: false },
            ko:            { src: '/images/strips/enemies/planet_5/boss_5_hurt_ko.png', frames: 4, frameRange: [2, 3], frameDurationsMs: [110, 160], loop: false, chromaKeyColor: false }
        }
    },
    boss_6: {
        availableStrips: {
            idle:          { src: '/images/strips/enemies/planet_6/boss_6_idle.png',    frames: 4, frameDurationsMs: [185, 165, 175, 160], loop: true,  chromaKeyColor: false },
            walk_forward:  { src: '/images/strips/enemies/planet_6/boss_6_walk.png',    frames: 6, frameDurationsMs: [108, 92, 98, 108, 92, 98], loop: true,  chromaKeyColor: false },
            walk_backward: { src: '/images/strips/enemies/planet_6/boss_6_walk.png',    frames: 6, frameDurationsMs: [128, 110, 118, 128, 110, 118], loop: true,  chromaKeyColor: false },
            light:         { src: '/images/strips/enemies/planet_6/boss_6_attack.png',  frames: 4, frameDurationsMs: [84, 45, 72, 94], loop: false, chromaKeyColor: false },
            heavy:         { src: '/images/strips/enemies/planet_6/boss_6_heavy.png',   frames: 6, frameDurationsMs: [135, 115, 45, 50, 96, 118], loop: false, chromaKeyColor: false },
            special:       { src: '/images/strips/enemies/planet_6/boss_6_heavy.png',   frames: 6, frameDurationsMs: [124, 104, 45, 50, 90, 110], loop: false, chromaKeyColor: false },
            block:         { src: '/images/strips/enemies/planet_6/boss_6_idle.png',    frames: 4, frameRange: [0, 0], frameDurationsMs: [160], loop: false, chromaKeyColor: false },
            hurt:          { src: '/images/strips/enemies/planet_6/boss_6_hurt_ko.png', frames: 4, frameRange: [0, 1], frameDurationsMs: [65, 115], loop: false, chromaKeyColor: false },
            ko:            { src: '/images/strips/enemies/planet_6/boss_6_hurt_ko.png', frames: 4, frameRange: [2, 3], frameDurationsMs: [120, 175], loop: false, chromaKeyColor: false }
        }
    },
    minion_2: {
        availableStrips: {
            idle:          { src: '/images/strips/enemies/planet_2/minion_2_idle.png',    frames: 4, frameDurationsMs: [170, 155, 165, 150], loop: true,  chromaKeyColor: false },
            walk_forward:  { src: '/images/strips/enemies/planet_2/minion_2_walk.png',    frames: 6, frameDurationsMs: [95, 82, 88, 95, 82, 88], loop: true,  chromaKeyColor: false },
            walk_backward: { src: '/images/strips/enemies/planet_2/minion_2_walk.png',    frames: 6, frameDurationsMs: [115, 100, 108, 115, 100, 108], loop: true,  chromaKeyColor: false },
            light:         { src: '/images/strips/enemies/planet_2/minion_2_attack.png',  frames: 4, frameDurationsMs: [76, 42, 68, 88], loop: false, chromaKeyColor: false },
            heavy:         { src: '/images/strips/enemies/planet_2/minion_2_heavy.png',   frames: 6, frameDurationsMs: [118, 98, 45, 50, 88, 105], loop: false, chromaKeyColor: false },
            special:       { src: '/images/strips/enemies/planet_2/minion_2_heavy.png',   frames: 6, frameDurationsMs: [110, 92, 45, 50, 84, 98], loop: false, chromaKeyColor: false },
            block:         { src: '/images/strips/enemies/planet_2/minion_2_idle.png',    frames: 4, frameRange: [0, 0], frameDurationsMs: [160], loop: false, chromaKeyColor: false },
            hurt:          { src: '/images/strips/enemies/planet_2/minion_2_hurt_ko.png', frames: 4, frameRange: [0, 1], frameDurationsMs: [60, 110], loop: false, chromaKeyColor: false },
            ko:            { src: '/images/strips/enemies/planet_2/minion_2_hurt_ko.png', frames: 4, frameRange: [2, 3], frameDurationsMs: [110, 160], loop: false, chromaKeyColor: false }
        }
    },
    minion_3: {
        availableStrips: {
            idle:          { src: '/images/strips/enemies/planet_3/minion_3_idle.png',    frames: 4, frameDurationsMs: [185, 165, 175, 160], loop: true,  chromaKeyColor: false },
            walk_forward:  { src: '/images/strips/enemies/planet_3/minion_3_walk.png',    frames: 6, frameDurationsMs: [110, 92, 100, 110, 92, 100], loop: true,  chromaKeyColor: false },
            walk_backward: { src: '/images/strips/enemies/planet_3/minion_3_walk.png',    frames: 6, frameDurationsMs: [130, 110, 120, 130, 110, 120], loop: true,  chromaKeyColor: false },
            light:         { src: '/images/strips/enemies/planet_3/minion_3_attack.png',  frames: 4, frameDurationsMs: [88, 45, 72, 95], loop: false, chromaKeyColor: false },
            heavy:         { src: '/images/strips/enemies/planet_3/minion_3_heavy.png',   frames: 6, frameDurationsMs: [135, 115, 48, 52, 98, 120], loop: false, chromaKeyColor: false },
            special:       { src: '/images/strips/enemies/planet_3/minion_3_heavy.png',   frames: 6, frameDurationsMs: [125, 105, 48, 52, 92, 112], loop: false, chromaKeyColor: false },
            block:         { src: '/images/strips/enemies/planet_3/minion_3_idle.png',    frames: 4, frameRange: [0, 0], frameDurationsMs: [160], loop: false, chromaKeyColor: false },
            hurt:          { src: '/images/strips/enemies/planet_3/minion_3_hurt_ko.png', frames: 4, frameRange: [0, 1], frameDurationsMs: [65, 115], loop: false, chromaKeyColor: false },
            ko:            { src: '/images/strips/enemies/planet_3/minion_3_hurt_ko.png', frames: 4, frameRange: [2, 3], frameDurationsMs: [115, 165], loop: false, chromaKeyColor: false }
        }
    },
    minion_4: {
        availableStrips: {
            idle:          { src: '/images/strips/enemies/planet_4/minion_4_idle.png',    frames: 4, frameDurationsMs: [165, 150, 160, 148], loop: true,  chromaKeyColor: false },
            walk_forward:  { src: '/images/strips/enemies/planet_4/minion_4_walk.png',    frames: 6, frameDurationsMs: [92, 80, 86, 92, 80, 86], loop: true,  chromaKeyColor: false },
            walk_backward: { src: '/images/strips/enemies/planet_4/minion_4_walk.png',    frames: 6, frameDurationsMs: [112, 98, 105, 112, 98, 105], loop: true,  chromaKeyColor: false },
            light:         { src: '/images/strips/enemies/planet_4/minion_4_attack.png',  frames: 4, frameDurationsMs: [76, 42, 68, 88], loop: false, chromaKeyColor: false },
            heavy:         { src: '/images/strips/enemies/planet_4/minion_4_heavy.png',   frames: 6, frameDurationsMs: [118, 100, 44, 48, 88, 104], loop: false, chromaKeyColor: false },
            special:       { src: '/images/strips/enemies/planet_4/minion_4_heavy.png',   frames: 6, frameDurationsMs: [110, 92, 44, 48, 84, 98], loop: false, chromaKeyColor: false },
            block:         { src: '/images/strips/enemies/planet_4/minion_4_idle.png',    frames: 4, frameRange: [0, 0], frameDurationsMs: [160], loop: false, chromaKeyColor: false },
            hurt:          { src: '/images/strips/enemies/planet_4/minion_4_hurt_ko.png', frames: 4, frameRange: [0, 1], frameDurationsMs: [60, 110], loop: false, chromaKeyColor: false },
            ko:            { src: '/images/strips/enemies/planet_4/minion_4_hurt_ko.png', frames: 4, frameRange: [2, 3], frameDurationsMs: [110, 160], loop: false, chromaKeyColor: false }
        }
    },
    minion_5: {
        availableStrips: {
            idle:          { src: '/images/strips/enemies/planet_5/minion_5_idle.png',    frames: 4, frameDurationsMs: [160, 145, 155, 145], loop: true,  chromaKeyColor: false },
            walk_forward:  { src: '/images/strips/enemies/planet_5/minion_5_walk.png',    frames: 6, frameDurationsMs: [88, 76, 82, 88, 76, 82], loop: true,  chromaKeyColor: false },
            walk_backward: { src: '/images/strips/enemies/planet_5/minion_5_walk.png',    frames: 6, frameDurationsMs: [108, 94, 100, 108, 94, 100], loop: true,  chromaKeyColor: false },
            light:         { src: '/images/strips/enemies/planet_5/minion_5_attack.png',  frames: 4, frameDurationsMs: [72, 40, 65, 84], loop: false, chromaKeyColor: false },
            heavy:         { src: '/images/strips/enemies/planet_5/minion_5_heavy.png',   frames: 6, frameDurationsMs: [115, 96, 42, 48, 86, 102], loop: false, chromaKeyColor: false },
            special:       { src: '/images/strips/enemies/planet_5/minion_5_heavy.png',   frames: 6, frameDurationsMs: [108, 90, 42, 48, 82, 96], loop: false, chromaKeyColor: false },
            block:         { src: '/images/strips/enemies/planet_5/minion_5_idle.png',    frames: 4, frameRange: [0, 0], frameDurationsMs: [160], loop: false, chromaKeyColor: false },
            hurt:          { src: '/images/strips/enemies/planet_5/minion_5_hurt_ko.png', frames: 4, frameRange: [0, 1], frameDurationsMs: [60, 110], loop: false, chromaKeyColor: false },
            ko:            { src: '/images/strips/enemies/planet_5/minion_5_hurt_ko.png', frames: 4, frameRange: [2, 3], frameDurationsMs: [110, 160], loop: false, chromaKeyColor: false }
        }
    },
    minion_6: {
        availableStrips: {
            idle:          { src: '/images/strips/enemies/planet_6/minion_6_idle.png',    frames: 4, frameDurationsMs: [170, 155, 165, 150], loop: true,  chromaKeyColor: false },
            walk_forward:  { src: '/images/strips/enemies/planet_6/minion_6_walk.png',    frames: 6, frameDurationsMs: [96, 84, 90, 96, 84, 90], loop: true,  chromaKeyColor: false },
            walk_backward: { src: '/images/strips/enemies/planet_6/minion_6_walk.png',    frames: 6, frameDurationsMs: [116, 102, 108, 116, 102, 108], loop: true,  chromaKeyColor: false },
            light:         { src: '/images/strips/enemies/planet_6/minion_6_attack.png',  frames: 4, frameDurationsMs: [78, 42, 68, 88], loop: false, chromaKeyColor: false },
            heavy:         { src: '/images/strips/enemies/planet_6/minion_6_heavy.png',   frames: 6, frameDurationsMs: [124, 104, 44, 48, 90, 108], loop: false, chromaKeyColor: false },
            special:       { src: '/images/strips/enemies/planet_6/minion_6_heavy.png',   frames: 6, frameDurationsMs: [115, 96, 44, 48, 86, 102], loop: false, chromaKeyColor: false },
            block:         { src: '/images/strips/enemies/planet_6/minion_6_idle.png',    frames: 4, frameRange: [0, 0], frameDurationsMs: [160], loop: false, chromaKeyColor: false },
            hurt:          { src: '/images/strips/enemies/planet_6/minion_6_hurt_ko.png', frames: 4, frameRange: [0, 1], frameDurationsMs: [60, 110], loop: false, chromaKeyColor: false },
            ko:            { src: '/images/strips/enemies/planet_6/minion_6_hurt_ko.png', frames: 4, frameRange: [2, 3], frameDurationsMs: [110, 160], loop: false, chromaKeyColor: false }
        }
    }
};

/**
 * Hero-specific animation personality profiles:
 * Controls stance posture, lean angles, hover/foot-glow, smear geometry & colors,
 * dash afterimage density, and landing weight.
 */
export const HERO_ANIMATION_PROFILES = Object.freeze({
    WARRIOR: {
        id: 'WARRIOR',
        smearStyle: 'broad_cleave',
        glow: '#38bdf8',
        accent: '#fde047',
        core: '#f0f9ff',
        trailTint: 'rgba(56, 189, 248, 0.36)',
        parryDomeColor: '#38bdf8',
        idleBreathRate: 3.3,
        idleBreathAmp: 0.017,
        idleSwayAmp: 0.014,
        baseLean: 0.015,
        forwardLean: 0.095,    // ~5.4 deg aggressive grounded lean
        backwardLean: -0.070,  // ~-4.0 deg guarded retreat
        dashLean: 0.24,        // ~13.8 deg aerodynamic surge
        windupLean: -0.175,    // ~-10 deg weighty backswing
        activeLean: 0.22,      // ~+12.6 deg cleave drive
        strideBobAmp: 5.5,
        hoverAmp: 0,
        hoverGlowColor: null,
        crouchScaleY: 1.0,
        afterimageInterval: 0.036,
        afterimageCount: 5,
        landingWeight: 1.15
    },
    MAGE: {
        id: 'MAGE',
        smearStyle: 'chronal_ring',
        glow: '#38bdf8',
        accent: '#fde047',
        core: '#e0f2fe',
        trailTint: 'rgba(168, 85, 247, 0.35)',
        parryDomeColor: '#67e8f9',
        idleBreathRate: 2.9,
        idleBreathAmp: 0.014,
        idleSwayAmp: 0.016,
        baseLean: 0.0,
        forwardLean: 0.075,    // ~4.3 deg gliding forward lean
        backwardLean: -0.068,
        dashLean: 0.21,
        windupLean: -0.13,
        activeLean: 0.16,
        strideBobAmp: 3.0,
        hoverAmp: 6.5,         // graceful arcane levitation
        hoverGlowColor: '#38bdf8',
        hoverAccentColor: '#fde047',
        crouchScaleY: 1.0,
        afterimageInterval: 0.040,
        afterimageCount: 4,
        landingWeight: 0.72
    },
    ASSASSIN: {
        id: 'ASSASSIN',
        smearStyle: 'twin_razor',
        glow: '#a855f7',
        accent: '#e879f9',
        core: '#fae8ff',
        trailTint: 'rgba(168, 85, 247, 0.40)',
        parryDomeColor: '#c084fc',
        idleBreathRate: 4.1,
        idleBreathAmp: 0.015,
        idleSwayAmp: 0.018,
        baseLean: 0.052,       // ~3 deg low coiled stalker posture
        forwardLean: 0.115,    // ~6.6 deg razor sprint lean
        backwardLean: -0.072,
        dashLean: 0.27,        // ~15.5 deg explosive blink dash
        windupLean: -0.145,
        activeLean: 0.25,
        strideBobAmp: 6.2,
        hoverAmp: 0,
        hoverGlowColor: null,
        crouchScaleY: 0.975,   // subtle low agile stance
        afterimageInterval: 0.026,
        afterimageCount: 5,
        landingWeight: 0.85
    },
    PALADIN: {
        id: 'PALADIN',
        smearStyle: 'solar_cleave',
        glow: '#facc15',
        accent: '#fef08a',
        core: '#fffbeb',
        trailTint: 'rgba(250, 204, 21, 0.36)',
        parryDomeColor: '#fbbf24',
        idleBreathRate: 3.0,
        idleBreathAmp: 0.016,
        idleSwayAmp: 0.011,
        baseLean: 0.0,         // stalwart upright noble posture
        forwardLean: 0.082,    // ~4.7 deg armored advance
        backwardLean: -0.065,
        dashLean: 0.21,
        windupLean: -0.165,
        activeLean: 0.20,
        strideBobAmp: 4.8,
        hoverAmp: 0,
        hoverGlowColor: null,
        crouchScaleY: 1.0,
        afterimageInterval: 0.038,
        afterimageCount: 4,
        landingWeight: 1.22
    },
    DEFAULT: {
        id: 'DEFAULT',
        smearStyle: 'broad_cleave',
        glow: '#fb923c',
        accent: '#fde047',
        core: '#fff7ed',
        trailTint: 'rgba(251, 146, 60, 0.34)',
        parryDomeColor: '#4deeea',
        idleBreathRate: 3.4,
        idleBreathAmp: 0.015,
        idleSwayAmp: 0.014,
        baseLean: 0.0,
        forwardLean: 0.088,
        backwardLean: -0.070,
        dashLean: 0.22,
        windupLean: -0.15,
        activeLean: 0.19,
        strideBobAmp: 5.0,
        hoverAmp: 0,
        hoverGlowColor: null,
        crouchScaleY: 1.0,
        afterimageInterval: 0.038,
        afterimageCount: 4,
        landingWeight: 1.0
    }
});

export function getHeroProfile(heroClass) {
    return HERO_ANIMATION_PROFILES[heroClass] || HERO_ANIMATION_PROFILES.DEFAULT;
}

/**
 * Maps a Fighter's live combat & locomotion telemetry to one of the 14 canonical states.
 */
export function resolveAnimationAction(fighter) {
    if (!fighter) return 'idle';
    if (fighter.state === 'ko') return 'ko';
    if (fighter.victoryMode && fighter.state === 'idle') return 'victory';
    if (fighter.parryTimer > 0) return 'parry';
    if (fighter.state === 'hitstun') return 'hurt';
    if (fighter.state === 'light') return 'light';
    if (fighter.state === 'heavy') return 'heavy';
    if (fighter.state === 'special') return 'special';
    if (fighter.state === 'dash') return 'dash';
    if (fighter.state === 'jump' || !fighter.isGrounded()) return 'jump';
    if (fighter.state === 'block') return 'block';
    if (fighter.state === 'crouch') return 'crouch';
    if (fighter.state === 'walk') {
        const movingForward = (fighter.vx * fighter.facing) >= -5;
        return movingForward ? 'walk_forward' : 'walk_backward';
    }
    return 'idle';
}

/**
 * Resolves exact frame index from a non-uniform per-frame millisecond schedule.
 * Example: durationsMs = [110, 95, 40, 45, 75, 90]
 */
export function resolveVariableFrameIndex(durationsMs, elapsedMs, loop = false) {
    if (!Array.isArray(durationsMs) || durationsMs.length === 0) return 0;
    let total = 0;
    for (let i = 0; i < durationsMs.length; i++) {
        total += Math.max(1, durationsMs[i]);
    }
    if (total <= 0) return 0;

    let t = Math.max(0, elapsedMs);
    if (loop) {
        t = t % total;
    } else if (t >= total) {
        return durationsMs.length - 1;
    }

    let acc = 0;
    for (let i = 0; i < durationsMs.length; i++) {
        acc += Math.max(1, durationsMs[i]);
        if (t < acc) return i;
    }
    return durationsMs.length - 1;
}

/**
 * Non-linear fighting-game frame selector for 4-frame attack clips.
 */
export function pickAtlasAttackFrameIndex(progress, action, comboStep = 1) {
    if (action === 'heavy') {
        if (progress < 0.30) return 0; // weighty anticipation hold
        if (progress < 0.48) return 1; // explosive smear snap
        if (progress < 0.78) return 2; // full impact extension
        return 3;                      // follow-through settle
    }
    if (action === 'special') {
        if (progress < 0.24) return 0;
        if (progress < 0.46) return 1;
        if (progress < 0.78) return 2;
        return 3;
    }
    if (action === 'light' && comboStep === 3) {
        if (progress < 0.25) return 0;
        if (progress < 0.44) return 1;
        if (progress < 0.76) return 2;
        return 3;
    }
    if (action === 'light' && comboStep === 2) {
        if (progress < 0.16) return 1;
        if (progress < 0.42) return 2;
        if (progress < 0.72) return 3;
        return 0;
    }
    if (progress < 0.18) return 0;
    if (progress < 0.40) return 1;
    if (progress < 0.74) return 2;
    return 3;
}

/**
 * Resolves the active frame from:
 *   1. An opt-in high-frame horizontal strip registered for `action` (60–75 frame pipeline)
 *   2. The character's JSON atlas clip with variable timing / velocity-mapped poses
 *   3. Legacy 4x3 grid sheet fallback
 */
export function resolveStripOrAtlasFrame(sheet, strips, action, fighter, legacyAnimMap) {
    // Layer 1: High-frame horizontal strips registered for `action` (or fallback to `strips.idle` for strip-only enemies)
    const strip = strips?.[action] || (!sheet && strips?.idle ? strips.idle : null);
    if (strip && Array.isArray(strip.frames) && strip.frames.length > 0) {
        const matchedDirectly = Boolean(strips?.[action]);
        const isLoop = matchedDirectly ? Boolean(strip.loop) : false;
        const clockSec = isLoop
            ? (action === 'walk_forward' || action === 'walk_backward' ? fighter.walkAnimTime : fighter.animTime)
            : fighter.stateElapsed;
        let rawIdx = matchedDirectly
            ? resolveVariableFrameIndex(strip.frameDurationsMs, clockSec * 1000, isLoop)
            : 0;
        if (action === 'ko' && matchedDirectly && strip.frames.length >= 2) {
            // Sync KO strip frames directly to airborne launch vs ground bounce/collapse physics
            rawIdx = (fighter.koGrounded || fighter.koBounceCount >= 1)
                ? strip.frames.length - 1
                : 0;
        }
        const idx = (action === 'walk_backward' && matchedDirectly)
            ? (strip.frames.length - 1 - (rawIdx % strip.frames.length))
            : rawIdx;
        return {
            frame: strip.frames[idx] || strip.frames[0],
            baseHeight: strip.baseHeight || sheet?.baseHeight || 200,
            footOffsetY: strip.footOffsetY || 0,
            fromStrip: true,
            hasRealKoPose: matchedDirectly && Boolean(strip.hasRealKoPose)
        };
    }

    if (!sheet) return null;

    // Layer 2: Existing JSON Atlas with variable timing & physics-coupled pose mapping
    const spec = DEFAULT_TIMING_TABLES[action] || DEFAULT_TIMING_TABLES.idle;
    const atlasClip = sheet.animations?.[spec.atlasClip];
    if (atlasClip && Array.isArray(atlasClip.frames) && atlasClip.frames.length > 0) {
        const count = atlasClip.frames.length;
        let idx = 0;

        if (action === 'jump') {
            // Takeoff -> Rise -> Apex -> Fall -> Landing brace
            if (fighter.takeoffTimer > 0 || fighter.vy < -280) idx = 0;
            else if (fighter.vy < 110) idx = Math.min(1, count - 1);
            else if (fighter.vy < 360) idx = Math.min(2, count - 1);
            else idx = count - 1;
        } else if (action === 'dash') {
            idx = Math.min(1, count - 1);
        } else if (action === 'parry') {
            idx = Math.min(1, count - 1);
        } else if (action === 'light' || action === 'heavy' || action === 'special') {
            idx = Math.min(count - 1, pickAtlasAttackFrameIndex(fighter.stateProgress, action, fighter.comboStep));
        } else if (action === 'walk_forward' || action === 'walk_backward') {
            const elapsedMs = fighter.walkAnimTime * 1000;
            const rawIdx = resolveVariableFrameIndex(spec.frameDurationsMs, elapsedMs, true);
            // Reverse stride order slightly for guarded backward walk
            idx = action === 'walk_backward'
                ? (count - 1 - (rawIdx % count))
                : (rawIdx % count);
        } else if (action === 'victory') {
            const rawIdx = resolveVariableFrameIndex(spec.frameDurationsMs, fighter.animTime * 1000, true);
            idx = rawIdx % count;
        } else if (spec.loop) {
            const rawIdx = resolveVariableFrameIndex(spec.frameDurationsMs, fighter.animTime * 1000, true);
            idx = rawIdx % count;
        } else {
            const rawIdx = resolveVariableFrameIndex(spec.frameDurationsMs, fighter.stateElapsed * 1000, false);
            idx = Math.min(count - 1, rawIdx);
        }

        const frameKey = atlasClip.frames[idx];
        return {
            frame: sheet.frames[frameKey] || Object.values(sheet.frames)[0],
            baseHeight: sheet.baseHeight,
            footOffsetY: 0,
            fromStrip: false
        };
    }

    // Layer 3: Legacy 4x3 grid sheet fallback
    if (Array.isArray(sheet.frames?.[0])) {
        const move = legacyAnimMap?.[fighter.heroClass];
        let row = 2;
        let col = 0;
        if (action === 'idle' || action === 'victory') {
            [row, col] = move ? move.idle : [2, 0];
        } else if (action === 'walk_forward' || action === 'walk_backward') {
            const frames = move ? move.walk : [0, 1, 2, 3];
            const rate = move ? move.walkRate : 7;
            row = 0;
            col = frames[Math.floor(fighter.walkAnimTime * rate) % frames.length];
        } else if (action === 'jump') {
            [row, col] = move ? move.jump : [0, 1];
        } else if (action === 'dash') {
            [row, col] = move ? move.dash : [0, 1];
        } else if (action === 'block' || action === 'crouch' || action === 'parry') {
            [row, col] = move?.block || [2, 3];
        } else if (action === 'light' || action === 'heavy' || action === 'special') {
            const atk = move?.[action] || { row: 1, frames: [0, 1, 2, 3] };
            const idx = Math.min(atk.frames.length - 1, pickAtlasAttackFrameIndex(fighter.stateProgress, action, fighter.comboStep));
            row = atk.row;
            col = atk.frames[idx];
        }
        return {
            frame: sheet.frames[row]?.[col] || sheet.frames[2]?.[0] || sheet.frames[0][0],
            baseHeight: sheet.baseHeight,
            footOffsetY: 0,
            fromStrip: false
        };
    }

    return {
        frame: sheet.frames.idle_0 || Object.values(sheet.frames)[0],
        baseHeight: sheet.baseHeight,
        footOffsetY: 0,
        fromStrip: false
    };
}

/**
 * Computes foot-locked procedural kinematics (offsetX, offsetY, tilt, shearX, scaleX, scaleY)
 * for any of the 14 fighting states. Every transform pivots strictly at `(x, footY)`.
 */
export function computeProceduralPose(fighter, action, profile) {
    const t = fighter.animTime;
    const prog = fighter.stateProgress || 0;
    const speedRatio = Math.min(1.2, Math.abs(fighter.vx) / Math.max(1, fighter.getMoveSpeed()));

    let offsetX = 0;
    let offsetY = 0;
    let tilt = (fighter.bodyTilt || 0) + (profile.baseLean || 0);
    let shearX = 0;
    let scaleX = fighter.squashX;
    let scaleY = fighter.squashY * (profile.crouchScaleY || 1);
    let showChargeGlint = false;
    let hoverGlowAlpha = 0;

    if (action === 'idle' || action === 'victory') {
        // Multi-harmonic organic breathing (chest rise + subtle foot-locked shear sway)
        const primary = Math.sin(t * profile.idleBreathRate);
        const secondary = Math.sin(t * profile.idleBreathRate * 0.5 + 0.9);
        scaleY *= 1 + primary * profile.idleBreathAmp + secondary * 0.005;
        scaleX *= 1 - primary * (profile.idleBreathAmp * 0.45);
        shearX = Math.sin(t * 1.9) * 0.015;
        tilt += Math.sin(t * 2.1) * profile.idleSwayAmp;

        if (action === 'victory') {
            scaleY *= 1 + Math.abs(Math.sin(t * 4.5)) * 0.025;
            tilt += Math.sin(t * 3.0) * 0.025;
        }
        if (profile.hoverAmp > 0) {
            offsetY = -5 - Math.sin(t * 2.8) * profile.hoverAmp;
            hoverGlowAlpha = 0.55 + Math.sin(t * 3.6) * 0.2;
        }
    } else if (action === 'walk_forward' || action === 'walk_backward') {
        const isForward = action === 'walk_forward';
        const cadence = (fighter.moveStyle?.strideCadence || 2.35) * (isForward ? 1.0 : 0.84);
        const strideWave = Math.sin(fighter.walkAnimTime * cadence * Math.PI);
        const bobScale = isForward ? 1.0 : 0.65;
        offsetY = -Math.abs(strideWave) * profile.strideBobAmp * speedRatio * bobScale;
        shearX = strideWave * (isForward ? 0.048 : -0.032) * speedRatio;
        tilt += Math.sin(fighter.walkAnimTime * cadence * Math.PI) * 0.022 * speedRatio;

        if (profile.hoverAmp > 0) {
            offsetY = -6 - Math.sin(t * 3.6) * (profile.hoverAmp * 0.72);
            hoverGlowAlpha = 0.68 + Math.sin(t * 5.0) * 0.18;
        }
    } else if (action === 'jump') {
        if (fighter.takeoffTimer > 0) {
            const k = fighter.takeoffTimer / 0.065;
            scaleX *= 1 + 0.12 * k;
            scaleY *= 1 - 0.12 * k;
        } else if (fighter.vy < -160) {
            // Rising stretch
            scaleX *= 0.93;
            scaleY *= 1.08;
        } else if (Math.abs(fighter.vy) <= 160) {
            // Apex hang — level out smoothly
            tilt *= 0.35;
        } else {
            // Falling stretch
            scaleX *= 0.95;
            scaleY *= 1.06;
        }
        if (profile.hoverAmp > 0) {
            hoverGlowAlpha = 0.45;
        }
    } else if (action === 'dash') {
        const dirSign = fighter.dashDir === fighter.facing ? 1 : -1;
        tilt = dirSign * profile.dashLean;
        shearX = -dirSign * 0.14;
        scaleX *= 1.12;
        scaleY *= 0.90;
        offsetY = 3;
        if (profile.hoverAmp > 0) {
            offsetY = -5;
            hoverGlowAlpha = 0.85;
        }
    } else if (action === 'crouch') {
        scaleX *= 1.06;
        scaleY *= 0.93;
        tilt += 0.04;
    } else if (action === 'block') {
        const recoil = fighter.recoilTimer > 0 ? (fighter.recoilTimer / 0.18) : 0;
        offsetX = -11 * recoil;
        tilt = -0.14 * (0.45 + 0.55 * recoil);
        scaleX *= 1 - 0.06 * recoil;
        scaleY *= 1 + 0.05 * recoil;
    } else if (action === 'parry') {
        const p = Math.min(1, fighter.parryTimer / 0.24);
        offsetX = 16 * Math.sin(p * Math.PI);
        tilt = 0.14 * p;
        scaleX *= 1 + 0.08 * p;
        scaleY *= 1 - 0.04 * p;
    } else if (action === 'light' || action === 'heavy' || action === 'special') {
        const isHeavy = action === 'heavy';
        const isSpecial = action === 'special';
        const isFinisher = action === 'light' && fighter.comboStep === 3;
        const windupEnd = isHeavy ? 0.30 : (isSpecial ? 0.24 : (isFinisher ? 0.25 : 0.18));
        const activeEnd = isHeavy ? 0.76 : (isSpecial ? 0.78 : 0.72);

        if (prog < windupEnd) {
            // Anticipation coil back
            const k = prog / Math.max(0.01, windupEnd);
            const eased = k * k;
            const pull = isHeavy ? 22 : (isSpecial ? 16 : (isFinisher ? 15 : 8));
            offsetX = -pull * eased;
            tilt = profile.windupLean * (isHeavy ? 1.15 : (isFinisher ? 0.95 : 0.65)) * eased;
            shearX = (isHeavy ? 0.095 : 0.055) * eased;
            scaleX *= 1 - (isHeavy ? 0.07 : 0.04) * eased;
            scaleY *= 1 - (isHeavy ? 0.06 : 0.03) * eased;
            showChargeGlint = (isHeavy && k > 0.32) || (isFinisher && k > 0.36) || (isSpecial && k > 0.25);
        } else if (prog < activeEnd) {
            // Explosive forward snap & extension
            const k = (prog - windupEnd) / Math.max(0.01, activeEnd - windupEnd);
            const snap = Math.sin(k * Math.PI);
            const reach = isHeavy ? 46 : (isSpecial ? 38 : (isFinisher ? 38 : (fighter.comboStep === 2 ? 28 : 22)));
            offsetX = reach * (0.4 + 0.6 * snap);
            tilt = profile.activeLean * (isHeavy ? 1.15 : (fighter.comboStep === 2 ? 0.75 : 0.92)) * snap;
            shearX = -(isHeavy ? 0.13 : 0.085) * snap;
            scaleX *= 1 + (isHeavy ? 0.11 : 0.065) * snap;
            scaleY *= 1 - (isHeavy ? 0.07 : 0.04) * snap;
        } else {
            // Damped spring recovery back to neutral stance
            const k = (prog - activeEnd) / Math.max(0.01, 1 - activeEnd);
            const settle = Math.pow(1 - k, 2);
            offsetX = (isHeavy ? 14 : 9) * settle;
            tilt = profile.activeLean * 0.28 * settle;
            shearX = -0.03 * settle;
        }

        if (profile.hoverAmp > 0) {
            offsetY -= 4;
            hoverGlowAlpha = 0.8;
        }
    } else if (action === 'hurt') {
        const snap = Math.min(1, fighter.stateElapsed / 0.06);
        const relax = Math.max(0, 1 - fighter.stateElapsed / 0.35);
        offsetX = -12 * snap * relax;
        tilt = -0.26 * (0.55 + 0.45 * relax);
        shearX = 0.11 * relax;
    } else if (action === 'ko') {
        tilt = fighter.koFallAngle ?? -1.535;
        if (fighter.koGrounded || fighter.isGrounded()) {
            offsetY = 20;
        }
    }

    // Subtle damped landing impact squash recovery
    if (fighter.groundImpactTimer > 0 && action !== 'jump' && action !== 'ko') {
        const k = fighter.groundImpactTimer / 0.14;
        const w = profile.landingWeight || 1.0;
        scaleX *= 1 + 0.08 * k * w;
        scaleY *= 1 - 0.08 * k * w;
    }

    // Smooth turn-around micro-damping
    if (fighter.turnTimer > 0 && (action === 'walk_forward' || action === 'walk_backward' || action === 'idle')) {
        const k = fighter.turnTimer / 0.12;
        scaleX *= 1 - 0.08 * Math.sin(k * Math.PI);
    }

    return {
        offsetX,
        offsetY,
        tilt,
        shearX,
        scaleX,
        scaleY,
        showChargeGlint,
        hoverGlowAlpha
    };
}
