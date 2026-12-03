(() => {
  // 1. Header Scroll State
  const header = document.getElementById("siteHeader");
  const syncHeader = () => header.classList.toggle("scrolled", window.scrollY > 30);
  syncHeader();
  window.addEventListener("scroll", syncHeader, { passive: true });

  // 2. Mobile Menu
  const menuToggle = document.getElementById("menuToggle");
  const mobileDrawer = document.getElementById("mobileDrawer");
  if (menuToggle && mobileDrawer) {
    const close = () => {
      mobileDrawer.classList.remove("open");
      mobileDrawer.setAttribute("aria-hidden", "true");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.textContent = "메뉴";
    };
    menuToggle.addEventListener("click", () => {
      const open = mobileDrawer.classList.toggle("open");
      mobileDrawer.setAttribute("aria-hidden", String(!open));
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.textContent = open ? "닫기" : "메뉴";
    });
    mobileDrawer.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));
  }

  // 3. Before -> After Continuous Auto-Sweep & Motion Graphic Captions
  const baAfterWrap = document.getElementById("baAfterWrap");
  const baDivider = document.getElementById("baDivider");
  const baRange = document.getElementById("baRange");
  const toggleAutoBA = document.getElementById("toggleAutoBA");
  const baCaptionBefore = document.getElementById("baCaptionBefore");
  const baCaptionAfter = document.getElementById("baCaptionAfter");

  let baAutoPlaying = true;
  let baPhase = "before";
  let baStartTs = null;
  let baResumeTimer = null;

  // Smooth easeInOutCubic
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function triggerCaptionCue(el) {
    if (!el) return;
    el.classList.remove("cue-pop");
    void el.offsetWidth;
    el.classList.add("cue-pop");
  }

  function setBA(afterPct) {
    const clamped = Math.max(0, Math.min(100, afterPct));
    const leftInset = 100 - clamped;
    baAfterWrap.style.clipPath = `inset(0 0 0 ${leftInset}%)`;
    baDivider.style.left = `${leftInset}%`;
    baRange.value = String(Math.round(clamped));

    const showAfter = clamped >= 48;
    const showBefore = clamped <= 52;
    if (baCaptionAfter) baCaptionAfter.classList.toggle("visible", showAfter);
    if (baCaptionBefore) baCaptionBefore.classList.toggle("visible", showBefore && !showAfter);

    const nextPhase = showAfter ? "after" : "before";
    if (nextPhase !== baPhase) {
      baPhase = nextPhase;
      triggerCaptionCue(nextPhase === "after" ? baCaptionAfter : baCaptionBefore);
    }
  }

  if (baRange && baAfterWrap && baDivider) {
    // 8.6s continuous cycle:
    // 0.0~1.8s: hold Before (8% -> 10%)
    // 1.8~4.1s: sweep left-to-right revealing sunlit After (10% -> 94%)
    // 4.1~6.6s: hold After (94% -> 92%)
    // 6.6~8.6s: sweep back to Before (92% -> 8%)
    const CYCLE_MS = 8600;
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) baAutoPlaying = false;

    function tickBA(ts) {
      if (baAutoPlaying) {
        if (baStartTs === null) baStartTs = ts;
        const elapsed = (ts - baStartTs) % CYCLE_MS;
        let pct = 10;
        if (elapsed < 1800) {
          pct = 8 + (elapsed / 1800) * 4;
        } else if (elapsed < 4100) {
          const u = (elapsed - 1800) / 2300;
          pct = 12 + easeIO(u) * 82;
        } else if (elapsed < 6600) {
          pct = 94 - ((elapsed - 4100) / 2500) * 3;
        } else {
          const u = (elapsed - 6600) / 2000;
          pct = 91 - easeIO(u) * 83;
        }
        setBA(pct);
      }
      requestAnimationFrame(tickBA);
    }

    setBA(12);
    requestAnimationFrame(tickBA);

    // User manual drag pauses auto-sweep temporarily
    const pauseByUser = () => {
      baAutoPlaying = false;
      if (toggleAutoBA) toggleAutoBA.textContent = "자동 변화 다시 재생";
      if (baResumeTimer) clearTimeout(baResumeTimer);
    };

    baRange.addEventListener("pointerdown", pauseByUser);
    baRange.addEventListener("input", () => {
      pauseByUser();
      setBA(Number(baRange.value));
    });

    if (toggleAutoBA) {
      toggleAutoBA.addEventListener("click", () => {
        baAutoPlaying = !baAutoPlaying;
        if (baAutoPlaying) {
          baStartTs = null;
          toggleAutoBA.textContent = "자동 변화 일시정지";
        } else {
          toggleAutoBA.textContent = "자동 변화 다시 재생";
        }
      });
    }
  }

  // 4. KCL Official Test Report Live Motion Graph & Typography Counter
  const kclDataBox = document.getElementById("kclDataBox");
  const kclHeroNum = document.getElementById("kclHeroNum");
  const kclBarVal1 = document.getElementById("kclBarVal1");
  const kclBarVal2 = document.getElementById("kclBarVal2");
  const kclBarVal3 = document.getElementById("kclBarVal3");
  const replayKclGraph = document.getElementById("replayKclGraph");
  const kclBars = document.querySelectorAll(".kcl-anim-bar");

  let kclRafId = null;
  let kclInView = false;

  function runKclMotion() {
    if (!kclDataBox || !kclBars.length) return;
    if (kclRafId) cancelAnimationFrame(kclRafId);

    // Reset bars to 0 cleanly
    kclDataBox.classList.remove("kcl-animated");
    kclBars.forEach((bar) => {
      bar.style.transition = "none";
      bar.style.width = "0%";
    });
    void kclDataBox.offsetWidth;

    // Trigger smooth staggered CSS bar fills
    kclBars.forEach((bar) => {
      bar.style.transition = "";
      bar.style.width = `${bar.dataset.pct}%`;
    });

    const dur = 1250;
    const startTs = performance.now();
    const easeOut = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

    function step(now) {
      const p = Math.min(1, (now - startTs) / dur);
      const e = easeOut(p);

      // Hero number counts dynamically from 14.0 down to 3 (shows shock drop!)
      if (kclHeroNum) {
        const curHero = 14 - 11 * e;
        kclHeroNum.textContent = p >= 0.96 ? "3" : curHero.toFixed(1);
      }
      if (kclBarVal1) kclBarVal1.textContent = p >= 0.96 ? "3" : (3 * e).toFixed(1);
      if (kclBarVal2) kclBarVal2.textContent = p >= 0.96 ? "6" : (6 * e).toFixed(1);
      if (kclBarVal3) kclBarVal3.textContent = p >= 0.96 ? "14" : (14 * e).toFixed(1);

      if (p < 1) {
        kclRafId = requestAnimationFrame(step);
      } else {
        kclDataBox.classList.add("kcl-animated");
      }
    }
    kclRafId = requestAnimationFrame(step);
  }

  if (kclDataBox) {
    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !kclInView) {
              kclInView = true;
              runKclMotion();
            } else if (!entry.isIntersecting) {
              kclInView = false;
            }
          });
        },
        { threshold: 0.25 }
      );
      obs.observe(kclDataBox);
    } else {
      runKclMotion();
    }

    // Periodic gentle replay every 9.5s while visible in viewport
    setInterval(() => {
      if (kclInView && !document.hidden) runKclMotion();
    }, 9500);

    if (replayKclGraph) {
      replayKclGraph.addEventListener("click", runKclMotion);
    }
  }

  // Ensure all looping ambient videos play smoothly whenever visible in viewport
  const ambientVideos = document.querySelectorAll("video[autoplay]");
  if (ambientVideos.length && "IntersectionObserver" in window) {
    const vidObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const v = entry.target;
          if (v.id === "easeInsertVideo" && easeMediaStage && easeMediaStage.classList.contains("show-video")) return;
          if (entry.isIntersecting) {
            v.play().catch(() => {});
          } else {
            v.pause();
          }
        });
      },
      { threshold: 0.15 }
    );
    ambientVideos.forEach((v) => vidObs.observe(v));
  }

  // 5. Real Video Toggle & Real Pad Angle Switcher
  const easeMediaStage = document.getElementById("easeMediaStage");
  const toggleRealVideo = document.getElementById("toggleRealVideo");
  const realProductVideo = document.getElementById("realProductVideo");
  const easeInsertVideo = document.getElementById("easeInsertVideo");

  if (toggleRealVideo && easeMediaStage) {
    toggleRealVideo.addEventListener("click", () => {
      const showing = easeMediaStage.classList.toggle("show-video");
      toggleRealVideo.textContent = showing ? "패드 삽입 영상으로 돌아가기" : "실물 시연 영상 보기";
      if (showing) {
        if (easeInsertVideo) easeInsertVideo.pause();
        realProductVideo.play().catch(() => {});
      } else {
        realProductVideo.pause();
        if (easeInsertVideo) easeInsertVideo.play().catch(() => {});
      }
    });
  }

  const realDetailImg = document.getElementById("realDetailImg");
  document.querySelectorAll("#realAnglePills .angle-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#realAnglePills .angle-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      realDetailImg.src = btn.dataset.src;
      realDetailImg.alt = btn.dataset.alt;
    });
  });

  // 6. Apple-Style Lineup Color Dots
  const womenImg = document.getElementById("womenImg");
  document.querySelectorAll("#womenDots .color-dot").forEach((dot) => {
    dot.addEventListener("click", () => {
      document.querySelectorAll("#womenDots .color-dot").forEach((d) => d.classList.remove("active"));
      dot.classList.add("active");
      womenImg.src = dot.dataset.src;
    });
  });

  const menImg = document.getElementById("menImg");
  const menVisual = document.getElementById("menVisual");
  document.querySelectorAll("#menDots .color-dot").forEach((dot) => {
    dot.addEventListener("click", () => {
      document.querySelectorAll("#menDots .color-dot").forEach((d) => d.classList.remove("active"));
      dot.classList.add("active");
      menImg.src = dot.dataset.src;
      menVisual.classList.toggle("gray-tint", dot.dataset.gray === "true");
    });
  });

  // 7. Simulator Tabs, Welfare Calculator & Size Finder
  document.querySelectorAll(".sim-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".sim-tab").forEach((t) => {
        t.classList.remove("active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");
      document.querySelectorAll(".sim-pane").forEach((p) => p.classList.toggle("active", p.id === tab.dataset.pane));
    });
  });

  const basePrice = { W: 77600, M: 78400 };
  let calcModel = "W";
  let calcRate = 0.15;
  const calcSelfPay = document.getElementById("calcSelfPay");
  const calcPublicPay = document.getElementById("calcPublicPay");
  const calcPublicPct = document.getElementById("calcPublicPct");

  const updateWelfare = () => {
    const total = basePrice[calcModel];
    const selfPay = Math.round(total * calcRate);
    calcSelfPay.textContent = `${selfPay.toLocaleString("ko-KR")}원`;
    calcPublicPay.textContent = `${(total - selfPay).toLocaleString("ko-KR")}원`;
    calcPublicPct.textContent = `${Math.round((1 - calcRate) * 100)}%`;
  };

  document.querySelectorAll("#calcGenderGroup .seg-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#calcGenderGroup .seg-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      calcModel = btn.dataset.model;
      updateWelfare();
    });
  });
  document.querySelectorAll("#calcRateGroup .seg-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#calcRateGroup .seg-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      calcRate = Number(btn.dataset.rate);
      updateWelfare();
    });
  });
  updateWelfare();

  const sizeTable = [
    { max: 96, label: "95 (M)", w: 229, m: 240 },
    { max: 101, label: "100 (L)", w: 234, m: 249 },
    { max: 106, label: "105 (XL)", w: 241, m: 255 },
    { max: 111, label: "110 (2XL)", w: 247, m: 262 },
    { max: 999, label: "115 (3XL)", w: 253, m: 270 },
  ];
  let sizeGender = "W";
  const hipRange = document.getElementById("hipRange");
  const hipOutput = document.getElementById("hipOutput");
  const recSize = document.getElementById("recSize");
  const recWeight = document.getElementById("recWeight");
  const recColors = document.getElementById("recColors");

  const updateSize = () => {
    const cm = Number(hipRange.value);
    hipOutput.textContent = `${cm} cm`;
    const m = sizeTable.find((r) => cm <= r.max) || sizeTable[sizeTable.length - 1];
    recSize.textContent = m.label;
    recWeight.textContent = `약 ${sizeGender === "W" ? m.w : m.m} g`;
    recColors.textContent = sizeGender === "W" ? "베이지·핑크·라벤더" : "그레이·블루";
  };
  document.querySelectorAll("#sizeGenderGroup .seg-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#sizeGenderGroup .seg-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      sizeGender = btn.dataset.gender;
      updateSize();
    });
  });
  hipRange.addEventListener("input", updateSize);
  updateSize();

  // 8. B2B Form
  const b2bForm = document.getElementById("b2bForm");
  const formFeedback = document.getElementById("formFeedback");
  b2bForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const orgName = document.getElementById("orgName").value.trim();
    const orgType = document.getElementById("orgType").value;
    const contactName = document.getElementById("contactName").value.trim();
    const contactPhone = document.getElementById("contactPhone").value.trim();
    const inquiryNote = document.getElementById("inquiryNote").value.trim();

    if (!orgName || !contactName || !contactPhone) {
      formFeedback.className = "form-feedback show";
      formFeedback.style.background = "#fdecea";
      formFeedback.style.color = "#8b2416";
      formFeedback.textContent = "기관명, 담당자 성함, 연락처를 입력해 주세요.";
      return;
    }

    const summary = `[샐리브 힙스텝 기관 도입 문의]\n- 기관명: ${orgName} (${orgType})\n- 담당자: ${contactName} / ${contactPhone}\n- 내용: ${inquiryNote || "샘플 및 도입 조건 안내 요청"}`;
    let copied = false;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(summary);
        copied = true;
      }
    } catch {
      copied = false;
    }
    formFeedback.className = "form-feedback show";
    formFeedback.style.background = "";
    formFeedback.style.color = "";
    formFeedback.innerHTML = `<strong>문의 내용이 정리되었습니다${copied ? " (클립보드 복사 완료)" : ""}.</strong><br>직통 상담(<strong>055-328-1302</strong>) 또는 메일로 바로 전달해 주세요.<br><span style="display:block;margin-top:6px;white-space:pre-line;font-size:13px;">${summary.replace(/</g, "&lt;")}</span>`;
  });
})();
