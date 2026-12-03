/* Salib HipStep — Architectural Load-Path 60fps Impact Dispersion & KCL Motion Typography Engine */
(() => {
  const canvas = document.getElementById("impactMotionCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  // Load real transparent HipStep arched pad photo
  const padImg = new Image();
  let padLoaded = false;
  padImg.onload = () => { padLoaded = true; };
  padImg.src = "assets/generated/pad_arch_real.png";

  // State
  let mode = "hipstep"; // 'hipstep' | 'flat'
  let playing = true;
  let slowMo = false;
  let cycleT = 0; // seconds in [0, CYCLE_DUR]
  const CYCLE_DUR = 6.8;

  // Particles for dynamic force dispersion
  const particles = [];
  let impactTriggered = false;

  const modeBtns = document.querySelectorAll(".impact-mode-btn");
  const replayBtn = document.getElementById("replayImpactMotion");
  const slowBtn = document.getElementById("toggleSlowImpact");

  function resetCycle(nextMode) {
    if (nextMode) mode = nextMode;
    cycleT = 0;
    impactTriggered = false;
    particles.length = 0;
    modeBtns.forEach((b) => {
      const on = b.dataset.impactMode === mode;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", String(on));
    });
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => resetCycle(btn.dataset.impactMode));
  });

  if (replayBtn) {
    replayBtn.addEventListener("click", () => {
      playing = true;
      resetCycle();
    });
  }

  if (slowBtn) {
    slowBtn.addEventListener("click", () => {
      slowMo = !slowMo;
      slowBtn.textContent = slowMo ? "슬로우모션 ON (0.4x)" : "슬로우모션 보기";
      slowBtn.classList.toggle("active", slowMo);
    });
  }

  // Expose deterministic time setter for video capture / QA
  window.__setImpactTime = (sec, nextMode) => {
    if (nextMode) mode = nextMode;
    playing = false;
    cycleT = sec;
    if (sec >= 1.15 && particles.length === 0) spawnDispersionParticles();
    renderFrame(cycleT);
  };

  function spawnDispersionParticles() {
    particles.length = 0;
    const count = mode === "hipstep" ? 76 : 28;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      particles.push({
        side,
        lane: (i % 7) / 6, // 0..1 curve track
        delay: (i % 14) * 0.055,
        speed: 0.65 + (i % 5) * 0.14,
        size: 3.2 + (i % 4) * 1.4,
      });
    }
  }

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
  const easeOutBack = (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const u = clamp01(t);
    return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
  };

  function drawRoundedRect(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawArrowHead(x, y, angle, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(size, 0);
    ctx.lineTo(-size * 0.75, -size * 0.62);
    ctx.lineTo(-size * 0.45, 0);
    ctx.lineTo(-size * 0.75, size * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Draw stylized anatomical femur & greater trochanter beneath the pad
  function drawAnatomicalHipBone(cx, boneY, stressLevel, isProtected) {
    ctx.save();
    // Protective mint aura or danger coral pulse
    const auraRadius = 115 + stressLevel * 28;
    const auraGrad = ctx.createRadialGradient(cx, boneY + 20, 12, cx, boneY + 20, auraRadius);
    if (isProtected) {
      auraGrad.addColorStop(0, `rgba(22, 128, 101, ${0.14 + stressLevel * 0.14})`);
      auraGrad.addColorStop(1, "rgba(22, 128, 101, 0)");
    } else {
      auraGrad.addColorStop(0, `rgba(217, 78, 52, ${0.12 + stressLevel * 0.48})`);
      auraGrad.addColorStop(1, "rgba(217, 78, 52, 0)");
    }
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(cx, boneY + 20, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    // Translucent frosted bone silhouette (trochanter dome + femoral neck + shaft)
    const boneGrad = ctx.createLinearGradient(cx - 120, boneY - 25, cx + 120, boneY + 130);
    if (!isProtected && stressLevel > 0.25) {
      boneGrad.addColorStop(0, "#f9d6cf");
      boneGrad.addColorStop(0.5, "#f0a999");
      boneGrad.addColorStop(1, "#e2cfd0");
    } else {
      boneGrad.addColorStop(0, "#e5f2f4");
      boneGrad.addColorStop(0.5, "#cbe3e8");
      boneGrad.addColorStop(1, "#dbe8ec");
    }

    ctx.fillStyle = boneGrad;
    ctx.strokeStyle = !isProtected && stressLevel > 0.25 ? "rgba(217, 78, 52, 0.75)" : "rgba(11, 110, 130, 0.42)";
    ctx.lineWidth = 2.4;

    ctx.beginPath();
    // Left femoral head + neck leading to central greater trochanter + shaft going right-down
    ctx.moveTo(cx - 155, boneY + 62);
    ctx.bezierCurveTo(cx - 175, boneY + 28, cx - 140, boneY - 4, cx - 102, boneY + 8);
    ctx.bezierCurveTo(cx - 72, boneY + 18, cx - 56, boneY + 4, cx - 30, boneY - 12);
    // Greater trochanter (directly under pad arch center)
    ctx.bezierCurveTo(cx - 6, boneY - 26, cx + 38, boneY - 22, cx + 56, boneY + 2);
    ctx.bezierCurveTo(cx + 82, boneY + 34, cx + 115, boneY + 76, cx + 145, boneY + 135);
    ctx.lineTo(cx + 72, boneY + 135);
    ctx.bezierCurveTo(cx + 50, boneY + 95, cx + 26, boneY + 66, cx - 8, boneY + 60);
    ctx.bezierCurveTo(cx - 46, boneY + 54, cx - 82, boneY + 62, cx - 115, boneY + 82);
    ctx.bezierCurveTo(cx - 138, boneY + 92, cx - 146, boneY + 78, cx - 155, boneY + 62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Trochanter center highlight ring
    ctx.beginPath();
    ctx.arc(cx + 8, boneY + 16, 22, 0, Math.PI * 2);
    ctx.strokeStyle = !isProtected && stressLevel > 0.25 ? "rgba(217,78,52,0.75)" : "rgba(22,128,101,0.5)";
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Anatomical callout label
    ctx.fillStyle = "#4d5e69";
    ctx.font = "600 13px Pretendard, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("고관절 돌출부 (대퇴골 대전자)", cx + 8, boneY + 114);
    ctx.restore();
  }

  // Draw real HipStep arched pad with REAL elastic deformation slices on impact!
  function drawElasticHipStepPad(cx, padBaseY, padW, padH, compressAmt) {
    ctx.save();
    // Soft contact shadow on stage
    ctx.fillStyle = "rgba(18, 38, 52, 0.08)";
    ctx.beginPath();
    ctx.ellipse(cx, padBaseY + padH * 0.44 + compressAmt * 6, padW * (0.48 + compressAmt * 0.04), 16, 0, 0, Math.PI * 2);
    ctx.fill();

    if (padLoaded) {
      // Slice-based elastic arch deformation: center presses down, edges flex slightly outward
      const slices = 44;
      const sw = padImg.width / slices;
      const spreadX = 1 + compressAmt * 0.055;
      const dw = (padW * spreadX) / slices;
      const startX = cx - (padW * spreadX) / 2;

      for (let i = 0; i < slices; i++) {
        const u = (i + 0.5) / slices; // 0..1
        const distFromCenter = Math.abs(u - 0.5) * 2; // 0 at center, 1 at edge
        // Bell curve downward flex: strongest at center, anchored at edges
        const bell = Math.cos(distFromCenter * Math.PI * 0.5);
        const dy = compressAmt * 32 * bell * bell;
        const scaleH = 1 - compressAmt * 0.16 * bell;

        const destX = startX + i * dw;
        const destY = padBaseY - (padH * scaleH) / 2 + dy;
        ctx.drawImage(
          padImg,
          i * sw,
          0,
          sw + 0.8,
          padImg.height,
          destX,
          destY,
          dw + 0.8,
          padH * scaleH
        );
      }
    } else {
      // Fallback smooth arch if image still loading
      ctx.fillStyle = "#f2f3f5";
      ctx.beginPath();
      ctx.moveTo(cx - padW / 2, padBaseY + 38);
      ctx.quadraticCurveTo(cx, padBaseY - 70 + compressAmt * 30, cx + padW / 2, padBaseY + 38);
      ctx.quadraticCurveTo(cx, padBaseY - 12 + compressAmt * 22, cx - padW / 2, padBaseY + 38);
      ctx.fill();
    }

    // Subtle stress heat glow at center contact zone during impact
    if (compressAmt > 0.04) {
      const heat = ctx.createRadialGradient(cx, padBaseY - 34 + compressAmt * 28, 4, cx, padBaseY - 34 + compressAmt * 28, 95);
      heat.addColorStop(0, `rgba(217, 78, 52, ${compressAmt * 0.42})`);
      heat.addColorStop(0.55, `rgba(232, 138, 62, ${compressAmt * 0.18})`);
      heat.addColorStop(1, "rgba(232, 138, 62, 0)");
      ctx.fillStyle = heat;
      ctx.beginPath();
      ctx.ellipse(cx, padBaseY - 26 + compressAmt * 26, 110, 44, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Draw comparison flat foam pad (for contrast mode)
  function drawFlatPad(cx, padBaseY, padW, compressAmt) {
    ctx.save();
    const w = padW * 0.82;
    const h = 34;
    const yTop = padBaseY - 26;
    const dent = compressAmt * 38;

    ctx.fillStyle = "#e3e6ea";
    ctx.strokeStyle = "#b7bec7";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, yTop);
    ctx.bezierCurveTo(cx - 90, yTop, cx - 55, yTop + dent, cx, yTop + dent);
    ctx.bezierCurveTo(cx + 55, yTop + dent, cx + 90, yTop, cx + w / 2, yTop);
    ctx.lineTo(cx + w / 2, yTop + h);
    ctx.bezierCurveTo(cx + 90, yTop + h, cx + 55, yTop + h + dent * 0.85, cx, yTop + h + dent * 0.85);
    ctx.bezierCurveTo(cx - 55, yTop + h + dent * 0.85, cx - 90, yTop + h, cx - w / 2, yTop + h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#5c6670";
    ctx.font = "600 13.5px Pretendard, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("일반 평면 스펀지 패드 (우회 구조 없음)", cx - w / 2, yTop - 14);
    ctx.restore();
  }

  // Draw precision steel 5kg drop impactor descending from top
  function drawStriker(cx, tipY, velocityAlpha) {
    ctx.save();
    // Motion blur speed streaks during rapid drop
    if (velocityAlpha > 0.05) {
      const sg = ctx.createLinearGradient(cx, tipY - 210, cx, tipY - 20);
      sg.addColorStop(0, "rgba(217, 78, 52, 0)");
      sg.addColorStop(1, `rgba(217, 78, 52, ${velocityAlpha * 0.45})`);
      ctx.fillStyle = sg;
      ctx.fillRect(cx - 48, tipY - 210, 96, 185);
    }

    // Shaft
    const shaftGrad = ctx.createLinearGradient(cx - 20, 0, cx + 20, 0);
    shaftGrad.addColorStop(0, "#7b848d");
    shaftGrad.addColorStop(0.35, "#e6eaef");
    shaftGrad.addColorStop(0.65, "#ffffff");
    shaftGrad.addColorStop(1, "#6b737c");
    ctx.fillStyle = shaftGrad;
    ctx.fillRect(cx - 19, -20, 38, Math.max(0, tipY - 12));

    // Striker cylindrical impact head
    const headW = 92;
    const headH = 26;
    const headGrad = ctx.createLinearGradient(cx - headW / 2, 0, cx + headW / 2, 0);
    headGrad.addColorStop(0, "#68727c");
    headGrad.addColorStop(0.3, "#dfe4ea");
    headGrad.addColorStop(0.55, "#ffffff");
    headGrad.addColorStop(1, "#5c656e");
    ctx.fillStyle = headGrad;
    drawRoundedRect(cx - headW / 2, tipY - headH, headW, headH, 8);
    ctx.fill();
    ctx.strokeStyle = "rgba(29,29,31,0.22)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Downward red force arrows beside shaft
    const arrowY = tipY - 64;
    [-64, 64].forEach((ox) => {
      ctx.strokeStyle = "rgba(217, 78, 52, 0.85)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx + ox, arrowY - 62);
      ctx.lineTo(cx + ox, arrowY);
      ctx.stroke();
      drawArrowHead(cx + ox, arrowY + 6, Math.PI / 2, 10, "#d94e34");
    });

    // Live floating tag next to striker
    ctx.fillStyle = "#d94e34";
    ctx.font = "700 15px Pretendard, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("외부 낙상 충격", cx + 82, Math.max(46, tipY - 72));
    ctx.font = "800 30px Pretendard, sans-serif";
    ctx.fillText("14 kN", cx + 82, Math.max(80, tipY - 36));
    ctx.restore();
  }

  // Draw Architectural Load-Path Force Lines ("신비한 건축사전" style!)
  function drawArchForceDispersion(cx, padBaseY, padW, padH, flowProgress, compressAmt) {
    if (flowProgress <= 0) return;
    ctx.save();
    const startY = padBaseY - 38 + compressAmt * 28;
    const lanes = 6; // 6 symmetric curve lines each side = 12 major architectural lines

    for (let side of [-1, 1]) {
      for (let k = 0; k < lanes; k++) {
        const frac = k / (lanes - 1); // 0 = upper outer arch, 1 = lower inner arch
        const p0x = cx + side * (8 + frac * 14);
        const p0y = startY + frac * 10;
        const cpx = cx + side * (padW * (0.24 + frac * 0.08));
        const cpy = startY + 8 + frac * 34 + compressAmt * 14;
        const p1x = cx + side * (padW * (0.48 - frac * 0.07) + 28 * (1 - frac));
        const p1y = padBaseY + 24 + frac * 36 + compressAmt * 6;

        // Progressive stroke reveal along Bezier
        const steps = 28;
        const maxStep = Math.floor(steps * easeOutCubic(flowProgress));
        if (maxStep < 2) continue;

        const grad = ctx.createLinearGradient(p0x, p0y, p1x, p1y);
        grad.addColorStop(0, "#d94e34");
        grad.addColorStop(0.28, "#e88a3e");
        grad.addColorStop(0.62, "#0b8793");
        grad.addColorStop(1, "#168065");

        ctx.strokeStyle = grad;
        ctx.lineWidth = 4.2 - frac * 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        let lastX = p0x, lastY = p0y, prevX = p0x, prevY = p0y;
        for (let s = 0; s <= maxStep; s++) {
          const t = s / steps;
          const mt = 1 - t;
          const x = mt * mt * p0x + 2 * mt * t * cpx + t * t * p1x;
          const y = mt * mt * p0y + 2 * mt * t * cpy + t * t * p1y;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          prevX = lastX; prevY = lastY;
          lastX = x; lastY = y;
        }
        ctx.stroke();

        // Crisp arrowhead at tip of force line
        const angle = Math.atan2(lastY - prevY, lastX - prevX);
        const tipColor = maxStep > steps * 0.55 ? "#0b8793" : "#e88a3e";
        drawArrowHead(lastX, lastY, angle, 7.5 - frac * 1.8, tipColor);
      }
    }

    // Animated fast energy particles racing along arch paths and scattering outward
    particles.forEach((pt) => {
      const localT = (flowProgress * 2.2 - pt.delay) * pt.speed;
      if (localT <= 0 || localT >= 1.25) return;
      const u = Math.min(1, localT);
      const frac = pt.lane;
      const p0x = cx + pt.side * 10;
      const p0y = startY + frac * 8;
      const cpx = cx + pt.side * (padW * 0.28);
      const cpy = startY + 12 + frac * 34;
      const p1x = cx + pt.side * (padW * 0.52 + 34);
      const p1y = padBaseY + 26 + frac * 38;
      const mt = 1 - u;
      let px = mt * mt * p0x + 2 * mt * u * cpx + u * u * p1x;
      let py = mt * mt * p0y + 2 * mt * u * cpy + u * u * p1y;
      if (localT > 1) {
        const extra = (localT - 1) * 90;
        px += pt.side * extra;
        py += extra * 0.25;
      }
      const alpha = localT > 0.9 ? Math.max(0, 1 - (localT - 0.9) / 0.35) : 0.92;
      ctx.fillStyle = u < 0.3 ? `rgba(217,78,52,${alpha})` : u < 0.65 ? `rgba(11,135,147,${alpha})` : `rgba(22,128,101,${alpha})`;
      ctx.beginPath();
      ctx.arc(px, py, pt.size, 0, Math.PI * 2);
      ctx.fill();
    });

    // Outward architectural thrust callouts on left & right shoulders (positioned cleanly above arrow tips)
    if (flowProgress > 0.42) {
      const a = easeOutCubic((flowProgress - 0.42) / 0.35);
      ctx.globalAlpha = a;
      ctx.fillStyle = "#0b6e82";
      ctx.font = "700 15px Pretendard, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("◀ 좌측 외곽 분산", cx - padW * 0.48 - 24, padBaseY - 44);
      ctx.textAlign = "left";
      ctx.fillText("우측 외곽 분산 ▶", cx + padW * 0.48 + 24, padBaseY - 44);
      ctx.font = "500 12.5px Pretendard, sans-serif";
      ctx.fillStyle = "#4d5e69";
      ctx.textAlign = "right";
      ctx.fillText("3D 아치 곡면 우회", cx - padW * 0.48 - 24, padBaseY - 24);
      ctx.textAlign = "left";
      ctx.fillText("고관절 직접 하중 차단", cx + padW * 0.48 + 24, padBaseY - 24);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // Draw direct piercing red arrows for Flat Pad comparison mode
  function drawFlatPenetration(cx, padBaseY, boneY, progress) {
    if (progress <= 0) return;
    ctx.save();
    const p = easeOutCubic(progress);
    [-46, -22, 0, 22, 46].forEach((ox, idx) => {
      const yStart = padBaseY - 12;
      const yEnd = yStart + (boneY - yStart + 26) * p;
      ctx.strokeStyle = "#d94e34";
      ctx.lineWidth = idx === 2 ? 5.5 : 3.5;
      ctx.beginPath();
      ctx.moveTo(cx + ox, yStart);
      ctx.lineTo(cx + ox, yEnd);
      ctx.stroke();
      drawArrowHead(cx + ox, yEnd + 4, Math.PI / 2, idx === 2 ? 10 : 7.5, "#d94e34");
    });
    ctx.restore();
  }

  // Draw Dynamic KCL Motion Typography & Live Force Counter on Canvas!
  function drawKclTypographyOverlay(W, H, t) {
    // Panel slides in smoothly on the left/right side after impact
    const reveal = easeOutCubic((t - 1.55) / 0.65);
    if (reveal <= 0.01) return;

    ctx.save();
    const cardW = 316;
    const cardH = 216;
    const cardX = W - cardW - 34 + (1 - reveal) * 44;
    const cardY = H - cardH - 30;
    ctx.globalAlpha = reveal;

    // Frosted white editorial motion card
    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.shadowColor = "rgba(18, 38, 52, 0.14)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    drawRoundedRect(cardX, cardY, cardW, cardH, 20);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = mode === "hipstep" ? "rgba(22, 128, 101, 0.35)" : "rgba(217, 78, 52, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Header badge
    const badgeColor = mode === "hipstep" ? "#168065" : "#d94e34";
    ctx.fillStyle = badgeColor;
    ctx.font = "700 12.5px Pretendard, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(
      mode === "hipstep" ? "KCL 공인 충격흡수 측정 결과" : "일반 평면 패드 자체 측정 참고",
      cardX + 22,
      cardY + 32
    );

    // Live animated kN number countdown: 14.0 -> 3.0 (HipStep) or stays 14.0 (Flat)
    const countP = easeOutCubic((t - 1.65) / 1.15);
    const currentKN = mode === "hipstep" ? 14.0 - 11.0 * countP : 14.0;

    ctx.fillStyle = "#1d1d1f";
    ctx.font = "800 54px Pretendard, sans-serif";
    ctx.fillText(`${currentKN.toFixed(currentKN < 3.15 && mode === "hipstep" ? 0 : 1)}`, cardX + 22, cardY + 96);
    const numWidth = ctx.measureText(`${currentKN.toFixed(currentKN < 3.15 && mode === "hipstep" ? 0 : 1)}`).width;
    ctx.font = "700 24px Pretendard, sans-serif";
    ctx.fillStyle = badgeColor;
    ctx.fillText(" kN", cardX + 22 + numWidth, cardY + 94);

    // Reduction badge pop
    const stampP = easeOutBack((t - 2.45) / 0.45);
    if (stampP > 0.05) {
      ctx.save();
      const bx = cardX + 178;
      const by = cardY + 66;
      ctx.translate(bx + 56, by + 16);
      ctx.scale(Math.min(1.06, stampP), Math.min(1.06, stampP));
      ctx.translate(-(bx + 56), -(by + 16));
      ctx.fillStyle = mode === "hipstep" ? "#e5f6f0" : "#fdebe8";
      drawRoundedRect(bx, by, 114, 34, 999);
      ctx.fill();
      ctx.fillStyle = badgeColor;
      ctx.font = "700 13px Pretendard, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(mode === "hipstep" ? "기준 대비 2배 흡수" : "기준 6kN 초과", bx + 57, by + 22);
      ctx.restore();
    }

    // Mini visual bar with 6kN threshold line
    const barX = cardX + 22;
    const barY = cardY + 124;
    const barW = cardW - 44;
    const barH = 12;
    ctx.fillStyle = "#edf1f4";
    drawRoundedRect(barX, barY, barW, barH, 6);
    ctx.fill();

    const fillW = barW * (currentKN / 15.0);
    ctx.fillStyle = badgeColor;
    drawRoundedRect(barX, barY, Math.max(10, fillW), barH, 6);
    ctx.fill();

    // 6kN threshold marker
    const x6 = barX + barW * (6 / 15);
    ctx.strokeStyle = "#1d1d1f";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(x6, barY - 6);
    ctx.lineTo(x6, barY + barH + 6);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#525257";
    ctx.font = "600 12px Pretendard, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("0 kN", barX, barY + 30);
    ctx.textAlign = "center";
    ctx.fillText("합격 기준 6kN", x6, barY + 30);
    ctx.textAlign = "right";
    ctx.fillText("15 kN", barX + barW, barY + 30);

    // Bottom official certificate line
    ctx.fillStyle = "#6e6e73";
    ctx.font = "500 11.5px Pretendard, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(
      mode === "hipstep"
        ? "성적서 CT26-055000N_M1 · KSPA-1016 합격"
        : "충격이 분산되지 않고 고관절에 집중 전달",
      cardX + 22,
      cardY + 194
    );
    ctx.restore();

    // Left-top Story Phase Banner (Architectural documentary style)
    ctx.save();
    const bannerText =
      t < 1.15
        ? "STEP 01 · 외부 낙상 충격 하중 (14 kN) 낙하"
        : t < 2.5
        ? mode === "hipstep"
          ? "STEP 02 · 3D 아치 탄성 눌림 & 외곽 힘의 라인 분산"
          : "STEP 02 · 평면 패드 변형 — 힘 분산 실패"
        : mode === "hipstep"
        ? "STEP 03 · KCL 공인 측정 3 kN — 고관절 안전 보호"
        : "STEP 03 · 14 kN 고관절 직격 — 단체표준 기준 초과";

    ctx.font = "700 14px Pretendard, sans-serif";
    const tw = ctx.measureText(bannerText).width;
    ctx.fillStyle = "rgba(255,255,255,0.94)";
    ctx.shadowColor = "rgba(18, 38, 52, 0.08)";
    ctx.shadowBlur = 12;
    drawRoundedRect(28, 24, tw + 34, 38, 19);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = mode === "hipstep" ? "rgba(11,110,130,0.25)" : "rgba(217,78,52,0.35)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = mode === "hipstep" ? "#0b6e82" : "#d94e34";
    ctx.textAlign = "left";
    ctx.fillText(bannerText, 45, 48);

    // Big dynamic headline callout right on stage (Left-bottom above grid)
    if (t >= 2.15) {
      const heroPop = easeOutCubic((t - 2.15) / 0.55);
      ctx.globalAlpha = heroPop;
      const hx = 34;
      const hy = H - 72 + (1 - heroPop) * 16;
      ctx.fillStyle = mode === "hipstep" ? "#0b6e82" : "#d94e34";
      ctx.font = "700 14px Pretendard, sans-serif";
      ctx.fillText(mode === "hipstep" ? "3D 아치 우회·분산 완료" : "분산 구조 부재 경고", hx, hy);
      ctx.fillStyle = "#1d1d1f";
      ctx.font = "800 30px Pretendard, sans-serif";
      ctx.fillText(
        mode === "hipstep" ? "14 kN 충격 → 고관절 전달 단 3 kN" : "14 kN 충격 → 고관절 그대로 직격",
        hx,
        hy + 36
      );
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function renderFrame(t) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const W = 1200;
    const H = 675;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Bright luminous architectural studio background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#f9fbfd");
    bg.addColorStop(0.65, "#f1f6f9");
    bg.addColorStop(1, "#e7eff4");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle precision architectural grid
    ctx.strokeStyle = "rgba(11, 110, 130, 0.055)";
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= W; gx += 48) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
    }
    for (let gy = 0; gy <= H; gy += 48) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }

    // Physics timeline
    const cx = 480; // shifted slightly left so right KCL motion typography card has ample breathing room
    const padBaseY = 345;
    const padW = 540;
    const padH = 154;
    const boneY = 448;
    const contactY = mode === "hipstep" ? padBaseY - 46 : padBaseY - 26;

    // 1) Striker vertical drop (0 -> 1.15s gravity acceleration, 1.15 -> 2.1s elastic compress + rebound)
    let strikerTipY = 70;
    let velocityAlpha = 0;
    let compressAmt = 0;
    let shakeX = 0;
    let shakeY = 0;
    let flowProgress = 0;
    let boneStress = 0;

    if (t < 1.15) {
      const u = clamp01(t / 1.15);
      // Gravity curve (slow start, sharp acceleration into strike)
      const drop = u * u * u;
      strikerTipY = 58 + (contactY - 58) * drop;
      velocityAlpha = u * u;
    } else {
      const dt = t - 1.15;
      if (!impactTriggered) {
        impactTriggered = true;
        spawnDispersionParticles();
      }
      // Damped spring compression of pad & striker
      if (dt < 1.8) {
        const spring = Math.exp(-dt * 2.4) * Math.sin(dt * 7.2);
        compressAmt = Math.max(0, Math.exp(-dt * 1.45) * Math.sin(Math.min(Math.PI, dt * 3.8)) + Math.max(0, spring * 0.25));
      } else {
        compressAmt = 0;
      }
      // Subtle micro-shake right on impact (0..0.28s)
      if (dt < 0.28) {
        const mag = (1 - dt / 0.28) * 6.5;
        shakeX = Math.sin(dt * 95) * mag;
        shakeY = Math.cos(dt * 85) * mag;
      }
      // Striker follows pad depression then gently retracts slightly
      const retract = dt > 1.2 ? easeOutCubic((dt - 1.2) / 1.0) * 32 : 0;
      strikerTipY = contactY + compressAmt * 30 - retract;
      flowProgress = clamp01(dt / 1.85);
      boneStress = mode === "hipstep" ? compressAmt * 0.35 : Math.min(1, dt * 1.8) * Math.exp(-Math.max(0, dt - 2.8) * 0.5);
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Bone beneath pad
    drawAnatomicalHipBone(cx, boneY, boneStress, mode === "hipstep");

    // 2. Pad (Real HipStep Arched Pad OR Flat comparison pad)
    if (mode === "hipstep") {
      drawElasticHipStepPad(cx, padBaseY, padW, padH, compressAmt);
    } else {
      drawFlatPad(cx, padBaseY, padW, compressAmt);
    }

    // 3. Impact flash shock ring at t=1.15s
    if (t >= 1.15 && t < 1.85) {
      const rt = (t - 1.15) / 0.7;
      ctx.strokeStyle = `rgba(217, 78, 52, ${(1 - rt) * 0.72})`;
      ctx.lineWidth = (1 - rt) * 6;
      ctx.beginPath();
      ctx.ellipse(cx, contactY + 8, 24 + rt * 150, 10 + rt * 44, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4. Force Dispersion Vector Lines OR Flat Penetration
    if (mode === "hipstep") {
      drawArchForceDispersion(cx, padBaseY, padW, padH, flowProgress, compressAmt);
    } else {
      drawFlatPenetration(cx, padBaseY, boneY, flowProgress);
    }

    // 5. Steel Striker
    drawStriker(cx, strikerTipY, velocityAlpha);

    ctx.restore();

    // 6. KCL Dynamic Motion Typography Card (no shake)
    drawKclTypographyOverlay(W, H, t);
  }

  let lastTs = null;
  function loop(ts) {
    if (lastTs === null) lastTs = ts;
    const rawDt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (playing) {
      cycleT += rawDt * (slowMo ? 0.4 : 1.0);
      if (cycleT >= CYCLE_DUR) {
        cycleT = 0;
        impactTriggered = false;
        particles.length = 0;
      }
      renderFrame(cycleT);
    }
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
