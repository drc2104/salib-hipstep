/* Salib HipStep — Real-time Three.js 3D Biomechanics & Apparel Engineering Engine */
(() => {
  if (typeof window.THREE === "undefined") {
    console.warn("Three.js not loaded");
    return;
  }

  const THREE = window.THREE;

  /* ============================================================================
   * 1) 3D STAGE A: RAW MATERIAL SYNTHESIS -> 3D PAD -> X-RAY -> IMPACT DISPERSION
   * ============================================================================ */
  function initPadStage() {
    const container = document.getElementById("pad3dCanvasWrap");
    if (!container) return;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a131b, 0.035);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 1.4, 9.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Studio & Scientific Lighting
    const ambient = new THREE.AmbientLight(0xd9e8f2, 0.65);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff6ea, 1.45);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);

    const rimCyan = new THREE.DirectionalLight(0x29b6c9, 1.6);
    rimCyan.position.set(-6, 3, -4);
    scene.add(rimCyan);

    const fillWarm = new THREE.PointLight(0xe87a45, 0.9, 18);
    fillWarm.position.set(3, -3, 4);
    scene.add(fillWarm);

    // Subtle scientific floor grid
    const gridHelper = new THREE.GridHelper(18, 28, 0x1d4b5e, 0x112533);
    gridHelper.position.y = -2.8;
    gridHelper.material.opacity = 0.42;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);

    // Master Group for camera & drag rotation
    const root = new THREE.Group();
    scene.add(root);

    // --- A. Ergonomic 3D Hip Pad Geometry (16.8 x 15.5 cm proportion, tapered 3D dome + outer vents) ---
    const padShape = new THREE.Shape();
    padShape.moveTo(-0.82, 1.78);
    padShape.bezierCurveTo(-0.35, 1.98, 0.35, 1.98, 0.82, 1.78);
    padShape.bezierCurveTo(1.24, 1.58, 1.38, 1.05, 1.48, 0.35);
    padShape.bezierCurveTo(1.62, -0.45, 1.82, -1.05, 1.72, -1.52);
    padShape.bezierCurveTo(1.62, -1.94, 1.15, -2.04, 0.45, -2.04);
    padShape.lineTo(-0.45, -2.04);
    padShape.bezierCurveTo(-1.15, -2.04, -1.62, -1.94, -1.72, -1.52);
    padShape.bezierCurveTo(-1.82, -1.05, -1.62, -0.45, -1.48, 0.35);
    padShape.bezierCurveTo(-1.38, 1.05, -1.24, 1.58, -0.82, 1.78);

    // Outer ventilation hole coordinates (placed as crisp 3D recessed ports to keep dome shading silky smooth)
    const ventCoords = [
      [-0.78, 1.32], [-0.36, 1.48], [0.36, 1.48], [0.78, 1.32],
      [-1.02, 0.80], [1.02, 0.80],
      [-1.12, 0.22], [1.12, 0.22],
      [-1.24, -0.38], [1.24, -0.38],
      [-1.34, -0.98], [1.34, -0.98],
      [-1.15, -1.48], [1.15, -1.48],
      [-0.62, -1.68], [0.0, -1.72], [0.62, -1.68],
    ];

    const padGeo = new THREE.ExtrudeGeometry(padShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelSegments: 8,
      steps: 2,
      bevelSize: 0.14,
      bevelThickness: 0.18,
      curveSegments: 36,
    });
    padGeo.center();

    // Sculpt smooth 3D ergonomic dome curvature
    const pos = padGeo.attributes.position;
    function calcSurfaceZ(x, y, baseZ) {
      const r2 = (x * x) / 3.4 + ((y + 0.1) * (y + 0.1)) / 4.4;
      const dome = Math.max(0, 1 - r2) * 0.34;
      const hipCurve = -(x * x) * 0.13 - (y * y) * 0.025;
      const zSign = baseZ >= 0 ? 1 : -1;
      return baseZ * (0.7 + Math.max(0, 1 - r2) * 0.56) + zSign * dome * 0.34 + hipCurve;
    }
    for (let i = 0; i < pos.count; i++) {
      pos.setZ(i, calcSurfaceZ(pos.getX(i), pos.getY(i), pos.getZ(i)));
    }
    padGeo.computeVertexNormals();

    const solidMat = new THREE.MeshPhysicalMaterial({
      color: 0xefe9dd,
      roughness: 0.44,
      metalness: 0.04,
      clearcoat: 0.22,
      clearcoatRoughness: 0.48,
      transparent: true,
      opacity: 1,
    });

    const padMesh = new THREE.Mesh(padGeo, solidMat);
    root.add(padMesh);

    // 17 crisp 3D ventilation ports on front surface
    const ventGroup = new THREE.Group();
    const ventHoleGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.08, 18);
    ventHoleGeo.rotateX(Math.PI / 2);
    const ventHoleMat = new THREE.MeshStandardMaterial({ color: 0x16242f, roughness: 0.9 });
    const ventRimGeo = new THREE.RingGeometry(0.066, 0.092, 20);
    const ventRimMat = new THREE.MeshBasicMaterial({ color: 0x9aa9b2, transparent: true, opacity: 0.65, side: THREE.DoubleSide });

    ventCoords.forEach(([vx, vy]) => {
      const fz = calcSurfaceZ(vx, vy, 0.38);
      const holeMesh = new THREE.Mesh(ventHoleGeo, ventHoleMat);
      holeMesh.position.set(vx, vy, fz + 0.01);
      const rimMesh = new THREE.Mesh(ventRimGeo, ventRimMat);
      rimMesh.position.set(vx, vy, fz + 0.055);
      ventGroup.add(holeMesh, rimMesh);
    });
    root.add(ventGroup);

    // Subtle scientific wireframe overlay (illuminates in X-ray / Engineering phases)
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x3ad5e8,
      wireframe: true,
      transparent: true,
      opacity: 0.0,
    });
    const padWire = new THREE.Mesh(padGeo, wireMat);
    padWire.scale.setScalar(1.008);
    root.add(padWire);

    // --- B. Raw Polymer Particles (Phase 1 Material Synthesis) ---
    const PARTICLE_COUNT = 520;
    const pGeo = new THREE.BufferGeometry();
    const pTargets = new Float32Array(PARTICLE_COUNT * 3);
    const pScattered = new Float32Array(PARTICLE_COUNT * 3);
    const pCurrent = new Float32Array(PARTICLE_COUNT * 3);
    const pColors = new Float32Array(PARTICLE_COUNT * 3);

    const cPolyol = new THREE.Color(0xf6efe2);
    const cCross = new THREE.Color(0x3ad5e8);
    const cElast = new THREE.Color(0xe8935a);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      // Sample vertex from pad geometry as target
      const vIdx = Math.floor((i / PARTICLE_COUNT) * pos.count);
      const tx = pos.getX(vIdx) * 0.96;
      const ty = pos.getY(vIdx) * 0.96;
      const tz = pos.getZ(vIdx) * 0.96;
      pTargets[i * 3] = tx;
      pTargets[i * 3 + 1] = ty;
      pTargets[i * 3 + 2] = tz;

      // Spiral scattered start positions
      const angle = i * 0.24;
      const radius = 2.6 + (i % 9) * 0.38;
      const sx = Math.cos(angle) * radius;
      const sy = (Math.sin(i * 0.7) * 2.8);
      const sz = Math.sin(angle) * radius;
      pScattered[i * 3] = sx;
      pScattered[i * 3 + 1] = sy;
      pScattered[i * 3 + 2] = sz;

      pCurrent[i * 3] = sx;
      pCurrent[i * 3 + 1] = sy;
      pCurrent[i * 3 + 2] = sz;

      const col = i % 5 === 0 ? cCross : i % 7 === 0 ? cElast : cPolyol;
      pColors[i * 3] = col.r;
      pColors[i * 3 + 1] = col.g;
      pColors[i * 3 + 2] = col.b;
    }

    pGeo.setAttribute("position", new THREE.BufferAttribute(pCurrent, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(pColors, 3));

    const pMat = new THREE.PointsMaterial({
      size: 0.11,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particleCloud = new THREE.Points(pGeo, pMat);
    root.add(particleCloud);

    // --- C. X-Ray Trochanter Core & Femur Schematic (Phase 3) ---
    const xrayGroup = new THREE.Group();
    xrayGroup.visible = false;
    root.add(xrayGroup);

    const boneMat = new THREE.MeshStandardMaterial({
      color: 0x79e6f2,
      emissive: 0x1b7c8f,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.72,
      roughness: 0.3,
    });

    // Stylized femur head + greater trochanter silhouette behind the pad
    const femurShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 2.5, 20), boneMat);
    femurShaft.position.set(0.12, -1.05, -0.58);
    femurShaft.rotation.z = 0.08;
    xrayGroup.add(femurShaft);

    const trochanter = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 24), boneMat);
    trochanter.scale.set(1.05, 1.28, 0.85);
    trochanter.position.set(0.0, -0.05, -0.52);
    xrayGroup.add(trochanter);

    const femurNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.95, 18), boneMat);
    femurNeck.position.set(-0.46, 0.36, -0.62);
    femurNeck.rotation.z = 0.82;
    xrayGroup.add(femurNeck);

    const femurHead = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 22), boneMat);
    femurHead.position.set(-0.82, 0.72, -0.66);
    xrayGroup.add(femurHead);

    // Glowing cyan protection halo ring (JMW X-ray homage)
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.025, 16, 64),
      new THREE.MeshBasicMaterial({ color: 0x4be8f8, transparent: true, opacity: 0.92 })
    );
    haloRing.position.set(0, -0.05, 0.28);
    xrayGroup.add(haloRing);

    const outerHalo = new THREE.Mesh(
      new THREE.TorusGeometry(1.16, 0.015, 12, 64),
      new THREE.MeshBasicMaterial({ color: 0x29b6c9, transparent: true, opacity: 0.5 })
    );
    outerHalo.position.set(0, -0.05, 0.16);
    xrayGroup.add(outerHalo);

    // --- D. Impact Wave Dispersion Rings (Phase 4) ---
    const waveGroup = new THREE.Group();
    waveGroup.visible = false;
    root.add(waveGroup);

    const waveRings = [];
    for (let w = 0; w < 4; w++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.028, 12, 64),
        new THREE.MeshBasicMaterial({
          color: w === 0 ? 0xe87a45 : 0x3ad5e8,
          transparent: true,
          opacity: 0,
        })
      );
      ring.position.set(0, -0.05, 0.42);
      waveGroup.add(ring);
      waveRings.push({ mesh: ring, offset: w * 0.25 });
    }

    // Impact vector arrows (radial diversion away from trochanter)
    const arrowGroup = new THREE.Group();
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      const dir = new THREE.Vector3(Math.cos(ang), Math.sin(ang), -0.15).normalize();
      const origin = new THREE.Vector3(Math.cos(ang) * 0.42, Math.sin(ang) * 0.42 - 0.05, 0.42);
      const arrow = new THREE.ArrowHelper(dir, origin, 0.72, 0xe87a45, 0.18, 0.11);
      arrowGroup.add(arrow);
    }
    waveGroup.add(arrowGroup);

    // --- Phase State & Smooth Camera Moving Targets ---
    const phases = {
      synthesis: {
        cam: new THREE.Vector3(0.4, 0.8, 8.6),
        rotY: -0.35,
        rotX: 0.1,
        badge: "PHASE 01 · MATERIAL SYNTHESIS",
        title: "고분자 엘라스토머 원료 결합",
        desc: "폴리올과 가교 성분이 미세 셀 매트릭스로 응집·발포되어, 가볍지만 반복 충격에도 형태 복원력이 높은 점탄성 폴리우레탄(PU) 쉘을 형성합니다.",
      },
      shell: {
        cam: new THREE.Vector3(2.8, 0.9, 6.8),
        rotY: 0.42,
        rotX: -0.06,
        badge: "PHASE 02 · 3D ERGONOMIC SHELL",
        title: "16.8 × 15.5 cm 3D 곡면·외곽 통기 설계",
        desc: "중심부는 대전자 보호 밀도를 확보하고 가장자리는 슬림하게 깎아 옷맵시를 유지합니다. 외곽 17개 통기 구멍이 장시간 착용 열기를 배출합니다.",
      },
      xray: {
        cam: new THREE.Vector3(-2.6, 0.5, 6.6),
        rotY: -0.48,
        rotX: 0.05,
        badge: "PHASE 03 · X-RAY BIOMECHANICS",
        title: "고관절 돌출부(대전자) 정밀 투시 매칭",
        desc: "측면 낙상 시 충격이 집중되는 대퇴골 대전자 부위를 중심 코어가 감싸며, 뼈와 패드 사이의 압력을 균일하게 분산하도록 곡률을 맞췄습니다.",
      },
      impact: {
        cam: new THREE.Vector3(0.0, 0.4, 7.2),
        rotY: 0.18,
        rotX: 0.04,
        badge: "PHASE 04 · IMPACT DISPERSION (KCL 3kN)",
        title: "충격 에너지를 뼈 바깥으로 우회·분산",
        desc: "외부 낙상 하중이 중앙에 닿는 순간, 충격을 한 점에 가두지 않고 주변부로 흘려보내 KCL 공인 시험 3kN(단체표준 기준 6kN 이하)을 달성했습니다.",
      },
    };

    let currentPhase = "synthesis";
    let phaseTime = 0;
    let autoCamera = true;
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let userRotY = 0;
    let userRotX = 0;

    const badgeEl = document.getElementById("stage3dBadge");
    const titleEl = document.getElementById("stage3dTitle");
    const descEl = document.getElementById("stage3dDesc");
    const phaseBtns = document.querySelectorAll(".phase-btn");
    const autoBtn = document.getElementById("toggleAutoCam");
    const pulseBtn = document.getElementById("triggerImpactBtn");

    function setPhase(key) {
      if (!phases[key]) return;
      currentPhase = key;
      phaseTime = 0;
      const info = phases[key];
      if (badgeEl) badgeEl.textContent = info.badge;
      if (titleEl) titleEl.textContent = info.title;
      if (descEl) descEl.textContent = info.desc;
      phaseBtns.forEach((b) => {
        const on = b.dataset.phase === key;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", String(on));
      });
      if (key === "impact") {
        triggerForceWaveGraph();
      }
    }

    phaseBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        setPhase(btn.dataset.phase);
      });
    });

    if (autoBtn) {
      autoBtn.addEventListener("click", () => {
        autoCamera = !autoCamera;
        autoBtn.textContent = autoCamera ? "카메라 무빙 ON" : "카메라 무빙 OFF";
        autoBtn.classList.toggle("active", autoCamera);
      });
    }

    if (pulseBtn) {
      pulseBtn.addEventListener("click", () => {
        setPhase("impact");
      });
    }

    // Pointer drag for 360 degree inspection
    const dom = renderer.domElement;
    dom.style.cursor = "grab";
    dom.addEventListener("pointerdown", (e) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      dom.style.cursor = "grabbing";
    });
    window.addEventListener("pointerup", () => {
      isDragging = false;
      dom.style.cursor = "grab";
    });
    window.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      userRotY += dx * 0.008;
      userRotX = Math.max(-0.6, Math.min(0.6, userRotX + dy * 0.006));
    });

    // Resize observer
    const onResize = () => {
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    // Expose hook for scroll or external triggers
    window.__setHipStepPhase = setPhase;

    // Animation loop
    const clock = new THREE.Clock();
    const targetCam = new THREE.Vector3();

    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      phaseTime += dt;

      const cfg = phases[currentPhase];

      // Camera smooth orbit moving
      targetCam.copy(cfg.cam);
      if (autoCamera) {
        targetCam.x += Math.sin(elapsed * 0.45) * 0.85;
        targetCam.y += Math.cos(elapsed * 0.35) * 0.28;
      }
      camera.position.lerp(targetCam, 0.045);
      camera.lookAt(0, -0.05, 0);

      // Root rotation
      const targetRotY = cfg.rotY + userRotY + (autoCamera ? Math.sin(elapsed * 0.5) * 0.25 : 0);
      const targetRotX = cfg.rotX + userRotX;
      root.rotation.y += (targetRotY - root.rotation.y) * 0.06;
      root.rotation.x += (targetRotX - root.rotation.x) * 0.06;

      // Phase-specific visual choreography
      if (currentPhase === "synthesis") {
        // Particles smoothly converge from scattered space into the 3D pad shape
        const cycle = (phaseTime % 5.5) / 5.5;
        const converge = Math.min(1, Math.max(0, (cycle < 0.72 ? cycle / 0.72 : 1)));
        const ease = 1 - Math.pow(1 - converge, 3);
        const arr = pGeo.attributes.position.array;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const ix = i * 3;
          const swirl = (1 - ease) * Math.sin(elapsed * 2 + i * 0.1) * 0.22;
          arr[ix] = pScattered[ix] + (pTargets[ix] - pScattered[ix]) * ease + swirl;
          arr[ix + 1] = pScattered[ix + 1] + (pTargets[ix + 1] - pScattered[ix + 1]) * ease;
          arr[ix + 2] = pScattered[ix + 2] + (pTargets[ix + 2] - pScattered[ix + 2]) * ease;
        }
        pGeo.attributes.position.needsUpdate = true;

        particleCloud.visible = true;
        pMat.opacity = 0.95 - ease * 0.35;
        solidMat.opacity = Math.max(0.08, (ease - 0.35) * 1.45);
        solidMat.color.lerp(new THREE.Color(0xefe9dd), 0.08);
        wireMat.opacity = 0.18 * (1 - ease * 0.6);
        xrayGroup.visible = false;
        waveGroup.visible = false;
      } else if (currentPhase === "shell") {
        particleCloud.visible = false;
        solidMat.opacity += (1.0 - solidMat.opacity) * 0.08;
        solidMat.color.lerp(new THREE.Color(0xf2ece0), 0.08);
        wireMat.opacity += (0.04 - wireMat.opacity) * 0.08;
        xrayGroup.visible = false;
        waveGroup.visible = false;
      } else if (currentPhase === "xray") {
        particleCloud.visible = false;
        solidMat.opacity += (0.24 - solidMat.opacity) * 0.08;
        solidMat.color.lerp(new THREE.Color(0x52c4d6), 0.08);
        wireMat.opacity += (0.34 - wireMat.opacity) * 0.08;
        xrayGroup.visible = true;
        waveGroup.visible = false;
        haloRing.rotation.z = elapsed * 0.6;
        outerHalo.rotation.z = -elapsed * 0.35;
      } else if (currentPhase === "impact") {
        particleCloud.visible = false;
        solidMat.opacity += (0.58 - solidMat.opacity) * 0.08;
        solidMat.color.lerp(new THREE.Color(0xe6dfd2), 0.08);
        wireMat.opacity += (0.16 - wireMat.opacity) * 0.08;
        xrayGroup.visible = true;
        waveGroup.visible = true;

        // Animated expanding shock-dispersion rings
        waveRings.forEach((w) => {
          const t = (phaseTime * 0.75 + w.offset) % 1;
          const sc = 0.55 + t * 4.8;
          w.mesh.scale.set(sc, sc * 1.08, 1);
          w.mesh.material.opacity = Math.sin(t * Math.PI) * 0.85;
        });
        const pulseScale = 0.96 + Math.sin(phaseTime * 5) * 0.04;
        arrowGroup.scale.setScalar(pulseScale);
      }

      renderer.render(scene, camera);
    }

    setPhase("synthesis");
    animate();
  }

  /* ============================================================================
   * 2) 3D STAGE B: APPAREL ENGINEERING — 4-LAYER PANTY EXPLODED & ASSEMBLED VIEW
   * ============================================================================ */
  function initApparelStage() {
    const container = document.getElementById("apparel3dCanvasWrap");
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(3.4, 2.2, 7.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xdbe8f2, 0.55));
    const dir1 = new THREE.DirectionalLight(0xfff5e8, 0.95);
    dir1.position.set(5, 7, 6);
    scene.add(dir1);
    const dir2 = new THREE.DirectionalLight(0x29b6c9, 0.95);
    dir2.position.set(-5, 2, -4);
    scene.add(dir2);

    const group = new THREE.Group();
    scene.add(group);

    // Helper: create high-contrast woven fabric texture
    function makeFabricTexture(baseHex, threadHex, density) {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext("2d");
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = threadHex;
      ctx.lineWidth = 2;
      const step = density || 12;
      for (let i = 0; i < 256; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 256);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(256, i);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      return tex;
    }

    function makeCurvedLayer(w, h, curve, mat, edgeHex) {
      const geo = new THREE.PlaneGeometry(w, h, 24, 24);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        const y = p.getY(i);
        const z = -(x * x) * curve - (y * y) * (curve * 0.25);
        p.setZ(i, z);
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo, 30),
        new THREE.LineBasicMaterial({ color: edgeHex || 0x5ce1f0, transparent: true, opacity: 0.42 })
      );
      mesh.add(border);
      return mesh;
    }

    // Layer 1: Inner Skin-Contact Cotton 75% (Warm Cream Knit)
    const layerCotton = makeCurvedLayer(
      3.3,
      3.8,
      0.16,
      new THREE.MeshStandardMaterial({
        map: makeFabricTexture("#d9ccb8", "rgba(92,74,56,0.42)", 10),
        roughness: 0.85,
        side: THREE.DoubleSide,
      }),
      0xefe3cf
    );

    // Layer 2: Dual Pocket Tension Mesh (Deep Cyan-Slate 4-way Stretch)
    const layerStretch = makeCurvedLayer(
      3.25,
      3.75,
      0.16,
      new THREE.MeshStandardMaterial({
        map: makeFabricTexture("#2b6782", "rgba(130,224,240,0.45)", 14),
        roughness: 0.55,
        transparent: true,
        opacity: 0.84,
        side: THREE.DoubleSide,
      }),
      0x5ce1f0
    );

    // Layer 3: Inserted 3D PU Pad Unit inside pocket
    const miniPadGeo = new THREE.CylinderGeometry(0.95, 1.15, 0.28, 32);
    miniPadGeo.rotateX(Math.PI / 2);
    miniPadGeo.scale(0.92, 1.25, 1);
    const layerPad = new THREE.Mesh(
      miniPadGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0xf0e4cf,
        roughness: 0.38,
        clearcoat: 0.28,
      })
    );

    // Layer 4: Outer Smooth Silhouette Fabric (Warm Mocha Knit)
    const layerOuter = makeCurvedLayer(
      3.35,
      3.85,
      0.16,
      new THREE.MeshStandardMaterial({
        map: makeFabricTexture("#8e7965", "rgba(44,34,26,0.38)", 9),
        roughness: 0.72,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      }),
      0xd8c3ad
    );

    // Top soft no-pressure waistband arc
    const bandGeo = new THREE.CylinderGeometry(1.75, 1.75, 0.42, 32, 1, true, -0.95, 1.9);
    const bandMat = new THREE.MeshStandardMaterial({
      color: 0x173446,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });
    const bandMesh = new THREE.Mesh(bandGeo, bandMat);
    bandMesh.position.set(0, 2.02, -1.55);

    group.add(layerCotton, layerStretch, layerPad, layerOuter, bandMesh);

    // Connector guide lines in exploded mode
    const guideMat = new THREE.LineBasicMaterial({ color: 0x29b6c9, transparent: true, opacity: 0.55 });
    const guideLines = [];
    [[-1.3, 1.5], [1.3, 1.5], [-1.3, -1.5], [1.3, -1.5]].forEach(([gx, gy]) => {
      const pts = [new THREE.Vector3(gx, gy, -1.6), new THREE.Vector3(gx, gy, 1.8)];
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), guideMat);
      group.add(line);
      guideLines.push(line);
    });

    let mode = "exploded"; // 'exploded' | 'assembled' | 'macro'
    const modeBtns = document.querySelectorAll(".apparel-mode-btn");
    const layerCards = document.querySelectorAll(".layer-card");

    function setMode(next) {
      mode = next;
      modeBtns.forEach((b) => {
        const on = b.dataset.mode === next;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
      });
    }

    modeBtns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));

    layerCards.forEach((card) => {
      card.addEventListener("mouseenter", () => {
        const idx = Number(card.dataset.layer);
        [layerCotton, layerStretch, layerPad, layerOuter].forEach((m, i) => {
          m.scale.setScalar(i === idx ? 1.05 : 0.98);
        });
      });
      card.addEventListener("mouseleave", () => {
        [layerCotton, layerStretch, layerPad, layerOuter].forEach((m) => m.scale.setScalar(1));
      });
    });

    window.addEventListener("resize", () => {
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });

    const clock = new THREE.Clock();
    const camTarget = new THREE.Vector3();

    function animate() {
      requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      const spread = mode === "exploded" ? 1.0 : mode === "macro" ? 0.55 : 0.08;
      const zTargets = [-1.45 * spread, -0.42 * spread, 0.48 * spread, 1.48 * spread];
      const layers = [layerCotton, layerStretch, layerPad, layerOuter];

      layers.forEach((mesh, i) => {
        mesh.position.z += (zTargets[i] - mesh.position.z) * 0.08;
      });
      // In assembled mode, slide pad snugly inside pocket
      const padSlideY = mode === "assembled" ? 0 : Math.sin(t * 1.4) * 0.14;
      layerPad.position.y += (padSlideY - layerPad.position.y) * 0.08;

      guideMat.opacity += ((mode === "exploded" ? 0.5 : 0.0) - guideMat.opacity) * 0.08;

      if (mode === "macro") {
        camTarget.set(1.2 + Math.sin(t * 0.6) * 0.4, 0.4, 3.8);
      } else if (mode === "assembled") {
        camTarget.set(2.2 + Math.sin(t * 0.45) * 0.7, 1.0, 6.2);
      } else {
        camTarget.set(3.8 + Math.sin(t * 0.45) * 0.65, 1.8, 6.8);
      }
      camera.position.lerp(camTarget, 0.05);
      camera.lookAt(0, 0.1, 0);

      group.rotation.y = Math.sin(t * 0.35) * 0.18;
      renderer.render(scene, camera);
    }

    setMode("exploded");
    animate();
  }

  /* ============================================================================
   * 3) REAL-TIME FORCE-TIME IMPACT CURVE (SCIENTIFIC LAB GRAPH)
   * ============================================================================ */
  let graphAnimProgress = 1;
  function triggerForceWaveGraph() {
    graphAnimProgress = 0;
  }

  function initForceGraph() {
    const canvas = document.getElementById("forceCurveCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const replayBtn = document.getElementById("replayForceGraph");
    if (replayBtn) {
      replayBtn.addEventListener("click", () => {
        graphAnimProgress = 0;
      });
    }

    function draw() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = rect.width || 560;
      const h = rect.height || 230;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const padL = 44;
      const padR = 16;
      const padT = 20;
      const padB = 30;
      const gw = w - padL - padR;
      const gh = h - padT - padB;
      const maxKN = 16;

      // Grid lines
      ctx.strokeStyle = "rgba(255,255,255,0.10)";
      ctx.lineWidth = 1;
      [0, 3, 6, 9, 12, 15].forEach((val) => {
        const y = padT + gh * (1 - val / maxKN);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();

        ctx.fillStyle = "rgba(255,255,255,0.52)";
        ctx.font = "11px Pretendard, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(`${val}kN`, padL - 8, y + 4);
      });

      // Threshold 6kN dashed line
      const y6 = padT + gh * (1 - 6 / maxKN);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "#e87a45";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(padL, y6);
      ctx.lineTo(w - padR, y6);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#f4a782";
      ctx.font = "600 11px Pretendard, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("단체표준 합격 기준 6kN", w - padR - 4, y6 - 6);

      // X axis label
      ctx.fillStyle = "rgba(255,255,255,0.48)";
      ctx.textAlign = "center";
      ctx.fillText("낙상 충격 경과 시간 (ms) — 충격 에너지 분산 파형 모식도", padL + gw / 2, h - 8);

      // Helper for Gaussian-like impact pulse
      function drawCurve(peak, center, widthFactor, color, fillAlpha, labelText) {
        const steps = Math.max(2, Math.floor(100 * graphAnimProgress));
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / 100;
          const x = padL + gw * u;
          const dist = (u - center) / widthFactor;
          const val = peak * Math.exp(-0.5 * dist * dist);
          const y = padT + gh * (1 - val / maxKN);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        if (fillAlpha > 0) {
          ctx.lineTo(padL + gw * (steps / 100), padT + gh);
          ctx.lineTo(padL, padT + gh);
          ctx.closePath();
          ctx.fillStyle = fillAlpha;
          ctx.fill();
        }

        if (graphAnimProgress > 0.65) {
          const lx = padL + gw * center;
          const ly = padT + gh * (1 - peak / maxKN) - 8;
          ctx.fillStyle = color;
          ctx.font = "700 12px Pretendard, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(labelText, lx, ly);
        }
      }

      // General foam sharp peak (14kN)
      drawCurve(14, 0.32, 0.08, "#d96b52", "rgba(217,107,82,0.12)", "비교군 B (14kN)");
      // Mid comparison peak (9kN)
      drawCurve(9, 0.42, 0.11, "#e2a26b", "rgba(226,162,107,0.10)", "비교군 A (9kN)");
      // HipStep flattened dispersed curve (3kN)
      drawCurve(3, 0.56, 0.21, "#3ad5e8", "rgba(58,213,232,0.18)", "힙스텝 3kN (우회·분산)");

      if (graphAnimProgress < 1) {
        graphAnimProgress = Math.min(1, graphAnimProgress + 0.025);
      }
      requestAnimationFrame(draw);
    }

    draw();
  }

  window.addEventListener("DOMContentLoaded", () => {
    initPadStage();
    initApparelStage();
    initForceGraph();
  });
})();
