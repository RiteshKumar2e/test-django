/**
 * Lumivale / Meridian Cinematic Aurora Borealis 3D Environment
 * Modular Three.js + GLSL Shaders + Web Audio Ambient Soundscape
 */
(function (global) {
  "use strict";

  const MAX_PULSES = 4;

  // ---------------------------------------------------------------------------
  // AuroraShader: Procedural GLSL Curtains with Mouse Bend & Keystroke Pulses
  // ---------------------------------------------------------------------------
  const AuroraShader = {
    vertex: `
      varying vec2 vUv;
      varying float vCurtainCurve;
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uLayerOffset;

      void main() {
        vUv = uv;
        vec3 pos = position;

        float wave1 = sin(pos.x * 0.065 + uTime * 0.28 + uLayerOffset) * 3.8;
        float wave2 = cos(pos.x * 0.13 - uTime * 0.19 + uLayerOffset * 1.7) * 1.9;
        float bend = uMouse.x * 5.6 * (uv.y * 0.85 + 0.15);

        pos.z += wave1 + wave2 + bend * 0.52;
        pos.x += uMouse.x * 3.5 * uv.y;
        pos.y += sin(pos.x * 0.04 + uTime * 0.22) * 1.15 * uv.y;

        vCurtainCurve = (wave1 + wave2) * 0.1;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,

    fragment: `
      varying vec2 vUv;
      varying float vCurtainCurve;
      uniform float uTime;
      uniform float uIntensity;
      uniform float uAmbientBoost;
      uniform float uErrorGlow;
      uniform float uLayerOffset;
      uniform vec2 uMouse;
      uniform float uPulseProgress[${MAX_PULSES}];
      uniform float uPulseX[${MAX_PULSES}];

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float t = uTime * 0.14 + uLayerOffset;

        float n1 = fbm(vec2(uv.x * 3.8 + t + uMouse.x * 0.22, uv.y * 0.85 - t * 0.38));
        float rays = noise(vec2(uv.x * 38.0 - t * 1.1 + n1 * 2.2, uv.y * 0.35 + t * 0.15));
        float fineRays = noise(vec2(uv.x * 76.0 + t * 0.75, uv.y * 0.45));

        float curtain = smoothstep(0.22, 0.82, n1) * (0.35 + 0.65 * pow(rays, 1.35)) * (0.6 + 0.4 * fineRays);

        // Cursor proximity brightening & deformation
        float cursorDist = abs(uv.x - (0.5 + uMouse.x * 0.28));
        float cursorLift = exp(-cursorDist * 4.5) * 0.25;

        // Keystroke upward luminous pulses
        float pulseGlow = 0.0;
        for (int i = 0; i < ${MAX_PULSES}; i++) {
          float p = uPulseProgress[i];
          if (p > 0.0 && p < 1.0) {
            float dy = abs(uv.y - p);
            float dx = abs(uv.x - uPulseX[i]);
            float band = exp(-dy * 11.0) * exp(-dx * 4.2) * (1.0 - p);
            pulseGlow += band * 1.35;
          }
        }

        float bottomFade = smoothstep(0.0, 0.16, uv.y);
        float topFade = pow(1.0 - smoothstep(0.18, 1.0, uv.y), 1.65);
        float edgeFade = smoothstep(0.0, 0.14, uv.x) * smoothstep(1.0, 0.86, uv.x);

        float alpha = (curtain + pulseGlow * 0.45) * bottomFade * topFade * edgeFade;

        vec3 green = vec3(0.14, 0.98, 0.56);
        vec3 cyan = vec3(0.10, 0.88, 0.92);
        vec3 violet = vec3(0.56, 0.28, 0.92);

        vec3 auroraCol = mix(green, cyan, smoothstep(0.06, 0.42, uv.y + n1 * 0.14));
        auroraCol = mix(auroraCol, violet, smoothstep(0.38, 0.88, uv.y + vCurtainCurve * 0.18));
        auroraCol += vec3(0.18, 0.95, 0.88) * pulseGlow;

        // Brief crimson solar-storm disturbance on authentication error
        auroraCol = mix(auroraCol, vec3(0.95, 0.22, 0.30), clamp(uErrorGlow * 0.62, 0.0, 0.62));

        float brightness = (0.95 + cursorLift + uAmbientBoost * 0.58) * uIntensity;
        gl_FragColor = vec4(auroraCol * brightness, alpha * 0.82);
      }
    `,
  };

  // ---------------------------------------------------------------------------
  // Starfield Component
  // ---------------------------------------------------------------------------
  class Starfield {
    constructor(scene, isLowEnd, dpr) {
      const count = isLowEnd ? 900 : 1900;
      const pos = new Float32Array(count * 3);
      const size = new Float32Array(count);
      const phase = new Float32Array(count);
      const tint = new Float32Array(count * 3);

      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(0.06 + Math.random() * 0.94);
        const r = 165 + Math.random() * 25;

        pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        pos[i * 3 + 1] = r * Math.cos(phi);
        pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 20;

        size[i] = 0.8 + Math.pow(Math.random(), 2.4) * 3.2;
        phase[i] = Math.random() * Math.PI * 2;

        const pick = Math.random();
        if (pick < 0.25) {
          tint[i * 3] = 0.72; tint[i * 3 + 1] = 0.92; tint[i * 3 + 2] = 1.0;
        } else if (pick < 0.4) {
          tint[i * 3] = 1.0; tint[i * 3 + 1] = 0.94; tint[i * 3 + 2] = 0.82;
        } else {
          tint[i * 3] = 0.95; tint[i * 3 + 1] = 0.97; tint[i * 3 + 2] = 1.0;
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
      geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
      geo.setAttribute("aTint", new THREE.BufferAttribute(tint, 3));

      this.material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: dpr },
        },
        vertexShader: `
          attribute float aSize;
          attribute float aPhase;
          attribute vec3 aTint;
          varying float vAlpha;
          varying vec3 vTint;
          uniform float uTime;
          uniform float uPixelRatio;

          void main() {
            vTint = aTint;
            vAlpha = 0.45 + 0.55 * sin(uTime * 1.4 + aPhase);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = aSize * uPixelRatio * (180.0 / -mv.z);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying float vAlpha;
          varying vec3 vTint;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            float mask = smoothstep(0.5, 0.04, d);
            gl_FragColor = vec4(vTint, mask * vAlpha * 0.88);
          }
        `,
      });

      this.points = new THREE.Points(geo, this.material);
      scene.add(this.points);
    }

    update(time) {
      this.material.uniforms.uTime.value = time;
    }

    setPixelRatio(dpr) {
      this.material.uniforms.uPixelRatio.value = dpr;
    }
  }

  // ---------------------------------------------------------------------------
  // MountainLandscape Component
  // ---------------------------------------------------------------------------
  class MountainLandscape {
    constructor(scene, isLowEnd) {
      this.meshes = [];
      const configs = [
        { width: 240, depth: 36, z: -74, maxHeight: 20.5, seed: 1.7, baseColor: 0x0b1528, snowColor: 0x4b6a88 },
        { width: 210, depth: 28, z: -56, maxHeight: 14.5, seed: 4.3, baseColor: 0x0d1b30, snowColor: 0x6b8cae },
        { width: 190, depth: 20, z: -42, maxHeight: 9.2, seed: 8.9, baseColor: 0x0f2036, snowColor: 0x89aac9 },
      ];

      configs.forEach((cfg) => {
        const mesh = this._createLayer(cfg, isLowEnd);
        scene.add(mesh);
        this.meshes.push(mesh);
      });
    }

    _pseudoNoise(x, seed) {
      return (
        Math.sin(x * 0.065 + seed) * 0.5 +
        Math.sin(x * 0.14 + seed * 2.1) * 0.28 +
        Math.sin(x * 0.31 + seed * 3.7) * 0.14 +
        Math.cos(x * 0.62 + seed * 0.9) * 0.08
      );
    }

    _createLayer({ width, depth, z, maxHeight, seed, baseColor, snowColor }, isLowEnd) {
      const segX = isLowEnd ? 96 : 160;
      const geo = new THREE.PlaneGeometry(width, depth, segX, 24);
      geo.rotateX(-Math.PI / 2);

      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const zLocal = pos.getZ(i);
        const zNorm = (zLocal + depth * 0.5) / depth;
        const ridgeEnv = Math.sin(Math.min(Math.max(zNorm, 0), 1) * Math.PI);
        const rawNoise = this._pseudoNoise(x, seed) * 0.5 + 0.5;
        const peak = Math.pow(rawNoise, 1.35) * maxHeight;
        // Frame the center card with taller peaks on the left and right flanks
        const flankBoost = 0.52 + 0.58 * (1.0 - Math.exp(-(x * x) * 0.0028));
        pos.setY(i, Math.max(-0.2, peak * ridgeEnv * flankBoost - 0.15));
      }
      geo.computeVertexNormals();

      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uBaseColor: { value: new THREE.Color(baseColor) },
          uSnowColor: { value: new THREE.Color(snowColor) },
          uFogColor: { value: new THREE.Color(0x050d1d) },
          uMaxHeight: { value: maxHeight },
          uAmbientBoost: { value: 0.0 },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          varying vec3 vNormal;
          varying vec3 vWorldPos;
          uniform vec3 uBaseColor;
          uniform vec3 uSnowColor;
          uniform vec3 uFogColor;
          uniform float uMaxHeight;
          uniform float uAmbientBoost;

          void main() {
            vec3 n = normalize(vNormal);
            vec3 lightDir = normalize(vec3(0.25, 0.85, 0.45));
            float diff = max(dot(n, lightDir), 0.0);

            float heightFactor = smoothstep(uMaxHeight * 0.28, uMaxHeight * 0.72, vWorldPos.y);
            float slopeFactor = smoothstep(0.45, 0.85, n.y);
            float snowMask = clamp(heightFactor * 0.8 + slopeFactor * 0.35, 0.0, 1.0);

            vec3 rock = uBaseColor * (0.55 + 0.6 * diff);
            vec3 snow = uSnowColor * (0.52 + 0.65 * diff + uAmbientBoost * 0.25);
            vec3 col = mix(rock, snow, snowMask);

            float dist = length(cameraPosition - vWorldPos);
            float fogFactor = 1.0 - exp(-pow(dist * 0.0085, 2.0));
            col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.85));

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, 0, z);
      return mesh;
    }

    update(ambientBoost) {
      this.meshes.forEach((m) => {
        m.material.uniforms.uAmbientBoost.value = ambientBoost;
      });
    }
  }

  // ---------------------------------------------------------------------------
  // FrozenLake Component (Planar Reflection RenderTarget)
  // ---------------------------------------------------------------------------
  class FrozenLake {
    constructor(scene, isLowEnd) {
      this.refScale = isLowEnd ? 0.45 : 0.6;
      this.reflectionCamera = new THREE.PerspectiveCamera(
        52,
        window.innerWidth / window.innerHeight,
        0.1,
        400
      );
      this.renderTarget = new THREE.WebGLRenderTarget(
        Math.max(256, Math.floor(window.innerWidth * this.refScale)),
        Math.max(256, Math.floor(window.innerHeight * this.refScale)),
        { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }
      );

      this.reflectionMatrix = new THREE.Matrix4();
      this.biasMatrix = new THREE.Matrix4().set(
        0.5, 0.0, 0.0, 0.5,
        0.0, 0.5, 0.0, 0.5,
        0.0, 0.0, 0.5, 0.5,
        0.0, 0.0, 0.0, 1.0
      );

      const geo = new THREE.PlaneGeometry(240, 130, 1, 1);
      geo.rotateX(-Math.PI / 2);

      this.material = new THREE.ShaderMaterial({
        uniforms: {
          tReflection: { value: this.renderTarget.texture },
          uReflectionMatrix: { value: this.reflectionMatrix },
          uTime: { value: 0 },
          uAmbientBoost: { value: 0 },
          uErrorGlow: { value: 0 },
        },
        vertexShader: `
          varying vec4 vRefCoord;
          varying vec3 vWorldPos;
          uniform mat4 uReflectionMatrix;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vRefCoord = uReflectionMatrix * wp;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          varying vec4 vRefCoord;
          varying vec3 vWorldPos;
          uniform sampler2D tReflection;
          uniform float uTime;
          uniform float uAmbientBoost;
          uniform float uErrorGlow;

          void main() {
            vec2 projUv = vRefCoord.xy / max(vRefCoord.w, 0.0001);
            float dist = length(cameraPosition - vWorldPos);
            float r1 = sin(vWorldPos.z * 1.8 + uTime * 1.4 + vWorldPos.x * 0.25);
            float r2 = cos(vWorldPos.z * 3.1 - uTime * 1.1 - vWorldPos.x * 0.45);
            vec2 distortion = vec2(r1 * 0.0032, r2 * 0.0045) * smoothstep(2.0, 40.0, dist);

            vec2 uv = clamp(projUv + distortion, vec2(0.002), vec2(0.998));
            vec3 reflected = texture2D(tReflection, uv).rgb;

            vec3 viewDir = normalize(cameraPosition - vWorldPos);
            float fresnel = pow(1.0 - max(dot(viewDir, vec3(0.0, 1.0, 0.0)), 0.0), 2.2);
            float reflectAmount = mix(0.62, 0.92, fresnel);

            vec3 iceBase = vec3(0.02, 0.055, 0.11);
            vec3 col = mix(iceBase, reflected, reflectAmount);

            float shimmer = smoothstep(0.65, 0.98, r1 * 0.5 + 0.5) * 0.04;
            col += vec3(0.18, 0.45, 0.55) * shimmer * (1.0 + uAmbientBoost);
            col += vec3(0.12, 0.02, 0.03) * uErrorGlow * 0.35;

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      });

      this.mesh = new THREE.Mesh(geo, this.material);
      this.mesh.position.set(0, 0, -20);
      scene.add(this.mesh);
    }

    renderReflection(renderer, scene, camera, targetX, targetY, targetZ, snowSystem) {
      this.reflectionCamera.position.set(camera.position.x, -camera.position.y, camera.position.z);
      this.reflectionCamera.lookAt(targetX, -targetY, targetZ);
      this.reflectionCamera.updateMatrixWorld();

      this.reflectionMatrix.copy(this.biasMatrix);
      this.reflectionMatrix.multiply(this.reflectionCamera.projectionMatrix);
      this.reflectionMatrix.multiply(this.reflectionCamera.matrixWorldInverse);

      this.mesh.visible = false;
      if (snowSystem) snowSystem.points.visible = false;
      renderer.setRenderTarget(this.renderTarget);
      renderer.render(scene, this.reflectionCamera);
      renderer.setRenderTarget(null);
      this.mesh.visible = true;
      if (snowSystem) snowSystem.points.visible = true;
    }

    update(time, ambientBoost, errorGlow) {
      this.material.uniforms.uTime.value = time;
      this.material.uniforms.uAmbientBoost.value = ambientBoost;
      this.material.uniforms.uErrorGlow.value = errorGlow;
    }

    resize(width, height) {
      this.reflectionCamera.aspect = width / height;
      this.reflectionCamera.updateProjectionMatrix();
      this.renderTarget.setSize(
        Math.max(256, Math.floor(width * this.refScale)),
        Math.max(256, Math.floor(height * this.refScale))
      );
    }

    dispose() {
      this.renderTarget.dispose();
    }
  }

  // ---------------------------------------------------------------------------
  // SnowParticleSystem Component
  // ---------------------------------------------------------------------------
  class SnowParticleSystem {
    constructor(scene, isLowEnd, dpr) {
      this.count = isLowEnd ? 360 : 860;
      const pos = new Float32Array(this.count * 3);
      this.speed = new Float32Array(this.count);
      const size = new Float32Array(this.count);
      this.seed = new Float32Array(this.count);

      for (let i = 0; i < this.count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 80;
        pos[i * 3 + 1] = Math.random() * 34;
        pos[i * 3 + 2] = -25 + Math.random() * 44;
        this.speed[i] = 0.8 + Math.random() * 1.9;
        size[i] = 1.6 + Math.pow(Math.random(), 1.8) * 4.2;
        this.seed[i] = Math.random() * Math.PI * 2;
      }

      this.geometry = new THREE.BufferGeometry();
      this.geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      this.geometry.setAttribute("aSize", new THREE.BufferAttribute(size, 1));

      this.material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uPixelRatio: { value: dpr } },
        vertexShader: `
          attribute float aSize;
          varying float vAlpha;
          uniform float uPixelRatio;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            float dist = -mv.z;
            vAlpha = smoothstep(55.0, 12.0, dist) * 0.65;
            gl_PointSize = aSize * uPixelRatio * (48.0 / max(dist, 6.0));
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            float mask = smoothstep(0.5, 0.08, d);
            gl_FragColor = vec4(0.86, 0.94, 1.0, mask * vAlpha);
          }
        `,
      });

      this.points = new THREE.Points(this.geometry, this.material);
      scene.add(this.points);
    }

    update(dt, time, mouseX) {
      const arr = this.geometry.attributes.position.array;
      for (let i = 0; i < this.count; i++) {
        const idx = i * 3;
        arr[idx + 1] -= this.speed[i] * dt;
        arr[idx] += (Math.sin(time * 0.7 + this.seed[i]) * 0.45 + mouseX * 0.9) * dt;
        if (arr[idx + 1] < 0.05) {
          arr[idx + 1] = 33.5;
          arr[idx] = (Math.random() - 0.5) * 80;
        }
      }
      this.geometry.attributes.position.needsUpdate = true;
    }

    setPixelRatio(dpr) {
      this.material.uniforms.uPixelRatio.value = dpr;
    }
  }

  // ---------------------------------------------------------------------------
  // ShootingStar Manager
  // ---------------------------------------------------------------------------
  class ShootingStarManager {
    constructor(scene) {
      this.scene = scene;
      this.stars = [];
      this.nextAuto = 3.5;
    }

    spawn(originVec) {
      const start = originVec
        ? originVec.clone()
        : new THREE.Vector3((Math.random() - 0.5) * 70, 18 + Math.random() * 16, -58);

      const dir = new THREE.Vector3(
        (start.x > 0 ? -1 : 1) * (0.7 + Math.random() * 0.6),
        -(0.32 + Math.random() * 0.25),
        0
      ).normalize();

      const length = 11 + Math.random() * 6;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute(
        "position",
        new THREE.BufferAttribute(
          new Float32Array([0, 0, 0, -dir.x * length, -dir.y * length, 0]),
          3
        )
      );
      geo.setAttribute(
        "color",
        new THREE.BufferAttribute(new Float32Array([0.95, 0.99, 1.0, 0.1, 0.78, 0.92]), 3)
      );

      const mat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 1.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const line = new THREE.Line(geo, mat);
      line.position.copy(start);
      this.scene.add(line);

      this.stars.push({
        mesh: line,
        dir,
        speed: 44 + Math.random() * 18,
        life: 0,
        maxLife: 0.85 + Math.random() * 0.35,
      });
    }

    update(dt, reducedMotion) {
      if (!reducedMotion) {
        this.nextAuto -= dt;
        if (this.nextAuto <= 0) {
          this.spawn();
          this.nextAuto = 5.5 + Math.random() * 5.0;
        }
      }

      for (let i = this.stars.length - 1; i >= 0; i--) {
        const s = this.stars[i];
        s.life += dt;
        s.mesh.position.addScaledVector(s.dir, s.speed * dt);
        const progress = s.life / s.maxLife;
        s.mesh.material.opacity = Math.max(0, 1.0 - progress * progress);

        if (s.life >= s.maxLife) {
          this.scene.remove(s.mesh);
          s.mesh.geometry.dispose();
          s.mesh.material.dispose();
          this.stars.splice(i, 1);
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // AuroraAudioController: Procedural Web Audio Arctic Pad (Muted by Default)
  // ---------------------------------------------------------------------------
  class AuroraAudioController {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.muted = true;
    }

    toggle() {
      this.muted = !this.muted;
      if (!this.muted) {
        this._ensureContext();
        if (this.ctx && this.ctx.state === "suspended") {
          this.ctx.resume();
        }
        if (this.masterGain && this.ctx) {
          this.masterGain.gain.setTargetAtTime(0.14, this.ctx.currentTime, 0.35);
        }
      } else if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.2);
      }
      return !this.muted;
    }

    _ensureContext() {
      if (this.ctx) return;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);

      // Warm harmonic aurora drone (D2, A2, E3)
      [73.42, 110.0, 164.81].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx === 2 ? "triangle" : "sine";
        osc.frequency.value = freq;
        gain.gain.value = idx === 0 ? 0.25 : 0.12;
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
      });
    }

    dispose() {
      if (this.ctx && this.ctx.state !== "closed") {
        this.ctx.close().catch(() => {});
      }
    }
  }

  // ---------------------------------------------------------------------------
  // AuroraBackground & Interaction Controller
  // ---------------------------------------------------------------------------
  const AuroraScene = {
    init(canvas, options = {}) {
      const audio = new AuroraAudioController();

      if (!canvas || !global.THREE) {
        return this._createNoopController(true, audio);
      }

      const prefersReducedMotion = global.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          powerPreference: "high-performance",
          alpha: false,
        });
      } catch (err) {
        return this._createNoopController(true, audio);
      }

      const isMobile = window.innerWidth < 768;
      const isLowEnd =
        isMobile ||
        (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);

      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x050d1d, 0.0072);

      const camera = new THREE.PerspectiveCamera(
        52,
        window.innerWidth / window.innerHeight,
        0.1,
        400
      );
      const baseCamPos = new THREE.Vector3(0, 3.4, 24);
      const baseCamTarget = new THREE.Vector3(0, 5.2, -30);
      camera.position.copy(baseCamPos);
      camera.lookAt(baseCamTarget);

      const state = {
        mouseTarget: new THREE.Vector2(0, 0),
        mouseCurrent: new THREE.Vector2(0, 0),
        intensity: 1.0,
        intensityTarget: 1.0,
        ambientBoost: 0.0,
        ambientBoostTarget: 0.0,
        errorGlow: 0.0,
        errorGlowTarget: 0.0,
        pulseProgress: new Float32Array(MAX_PULSES),
        pulseX: new Float32Array(MAX_PULSES),
        nextPulseSlot: 0,
        time: 0,
        paused: false,
        rafId: null,
        disposed: false,
      };

      // 1. Sky Dome
      const skyGeo = new THREE.SphereGeometry(220, 32, 24);
      const skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uMouse: { value: state.mouseCurrent },
          uAmbientBoost: { value: 0 },
          uErrorGlow: { value: 0 },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          varying vec3 vWorldPos;
          uniform float uTime;
          uniform vec2 uMouse;
          uniform float uAmbientBoost;
          uniform float uErrorGlow;

          void main() {
            vec3 dir = normalize(vWorldPos);
            float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);

            vec3 zenith = vec3(0.008, 0.018, 0.055);
            vec3 midSky = vec3(0.022, 0.062, 0.145);
            vec3 horizon = vec3(0.038, 0.125, 0.215);

            vec3 col = mix(horizon, midSky, smoothstep(0.46, 0.66, h));
            col = mix(col, zenith, smoothstep(0.64, 0.92, h));

            float cursorGlow = exp(-length(dir.xy - vec2(uMouse.x * 0.25, 0.18 + uMouse.y * 0.12)) * 3.0);
            col += vec3(0.02, 0.10, 0.14) * cursorGlow * (0.45 + uAmbientBoost);
            col += vec3(0.015, 0.08, 0.10) * uAmbientBoost * smoothstep(0.45, 0.85, h);
            col += vec3(0.24, 0.03, 0.05) * uErrorGlow * smoothstep(0.42, 0.85, h);

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      });
      scene.add(new THREE.Mesh(skyGeo, skyMat));

      // 2. Modular Scene Layers
      const starfield = new Starfield(scene, isLowEnd, dpr);

      const auroraLayers = [];
      [
        { y: 15.5, z: -48, w: 145, h: 30, offset: 0.0 },
        { y: 17.5, z: -62, w: 165, h: 34, offset: 2.3 },
        { y: 19.0, z: -76, w: 185, h: 36, offset: 4.8 },
      ].forEach((cfg) => {
        const geo = new THREE.PlaneGeometry(cfg.w, cfg.h, isLowEnd ? 72 : 128, 24);
        const mat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uTime: { value: 0 },
            uMouse: { value: state.mouseCurrent },
            uIntensity: { value: 1.0 },
            uAmbientBoost: { value: 0.0 },
            uErrorGlow: { value: 0.0 },
            uLayerOffset: { value: cfg.offset },
            uPulseProgress: { value: state.pulseProgress },
            uPulseX: { value: state.pulseX },
          },
          vertexShader: AuroraShader.vertex,
          fragmentShader: AuroraShader.fragment,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(0, cfg.y, cfg.z);
        mesh.rotation.x = 0.08;
        scene.add(mesh);
        auroraLayers.push(mesh);
      });

      const mountains = new MountainLandscape(scene, isLowEnd);
      const lake = new FrozenLake(scene, isLowEnd);
      const snow = new SnowParticleSystem(scene, isLowEnd, dpr);
      const shootingStars = new ShootingStarManager(scene);

      // -----------------------------------------------------------------------
      // Events
      // -----------------------------------------------------------------------
      const skyPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 58);
      const raycaster = new THREE.Raycaster();

      function onPointerMove(e) {
        state.mouseTarget.set(
          (e.clientX / window.innerWidth) * 2 - 1,
          -((e.clientY / window.innerHeight) * 2 - 1)
        );
      }

      function onBackgroundClick(e) {
        if (prefersReducedMotion) return;
        if (e.target.closest && e.target.closest(".login-card, a, button, input, label")) {
          return;
        }
        const ndc = new THREE.Vector2(
          (e.clientX / window.innerWidth) * 2 - 1,
          -((e.clientY / window.innerHeight) * 2 - 1)
        );
        raycaster.setFromCamera(ndc, camera);
        const hit = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(skyPlane, hit)) {
          hit.y = Math.max(hit.y, 7.0);
          shootingStars.spawn(hit);
        }
      }

      function onResize() {
        if (state.disposed) return;
        const w = window.innerWidth;
        const h = window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();

        const nextDpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1.5 : 2);
        renderer.setPixelRatio(nextDpr);
        renderer.setSize(w, h, false);
        starfield.setPixelRatio(nextDpr);
        snow.setPixelRatio(nextDpr);
        lake.resize(w, h);
      }

      function onVisibilityChange() {
        state.paused = document.hidden;
        if (!state.paused && !state.disposed) {
          lastTime = performance.now();
        }
      }

      function onContextLost(e) {
        e.preventDefault();
        state.paused = true;
      }

      function onContextRestored() {
        state.paused = false;
      }

      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("click", onBackgroundClick);
      window.addEventListener("resize", onResize);
      document.addEventListener("visibilitychange", onVisibilityChange);
      canvas.addEventListener("webglcontextlost", onContextLost);
      canvas.addEventListener("webglcontextrestored", onContextRestored);

      // -----------------------------------------------------------------------
      // Render Loop
      // -----------------------------------------------------------------------
      let lastTime = performance.now();

      function animate(now) {
        if (state.disposed) return;
        state.rafId = requestAnimationFrame(animate);
        if (state.paused) return;

        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        if (!prefersReducedMotion) {
          state.time += dt;
          for (let i = 0; i < MAX_PULSES; i++) {
            if (state.pulseProgress[i] > 0.0 && state.pulseProgress[i] < 1.0) {
              state.pulseProgress[i] += dt * 0.92;
              if (state.pulseProgress[i] >= 1.0) state.pulseProgress[i] = 0.0;
            }
          }
        }

        state.mouseCurrent.lerp(state.mouseTarget, 0.055);
        state.intensity += (state.intensityTarget - state.intensity) * 0.06;
        state.ambientBoost += (state.ambientBoostTarget - state.ambientBoost) * 0.06;
        state.errorGlow += (state.errorGlowTarget - state.errorGlow) * 0.08;

        const targetX = baseCamTarget.x + state.mouseCurrent.x * 1.4;
        camera.position.x = baseCamPos.x + state.mouseCurrent.x * 1.1;
        camera.position.y = baseCamPos.y + state.mouseCurrent.y * 0.35;
        camera.lookAt(targetX, baseCamTarget.y, baseCamTarget.z);

        skyMat.uniforms.uTime.value = state.time;
        skyMat.uniforms.uAmbientBoost.value = state.ambientBoost;
        skyMat.uniforms.uErrorGlow.value = state.errorGlow;
        starfield.update(state.time);

        auroraLayers.forEach((layer) => {
          layer.material.uniforms.uTime.value = state.time;
          layer.material.uniforms.uIntensity.value = state.intensity;
          layer.material.uniforms.uAmbientBoost.value = state.ambientBoost;
          layer.material.uniforms.uErrorGlow.value = state.errorGlow;
        });

        mountains.update(state.ambientBoost);
        lake.update(state.time, state.ambientBoost, state.errorGlow);

        if (!prefersReducedMotion) {
          snow.update(dt, state.time, state.mouseCurrent.x);
        }
        shootingStars.update(dt, prefersReducedMotion);

        lake.renderReflection(
          renderer,
          scene,
          camera,
          targetX,
          baseCamTarget.y,
          baseCamTarget.z,
          snow
        );
        renderer.render(scene, camera);
      }

      state.rafId = requestAnimationFrame(animate);

      function dispose() {
        if (state.disposed) return;
        state.disposed = true;
        if (state.rafId) cancelAnimationFrame(state.rafId);

        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("click", onBackgroundClick);
        window.removeEventListener("resize", onResize);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        canvas.removeEventListener("webglcontextlost", onContextLost);
        canvas.removeEventListener("webglcontextrestored", onContextRestored);

        scene.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });
        lake.dispose();
        audio.dispose();
        renderer.dispose();
      }

      window.addEventListener("pagehide", dispose);
      if (typeof options.onReady === "function") options.onReady();

      return {
        isFallback: false,
        setFocusState(focused) {
          state.intensityTarget = focused ? 1.24 : 1.0;
          state.ambientBoostTarget = focused ? 0.22 : 0.0;
        },
        setLoadingState(loading) {
          state.intensityTarget = loading ? 1.42 : 1.0;
          state.ambientBoostTarget = loading ? 0.45 : 0.0;
        },
        triggerKeystrokePulse() {
          if (prefersReducedMotion) return;
          const slot = state.nextPulseSlot;
          state.nextPulseSlot = (slot + 1) % MAX_PULSES;
          state.pulseProgress[slot] = 0.01;
          state.pulseX[slot] = 0.34 + Math.random() * 0.32;
        },
        triggerErrorGlow() {
          state.errorGlowTarget = 1.0;
          setTimeout(() => {
            if (!state.disposed) state.errorGlowTarget = 0.0;
          }, 950);
        },
        triggerSuccess() {
          state.errorGlowTarget = 0.0;
          state.intensityTarget = 1.82;
          state.ambientBoostTarget = 0.85;
        },
        toggleAudio() {
          return audio.toggle();
        },
        dispose,
      };
    },

    _createNoopController(isFallback, audio) {
      return {
        isFallback,
        setFocusState() {},
        setLoadingState() {},
        triggerKeystrokePulse() {},
        triggerErrorGlow() {},
        triggerSuccess() {},
        toggleAudio() {
          return audio ? audio.toggle() : false;
        },
        dispose() {
          if (audio) audio.dispose();
        },
      };
    },
  };

  global.AuroraScene = AuroraScene;
})(window);
