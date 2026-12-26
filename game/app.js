/* ============================================================================
   FITNESS GAME ENGINE — REP & MYTH (PT EDITION)
   Zero-dependency vanilla JS: swipe gestures, Web Audio FX, daily seeded quiz,
   1080x1920 IG Story PNG exporter, challenge links, knowledge library & stats.
   ============================================================================ */

(function () {
  "use strict";

  const STORAGE_KEY = "fitgame_state_v1";
  const BRAND_KEY = "fitgame_brand_override_v1";
  const ACCENT_SWATCHES = ["#c6f135", "#38bdf8", "#fb923c", "#f472b6", "#34d399", "#a78bfa", "#facc15"];

  const DEFAULT_STATE = {
    xp: 0,
    dailyStreak: 0,
    lastDailyDate: null,
    bestScores: { daily: 0, myths: 0, macros: 0, science: 0 },
    learnedIds: [],
    bookmarkedIds: [],
    muted: false,
    lastDailyGrid: null,
  };

  let config = loadConfig();
  let state = loadState();
  let audioCtx = null;
  let timerInterval = null;
  let storyBlob = null;
  let storyDataUrl = null;
  let libFilter = "all";
  let lastRound = null;
  let session = null;

  const logoImg = new Image();
  logoImg.src = "logo.png";

  const knowledgeLib = getKnowledgeLibrary();

  /* --------------------------------------------------------------------------
     HELPERS: STORAGE, COLOR, SECURITY, SEEDED RNG
     -------------------------------------------------------------------------- */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredCloneSafe(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredCloneSafe(DEFAULT_STATE),
        ...parsed,
        bestScores: { ...DEFAULT_STATE.bestScores, ...(parsed.bestScores || {}) },
        learnedIds: Array.isArray(parsed.learnedIds) ? parsed.learnedIds : [],
        bookmarkedIds: Array.isArray(parsed.bookmarkedIds) ? parsed.bookmarkedIds : [],
      };
    } catch {
      return structuredCloneSafe(DEFAULT_STATE);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { /* ignore storage quota errors */ }
  }

  function loadConfig() {
    if (!PT_DEFAULT_CONFIG.showBrandEditor) return { ...PT_DEFAULT_CONFIG };
    try {
      const raw = localStorage.getItem(BRAND_KEY);
      if (!raw) return { ...PT_DEFAULT_CONFIG };
      return { ...PT_DEFAULT_CONFIG, ...JSON.parse(raw) };
    } catch {
      return { ...PT_DEFAULT_CONFIG };
    }
  }

  function structuredCloneSafe(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    const full = clean.length === 3 ? clean.split("").map(c => c + c).join("") : clean;
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return "198, 241, 53";
    return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatInline(str) {
    return escapeHtml(str)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>");
  }

  function normalizeIgUrl(handle) {
    const clean = (handle || "").replace(/^@+/, "").trim();
    return clean ? `https://instagram.com/${encodeURIComponent(clean)}` : "https://instagram.com";
  }

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function getDailyNumber() {
    const epoch = new Date(2026, 0, 1);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.max(1, Math.round((today - epoch) / 86400000) + 1);
  }

  function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rng = Math.random) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function getInitials(name) {
    const words = (name || "CM").trim().split(/\s+/);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return (words[0] || "CM").slice(0, 2).toUpperCase();
  }

  function getLevelInfo(xp) {
    let level = 1;
    let remaining = xp;
    let need = 250;
    while (remaining >= need) {
      remaining -= need;
      level++;
      need = 250 + (level - 1) * 100;
    }
    return { level, intoLevel: remaining, needForNext: need };
  }

  function getRank(pct) {
    return RANKS.find(r => pct >= r.minPct) || RANKS[RANKS.length - 1];
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2300);
  }

  /* --------------------------------------------------------------------------
     WEB AUDIO API SOUND EFFECTS (zero external files)
     -------------------------------------------------------------------------- */
  function ensureAudio() {
    if (state.muted) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration = 0.12, type = "sine", vol = 0.12, delay = 0) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function sfxCorrect(streak) {
    const boost = Math.min(streak, 6) * 28;
    playTone(523 + boost, 0.12, "triangle", 0.14, 0);
    playTone(659 + boost, 0.18, "triangle", 0.14, 0.07);
  }

  function sfxWrong() {
    playTone(210, 0.16, "sawtooth", 0.07, 0);
    playTone(165, 0.22, "sawtooth", 0.06, 0.08);
  }

  function sfxFinish(highPct) {
    if (highPct >= 75) {
      playTone(523, 0.14, "triangle", 0.14, 0);
      playTone(659, 0.14, "triangle", 0.14, 0.1);
      playTone(784, 0.14, "triangle", 0.14, 0.2);
      playTone(1046, 0.34, "triangle", 0.16, 0.3);
    } else {
      playTone(440, 0.16, "triangle", 0.12, 0);
      playTone(554, 0.24, "triangle", 0.12, 0.1);
    }
  }

  /* --------------------------------------------------------------------------
     CONFETTI BURST
     -------------------------------------------------------------------------- */
  function launchConfetti() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.getElementById("confettiCanvas");
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = [config.accentColor, "#38bdf8", "#fbbf24", "#f472b6", "#34d399", "#ffffff"];
    const pieces = Array.from({ length: 72 }, () => ({
      x: window.innerWidth * 0.5 + (Math.random() - 0.5) * 160,
      y: window.innerHeight * 0.28,
      vx: (Math.random() - 0.5) * 11,
      vy: -Math.random() * 10 - 3,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.25,
      life: 1,
    }));

    let frames = 0;
    function tick() {
      frames++;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      pieces.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.34;
        p.vx *= 0.99;
        p.rot += p.vr;
        p.life = Math.max(0, 1 - frames / 95);
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (frames < 100) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
    requestAnimationFrame(tick);
  }

  /* --------------------------------------------------------------------------
     BRANDING & VIEW NAVIGATION
     -------------------------------------------------------------------------- */
  function applyBranding() {
    document.documentElement.style.setProperty("--accent", config.accentColor);
    document.documentElement.style.setProperty("--accent-rgb", hexToRgb(config.accentColor));

    const handle = config.igHandle.startsWith("@") ? config.igHandle : `@${config.igHandle}`;
    const igUrl = normalizeIgUrl(handle);

    document.getElementById("brandTitle").textContent = config.brandName;
    document.getElementById("brandHandle").textContent = handle;
    document.getElementById("footerBrand").textContent = config.trainerName;
    document.getElementById("footerIgLink").textContent = handle;
    document.getElementById("footerIgLink").href = igUrl;
    document.getElementById("homeIgBtn").href = igUrl;
    document.getElementById("homeIgBtn").textContent = `Follow ${handle} on Instagram`;
    document.getElementById("homeWaBtn").href = config.ctaUrl;
    document.getElementById("homeWebsiteBtn").href = config.websiteUrl || "#";
    document.getElementById("resIgLink").href = igUrl;
    document.getElementById("resSiteLink").href = config.ctaUrl || config.websiteUrl || "#";
    document.getElementById("resSiteLink").textContent = config.ctaLabel || "Coaching Site";
    document.getElementById("resCtaSub").textContent = `Follow ${handle} for daily science-backed tips, form checks & meal ideas.`;
    document.getElementById("storyTagHandle").textContent = handle;
    document.getElementById("openBrandBtn").style.display = PT_DEFAULT_CONFIG.showBrandEditor ? "grid" : "none";
    document.getElementById("muteToggleBtn").textContent = state.muted ? "🔇" : "🔊";
    document.getElementById("muteToggleBtn").classList.toggle("muted", state.muted);
  }

  function showView(id) {
    document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
    const target = document.getElementById(id);
    if (target) target.classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function refreshHome() {
    const info = getLevelInfo(state.xp);
    document.getElementById("statLevel").textContent = `Lv ${info.level}`;
    document.getElementById("statStreak").textContent = `${state.dailyStreak} 🔥`;
    document.getElementById("statLearned").textContent = state.learnedIds.length;
    document.getElementById("xpLabel").textContent = `${state.xp} XP total`;
    document.getElementById("xpNextLabel").textContent = `${info.needForNext - info.intoLevel} XP to Lv ${info.level + 1}`;
    document.getElementById("xpFill").style.width = `${Math.round((info.intoLevel / info.needForNext) * 100)}%`;

    const dayNum = getDailyNumber();
    const playedToday = state.lastDailyDate === getTodayKey();
    document.getElementById("dailyBtnTitle").textContent = `Daily Fit IQ #${dayNum}`;
    document.getElementById("dailyBtnSub").textContent = playedToday
      ? `Played today! Best: ${state.bestScores.daily} pts • Replay for fun`
      : "10 mixed questions • Same challenge for everyone today";

    document.getElementById("bestMyths").textContent = state.bestScores.myths ? `Best: ${state.bestScores.myths}` : "Best: —";
    document.getElementById("bestMacros").textContent = state.bestScores.macros ? `Best: ${state.bestScores.macros}` : "Best: —";
    document.getElementById("bestScience").textContent = state.bestScores.science ? `Best: ${state.bestScores.science}` : "Best: —";

    // Parse challenge URL param if present
    const params = new URLSearchParams(window.location.search);
    const chScore = parseInt(params.get("challenge"), 10);
    const chMode = params.get("mode") || "daily";
    const banner = document.getElementById("challengeBanner");
    if (!Number.isNaN(chScore) && chScore > 0) {
      const modeName = { daily: "Daily Blitz", myths: "Myth vs. Fact", macros: "Macro Clash", science: "Science IQ" }[chMode] || "Fit IQ";
      document.getElementById("challengeBannerText").textContent = `A friend scored ${chScore} pts on ${modeName}. Tap to beat them!`;
      banner.onclick = () => startGame(["daily", "myths", "macros", "science"].includes(chMode) ? chMode : "daily");
      banner.classList.remove("hidden");
    } else {
      banner.classList.add("hidden");
    }
  }

  /* --------------------------------------------------------------------------
     QUESTION DECK BUILDERS
     -------------------------------------------------------------------------- */
  function buildDeck(mode) {
    const n = PT_DEFAULT_CONFIG.questionsPerRound || 10;
    if (mode === "daily") {
      const rng = mulberry32(hashString(getTodayKey() + "-fitiq-pt"));
      const mf = shuffle(MYTH_FACT_ITEMS, rng).slice(0, 4).map(q => ({ type: "myths", data: q }));
      const mc = shuffle(MACRO_CLASH_ITEMS, rng).slice(0, 3).map(q => ({ type: "macros", data: q }));
      const sq = shuffle(SCIENCE_IQ_ITEMS, rng).slice(0, 3).map(q => ({ type: "science", data: q }));
      return shuffle([...mf, ...mc, ...sq], rng);
    }
    if (mode === "myths") {
      return shuffle(MYTH_FACT_ITEMS).slice(0, n).map(q => ({ type: "myths", data: q }));
    }
    if (mode === "macros") {
      return shuffle(MACRO_CLASH_ITEMS).slice(0, n).map(q => ({ type: "macros", data: q }));
    }
    return shuffle(SCIENCE_IQ_ITEMS).slice(0, n).map(q => ({ type: "science", data: q }));
  }

  /* --------------------------------------------------------------------------
     START & RENDER QUESTION
     -------------------------------------------------------------------------- */
  function startGame(mode) {
    ensureAudio();
    const deck = buildDeck(mode);
    session = {
      mode,
      deck,
      index: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      correctCount: 0,
      results: [], // boolean per question
      catStats: {}, // { [cat]: { right, total } }
      answered: false,
      timeLeft: PT_DEFAULT_CONFIG.secondsPerQuestion,
      totalTime: PT_DEFAULT_CONFIG.secondsPerQuestion,
    };

    renderProgressDots();
    showView("viewGame");
    renderCurrentQuestion();
  }

  function renderProgressDots() {
    const wrap = document.getElementById("progressDots");
    wrap.style.gridTemplateColumns = `repeat(${session.deck.length}, 1fr)`;
    wrap.innerHTML = session.deck
      .map((_, i) => `<div class="prog-dot" data-dot="${i}"></div>`)
      .join("");
  }

  function updateHud() {
    document.getElementById("hudCounter").textContent = `${session.index + 1} / ${session.deck.length}`;
    document.getElementById("hudStreak").textContent = `🔥 ${session.streak}`;
    document.getElementById("hudScore").textContent = `${session.score} pts`;
    document.querySelectorAll(".prog-dot").forEach((dot, i) => {
      dot.className = "prog-dot";
      if (i < session.results.length) dot.classList.add(session.results[i] ? "correct" : "wrong");
      else if (i === session.index) dot.classList.add("current");
    });
  }

  function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  function startTimer() {
    stopTimer();
    session.timeLeft = session.totalTime;
    const fill = document.getElementById("timerFill");
    fill.style.width = "100%";
    fill.classList.remove("warn", "danger");

    const startedAt = Date.now();
    timerInterval = setInterval(() => {
      if (!session || session.answered) {
        stopTimer();
        return;
      }
      const elapsed = (Date.now() - startedAt) / 1000;
      const left = Math.max(0, session.totalTime - elapsed);
      session.timeLeft = left;
      const pct = (left / session.totalTime) * 100;
      fill.style.width = `${pct}%`;
      fill.classList.toggle("warn", pct <= 45 && pct > 22);
      fill.classList.toggle("danger", pct <= 22);

      if (left <= 0) {
        stopTimer();
        handleAnswer(null, true);
      }
    }, 80);
  }

  function renderCurrentQuestion() {
    const item = session.deck[session.index];
    const q = item.data;
    const cat = CATEGORIES[q.category] || { label: "Fitness", icon: "⚡", color: "#c6f135" };

    session.answered = false;
    updateHud();

    const card = document.getElementById("questionCard");
    card.className = "q-card";
    card.style.transform = "";
    document.getElementById("stampFact").style.opacity = "0";
    document.getElementById("stampMyth").style.opacity = "0";
    document.getElementById("coachPanel").className = "coach-panel";

    document.getElementById("qCatBadge").textContent = `${cat.icon} ${cat.label}`;
    document.getElementById("qModeTag").textContent =
      item.type === "myths" ? "MYTH vs FACT" :
      item.type === "macros" ? "MACRO CLASH" : "SCIENCE IQ";

    const content = document.getElementById("qContent");
    if (item.type === "myths") {
      content.innerHTML = `
        <div class="q-text">${escapeHtml(q.statement)}</div>
        <div class="swipe-hint">← Swipe or tap MYTH &nbsp;•&nbsp; FACT →</div>
        <div class="mf-buttons">
          <button class="mf-btn myth" data-mf="false">
            <span>✕ MYTH</span>
            <small>Key ← or 1</small>
          </button>
          <button class="mf-btn fact" data-mf="true">
            <span>✓ FACT</span>
            <small>Key → or 2</small>
          </button>
        </div>
      `;
      content.querySelectorAll(".mf-btn").forEach(btn => {
        btn.addEventListener("click", () => handleAnswer(btn.dataset.mf === "true"));
      });
      attachSwipeGestures(card);
    } else if (item.type === "macros") {
      content.innerHTML = `
        <div class="q-text compact">${escapeHtml(q.prompt)}</div>
        <div class="clash-grid">
          <span class="clash-vs">VS</span>
          ${q.options.map((opt, idx) => `
            <button class="food-card" data-opt="${idx}">
              <div class="food-emoji">${opt.emoji}</div>
              <div class="food-name">${escapeHtml(opt.name)}</div>
              <div class="food-serving">${escapeHtml(opt.serving)}</div>
              <div class="food-reveal" id="foodReveal${idx}">${opt.value} ${escapeHtml(q.unit)}</div>
            </button>
          `).join("")}
        </div>
      `;
      content.querySelectorAll(".food-card").forEach(btn => {
        btn.addEventListener("click", () => handleAnswer(Number(btn.dataset.opt)));
      });
      detachSwipeGestures(card);
    } else {
      const keys = ["A", "B", "C", "D"];
      content.innerHTML = `
        <div class="q-text compact">${formatInline(q.question)}</div>
        <div class="mcq-list">
          ${q.options.map((opt, idx) => `
            <button class="mcq-btn" data-mcq="${idx}">
              <span class="mcq-key">${keys[idx]}</span>
              <span>${escapeHtml(opt)}</span>
            </button>
          `).join("")}
        </div>
      `;
      content.querySelectorAll(".mcq-btn").forEach(btn => {
        btn.addEventListener("click", () => handleAnswer(Number(btn.dataset.mcq)));
      });
      detachSwipeGestures(card);
    }

    startTimer();
  }

  /* --------------------------------------------------------------------------
     TOUCH / MOUSE SWIPE FOR MYTH vs FACT
     -------------------------------------------------------------------------- */
  let swipeHandlers = null;

  function detachSwipeGestures(card) {
    if (!swipeHandlers) return;
    card.removeEventListener("pointerdown", swipeHandlers.down);
    window.removeEventListener("pointermove", swipeHandlers.move);
    window.removeEventListener("pointerup", swipeHandlers.up);
    window.removeEventListener("pointercancel", swipeHandlers.up);
    swipeHandlers = null;
  }

  function attachSwipeGestures(card) {
    detachSwipeGestures(card);
    let dragging = false;
    let startX = 0;
    let dx = 0;

    const stampFact = document.getElementById("stampFact");
    const stampMyth = document.getElementById("stampMyth");

    const down = e => {
      if (!session || session.answered || e.target.closest("button")) return;
      dragging = true;
      startX = e.clientX;
      dx = 0;
      card.style.transition = "none";
    };

    const move = e => {
      if (!dragging) return;
      dx = e.clientX - startX;
      const rot = dx * 0.04;
      card.style.transform = `translateX(${dx}px) rotate(${rot}deg)`;
      const strength = Math.min(1, Math.abs(dx) / 90);
      if (dx > 12) {
        stampFact.style.opacity = String(strength);
        stampMyth.style.opacity = "0";
        card.classList.add("swipe-right");
        card.classList.remove("swipe-left");
      } else if (dx < -12) {
        stampMyth.style.opacity = String(strength);
        stampFact.style.opacity = "0";
        card.classList.add("swipe-left");
        card.classList.remove("swipe-right");
      } else {
        stampFact.style.opacity = "0";
        stampMyth.style.opacity = "0";
        card.classList.remove("swipe-left", "swipe-right");
      }
    };

    const up = () => {
      if (!dragging) return;
      dragging = false;
      card.style.transition = "";
      card.classList.remove("swipe-left", "swipe-right");
      stampFact.style.opacity = "0";
      stampMyth.style.opacity = "0";
      if (Math.abs(dx) > 85) {
        const guessFact = dx > 0;
        card.style.transform = "";
        handleAnswer(guessFact);
      } else {
        card.style.transform = "";
      }
    };

    card.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    swipeHandlers = { down, move, up };
  }

  /* --------------------------------------------------------------------------
     EVALUATE ANSWER & SHOW COACH'S TAKE
     -------------------------------------------------------------------------- */
  function handleAnswer(choice, timedOut = false) {
    if (!session || session.answered) return;
    session.answered = true;
    stopTimer();

    const item = session.deck[session.index];
    const q = item.data;
    let isCorrect = false;
    let earned = 0;

    if (item.type === "myths") isCorrect = !timedOut && choice === q.answer;
    else if (item.type === "macros") isCorrect = !timedOut && choice === q.winner;
    else isCorrect = !timedOut && choice === q.correct;

    // Score calculation: base 100 + speed bonus (0–50) * streak multiplier (up to 2x)
    if (isCorrect) {
      session.streak++;
      session.bestStreak = Math.max(session.bestStreak, session.streak);
      session.correctCount++;
      const speedBonus = Math.round((session.timeLeft / session.totalTime) * 50);
      const mult = Math.min(2, 1 + (session.streak - 1) * 0.25);
      earned = Math.round((100 + speedBonus) * mult);
      session.score += earned;
      sfxCorrect(session.streak);
    } else {
      session.streak = 0;
      sfxWrong();
    }

    session.results.push(isCorrect);
    if (!session.catStats[q.category]) session.catStats[q.category] = { right: 0, total: 0 };
    session.catStats[q.category].total++;
    if (isCorrect) session.catStats[q.category].right++;

    // Track learned tip ID
    if (!state.learnedIds.includes(q.id)) {
      state.learnedIds.push(q.id);
    }
    saveState();

    // Update UI feedback on card
    const card = document.getElementById("questionCard");
    card.classList.add(isCorrect ? "correct-state" : "wrong-state");

    if (item.type === "myths") {
      document.querySelectorAll(".mf-btn").forEach(btn => {
        const val = btn.dataset.mf === "true";
        btn.disabled = true;
        if (val === q.answer) btn.classList.add("selected-correct");
        else if (!timedOut && val === choice && !isCorrect) btn.classList.add("selected-wrong");
      });
    } else if (item.type === "macros") {
      document.querySelectorAll(".food-card").forEach(btn => {
        const idx = Number(btn.dataset.opt);
        btn.disabled = true;
        const rev = document.getElementById(`foodReveal${idx}`);
        if (rev) {
          const opt = q.options[idx];
          rev.textContent = q.metric === "calories"
            ? `${opt.value} kcal`
            : `${opt.value} ${q.unit} • ${opt.kcal} kcal`;
          rev.classList.add("show");
        }
        if (idx === q.winner) btn.classList.add("selected-correct");
        else if (!timedOut && idx === choice && !isCorrect) btn.classList.add("selected-wrong");
      });
    } else {
      document.querySelectorAll(".mcq-btn").forEach(btn => {
        const idx = Number(btn.dataset.mcq);
        btn.disabled = true;
        if (idx === q.correct) btn.classList.add("selected-correct");
        else if (!timedOut && idx === choice && !isCorrect) btn.classList.add("selected-wrong");
      });
    }

    updateHud();

    // Fill Coach's Take Panel
    const panel = document.getElementById("coachPanel");
    panel.className = `coach-panel show ${isCorrect ? "is-correct" : "is-wrong"}`;
    const verdictPrefix = timedOut ? "⏱ Time's Up" : isCorrect ? "✓ Nailed It!" : "✕ Gotcha!";
    document.getElementById("coachVerdict").textContent =
      item.type === "myths" ? `${verdictPrefix} — ${q.verdict}` : verdictPrefix;
    document.getElementById("coachPts").textContent = isCorrect ? `+${earned} pts` : "+0 pts";

    const statLabel = item.type === "macros"
      ? `${q.options[q.winner].name} wins (${q.options[q.winner].value} ${q.unit})`
      : q.stat;
    document.getElementById("coachStat").textContent = statLabel;
    document.getElementById("coachBody").innerHTML = formatInline(q.explanation);
    document.getElementById("coachAction").textContent = q.action;

    const bmBtn = document.getElementById("bookmarkTipBtn");
    const updateBm = () => {
      const saved = state.bookmarkedIds.includes(q.id);
      bmBtn.textContent = saved ? "★ Saved" : "☆ Save";
      bmBtn.style.color = saved ? "var(--accent)" : "";
    };
    updateBm();
    bmBtn.onclick = () => {
      toggleBookmark(q.id);
      updateBm();
    };

    const nextBtn = document.getElementById("nextQuestionBtn");
    const isLast = session.index === session.deck.length - 1;
    nextBtn.textContent = isLast ? "See My Results 🏆" : "Next Question →";
    setTimeout(() => panel.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
  }

  function toggleBookmark(id) {
    const idx = state.bookmarkedIds.indexOf(id);
    if (idx === -1) {
      state.bookmarkedIds.push(id);
      showToast("Saved to your Cheat Sheet ★");
    } else {
      state.bookmarkedIds.splice(idx, 1);
      showToast("Removed from saved tips");
    }
    saveState();
  }

  function nextQuestion() {
    if (!session || !session.answered) return;
    if (session.index < session.deck.length - 1) {
      session.index++;
      renderCurrentQuestion();
    } else {
      finishRound();
    }
  }

  /* --------------------------------------------------------------------------
     FINISH ROUND & RESULTS
     -------------------------------------------------------------------------- */
  function finishRound() {
    stopTimer();
    const total = session.deck.length;
    const pct = Math.round((session.correctCount / total) * 100);
    const rank = getRank(pct);
    const xpGain = 40 + session.correctCount * 15 + session.bestStreak * 5;
    state.xp += xpGain;

    const isNewBest = session.score > (state.bestScores[session.mode] || 0);
    if (isNewBest) state.bestScores[session.mode] = session.score;

    const today = getTodayKey();
    if (session.mode === "daily") {
      if (state.lastDailyDate !== today) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;
        state.dailyStreak = state.lastDailyDate === yKey ? state.dailyStreak + 1 : 1;
        state.lastDailyDate = today;
      }
      state.lastDailyGrid = session.results.map(r => (r ? "🟩" : "🟥")).join("");
    }

    saveState();

    lastRound = {
      mode: session.mode,
      dayNum: getDailyNumber(),
      score: session.score,
      correct: session.correctCount,
      total,
      pct,
      bestStreak: session.bestStreak,
      rank,
      grid: session.results.map(r => (r ? "🟩" : "🟥")).join(""),
      results: session.results.slice(),
      catStats: session.catStats,
      isNewBest,
      xpGain,
    };

    document.getElementById("resEmoji").textContent = rank.emoji;
    document.getElementById("resRank").textContent = rank.title;
    document.getElementById("resBadge").textContent = isNewBest ? `🎉 NEW BEST • +${xpGain} XP` : `${rank.badge} • +${xpGain} XP`;
    document.getElementById("resRoast").textContent = rank.roast;
    document.getElementById("resScore").textContent = session.score;
    document.getElementById("resAccuracy").textContent = `${pct}%`;
    document.getElementById("resBestStreak").textContent = `${session.bestStreak}🔥`;
    document.getElementById("resEmojiGrid").textContent = lastRound.grid;

    // Render category breakdown
    const list = document.getElementById("catBreakdownList");
    list.innerHTML = Object.entries(session.catStats)
      .map(([key, st]) => {
        const cat = CATEGORIES[key] || { label: key, icon: "•", color: config.accentColor };
        const cpct = Math.round((st.right / st.total) * 100);
        return `
          <div class="cat-row">
            <div class="cat-row-top">
              <span>${cat.icon} ${cat.label}</span>
              <span>${st.right}/${st.total} (${cpct}%)</span>
            </div>
            <div class="cat-bar">
              <div class="cat-bar-fill" style="width:${cpct}%;background:${cat.color};"></div>
            </div>
          </div>
        `;
      }).join("");

    showView("viewResults");
    sfxFinish(pct);
    if (pct >= 75 || isNewBest) launchConfetti();
  }

  /* --------------------------------------------------------------------------
     SHARE TEXT, CHALLENGE LINK & 1080x1920 IG STORY PNG GENERATOR
     -------------------------------------------------------------------------- */
  function buildShareText() {
    if (!lastRound) return "";
    const handle = config.igHandle.startsWith("@") ? config.igHandle : `@${config.igHandle}`;
    const title = lastRound.mode === "daily"
      ? `${config.brandName} #${lastRound.dayNum}`
      : `${config.brandName} (${lastRound.mode.toUpperCase()})`;
    return `${title}\n${lastRound.rank.emoji} ${lastRound.rank.title} — ${lastRound.correct}/${lastRound.total} (${lastRound.score} pts)\n${lastRound.grid}\n\nThink you can beat me? Play ${handle}'s Fit IQ game: ${buildChallengeUrl()}`;
  }

  function buildChallengeUrl() {
    const url = new URL(config.gameUrl || window.location.href);
    url.searchParams.set("challenge", String(lastRound ? lastRound.score : 0));
    url.searchParams.set("mode", lastRound ? lastRound.mode : "daily");
    return url.toString();
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast(successMsg);
    }
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function renderStoryCard() {
    if (!lastRound) return;
    const W = 1080;
    const H = 1920;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const accent = config.accentColor || "#c6f135";
    const accentRgb = hexToRgb(accent);
    const handle = config.igHandle.startsWith("@") ? config.igHandle : `@${config.igHandle}`;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#0b0b0b");
    bg.addColorStop(0.55, "#171717");
    bg.addColorStop(1, "#0b0b0b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle grid lines
    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    ctx.lineWidth = 2;
    for (let x = 0; x <= W; x += 90) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 90) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Accent glow orbs
    const g1 = ctx.createRadialGradient(W * 0.85, H * 0.14, 20, W * 0.85, H * 0.14, 500);
    g1.addColorStop(0, `rgba(${accentRgb}, 0.12)`);
    g1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(W * 0.15, H * 0.85, 20, W * 0.15, H * 0.85, 480);
    g2.addColorStop(0, "rgba(255, 255, 255, 0.08)");
    g2.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // Top brand badge
    drawRoundRect(ctx, 90, 120, 900, 92, 46);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fill();
    ctx.strokeStyle = `rgba(${accentRgb}, 0.45)`;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = "900 condensed 32px Archivo, system-ui, sans-serif";
    ctx.textAlign = "left";
    // Logo is skipped when the file is opened from disk: browsers block image export there
    const hasLogo = logoImg.complete && logoImg.naturalWidth && location.protocol !== "file:";
    if (hasLogo) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(150, 166, 56, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(logoImg, 94, 110, 112, 112);
      ctx.restore();
      ctx.fillStyle = accent;
    }
    ctx.fillText(config.brandName.toUpperCase(), hasLogo ? 232 : 134, 178, 330);

    ctx.fillStyle = "#d4d4d1";
    ctx.font = "600 30px Archivo, system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(handle, 946, 178, 360);

    // Mode subtitle
    ctx.textAlign = "center";
    ctx.fillStyle = accent;
    ctx.font = "900 condensed 30px Archivo, system-ui, sans-serif";
    const modeLabel = lastRound.mode === "daily"
      ? `DAILY FIT IQ #${lastRound.dayNum}`
      : `${lastRound.mode.toUpperCase()} CHALLENGE`;
    ctx.fillText(modeLabel, W / 2, 330);

    // Headline
    ctx.fillStyle = "#f4f7fc";
    ctx.font = "900 condensed 76px Archivo, system-ui, sans-serif";
    ctx.fillText("I JUST SCORED", W / 2, 430);

    // Main Card
    drawRoundRect(ctx, 84, 490, W - 168, 860, 48);
    ctx.fillStyle = "rgba(20, 20, 20, 0.92)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Rank emoji + title
    ctx.font = "128px system-ui, sans-serif";
    ctx.fillText(lastRound.rank.emoji, W / 2, 650);

    ctx.fillStyle = "#f4f7fc";
    ctx.font = "900 condensed 68px Archivo, system-ui, sans-serif";
    ctx.fillText(lastRound.rank.title, W / 2, 748, W - 240);

    // Big Score
    ctx.fillStyle = accent;
    ctx.font = "900 condensed 132px Archivo, system-ui, sans-serif";
    ctx.fillText(`${lastRound.score}`, W / 2, 900);

    ctx.fillStyle = "#a5a5a2";
    ctx.font = "700 30px Archivo, system-ui, sans-serif";
    ctx.fillText("POINTS", W / 2, 946);

    // Stats row inside card
    const pills = [
      { label: "ACCURACY", value: `${lastRound.pct}%` },
      { label: "CORRECT", value: `${lastRound.correct}/${lastRound.total}` },
      { label: "MAX STREAK", value: `${lastRound.bestStreak}🔥` },
    ];
    pills.forEach((p, idx) => {
      const pw = 250;
      const px = 128 + idx * 282;
      drawRoundRect(ctx, px, 1004, pw, 128, 26);
      ctx.fillStyle = "rgba(8, 8, 8, 0.65)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#f4f7fc";
      ctx.font = "900 condensed 44px Archivo, system-ui, sans-serif";
      ctx.fillText(p.value, px + pw / 2, 1066);

      ctx.fillStyle = "#a5a5a2";
      ctx.font = "700 20px Archivo, system-ui, sans-serif";
      ctx.fillText(p.label, px + pw / 2, 1106);
    });

    // Emoji grid (drawn as crisp rounded squares so fonts never drop emoji)
    const sqSize = 54;
    const gap = 16;
    const totalGridW = lastRound.total * sqSize + (lastRound.total - 1) * gap;
    const gxStart = (W - totalGridW) / 2;
    const gy = 1196;
    for (let i = 0; i < lastRound.total; i++) {
      const ok = Boolean(lastRound.results && lastRound.results[i]);
      drawRoundRect(ctx, gxStart + i * (sqSize + gap), gy, sqSize, sqSize, 12);
      ctx.fillStyle = ok ? "#22c55e" : "#ff5a5f";
      ctx.fill();
    }

    // Bottom Callout
    drawRoundRect(ctx, 110, 1420, W - 220, 210, 38);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.fillStyle = "#0b0f16";
    ctx.font = "900 condensed 54px Archivo, system-ui, sans-serif";
    ctx.fillText("CAN YOU BEAT ME?", W / 2, 1510);

    ctx.font = "700 30px Archivo, system-ui, sans-serif";
    ctx.fillText(`Play free at ${config.gameUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}`, W / 2, 1570);

    // Subtle footer line
    ctx.fillStyle = "#a5a5a2";
    ctx.font = "600 26px Archivo, system-ui, sans-serif";
    ctx.fillText(config.websiteUrl.replace(/^https?:\/\//, "").replace(/\/$/, ""), W / 2, 1735);

    storyDataUrl = canvas.toDataURL("image/png");
    document.getElementById("storyPreviewImg").src = storyDataUrl;
    canvas.toBlob(blob => { storyBlob = blob; }, "image/png");
  }

  /* --------------------------------------------------------------------------
     KNOWLEDGE LIBRARY
     -------------------------------------------------------------------------- */
  function renderLibrary() {
    const chipsWrap = document.getElementById("libChips");
    const chipDefs = [
      { id: "all", label: `All (${knowledgeLib.length})` },
      { id: "saved", label: `★ Saved (${state.bookmarkedIds.length})` },
      ...Object.entries(CATEGORIES).map(([k, v]) => ({ id: k, label: `${v.icon} ${v.label}` })),
    ];
    chipsWrap.innerHTML = chipDefs
      .map(c => `<button class="filter-chip ${libFilter === c.id ? "active" : ""}" data-filter="${c.id}">${c.label}</button>`)
      .join("");

    chipsWrap.querySelectorAll(".filter-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        libFilter = btn.dataset.filter;
        renderLibrary();
      });
    });

    const query = (document.getElementById("libSearch").value || "").trim().toLowerCase();
    const filtered = knowledgeLib.filter(item => {
      if (libFilter === "saved" && !state.bookmarkedIds.includes(item.id)) return false;
      if (libFilter !== "all" && libFilter !== "saved" && item.category !== libFilter) return false;
      if (!query) return true;
      return `${item.title} ${item.badge} ${item.explanation} ${item.action}`.toLowerCase().includes(query);
    });

    const list = document.getElementById("libList");
    if (!filtered.length) {
      list.innerHTML = `<div class="empty-state">${libFilter === "saved" ? "No saved tips yet! Tap ☆ Save during a quiz to build your personal cheat sheet." : "No tips match your search."}</div>`;
      return;
    }

    list.innerHTML = filtered.map(item => {
      const cat = CATEGORIES[item.category] || { label: "Fitness", icon: "⚡" };
      const saved = state.bookmarkedIds.includes(item.id);
      return `
        <article class="lib-item">
          <div class="lib-item-top">
            <span class="cat-badge">${cat.icon} ${cat.label} • ${item.type}</span>
            <button class="icon-btn" style="width:32px;height:32px;font-size:14px;${saved ? "color:var(--accent);" : ""}" data-lib-bm="${item.id}" aria-label="Bookmark tip">${saved ? "★" : "☆"}</button>
          </div>
          <div class="lib-item-title">${escapeHtml(item.title)}</div>
          <div class="lib-item-badge">${escapeHtml(item.badge)} · ${escapeHtml(item.stat)}</div>
          <p class="lib-item-body">${formatInline(item.explanation)}</p>
          <div class="lib-item-action"><strong>Do this:</strong> ${escapeHtml(item.action)}</div>
        </article>
      `;
    }).join("");

    list.querySelectorAll("[data-lib-bm]").forEach(btn => {
      btn.addEventListener("click", () => {
        toggleBookmark(btn.dataset.libBm);
        renderLibrary();
      });
    });
  }

  /* --------------------------------------------------------------------------
     BRAND CUSTOMIZER MODAL
     -------------------------------------------------------------------------- */
  function openBrandModal() {
    document.getElementById("cfgBrandName").value = config.brandName;
    document.getElementById("cfgTrainerName").value = config.trainerName;
    document.getElementById("cfgIgHandle").value = config.igHandle;
    document.getElementById("cfgWebsiteUrl").value = config.websiteUrl;
    document.getElementById("cfgCtaLabel").value = config.ctaLabel;

    let selectedAccent = config.accentColor;
    const sw = document.getElementById("swatchRow");
    const renderSw = () => {
      sw.innerHTML = ACCENT_SWATCHES.map(hex =>
        `<button class="swatch ${hex.toLowerCase() === selectedAccent.toLowerCase() ? "active" : ""}" style="background:${hex};" data-hex="${hex}" aria-label="Pick ${hex}"></button>`
      ).join("");
      sw.querySelectorAll(".swatch").forEach(b => {
        b.addEventListener("click", () => {
          selectedAccent = b.dataset.hex;
          renderSw();
        });
      });
    };
    renderSw();

    document.getElementById("saveBrandBtn").onclick = () => {
      const next = {
        ...config,
        brandName: document.getElementById("cfgBrandName").value.trim() || PT_DEFAULT_CONFIG.brandName,
        trainerName: document.getElementById("cfgTrainerName").value.trim() || PT_DEFAULT_CONFIG.trainerName,
        igHandle: document.getElementById("cfgIgHandle").value.trim() || PT_DEFAULT_CONFIG.igHandle,
        websiteUrl: document.getElementById("cfgWebsiteUrl").value.trim() || PT_DEFAULT_CONFIG.websiteUrl,
        ctaUrl: document.getElementById("cfgWebsiteUrl").value.trim() || PT_DEFAULT_CONFIG.ctaUrl,
        ctaLabel: document.getElementById("cfgCtaLabel").value.trim() || PT_DEFAULT_CONFIG.ctaLabel,
        accentColor: selectedAccent,
      };
      config = next;
      localStorage.setItem(BRAND_KEY, JSON.stringify(next));
      applyBranding();
      refreshHome();
      document.getElementById("brandModal").classList.remove("open");
      showToast("Brand preview updated ✨");
    };

    document.getElementById("copyConfigBtn").onclick = () => {
      const snippet = `const PT_DEFAULT_CONFIG = ${JSON.stringify({
        brandName: document.getElementById("cfgBrandName").value.trim() || config.brandName,
        trainerName: document.getElementById("cfgTrainerName").value.trim() || config.trainerName,
        igHandle: document.getElementById("cfgIgHandle").value.trim() || config.igHandle,
        websiteUrl: document.getElementById("cfgWebsiteUrl").value.trim() || config.websiteUrl,
        ctaLabel: document.getElementById("cfgCtaLabel").value.trim() || config.ctaLabel,
        ctaUrl: document.getElementById("cfgWebsiteUrl").value.trim() || config.websiteUrl,
        accentColor: selectedAccent,
        tagline: config.tagline,
        showBrandEditor: false,
        questionsPerRound: 10,
        secondsPerQuestion: 20,
      }, null, 2)};`;
      copyText(snippet, "Copied config! Paste into data.js");
    };

    document.getElementById("brandModal").classList.add("open");
  }

  /* --------------------------------------------------------------------------
     EVENT WIRING
     -------------------------------------------------------------------------- */
  function wireEvents() {
    document.getElementById("homeLogoBtn").addEventListener("click", () => {
      stopTimer();
      refreshHome();
      showView("viewHome");
    });

    document.getElementById("startDailyBtn").addEventListener("click", () => startGame("daily"));
    document.querySelectorAll(".mode-card").forEach(btn => {
      btn.addEventListener("click", () => startGame(btn.dataset.mode));
    });

    document.getElementById("quitGameBtn").addEventListener("click", () => {
      stopTimer();
      refreshHome();
      showView("viewHome");
    });

    document.getElementById("nextQuestionBtn").addEventListener("click", nextQuestion);

    document.getElementById("playAgainBtn").addEventListener("click", () => {
      startGame(lastRound ? lastRound.mode : "daily");
    });

    document.getElementById("resultsHomeBtn").addEventListener("click", () => {
      refreshHome();
      showView("viewHome");
    });

    const openLib = () => {
      stopTimer();
      renderLibrary();
      showView("viewLibrary");
    };
    document.getElementById("openLibraryBtn").addEventListener("click", openLib);
    document.getElementById("homeLibraryBtn").addEventListener("click", openLib);
    document.getElementById("closeLibraryBtn").addEventListener("click", () => {
      refreshHome();
      showView("viewHome");
    });
    document.getElementById("libSearch").addEventListener("input", renderLibrary);

    document.getElementById("muteToggleBtn").addEventListener("click", () => {
      state.muted = !state.muted;
      saveState();
      applyBranding();
      showToast(state.muted ? "Sound muted" : "Sound on 🔊");
    });

    document.getElementById("openBrandBtn").addEventListener("click", openBrandModal);
    document.getElementById("closeBrandModalBtn").addEventListener("click", () => {
      document.getElementById("brandModal").classList.remove("open");
    });

    document.getElementById("openStoryCardBtn").addEventListener("click", () => {
      renderStoryCard();
      document.getElementById("storyModal").classList.add("open");
    });
    document.getElementById("closeStoryModalBtn").addEventListener("click", () => {
      document.getElementById("storyModal").classList.remove("open");
    });

    document.getElementById("downloadStoryBtn").addEventListener("click", () => {
      if (!storyDataUrl) return;
      const a = document.createElement("a");
      a.href = storyDataUrl;
      a.download = `fit-iq-score-${lastRound ? lastRound.score : "card"}.png`;
      a.click();
      showToast("Saved 9:16 IG Story card!");
    });

    document.getElementById("nativeShareStoryBtn").addEventListener("click", async () => {
      if (storyBlob && navigator.canShare) {
        const file = new File([storyBlob], "fit-iq-score.png", { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: config.brandName,
              text: buildShareText(),
            });
            return;
          } catch (err) { if (err && err.name === "AbortError") return; }
        }
      }
      // Fallback: download PNG
      if (storyDataUrl) {
        const a = document.createElement("a");
        a.href = storyDataUrl;
        a.download = `fit-iq-score-${lastRound ? lastRound.score : "card"}.png`;
        a.click();
        showToast("Image saved! Upload it to your IG Story.");
      }
    });

    document.getElementById("copyShareTextBtn").addEventListener("click", () => {
      copyText(buildShareText(), "Score grid copied! Paste in comments or DMs");
    });

    document.getElementById("copyChallengeLinkBtn").addEventListener("click", () => {
      copyText(buildChallengeUrl(), "Challenge link copied! Send it to a friend");
    });

    // Close modals when tapping backdrop
    document.querySelectorAll(".modal-backdrop").forEach(bd => {
      bd.addEventListener("click", e => {
        if (e.target === bd) bd.classList.remove("open");
      });
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", e => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (!document.getElementById("viewGame").classList.contains("active") || !session) return;

      if (session.answered) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          nextQuestion();
        }
        return;
      }

      const item = session.deck[session.index];
      if (item.type === "myths") {
        if (e.key === "ArrowLeft" || e.key === "1") handleAnswer(false);
        else if (e.key === "ArrowRight" || e.key === "2") handleAnswer(true);
      } else if (item.type === "macros") {
        if (e.key === "ArrowLeft" || e.key === "1") handleAnswer(0);
        else if (e.key === "ArrowRight" || e.key === "2") handleAnswer(1);
      } else if (item.type === "science") {
        if (["1", "2", "3", "4"].includes(e.key)) handleAnswer(Number(e.key) - 1);
      }
    });
  }

  /* --------------------------------------------------------------------------
     BOOT
     -------------------------------------------------------------------------- */
  applyBranding();
  refreshHome();
  wireEvents();
})();
