(() => {
  "use strict";

  const baseConfig = window.PROPOSAL_CONFIG || {};
  let config = structuredClone(baseConfig);
  let currentStage = 0;
  let bootTimers = [];
  let openedMemories = new Set();
  let maybeClickCount = 0;

  const PLAYFUL_NUDGES = [
    "Wait—think of all those morning lectures and lab hours together… 🥺",
    "Even my cleanest code fails without you in it. Maybe give the other button a look? ♥"
  ];

  /* ============================================================
   *  1. CONFIG & URL PARAMS
   * ============================================================ */
  function loadOverrides() {
    const params = new URLSearchParams(window.location.search);
    const saved = localStorage.getItem("wrc_proposal_overrides");
    if (saved && !params.has("share")) {
      try {
        Object.assign(config, JSON.parse(saved));
      } catch {
        // Ignore malformed local storage
      }
    }

    const mapParam = (paramKey, configKey) => {
      const val = params.get(paramKey);
      if (val && val.trim()) config[configKey] = val.trim();
    };

    mapParam("to", "herName");
    mapParam("from", "hisName");
    mapParam("campus", "campusName");
    mapParam("batch", "batchLabel");
    mapParam("q", "proposalQuestion");

    const customNote = params.get("note");
    if (customNote && customNote.trim()) {
      config.letterParagraphs = [customNote.trim()];
    }

    // Hide personalize button on shared links unless explicitly editing
    if ((params.has("share") || params.has("to")) && !params.has("edit")) {
      const btn = document.getElementById("open-customizer");
      if (btn) btn.classList.add("hidden");
    }

    if (params.has("edit")) {
      setTimeout(openCustomizerModal, 350);
    }
  }

  function applyConfigToDOM() {
    document.title = `For ${config.herName} · ${config.campusName}`;

    const topLabel = document.getElementById("top-campus-label");
    if (topLabel) {
      topLabel.textContent = `${config.campusName} · ${config.department}`;
    }

    const batchBadge = document.getElementById("intro-batch-badge");
    if (batchBadge) {
      batchBadge.textContent = config.batchLabel;
    }

    document.querySelectorAll("[data-bind]").forEach((el) => {
      const key = el.getAttribute("data-bind");
      if (config[key] !== undefined) {
        el.textContent = config[key];
      }
    });

    renderMemories();
    renderCommits();
    renderLetter();
  }

  /* ============================================================
   *  2. STAGE NAVIGATION
   * ============================================================ */
  function goToStage(target) {
    const stageIds = {
      0: "stage-0",
      1: "stage-1",
      2: "stage-2",
      3: "stage-3",
      yes: "stage-yes",
      maybe: "stage-maybe"
    };

    const targetId = stageIds[target];
    if (!targetId) return;

    document.querySelectorAll(".stage").forEach((s) => s.classList.remove("active"));
    const nextEl = document.getElementById(targetId);
    if (nextEl) {
      nextEl.classList.add("active");
    }

    if (typeof target === "number") {
      currentStage = target;
    }

    document.querySelectorAll(".step-dot").forEach((dot) => {
      const step = Number(dot.getAttribute("data-step"));
      const activeStep = typeof target === "number" ? target : 3;
      dot.classList.toggle("active", step === activeStep);
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ============================================================
   *  3. BOOT SEQUENCE
   * ============================================================ */
  function runBootSequence() {
    bootTimers.forEach((t) => clearTimeout(t));
    bootTimers = [];

    const logEl = document.getElementById("boot-log");
    const revealEl = document.getElementById("intro-reveal");
    if (!logEl || !revealEl) return;

    logEl.innerHTML = "";
    revealEl.classList.add("hidden");

    const lines = config.bootLines || [];
    lines.forEach((line, idx) => {
      const timer = setTimeout(() => {
        const row = document.createElement("div");
        row.className = "boot-line" + (idx === lines.length - 1 ? " success" : "");

        const prefix = document.createElement("span");
        prefix.className = "boot-prefix";
        prefix.textContent = idx === lines.length - 1 ? "✓" : "$";

        const text = document.createElement("span");
        text.textContent = line;

        row.append(prefix, text);
        logEl.appendChild(row);
        sound.playNote(idx === lines.length - 1 ? 659.25 : 440 + idx * 35, 0.08, 0.03);

        if (idx === lines.length - 1) {
          const revealTimer = setTimeout(() => {
            revealEl.classList.remove("hidden");
          }, 420);
          bootTimers.push(revealTimer);
        }
      }, idx * 520 + 200);

      bootTimers.push(timer);
    });
  }

  /* ============================================================
   *  4. CHAPTER 1 & CHAPTER 2 RENDERERS
   * ============================================================ */
  function renderMemories() {
    const grid = document.getElementById("memories-grid");
    const countEl = document.getElementById("memories-read-count");
    if (!grid) return;

    grid.innerHTML = "";
    const memories = config.memories || [];

    memories.forEach((mem, idx) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "memory-card" + (openedMemories.has(idx) ? " opened" : "");

      card.innerHTML = `
        <div class="memory-meta">
          <span class="memory-tag">${escapeHtml(mem.tag)}</span>
          <span class="memory-heart" aria-hidden="true">${openedMemories.has(idx) ? "♥" : "♡"}</span>
        </div>
        <h3 class="memory-title">${escapeHtml(mem.title)}</h3>
        <p class="memory-text">${escapeHtml(mem.text)}</p>
      `;

      card.addEventListener("click", () => {
        openedMemories.add(idx);
        card.classList.add("opened");
        const heart = card.querySelector(".memory-heart");
        if (heart) heart.textContent = "♥";
        if (countEl) countEl.textContent = String(openedMemories.size);
        sound.playNote(523.25 + idx * 55, 0.14, 0.04);
      });

      grid.appendChild(card);
    });

    if (countEl) {
      countEl.textContent = String(openedMemories.size);
    }
  }

  function renderCommits() {
    const list = document.getElementById("commit-list");
    if (!list) return;

    list.innerHTML = "";
    const reasons = config.reasons || [];

    reasons.forEach((reason, idx) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "commit-item" + (idx === 0 ? " active" : "");
      item.setAttribute("role", "listitem");

      item.innerHTML = `
        <div class="commit-top">
          <span class="commit-hash">${escapeHtml(reason.hash)}</span>
          <span class="commit-title">${escapeHtml(reason.title)}</span>
        </div>
        <p class="commit-preview">${escapeHtml(reason.detail)}</p>
      `;

      item.addEventListener("click", () => {
        list.querySelectorAll(".commit-item").forEach((el) => el.classList.remove("active"));
        item.classList.add("active");
        selectCommit(reason);
        sound.playNote(587.33 + idx * 45, 0.14, 0.04);
      });

      list.appendChild(item);
    });

    if (reasons[0]) {
      selectCommit(reasons[0]);
    }
  }

  function selectCommit(reason) {
    const hashEl = document.getElementById("selected-commit-hash");
    const titleEl = document.getElementById("selected-commit-title");
    const detailEl = document.getElementById("selected-commit-detail");
    if (hashEl) hashEl.textContent = `commit #${reason.hash}`;
    if (titleEl) titleEl.textContent = reason.title;
    if (detailEl) detailEl.textContent = reason.detail;
  }

  function renderLetter() {
    const body = document.getElementById("letter-body");
    if (!body) return;
    body.innerHTML = "";
    (config.letterParagraphs || []).forEach((para) => {
      const p = document.createElement("p");
      p.textContent = para;
      body.appendChild(p);
    });
  }

  /* ============================================================
   *  5. PROPOSAL ACTIONS & KEEPSAKE PNG
   * ============================================================ */
  function handleYesClick() {
    document.body.classList.add("celebrating");
    const tsEl = document.getElementById("yes-timestamp");
    if (tsEl) {
      const now = new Date();
      tsEl.textContent = now.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short"
      });
    }

    goToStage("yes");
    sky.startCelebration();
    sound.playCelebrationChord();
  }

  function handleMaybeClick() {
    const nudgeEl = document.getElementById("playful-nudge");
    const yesBtn = document.getElementById("yes-btn");

    if (maybeClickCount < PLAYFUL_NUDGES.length) {
      if (nudgeEl) nudgeEl.textContent = PLAYFUL_NUDGES[maybeClickCount];
      maybeClickCount += 1;
      if (yesBtn) {
        const scale = 1 + maybeClickCount * 0.07;
        yesBtn.style.transform = `scale(${scale})`;
      }
      sound.playNote(392, 0.12, 0.04);
      return;
    }

    goToStage("maybe");
  }

  function downloadKeepsakeCard() {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background sky gradient
    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bg.addColorStop(0, "#190f26");
    bg.addColorStop(0.55, "#331b3a");
    bg.addColorStop(1, "#552b44");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle stars
    for (let i = 0; i < 95; i++) {
      const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * canvas.width;
      const y = (Math.cos(i * 47.3) * 0.5 + 0.5) * (canvas.height * 0.65);
      const r = (i % 3) + 0.8;
      ctx.fillStyle = `rgba(255, 232, 224, ${0.25 + (i % 5) * 0.12})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Machhapuchhre silhouette at bottom
    ctx.fillStyle = "rgba(18, 12, 28, 0.85)";
    ctx.beginPath();
    ctx.moveTo(0, 620);
    ctx.lineTo(180, 560);
    ctx.lineTo(360, 595);
    ctx.lineTo(540, 505);
    ctx.lineTo(600, 465);
    ctx.lineTo(635, 488);
    ctx.lineTo(670, 452);
    ctx.lineTo(745, 540);
    ctx.lineTo(950, 520);
    ctx.lineTo(1200, 580);
    ctx.lineTo(1200, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();

    // Inner border frame
    ctx.strokeStyle = "rgba(255, 212, 184, 0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, canvas.width - 84, canvas.height - 84);

    // Header badge
    ctx.fillStyle = "#ffd4b8";
    ctx.font = "600 18px monospace";
    ctx.textAlign = "center";
    ctx.fillText("BRANCH MERGED FOREVER  ♥  WRC POKHARA", canvas.width / 2, 118);

    // Main Title
    ctx.fillStyle = "#fff6f7";
    ctx.font = "bold 58px Georgia, serif";
    ctx.fillText(`${config.herName} & ${config.hisName}`, canvas.width / 2, 215);

    // Subline
    ctx.fillStyle = "#f28b9c";
    ctx.font = "italic 30px Georgia, serif";
    ctx.fillText("She Said Yes Under The Pokhara Sky", canvas.width / 2, 275);

    // Metadata box
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    roundRect(ctx, 240, 330, 720, 210, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 212, 184, 0.35)";
    ctx.stroke();

    const dateStr = document.getElementById("yes-timestamp")?.textContent || new Date().toDateString();
    const rows = [
      ["CAMPUS", `${config.campusName} · ${config.department}`],
      ["STATUS", "Merged With Main ♥"],
      ["MOMENT", dateStr]
    ];

    ctx.textAlign = "left";
    rows.forEach(([label, val], idx) => {
      const y = 392 + idx * 54;
      ctx.fillStyle = "#ffd4b8";
      ctx.font = "600 16px monospace";
      ctx.fillText(label, 285, y);

      ctx.fillStyle = "#ffffff";
      ctx.font = "500 21px sans-serif";
      ctx.fillText(val, 430, y);
    });

    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255, 224, 220, 0.72)";
    ctx.font = "16px monospace";
    ctx.fillText(config.yesFooterNote || "Compiled with love in Pokhara", canvas.width / 2, 635);

    const link = document.createElement("a");
    link.download = `keepsake-${slugify(config.herName)}-${slugify(config.hisName)}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ============================================================
   *  6. AMBIENT WEB AUDIO SYNTHESIZER (NO EXTERNAL FILES)
   * ============================================================ */
  const sound = (() => {
    let ctx = null;
    let enabled = false;
    let loopTimer = null;
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    let step = 0;

    function ensureCtx() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) ctx = new AudioCtx();
      }
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    }

    function playNote(freq, duration = 0.35, volume = 0.045) {
      if (!enabled) return;
      ensureCtx();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration + 0.02);
    }

    function playCelebrationChord() {
      if (!enabled) return;
      const chord = [261.63, 329.63, 392.0, 493.88, 523.25, 659.25];
      chord.forEach((freq, i) => {
        setTimeout(() => playNote(freq, 1.3, 0.055), i * 110);
      });
    }

    function startLoop() {
      stopLoop();
      const pattern = [0, 2, 4, 5, 4, 2, 3, 1];
      loopTimer = setInterval(() => {
        if (!enabled) return;
        const note = scale[pattern[step % pattern.length]];
        playNote(note, 1.4, 0.032);
        step += 1;
      }, 950);
    }

    function stopLoop() {
      if (loopTimer) {
        clearInterval(loopTimer);
        loopTimer = null;
      }
    }

    function toggle() {
      enabled = !enabled;
      if (enabled) {
        ensureCtx();
        playNote(523.25, 0.5, 0.04);
        startLoop();
      } else {
        stopLoop();
      }
      return enabled;
    }

    return { toggle, playNote, playCelebrationChord };
  })();

  /* ============================================================
   *  7. SKY & LANTERN CANVAS ANIMATION
   * ============================================================ */
  const sky = (() => {
    const canvas = document.getElementById("sky-canvas");
    const ctx = canvas ? canvas.getContext("2d") : null;
    let width = 0;
    let height = 0;
    let stars = [];
    let fireflies = [];
    let lanterns = [];
    let sparkles = [];
    let shootingStar = null;

    function resize() {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      initStars();
    }

    function initStars() {
      const count = Math.min(150, Math.floor((width * height) / 9500));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height * 0.78,
        r: Math.random() * 1.6 + 0.4,
        alpha: Math.random() * 0.6 + 0.25,
        speed: Math.random() * 0.02 + 0.008,
        phase: Math.random() * Math.PI * 2
      }));

      fireflies = Array.from({ length: 18 }, () => ({
        x: Math.random() * width,
        y: height * 0.45 + Math.random() * height * 0.45,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() * 2.2 + 1.2,
        phase: Math.random() * Math.PI * 2
      }));
    }

    function spawnLantern(burst = false) {
      lanterns.push({
        x: Math.random() * width,
        y: burst ? height * (0.65 + Math.random() * 0.35) : height + 30,
        vy: -(Math.random() * 0.9 + 0.6),
        vx: (Math.random() - 0.5) * 0.35,
        size: Math.random() * 10 + 10,
        sway: Math.random() * Math.PI * 2,
        alpha: Math.random() * 0.35 + 0.6
      });
    }

    function spawnSparkles(count = 45) {
      const cx = width / 2;
      const cy = height * 0.42;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 4.2 + 1.2;
        sparkles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          life: 1,
          decay: Math.random() * 0.015 + 0.01,
          r: Math.random() * 3 + 1.5,
          color: i % 2 === 0 ? "#ffd4b8" : "#f28b9c"
        });
      }
    }

    function startCelebration() {
      for (let i = 0; i < 18; i++) spawnLantern(true);
      spawnSparkles(60);
    }

    function frame() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      // Stars
      for (const s of stars) {
        s.phase += s.speed;
        const a = s.alpha * (0.65 + 0.35 * Math.sin(s.phase));
        ctx.fillStyle = `rgba(255, 240, 244, ${a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Occasional shooting star
      if (!shootingStar && Math.random() < 0.004) {
        shootingStar = {
          x: Math.random() * width * 0.7 + width * 0.1,
          y: Math.random() * height * 0.3,
          vx: 8,
          vy: 3.2,
          life: 1
        };
      }
      if (shootingStar) {
        ctx.strokeStyle = `rgba(255, 224, 212, ${shootingStar.life * 0.85})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(shootingStar.x, shootingStar.y);
        ctx.lineTo(shootingStar.x - shootingStar.vx * 6, shootingStar.y - shootingStar.vy * 6);
        ctx.stroke();
        shootingStar.x += shootingStar.vx;
        shootingStar.y += shootingStar.vy;
        shootingStar.life -= 0.03;
        if (shootingStar.life <= 0) shootingStar = null;
      }

      // Pokhara Fireflies
      for (const f of fireflies) {
        f.x += f.vx;
        f.y += f.vy;
        f.phase += 0.04;
        if (f.x < 0) f.x = width;
        if (f.x > width) f.x = 0;
        if (f.y < height * 0.35) f.y = height * 0.9;
        if (f.y > height) f.y = height * 0.45;

        const glow = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(f.phase));
        ctx.fillStyle = `rgba(255, 214, 170, ${glow})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating Celebration Lanterns
      if (document.body.classList.contains("celebrating") && lanterns.length < 24 && Math.random() < 0.05) {
        spawnLantern(false);
      }
      lanterns = lanterns.filter((l) => l.y > -40);
      for (const l of lanterns) {
        l.sway += 0.02;
        l.x += l.vx + Math.sin(l.sway) * 0.25;
        l.y += l.vy;

        const grad = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, l.size * 1.4);
        grad.addColorStop(0, `rgba(255, 232, 185, ${l.alpha})`);
        grad.addColorStop(0.55, `rgba(244, 145, 130, ${l.alpha * 0.6})`);
        grad.addColorStop(1, "rgba(244, 145, 130, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(l.x, l.y, l.size * 1.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 226, 175, ${l.alpha})`;
        roundRect(ctx, l.x - l.size * 0.35, l.y - l.size * 0.48, l.size * 0.7, l.size * 0.95, 4);
        ctx.fill();
      }

      // Celebration Sparkles
      sparkles = sparkles.filter((sp) => sp.life > 0);
      for (const sp of sparkles) {
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.04;
        sp.life -= sp.decay;
        ctx.globalAlpha = Math.max(0, sp.life);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      requestAnimationFrame(frame);
    }

    if (canvas) {
      resize();
      window.addEventListener("resize", resize);
      requestAnimationFrame(frame);
    }

    return { startCelebration, spawnSparkles };
  })();

  /* ============================================================
   *  8. PERSONALIZER MODAL
   * ============================================================ */
  function openCustomizerModal() {
    const modal = document.getElementById("customizer-modal");
    if (!modal) return;
    document.getElementById("inp-herName").value = config.herName || "";
    document.getElementById("inp-hisName").value = config.hisName || "";
    document.getElementById("inp-campusName").value = config.campusName || "";
    document.getElementById("inp-batchLabel").value = config.batchLabel || "";
    document.getElementById("inp-proposalQuestion").value = config.proposalQuestion || "";
    document.getElementById("inp-customLetter").value = "";
    document.getElementById("modal-feedback").textContent = "";
    modal.classList.remove("hidden");
  }

  function closeCustomizerModal() {
    const modal = document.getElementById("customizer-modal");
    if (modal) modal.classList.add("hidden");
  }

  function readCustomizerInputs() {
    const herName = document.getElementById("inp-herName").value.trim();
    const hisName = document.getElementById("inp-hisName").value.trim();
    const campusName = document.getElementById("inp-campusName").value.trim();
    const batchLabel = document.getElementById("inp-batchLabel").value.trim();
    const proposalQuestion = document.getElementById("inp-proposalQuestion").value.trim();
    const customLetter = document.getElementById("inp-customLetter").value.trim();

    if (herName) config.herName = herName;
    if (hisName) config.hisName = hisName;
    if (campusName) config.campusName = campusName;
    if (batchLabel) config.batchLabel = batchLabel;
    if (proposalQuestion) config.proposalQuestion = proposalQuestion;
    if (customLetter) {
      config.letterParagraphs = customLetter
        .split(/\n\s*\n/)
        .map((s) => s.trim())
        .filter(Boolean);
    }

    localStorage.setItem(
      "wrc_proposal_overrides",
      JSON.stringify({
        herName: config.herName,
        hisName: config.hisName,
        campusName: config.campusName,
        batchLabel: config.batchLabel,
        proposalQuestion: config.proposalQuestion,
        letterParagraphs: config.letterParagraphs
      })
    );
  }

  function bindEvents() {
    document.getElementById("start-journey-btn")?.addEventListener("click", () => {
      sound.playNote(523.25, 0.25, 0.04);
      goToStage(1);
    });

    document.getElementById("replay-boot-btn")?.addEventListener("click", runBootSequence);

    document.querySelectorAll("[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-goto");
        const num = Number(target);
        goToStage(Number.isNaN(num) ? target : num);
      });
    });

    document.querySelectorAll(".step-dot").forEach((dot) => {
      dot.addEventListener("click", () => {
        goToStage(Number(dot.getAttribute("data-step")));
      });
    });

    document.getElementById("yes-btn")?.addEventListener("click", handleYesClick);
    document.getElementById("maybe-btn")?.addEventListener("click", handleMaybeClick);
    document.getElementById("download-keepsake-btn")?.addEventListener("click", downloadKeepsakeCard);
    document.getElementById("burst-celebration-btn")?.addEventListener("click", () => {
      sky.startCelebration();
      sound.playCelebrationChord();
    });

    const soundBtn = document.getElementById("sound-toggle");
    soundBtn?.addEventListener("click", () => {
      const on = sound.toggle();
      soundBtn.classList.toggle("active", on);
      soundBtn.setAttribute("aria-pressed", String(on));
      const label = document.getElementById("sound-label");
      if (label) label.textContent = on ? "Music On" : "Music Off";
    });

    document.getElementById("open-customizer")?.addEventListener("click", openCustomizerModal);
    document.getElementById("close-customizer")?.addEventListener("click", closeCustomizerModal);
    document.getElementById("customizer-modal")?.addEventListener("click", (e) => {
      if (e.target.id === "customizer-modal") closeCustomizerModal();
    });

    document.getElementById("customizer-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      readCustomizerInputs();
      applyConfigToDOM();
      document.getElementById("modal-feedback").textContent = "Preview updated!";
    });

    document.getElementById("copy-share-link")?.addEventListener("click", async () => {
      readCustomizerInputs();
      applyConfigToDOM();
      const url = new URL(window.location.href);
      url.search = "";
      url.searchParams.set("to", config.herName);
      url.searchParams.set("from", config.hisName);
      url.searchParams.set("campus", config.campusName);
      url.searchParams.set("batch", config.batchLabel);
      url.searchParams.set("q", config.proposalQuestion);
      const customLetter = document.getElementById("inp-customLetter").value.trim();
      if (customLetter) url.searchParams.set("note", customLetter);
      url.searchParams.set("share", "1");

      const fb = document.getElementById("modal-feedback");
      try {
        await navigator.clipboard.writeText(url.toString());
        fb.textContent = "Shareable link copied to clipboard!";
      } catch {
        fb.textContent = `Share URL: ${url.toString()}`;
      }
    });

    document.getElementById("download-config")?.addEventListener("click", () => {
      readCustomizerInputs();
      applyConfigToDOM();
      const content = `window.PROPOSAL_CONFIG = ${JSON.stringify(config, null, 2)};\n`;
      const blob = new Blob([content], { type: "application/javascript" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "config.js";
      a.click();
      URL.revokeObjectURL(a.href);
      document.getElementById("modal-feedback").textContent =
        "Downloaded config.js — replace the file in your project folder!";
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function slugify(str) {
    return String(str || "love")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  /* ============================================================
   *  INIT
   * ============================================================ */
  loadOverrides();
  applyConfigToDOM();
  bindEvents();
  runBootSequence();
})();
