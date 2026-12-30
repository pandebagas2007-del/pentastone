(function (global) {
  'use strict';

  // Seamless X-periodic value noise & fBM so equirectangular 3D planet textures wrap 360 deg with zero seam
  function hash2(ix, iy, seed) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function smoothstep(t) {
    return t * t * (3 - 2 * t);
  }

  function periodicNoise(u, v, freqX, freqY, seed) {
    const x = u * freqX;
    const y = v * freqY;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const tx = smoothstep(x - x0);
    const ty = smoothstep(y - y0);
    const ix0 = ((x0 % freqX) + freqX) % freqX;
    const ix1 = (ix0 + 1) % freqX;
    const iy0 = Math.max(0, Math.min(freqY, y0));
    const iy1 = Math.max(0, Math.min(freqY, y0 + 1));

    const v00 = hash2(ix0, iy0, seed);
    const v10 = hash2(ix1, iy0, seed);
    const v01 = hash2(ix0, iy1, seed);
    const v11 = hash2(ix1, iy1, seed);

    const a = v00 + (v10 - v00) * tx;
    const b = v01 + (v11 - v01) * tx;
    return a + (b - a) * ty;
  }

  function fbm(u, v, baseX, baseY, octaves, seed) {
    let sum = 0;
    let amp = 0.5;
    let norm = 0;
    let fx = baseX;
    let fy = baseY;
    for (let o = 0; o < octaves; o++) {
      sum += periodicNoise(u, v, fx, fy, seed + o * 97) * amp;
      norm += amp;
      amp *= 0.5;
      fx *= 2;
      fy *= 2;
    }
    return sum / norm;
  }

  function ridgedFbm(u, v, baseX, baseY, octaves, seed) {
    let sum = 0;
    let amp = 0.5;
    let norm = 0;
    let fx = baseX;
    let fy = baseY;
    for (let o = 0; o < octaves; o++) {
      const n = periodicNoise(u, v, fx, fy, seed + o * 131);
      const r = 1 - Math.abs(n * 2 - 1);
      sum += r * r * amp;
      norm += amp;
      amp *= 0.5;
      fx *= 2;
      fy *= 2;
    }
    return sum / norm;
  }

  function clampByte(v) {
    return v < 0 ? 0 : (v > 255 ? 255 : v | 0);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function makeTexture(THREE, canvas, isColor) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  function generatePlanetMaps(THREE, kind) {
    const w = 512;
    const h = 256;
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = w;
    diffCanvas.height = h;
    const diffCtx = diffCanvas.getContext('2d');
    const diffImg = diffCtx.createImageData(w, h);

    const emisCanvas = document.createElement('canvas');
    emisCanvas.width = w;
    emisCanvas.height = h;
    const emisCtx = emisCanvas.getContext('2d');
    const emisImg = emisCtx.createImageData(w, h);

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = w;
    bumpCanvas.height = h;
    const bumpCtx = bumpCanvas.getContext('2d');
    const bumpImg = bumpCtx.createImageData(w, h);

    const dd = diffImg.data;
    const ed = emisImg.data;
    const bd = bumpImg.data;

    for (let y = 0; y < h; y++) {
      const v = y / (h - 1);
      const lat = Math.abs(v - 0.5) * 2;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const idx = (y * w + x) * 4;

        let r = 30, g = 30, b = 40;
        let er = 0, eg = 0, eb = 0;
        let bh = 128;

        if (kind === 0) {
          // Planet 1: Nebula of Destruction (obsidian volcanic plates + incandescent magma rivers)
          const crust = fbm(u, v, 8, 4, 4, 11);
          const ridge = ridgedFbm(u, v, 6, 3, 4, 41);
          const fine = periodicNoise(u, v, 24, 12, 71);
          const crack = Math.max(0, (ridge - 0.64) / 0.36);
          const magma = Math.pow(crack, 1.55);

          r = lerp(28, 72, crust) + fine * 14;
          g = lerp(18, 42, crust) + fine * 8;
          b = lerp(22, 40, crust);

          if (magma > 0.02) {
            const hot = Math.min(1, magma * 1.4);
            r = lerp(r, 255, hot);
            g = lerp(g, lerp(68, 225, magma * magma), hot);
            b = lerp(b, lerp(14, 90, magma * magma * magma), hot);
            er = clampByte(255 * Math.min(1, magma * 1.55));
            eg = clampByte(lerp(45, 215, magma) * Math.min(1, magma * 1.35));
            eb = clampByte(70 * magma * magma);
          }
          bh = clampByte(lerp(220, 28, magma) - (1 - crust) * 70);
        } else if (kind === 1) {
          // Planet 2: Dimensional Rift (arctic sapphire glacier plates + glowing electric cyan rifts)
          const ice = fbm(u, v, 8, 4, 4, 103);
          const rift = ridgedFbm(u, v, 6, 3, 4, 157);
          const crack = Math.max(0, (rift - 0.68) / 0.32);
          const glow = Math.pow(crack, 1.45);
          const polar = Math.max(0, (lat - 0.62) / 0.38);

          r = lerp(38, 145, ice) + polar * 55;
          g = lerp(88, 200, ice) + polar * 42;
          b = lerp(165, 248, ice) + polar * 12;

          if (glow > 0.02) {
            const k = Math.min(1, glow * 1.35);
            r = lerp(r, 180, k);
            g = lerp(g, 248, k);
            b = lerp(b, 255, k);
            er = clampByte(90 * k);
            eg = clampByte(225 * k);
            eb = clampByte(255 * k);
          }
          bh = clampByte(lerp(215, 22, glow) - (1 - ice) * 65);
        } else if (kind === 2) {
          // Planet 3: Mirage Citadel (emerald biosphere, glowing teal oceans, jade crystal veins)
          const cont = fbm(u, v, 6, 3, 5, 211);
          const detail = fbm(u, v, 14, 7, 3, 257);
          const vein = ridgedFbm(u, v, 8, 4, 3, 293);
          const isLand = cont > 0.47;

          if (isLand) {
            const hLand = Math.min(1, (cont - 0.47) / 0.38);
            r = lerp(32, 108, detail) + hLand * 22;
            g = lerp(112, 205, hLand * 0.65 + detail * 0.35);
            b = lerp(62, 118, detail);
            bh = clampByte(145 + hLand * 105);
            if (vein > 0.78) {
              const j = (vein - 0.78) / 0.22;
              er = clampByte(40 * j);
              eg = clampByte(235 * j);
              eb = clampByte(150 * j);
            }
          } else {
            const depth = Math.max(0, cont / 0.47);
            r = lerp(12, 34, depth);
            g = lerp(68, 142, depth);
            b = lerp(108, 152, depth);
            bh = 75;
            er = 6;
            eg = clampByte(26 * depth);
            eb = clampByte(38 * depth);
          }
        } else if (kind === 3) {
          // Planet 4: Chronos Sanctuary (deep astral violet nebula + golden meridian/time lines)
          const neb = fbm(u, v, 6, 3, 5, 317);
          const swirl = fbm(u + neb * 0.14, v, 10, 5, 4, 359);
          const starNoise = periodicNoise(u, v, 48, 24, 389);
          const star = starNoise > 0.94 ? (starNoise - 0.94) / 0.06 : 0;

          r = lerp(32, 138, swirl);
          g = lerp(22, 92, neb);
          b = lerp(78, 212, swirl * 0.65 + neb * 0.35);

          // Subtle luminous antique-gold astral latitude & longitude runes
          const latLine = Math.abs(((v * 6) % 1) - 0.5);
          const lonLine = Math.abs(((u * 12) % 1) - 0.5);
          const grid = (latLine < 0.022 || lonLine < 0.015) && lat < 0.86 ? 0.55 : 0;

          if (grid > 0 || star > 0) {
            const k = Math.min(1, grid + star);
            r = lerp(r, 252, k);
            g = lerp(g, 224, k);
            b = lerp(b, 130, k);
            er = clampByte(235 * k + 35 * swirl);
            eg = clampByte(188 * k + 20 * neb);
            eb = clampByte(95 * k + 75 * swirl);
          } else {
            er = clampByte(42 * swirl);
            eg = clampByte(24 * neb);
            eb = clampByte(92 * swirl);
          }
          bh = clampByte(115 + swirl * 65 + grid * 50);
        } else {
          // Planet 5: Sanctum of the Astral Mind (celestial gold & ivory marble + radiant light veins)
          const marble = fbm(u, v, 6, 3, 5, 421);
          const bands = Math.sin((u * 8 + marble * 3.2) * Math.PI * 2) * 0.5 + 0.5;
          const vein = ridgedFbm(u, v, 8, 4, 4, 463);
          const glow = Math.max(0, (vein - 0.72) / 0.28);

          r = lerp(175, 254, marble * 0.6 + bands * 0.4);
          g = lerp(138, 232, marble * 0.6 + bands * 0.4);
          b = lerp(68, 168, marble * 0.7 + bands * 0.3);

          er = clampByte(45 + 195 * glow + 35 * bands);
          eg = clampByte(32 + 165 * glow + 28 * bands);
          eb = clampByte(10 + 95 * glow);
          bh = clampByte(115 + marble * 90 + glow * 40);
        }

        dd[idx] = clampByte(r);
        dd[idx + 1] = clampByte(g);
        dd[idx + 2] = clampByte(b);
        dd[idx + 3] = 255;

        ed[idx] = er;
        ed[idx + 1] = eg;
        ed[idx + 2] = eb;
        ed[idx + 3] = 255;

        bd[idx] = bh;
        bd[idx + 1] = bh;
        bd[idx + 2] = bh;
        bd[idx + 3] = 255;
      }
    }

    diffCtx.putImageData(diffImg, 0, 0);
    emisCtx.putImageData(emisImg, 0, 0);
    bumpCtx.putImageData(bumpImg, 0, 0);

    return {
      map: makeTexture(THREE, diffCanvas, true),
      emissiveMap: makeTexture(THREE, emisCanvas, true),
      bumpMap: makeTexture(THREE, bumpCanvas, false)
    };
  }

  function createCloudTexture(THREE) {
    const w = 512;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      const v = y / (h - 1);
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const n = fbm(u, v, 8, 4, 4, 601);
        const alpha = Math.max(0, (n - 0.50) / 0.34);
        const idx = (y * w + x) * 4;
        d[idx] = 215;
        d[idx + 1] = 255;
        d[idx + 2] = 232;
        d[idx + 3] = clampByte(alpha * 155);
      }
    }
    ctx.putImageData(img, 0, 0);
    return makeTexture(THREE, c, true);
  }

  function createAtmosphereMesh(THREE, radius, colorHex, intensity, power) {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(colorHex) },
        uIntensity: { value: intensity },
        uPower: { value: power }
      },
      vertexShader: [
        'varying vec3 vNormal;',
        'varying vec3 vViewDir;',
        'void main() {',
        '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
        '  vNormal = normalize(normalMatrix * normal);',
        '  vViewDir = normalize(-mvPos.xyz);',
        '  gl_Position = projectionMatrix * mvPos;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uColor;',
        'uniform float uIntensity;',
        'uniform float uPower;',
        'varying vec3 vNormal;',
        'varying vec3 vViewDir;',
        'void main() {',
        '  float ndotv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);',
        '  float fresnel = pow(1.0 - ndotv, uPower) * uIntensity;',
        '  gl_FragColor = vec4(uColor, clamp(fresnel, 0.0, 1.0));',
        '}'
      ].join('\n'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide
    });
    return new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 28), mat);
  }

  function createSwirlRingTexture(THREE, innerColor, midColor, outerColor, arms, opacityScale) {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    const d = img.data;
    const cIn = new THREE.Color(innerColor);
    const cMid = new THREE.Color(midColor);
    const cOut = new THREE.Color(outerColor);
    const half = size * 0.5;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x - half) / half;
        const dy = (y - half) / half;
        const r = Math.hypot(dx, dy);
        const idx = (y * size + x) * 4;
        if (r < 0.34 || r > 0.99) {
          d[idx + 3] = 0;
          continue;
        }
        const rn = (r - 0.34) / 0.65;
        const ang = Math.atan2(dy, dx);
        const spiral1 = Math.sin(ang * arms + rn * 13.0) * 0.5 + 0.5;
        const spiral2 = Math.sin(ang * (arms + 2) - rn * 7.5 + 1.4) * 0.5 + 0.5;
        const band = 0.42 + 0.58 * (spiral1 * 0.68 + spiral2 * 0.32);
        const edgeFade = Math.sin(Math.min(1, rn) * Math.PI);
        const coreHot = Math.pow(1 - rn, 2.2);

        const col = rn < 0.45
          ? cIn.clone().lerp(cMid, rn / 0.45)
          : cMid.clone().lerp(cOut, (rn - 0.45) / 0.55);

        const boost = 1 + coreHot * 0.8;
        d[idx] = clampByte(col.r * 255 * boost);
        d[idx + 1] = clampByte(col.g * 255 * boost);
        d[idx + 2] = clampByte(col.b * 255 * boost);
        d[idx + 3] = clampByte(Math.min(1, edgeFade * band * (opacityScale || 1.0)) * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  function createClockDialRingTexture(THREE) {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.translate(size / 2, size / 2);

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 232, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 176, 0, Math.PI * 2);
    ctx.stroke();

    const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const major = i % 4 === 0;
      ctx.strokeStyle = major ? '#fef08a' : 'rgba(253, 224, 71, 0.48)';
      ctx.lineWidth = major ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (major ? 176 : 216), Math.sin(a) * (major ? 176 : 216));
      ctx.lineTo(Math.cos(a) * 232, Math.sin(a) * 232);
      ctx.stroke();

      if (major) {
        ctx.save();
        ctx.rotate(a + Math.PI / 2);
        ctx.fillText(romans[i / 4], 0, -203);
        ctx.restore();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  function createGearMesh(THREE, radius, mat) {
    const g = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.18, 8, 20), mat);
    g.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, radius * 0.25, 10), mat);
    hub.rotation.x = Math.PI / 2;
    g.add(hub);
    const toothGeo = new THREE.BoxGeometry(radius * 0.22, radius * 0.26, radius * 0.22);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(toothGeo, mat);
      tooth.position.set(Math.cos(a) * (radius * 1.14), Math.sin(a) * (radius * 1.14), 0);
      tooth.rotation.z = a;
      g.add(tooth);
    }
    return g;
  }

  function placeOnSphere(THREE, mesh, radius, theta, phi) {
    const dir = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta)
    );
    mesh.position.copy(dir).multiplyScalar(radius);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  }
  function buildPlanet3D(THREE, cfg, idx, maxAnisotropy) {
    const visualRoot = new THREE.Group();
    const tiltGroup = new THREE.Group();
    const spinGroup = new THREE.Group();
    tiltGroup.add(spinGroup);
    visualRoot.add(tiltGroup);

    const updaters = [];
    let setLockedState = null;

    if (idx < 5) {
      const radii = [1.46, 1.48, 1.54, 1.48, 1.56];
      const tilts = [0.26, -0.30, 0.20, 0.34, -0.18];
      const spinSpeeds = [0.42, 0.46, 0.36, 0.34, 0.32];
      const r = radii[idx];
      tiltGroup.rotation.z = tilts[idx];
      tiltGroup.rotation.x = idx % 2 === 0 ? 0.14 : -0.12;

      const maps = generatePlanetMaps(THREE, idx);
      const aniso = Math.min(8, maxAnisotropy || 4);
      maps.map.anisotropy = aniso;
      maps.emissiveMap.anisotropy = aniso;
      maps.bumpMap.anisotropy = aniso;

      const roughnessByPlanet = [0.84, 0.32, 0.62, 0.44, 0.38];
      const metalnessByPlanet = [0.08, 0.18, 0.08, 0.28, 0.24];
      const emissiveIntensityByPlanet = [1.45, 1.25, 0.85, 1.15, 1.0];

      const sphereMat = new THREE.MeshStandardMaterial({
        map: maps.map,
        emissive: new THREE.Color('#ffffff'),
        emissiveMap: maps.emissiveMap,
        emissiveIntensity: emissiveIntensityByPlanet[idx],
        bumpMap: maps.bumpMap,
        bumpScale: idx === 0 || idx === 1 ? 0.09 : 0.055,
        roughness: roughnessByPlanet[idx],
        metalness: metalnessByPlanet[idx]
      });

      const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), sphereMat);
      spinGroup.add(sphere);

      // Luminous Fresnel planetary atmosphere shell
      const atmoColors = ['#ff5a1f', '#38bdf8', '#22c55e', '#a855f7', '#facc15'];
      const atmo = createAtmosphereMesh(THREE, r * 1.11, atmoColors[idx], 1.15, 2.7);
      spinGroup.add(atmo);

      updaters.push((dt, nowSec, motionScale) => {
        spinGroup.rotation.y += spinSpeeds[idx] * dt * motionScale;
      });

      if (idx === 0) {
        // PLANET 1: Nebula of Destruction — molten plasma ring + orbiting charred lava boulders
        const fireTex = createSwirlRingTexture(THREE, '#fff3b0', '#ff6a2a', '#9a1c1c', 3, 0.92);
        const fireRing = new THREE.Mesh(
          new THREE.RingGeometry(r * 1.18, r * 1.85, 64),
          new THREE.MeshBasicMaterial({
            map: fireTex,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide
          })
        );
        fireRing.rotation.x = Math.PI / 2;
        tiltGroup.add(fireRing);

        const rockOrbit = new THREE.Group();
        const rockGeo = new THREE.DodecahedronGeometry(0.14, 0);
        const rockMat = new THREE.MeshStandardMaterial({
          color: 0x3b231d,
          emissive: new THREE.Color('#ff4d1a'),
          emissiveIntensity: 0.55,
          roughness: 0.9,
          flatShading: true
        });
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          const dist = r * (1.36 + (i % 3) * 0.18);
          const rock = new THREE.Mesh(rockGeo, rockMat);
          rock.position.set(Math.cos(a) * dist, ((i % 5) - 2) * 0.1, Math.sin(a) * dist);
          rock.scale.setScalar(0.65 + (i % 4) * 0.28);
          rock.rotation.set(a, i * 0.7, a * 0.5);
          rockOrbit.add(rock);
        }
        tiltGroup.add(rockOrbit);

        updaters.push((dt, nowSec, motionScale) => {
          fireRing.rotation.z -= 0.55 * dt * motionScale;
          rockOrbit.rotation.y += 0.65 * dt * motionScale;
        });
      } else if (idx === 1) {
        // PLANET 2: Dimensional Rift — 3D ice crystal spires attached to planet + orbiting sapphire shards
        const crystalMat = new THREE.MeshStandardMaterial({
          color: 0x93e5ff,
          emissive: new THREE.Color('#38bdf8'),
          emissiveIntensity: 0.75,
          roughness: 0.16,
          metalness: 0.25,
          transparent: true,
          opacity: 0.92,
          flatShading: true
        });
        const spireGeo = new THREE.ConeGeometry(0.18, 0.72, 5);
        spireGeo.translate(0, 0.3, 0);
        const placements = [
          [0.4, 0.65], [1.4, 0.9], [2.4, 0.75], [3.5, 1.05], [4.6, 0.8], [5.5, 1.15],
          [0.9, 2.2], [2.2, 2.35], [3.8, 2.15], [5.1, 2.3], [1.9, 1.55], [4.1, 1.62]
        ];
        placements.forEach(([theta, phi], i) => {
          const spire = new THREE.Mesh(spireGeo, crystalMat);
          const s = 0.68 + (i % 3) * 0.26;
          spire.scale.set(s, s * 1.15, s);
          placeOnSphere(THREE, spire, r * 0.93, theta, phi);
          spinGroup.add(spire);
        });

        const riftTex = createSwirlRingTexture(THREE, '#e0f7ff', '#38bdf8', '#1d4ed8', 4, 0.72);
        const riftRing = new THREE.Mesh(
          new THREE.RingGeometry(r * 1.24, r * 1.84, 64),
          new THREE.MeshBasicMaterial({
            map: riftTex,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide
          })
        );
        riftRing.rotation.x = Math.PI / 2;
        tiltGroup.add(riftRing);

        const shardOrbit = new THREE.Group();
        const shardGeo = new THREE.OctahedronGeometry(0.15, 0);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          const dist = r * (1.42 + (i % 3) * 0.18);
          const shard = new THREE.Mesh(shardGeo, crystalMat);
          shard.position.set(Math.cos(a) * dist, ((i % 5) - 2) * 0.16, Math.sin(a) * dist);
          shard.scale.set(0.7, 1.55, 0.7);
          shard.rotation.set(i * 0.6, a, i * 0.4);
          shardOrbit.add(shard);
        }
        tiltGroup.add(shardOrbit);

        updaters.push((dt, nowSec, motionScale) => {
          riftRing.rotation.z += 0.48 * dt * motionScale;
          shardOrbit.rotation.y -= 0.72 * dt * motionScale;
        });
      } else if (idx === 2) {
        // PLANET 3: Mirage Citadel — moving emerald cloud layer, jade crystal citadel towers & floating islets
        const cloudMesh = new THREE.Mesh(
          new THREE.SphereGeometry(r * 1.035, 40, 28),
          new THREE.MeshStandardMaterial({
            map: createCloudTexture(THREE),
            transparent: true,
            opacity: 0.72,
            depthWrite: false,
            roughness: 0.9
          })
        );
        tiltGroup.add(cloudMesh);

        const jadeMat = new THREE.MeshStandardMaterial({
          color: 0x4ade80,
          emissive: new THREE.Color('#10b981'),
          emissiveIntensity: 0.95,
          roughness: 0.18,
          metalness: 0.2,
          transparent: true,
          opacity: 0.92,
          flatShading: true
        });
        const towerGeo = new THREE.CylinderGeometry(0.05, 0.16, 0.85, 6);
        towerGeo.translate(0, 0.36, 0);
        const towerCoords = [
          [0.0, 0.08, 1.35], [0.9, 0.32, 0.95], [2.4, 0.36, 0.88], [4.1, 0.30, 0.92], [5.4, 0.38, 0.8],
          [1.2, 1.4, 0.72], [3.3, 1.65, 0.78], [5.0, 1.45, 0.70]
        ];
        towerCoords.forEach(([theta, phi, s]) => {
          const tower = new THREE.Mesh(towerGeo, jadeMat);
          tower.scale.set(s * 0.85, s, s * 0.85);
          placeOnSphere(THREE, tower, r * 0.94, theta, phi);
          spinGroup.add(tower);
        });

        const auroraTex = createSwirlRingTexture(THREE, '#bbf7d0', '#22c55e', '#047857', 2, 0.62);
        const auroraRing = new THREE.Mesh(
          new THREE.RingGeometry(r * 1.24, r * 1.82, 64),
          new THREE.MeshBasicMaterial({
            map: auroraTex,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide
          })
        );
        auroraRing.rotation.x = Math.PI / 2;
        tiltGroup.add(auroraRing);

        const isletOrbit = new THREE.Group();
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x4d6b53, roughness: 0.88, flatShading: true });
        const islets = [];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const dist = r * (1.48 + (i % 2) * 0.2);
          const island = new THREE.Group();
          const base = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 6), rockMat);
          base.rotation.x = Math.PI;
          island.add(base);
          const crystal = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 5), jadeMat);
          crystal.position.y = 0.2;
          island.add(crystal);
          island.position.set(Math.cos(a) * dist, ((i % 3) - 1) * 0.25, Math.sin(a) * dist);
          isletOrbit.add(island);
          islets.push({ island, baseY: island.position.y, phase: i * 1.1 });
        }
        tiltGroup.add(isletOrbit);

        updaters.push((dt, nowSec, motionScale) => {
          cloudMesh.rotation.y += 0.52 * dt * motionScale;
          auroraRing.rotation.z -= 0.32 * dt * motionScale;
          isletOrbit.rotation.y += 0.42 * dt * motionScale;
          islets.forEach((it) => {
            it.island.position.y = it.baseY + Math.sin(nowSec * 2.2 + it.phase) * 0.12 * motionScale;
          });
        });
      } else if (idx === 3) {
        // PLANET 4: Chronos Sanctuary — nested 3D golden clockwork astrolabe rings & spinning brass gears
        const goldMat = new THREE.MeshStandardMaterial({
          color: 0xf5d061,
          emissive: new THREE.Color('#d97706'),
          emissiveIntensity: 0.45,
          metalness: 0.78,
          roughness: 0.24
        });

        const clockDialTex = createClockDialRingTexture(THREE);
        const dialRing = new THREE.Mesh(
          new THREE.RingGeometry(r * 1.24, r * 1.72, 64),
          new THREE.MeshBasicMaterial({
            map: clockDialTex,
            transparent: true,
            opacity: 0.92,
            depthWrite: false,
            side: THREE.DoubleSide
          })
        );
        dialRing.rotation.x = Math.PI / 2;
        tiltGroup.add(dialRing);

        const armillaryA = new THREE.Group();
        armillaryA.add(new THREE.Mesh(new THREE.TorusGeometry(r * 1.48, 0.055, 10, 72), goldMat));
        armillaryA.rotation.x = Math.PI / 2.3;
        armillaryA.rotation.y = 0.4;
        visualRoot.add(armillaryA);

        const armillaryB = new THREE.Group();
        armillaryB.add(new THREE.Mesh(new THREE.TorusGeometry(r * 1.76, 0.045, 10, 80), goldMat));
        const gears = [];
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.35;
          const gear = createGearMesh(THREE, i % 2 === 0 ? 0.28 : 0.22, goldMat);
          gear.position.set(Math.cos(a) * (r * 1.76), Math.sin(a) * (r * 1.76), 0);
          armillaryB.add(gear);
          gears.push({ gear, dir: i % 2 === 0 ? 1 : -1 });
        }
        armillaryB.rotation.x = -Math.PI / 3.1;
        armillaryB.rotation.z = 0.55;
        visualRoot.add(armillaryB);

        updaters.push((dt, nowSec, motionScale) => {
          dialRing.rotation.z -= 0.42 * dt * motionScale;
          armillaryA.rotation.z += 0.36 * dt * motionScale;
          armillaryA.rotation.y += 0.18 * dt * motionScale;
          armillaryB.rotation.z -= 0.28 * dt * motionScale;
          gears.forEach((g) => {
            g.gear.rotation.z += g.dir * 1.6 * dt * motionScale;
          });
        });
      } else if (idx === 4) {
        // PLANET 5: Sanctum of the Astral Mind — golden celestial temple spires + starlight rings + orbiting monoliths
        const templeMat = new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: new THREE.Color('#f59e0b'),
          emissiveIntensity: 0.72,
          metalness: 0.45,
          roughness: 0.22,
          flatShading: true
        });
        const mainSpire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.05, 6), templeMat);
        mainSpire.geometry.translate(0, 0.45, 0);
        placeOnSphere(THREE, mainSpire, r * 0.94, 0, 0.06);
        spinGroup.add(mainSpire);

        const subSpireGeo = new THREE.ConeGeometry(0.14, 0.62, 6);
        subSpireGeo.translate(0, 0.28, 0);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const sp = new THREE.Mesh(subSpireGeo, templeMat);
          placeOnSphere(THREE, sp, r * 0.94, a, 0.34);
          spinGroup.add(sp);
        }

        const starRing1 = new THREE.Mesh(
          new THREE.TorusGeometry(r * 1.42, 0.032, 8, 72),
          new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.82 })
        );
        starRing1.rotation.x = Math.PI / 2;
        tiltGroup.add(starRing1);

        const starRing2 = new THREE.Mesh(
          new THREE.TorusGeometry(r * 1.68, 0.022, 8, 72),
          new THREE.MeshBasicMaterial({ color: '#fef9c3', transparent: true, opacity: 0.55 })
        );
        starRing2.rotation.x = Math.PI / 2.25;
        starRing2.rotation.y = 0.28;
        tiltGroup.add(starRing2);

        const monolithOrbit = new THREE.Group();
        const monoGeo = new THREE.OctahedronGeometry(0.20, 0);
        const monoliths = [];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const dist = r * 1.56;
          const mono = new THREE.Mesh(monoGeo, templeMat);
          mono.scale.set(0.65, 2.2, 0.65);
          mono.position.set(Math.cos(a) * dist, ((i % 2) ? 0.16 : -0.16), Math.sin(a) * dist);
          monolithOrbit.add(mono);
          monoliths.push({ mono, baseY: mono.position.y, phase: i * 1.05 });
        }
        tiltGroup.add(monolithOrbit);

        updaters.push((dt, nowSec, motionScale) => {
          starRing2.rotation.z += 0.24 * dt * motionScale;
          monolithOrbit.rotation.y += 0.45 * dt * motionScale;
          monoliths.forEach((m) => {
            m.mono.rotation.y += 1.4 * dt * motionScale;
            m.mono.position.y = m.baseY + Math.sin(nowSec * 2.4 + m.phase) * 0.14 * motionScale;
          });
        });
      }
    } else {
      // PLANET 6 (CENTER): The Singularity Throne — True 3D Black Hole + Spinning Accretion Vortex + 3D Obsidian Crown
      const coreR = 1.62;
      const eventHorizon = new THREE.Mesh(
        new THREE.SphereGeometry(coreR, 48, 32),
        new THREE.MeshBasicMaterial({ color: 0x020106 })
      );
      spinGroup.add(eventHorizon);

      // Blazing photon sphere / gravitational lensing rim
      const photonRim = createAtmosphereMesh(THREE, coreR * 1.09, '#ff8c42', 1.85, 3.1);
      spinGroup.add(photonRim);
      const voidHalo = createAtmosphereMesh(THREE, coreR * 1.24, '#c026d3', 1.05, 2.2);
      spinGroup.add(voidHalo);

      // Primary tilted 3D swirling accretion vortex disk
      const diskGroup = new THREE.Group();
      diskGroup.rotation.x = 0.24;
      diskGroup.rotation.z = -0.12;
      visualRoot.add(diskGroup);

      const innerDiskTex = createSwirlRingTexture(THREE, '#fff3c4', '#ff6a2a', '#c026d3', 4, 1.0);
      const innerDisk = new THREE.Mesh(
        new THREE.RingGeometry(coreR * 1.04, coreR * 2.55, 80),
        new THREE.MeshBasicMaterial({
          map: innerDiskTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      );
      innerDisk.rotation.x = Math.PI / 2;
      diskGroup.add(innerDisk);

      const outerDiskTex = createSwirlRingTexture(THREE, '#e879f9', '#7c3aed', '#2e1065', 3, 0.85);
      const outerDisk = new THREE.Mesh(
        new THREE.RingGeometry(coreR * 1.32, coreR * 3.05, 80),
        new THREE.MeshBasicMaterial({
          map: outerDiskTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      );
      outerDisk.rotation.x = Math.PI / 2 + 0.08;
      diskGroup.add(outerDisk);

      // Vertical gravitational lensing light arch (Interstellar Gargantua style)
      const lensRing = new THREE.Mesh(
        new THREE.TorusGeometry(coreR * 1.16, 0.09, 14, 72),
        new THREE.MeshBasicMaterial({
          color: '#f0abfc',
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      visualRoot.add(lensRing);

      // 3D Floating Dark-Obsidian & Glowing Violet Royal Crown above the Black Hole
      const crownGroup = new THREE.Group();
      crownGroup.position.y = coreR * 1.38;
      const obsidianMat = new THREE.MeshStandardMaterial({
        color: 0x1e1330,
        emissive: new THREE.Color('#9333ea'),
        emissiveIntensity: 0.85,
        metalness: 0.65,
        roughness: 0.25,
        flatShading: true
      });
      const crownBand = new THREE.Mesh(new THREE.TorusGeometry(coreR * 0.72, 0.065, 8, 28), obsidianMat);
      crownBand.rotation.x = Math.PI / 2;
      crownGroup.add(crownBand);

      const spikeCount = 7;
      for (let i = 0; i < spikeCount; i++) {
        const a = (i / spikeCount) * Math.PI * 2;
        const tall = i % 2 === 0;
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(tall ? 0.16 : 0.12, tall ? 0.78 : 0.52, 4),
          obsidianMat
        );
        spike.position.set(Math.cos(a) * (coreR * 0.72), tall ? 0.38 : 0.25, Math.sin(a) * (coreR * 0.72));
        spike.rotation.z = -Math.cos(a) * 0.18;
        spike.rotation.x = Math.sin(a) * 0.18;
        crownGroup.add(spike);
      }
      visualRoot.add(crownGroup);

      // Orbiting dark obsidian shards caught in the singularity vortex
      const shardOrbit = new THREE.Group();
      const shardGeo = new THREE.DodecahedronGeometry(0.16, 0);
      const shardMat = new THREE.MeshStandardMaterial({
        color: 0x221735,
        emissive: new THREE.Color('#7e22ce'),
        emissiveIntensity: 0.45,
        roughness: 0.75,
        flatShading: true
      });
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const dist = coreR * (1.58 + (i % 4) * 0.34);
        const shard = new THREE.Mesh(shardGeo, shardMat);
        shard.position.set(Math.cos(a) * dist, ((i % 5) - 2) * 0.22, Math.sin(a) * dist);
        shard.scale.set(0.6 + (i % 3) * 0.35, 1.15, 0.7);
        shard.rotation.set(i, a, i * 0.6);
        shardOrbit.add(shard);
      }
      diskGroup.add(shardOrbit);

      // 3D Containment Seal Ring (visible when locked < 5 stones, turns enraged crimson when unlocked)
      const sealRing = new THREE.Mesh(
        new THREE.TorusGeometry(coreR * 2.08, 0.04, 6, 6),
        new THREE.MeshBasicMaterial({
          color: '#c084fc',
          transparent: true,
          opacity: 0.58,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      sealRing.rotation.x = Math.PI / 2;
      visualRoot.add(sealRing);

      let unlockedBoost = 1.0;
      setLockedState = (locked) => {
        unlockedBoost = locked ? 1.0 : 1.75;
        obsidianMat.emissive.set(locked ? '#9333ea' : '#f43f5e');
        obsidianMat.emissiveIntensity = locked ? 0.75 : 1.5;
        sealRing.material.color.set(locked ? '#a855f7' : '#ff4d8d');
        sealRing.material.opacity = locked ? 0.56 : 0.82;
        photonRim.material.uniforms.uColor.value.set(locked ? '#ff8c42' : '#ff2e63');
        voidHalo.material.uniforms.uColor.value.set(locked ? '#c026d3' : '#f43f5e');
      };

      updaters.push((dt, nowSec, motionScale, camera) => {
        innerDisk.rotation.z -= 0.92 * unlockedBoost * dt * motionScale;
        outerDisk.rotation.z += 0.46 * unlockedBoost * dt * motionScale;
        shardOrbit.rotation.y += 0.58 * unlockedBoost * dt * motionScale;
        crownGroup.rotation.y -= 0.48 * dt * motionScale;
        crownGroup.position.y = coreR * 1.38 + Math.sin(nowSec * 2.1) * 0.12 * motionScale;
        sealRing.rotation.z += (unlockedBoost > 1.2 ? -0.95 : 0.32) * dt * motionScale;
        if (camera) {
          lensRing.lookAt(camera.position);
        }
      });
    }

    return {
      visualRoot,
      tiltGroup,
      spinGroup,
      updaters,
      setLockedState
    };
  }

  global.PentastonePlanets3D = {
    buildPlanet3D
  };
})(typeof window !== 'undefined' ? window : globalThis);
