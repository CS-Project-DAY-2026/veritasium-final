/**
 * veritasium-3d-world.js
 * ---------------------------------------------------------------------------
 * Veritasium // Aether City spatial investigation world.
 *
 * The authored 2D dossiers are the source of truth. Every case becomes a
 * walkable investigation wing with five real rooms:
 *
 *   INTAKE        - the actual newsroom exhibits, as physical artifacts
 *   FORENSIC LAB  - the actual laboratory findings on scanner pods
 *   WITNESS ROOM  - the actual witness dossiers and statements
 *   AI CENTRE     - the actual AI claims, confidence and audit caveats
 *   VERDICT       - the actual case conclusion and findings
 *
 * Evidence can be inspected on a holographic reader inside the world. No
 * generic HTML popups are used for evidence. The HUD only carries navigation,
 * the exhibit ledger and control prompts.
 */
(function () {
  "use strict";

  if (typeof THREE === "undefined") {
    console.error("[Veritasium3D] three.js is required.");
    return;
  }

  // -----------------------------------------------------------------------
  // CONFIGURATION
  // -----------------------------------------------------------------------
  const EYE = 1.68;
  const WALK_SPEED = 4.5;
  const SPRINT_SPEED = 7.4;
  const TURN_SPEED = 2.2;
  const MOUSE_SENS = 0.0022;
  const INTERACT_DIST = 7.2;
  const PLAYER_RADIUS = 0.42;
  const SAVE_KEY = "veritasium-3d-progress-v1";

  const CASE_META = {
    case001: {
      code: "CASE 001",
      title: "The Vanished Announcement",
      district: "Central Civic Plaza",
      sector: "Civic Feed Spire",
      color: "#38bdf8",
      hex: 0x38bdf8
    },
    case002: {
      code: "CASE 002",
      title: "The Synthetic Witness",
      district: "Harbor Media District",
      sector: "Media & Witness Audit",
      color: "#34d399",
      hex: 0x34d399
    },
    case003: {
      code: "CASE 003",
      title: "The Altered Record",
      district: "Aether Spire Sector",
      sector: "Public Notices & Archives",
      color: "#a78bfa",
      hex: 0xa78bfa
    }
  };

  const STAGES = [
    { key: "newsroom", label: "INTAKE" },
    { key: "lab", label: "FORENSIC LAB" },
    { key: "witness", label: "WITNESS ROOM" },
    { key: "ai", label: "AI CENTRE" },
    { key: "verdict", label: "VERDICT" }
  ];

  // -----------------------------------------------------------------------
  // STATE
  // -----------------------------------------------------------------------
  let scene = null;
  let camera = null;
  let renderer = null;
  let raycaster = null;
  let callbacks = {};

  let currentMode = "none";
  let activeCaseId = "case001";
  let catalogs = {};
  let currentCatalog = null;

  let hubRoom = null;
  const caseRooms = { case001: {}, case002: {}, case003: {} };
  let activeRoom = null;
  let hitMeshes = [];
  let promptAction = null;

  const collected = {
    case001: new Set(),
    case002: new Set(),
    case003: new Set()
  };
  const intakeSearchStarted = new Set();
  const intakeSearchHints = [
    "Check the West editor workstation at the back of the newsroom, near its monitor stand.",
    "Search the East editor workstation opposite the first desk, close to the mug.",
    "Look over the West desk closer to the room entrance; a record is tucked beside the paper stack.",
    "Inspect the top shelf of the filing cabinet along the East wall.",
    "Check the East editor workstation beside the central bullpen."
  ];

  const player = {
    pos: new THREE.Vector3(0, EYE, 18),
    yaw: 0,
    pitch: 0,
    bob: 0
  };

  const keys = {
    forward: false,
    back: false,
    turnLeft: false,
    turnRight: false,
    sprint: false
  };

  let pointerLocked = false;
  let controlsPaused = false;
  let lastPointer = { x: 0, y: 0 };
  let lastTime = 0;
  let focusTimer = 0;

  let hud = null;
  const hudRefs = {};
  let toastTimer = null;

  let reader = null;
  let readerCanvas = null;
  let readerCtx = null;
  let readerTexture = null;
  let readerOpen = false;
  let readerPanel = null;
  let readerScan = null;
  let readerScale = 1;
  let pauseMenu = null;
  let paused = false;
  let mouseSensitivity = MOUSE_SENS;
  try {
    mouseSensitivity = Number(localStorage.getItem("veritasium-camera-sensitivity") || MOUSE_SENS);
  } catch (_) {}

  const animated = [];
  const hubKiosks = [];

  // -----------------------------------------------------------------------
  // SMALL UTILITIES
  // -----------------------------------------------------------------------
  function normKey(raw) {
    const digits = String(raw == null ? "" : raw).replace(/\D/g, "");
    if (digits.endsWith("3")) return "case003";
    if (digits.endsWith("2")) return "case002";
    return "case001";
  }

  function metaFor(key) {
    return CASE_META[key] || CASE_META.case001;
  }

  function catalogFor(key) {
    return catalogs[key] || null;
  }

  function accentCss() {
    const cat = catalogFor(activeCaseId);
    return (cat && cat.theme) || metaFor(activeCaseId).color;
  }

  function accentHex() {
    const cat = catalogFor(activeCaseId);
    return (cat && cat.themeHex) || metaFor(activeCaseId).hex;
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function readWorldProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function saveWorldProgress() {
    try {
      const evidence = {};
      Object.keys(collected).forEach((key) => {
        evidence[key] = Array.from(collected[key]);
      });
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        activeCaseId,
        mode: currentMode,
        evidence,
        position: { x: player.pos.x, z: player.pos.z, yaw: player.yaw },
        savedAt: new Date().toISOString()
      }));
    } catch (_) {}
  }

  function canvasOf(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function makeTexture(w, h, draw, repeatX, repeatY) {
    const canvas = canvasOf(w, h);
    const ctx = canvas.getContext("2d");
    draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    return tex;
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  /**
   * Draws wrapped text and returns the next baseline y.
   * maxLines = 0 means unlimited.
   */
  function drawParagraph(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = String(text == null ? "" : text).split(/\s+/).filter(Boolean);
    let line = "";
    let lines = 0;
    for (let i = 0; i < words.length; i += 1) {
      const test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        if (maxLines && lines >= maxLines - 1) {
          let cut = line;
          while (ctx.measureText(cut + " ...").width > maxWidth && cut.length > 4) {
            cut = cut.slice(0, -1);
          }
          ctx.fillText(cut + " ...", x, y);
          return y + lineHeight;
        }
        ctx.fillText(line, x, y);
        line = words[i];
        y += lineHeight;
        lines += 1;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, y);
      y += lineHeight;
    }
    return y;
  }

  function screenTexture(spec) {
    const w = spec.width || 1024;
    const h = spec.height || 640;
    const accent = spec.accent || "#38bdf8";
    const paper = !!spec.paper;
    const bg = spec.bg || (paper ? "#e9e3d5" : "#050f1c");
    const ink = paper ? "#16202c" : "#eef9ff";
    const soft = paper ? "#4a5768" : "#9cc3da";
    return makeTexture(w, h, (ctx) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      if (!paper) {
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, "rgba(56,189,248,0.08)");
        grad.addColorStop(0.55, "rgba(0,0,0,0)");
        grad.addColorStop(1, "rgba(56,189,248,0.05)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "rgba(105,200,232,0.12)";
        ctx.lineWidth = 1;
        for (let x = 0; x < w; x += 44) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = 0; y < h; y += 44) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = "rgba(0,0,0,0.05)";
        for (let i = 0; i < 160; i += 1) {
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
      }

      ctx.strokeStyle = accent;
      ctx.globalAlpha = paper ? 0.7 : 0.85;
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.globalAlpha = 1;

      ctx.fillStyle = accent;
      ctx.fillRect(8, 8, w - 16, 10);
      ctx.fillRect(8, 8, 10, 96);

      ctx.font = "600 22px Consolas, monospace";
      ctx.fillStyle = accent;
      ctx.fillText(String(spec.tag || "EXHIBIT").toUpperCase(), 56, 66);

      let y = 132;
      const titleSize = spec.titleSize || 42;
      ctx.font = "700 " + titleSize + "px Archivo, Arial, sans-serif";
      ctx.fillStyle = ink;
      y = drawParagraph(ctx, spec.title || "", 50, y, w - 100, titleSize + 12, spec.paper ? 3 : 2);

      y += 8;
      ctx.strokeStyle = paper ? "rgba(22,32,44,0.3)" : "rgba(105,200,232,0.36)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(50, y);
      ctx.lineTo(w - 50, y);
      ctx.stroke();
      y += 42;

      ctx.font = (paper ? "400 25px Georgia, serif" : "400 25px Georgia, serif");
      ctx.fillStyle = paper ? "#233042" : "#cfe6f5";
      const lines = spec.lines || [];
      for (let i = 0; i < lines.length; i += 1) {
        if (spec.bullet) {
          ctx.fillStyle = accent;
          ctx.fillRect(52, y - 18, 10, 10);
          ctx.fillStyle = paper ? "#233042" : "#cfe6f5";
        }
        y = drawParagraph(ctx, lines[i], 76, y, w - 132, 34, 3);
        y += 10;
      }

      if (spec.footer) {
        const boxTop = h - 130;
        ctx.fillStyle = paper ? "rgba(22,32,44,0.08)" : "rgba(56,189,248,0.09)";
        ctx.fillRect(40, boxTop, w - 80, 74);
        ctx.fillStyle = accent;
        ctx.fillRect(40, boxTop, 6, 74);
        ctx.font = "600 21px Consolas, monospace";
        ctx.fillStyle = paper ? "#33465c" : "#a9e8ff";
        drawParagraph(ctx, spec.footer, 62, boxTop + 30, w - 130, 26, 2);
      }

      ctx.font = "600 18px Consolas, monospace";
      ctx.fillStyle = paper ? "rgba(22,32,44,0.45)" : "rgba(169,232,255,0.5)";
      ctx.fillText("[ E ]  INSPECT", 50, h - 28);
      ctx.textAlign = "right";
      ctx.fillText(spec.corner || "VERITASIUM BUREAU", w - 50, h - 28);
      ctx.textAlign = "left";

      if (!paper) {
        ctx.strokeStyle = "rgba(56,189,248,0.55)";
        ctx.lineWidth = 2;
        const c = 34;
        const m = 24;
        [
          [m, m, 1, 1],
          [w - m, m, -1, 1],
          [m, h - m, 1, -1],
          [w - m, h - m, -1, -1]
        ].forEach((p) => {
          ctx.beginPath();
          ctx.moveTo(p[0], p[1] + p[3] * c);
          ctx.lineTo(p[0], p[1]);
          ctx.lineTo(p[0] + p[2] * c, p[1]);
          ctx.stroke();
        });
      }
    });
  }

  function signTexture(title, subtitle, accent, background) {
    return makeTexture(1024, 256, (ctx, w, h) => {
      ctx.fillStyle = background || "#050d18";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = accent;
      ctx.fillRect(0, h - 10, w, 10);
      ctx.fillRect(0, 0, 14, h);
      ctx.font = "600 22px Consolas, monospace";
      ctx.fillStyle = accent;
      ctx.fillText(String(subtitle || "").toUpperCase(), 48, 74);
      ctx.font = "700 54px Archivo, Arial, sans-serif";
      ctx.fillStyle = "#eef9ff";
      drawParagraph(ctx, String(title || "").toUpperCase(), 44, 148, w - 100, 58, 2);
    });
  }

  function floorTexture(base, accent, grid) {
    return makeTexture(
      512,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 2200; i += 1) {
          ctx.fillStyle = "rgba(255,255,255," + (Math.random() * 0.035).toFixed(3) + ")";
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, w, h);
        if (grid) {
          ctx.globalAlpha = 0.13;
          ctx.strokeStyle = accent;
          for (let i = 0; i <= w; i += 64) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, h);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(w, i);
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
      },
      grid ? 6 : 4,
      grid ? 6 : 4
    );
  }

  function wallTexture(base, accent, style) {
    const baseCss = "#" + new THREE.Color(base).getHexString();
    const accentCss = "#" + new THREE.Color(accent).getHexString();
    return makeTexture(1024, 512, (ctx, w, h) => {
      ctx.fillStyle = baseCss;
      ctx.fillRect(0, 0, w, h);

      const shade = ctx.createLinearGradient(0, 0, 0, h);
      shade.addColorStop(0, "rgba(255,255,255,0.055)");
      shade.addColorStop(0.52, "rgba(255,255,255,0.012)");
      shade.addColorStop(1, "rgba(0,0,0,0.22)");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 900; i += 1) {
        const alpha = (Math.random() * 0.045).toFixed(3);
        ctx.fillStyle = "rgba(220,238,248," + alpha + ")";
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }

      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(2,8,14,0.32)";
      if (style === "acoustic") {
        for (let x = 0; x <= w; x += 128) {
          ctx.fillStyle = "rgba(255,255,255,0.025)";
          ctx.fillRect(x + 5, 24, 116, h - 48);
          ctx.strokeRect(x + 5, 24, 116, h - 48);
          ctx.strokeStyle = "rgba(255,255,255,0.035)";
          for (let rib = x + 16; rib < x + 116; rib += 12) {
            ctx.beginPath();
            ctx.moveTo(rib, 30);
            ctx.lineTo(rib, h - 30);
            ctx.stroke();
          }
          ctx.strokeStyle = "rgba(2,8,14,0.32)";
        }
      } else if (style === "civic") {
        for (let row = 0; row < 5; row += 1) {
          const y = row * 104 + 8;
          const offset = row % 2 ? 128 : 0;
          for (let x = -128 + offset; x < w; x += 256) {
            ctx.strokeRect(x + 5, y, 246, 94);
            ctx.fillStyle = "rgba(255,255,255,0.018)";
            ctx.fillRect(x + 8, y + 3, 240, 2);
          }
        }
      } else {
        const stepX = style === "laboratory" ? 128 : 256;
        const stepY = style === "laboratory" ? 128 : 170;
        for (let x = 0; x <= w; x += stepX) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = 0; y <= h; y += stepY) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      }

      ctx.fillStyle = accentCss;
      ctx.globalAlpha = 0.14;
      ctx.fillRect(0, h - 5, w, 5);
      ctx.globalAlpha = 1;
    });
  }

  function addBox(parent, w, h, d, x, y, z, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function std(color, options) {
    return new THREE.MeshStandardMaterial(
      Object.assign({ color: color, roughness: 0.72, metalness: 0.12 }, options || {})
    );
  }

  function emissive(color, intensity) {
    return new THREE.MeshStandardMaterial({
      color: color,
      emissive: color,
      emissiveIntensity: intensity == null ? 1.1 : intensity,
      roughness: 0.4,
      metalness: 0.1
    });
  }


  // -----------------------------------------------------------------------
  // HUD
  // -----------------------------------------------------------------------
  function createHUD() {
    const container = renderer.domElement.parentElement || document.body;
    hud = document.createElement("div");
    hud.id = "v3dHud";
    hud.innerHTML =
      '<div class="v3d-fade"></div>' +
      '<div class="v3d-topbar">' +
      '  <div class="v3d-brand">VERITASIUM<span>AETHER CITY // FIELD BUREAU</span></div>' +
      '  <div class="v3d-caseinfo">' +
      '    <span class="v3d-code" data-hud="code">CASE 001</span>' +
      '    <strong data-hud="title">The Vanished Announcement</strong>' +
      "  </div>" +
      '  <div class="v3d-actions">' +
      '    <button type="button" class="v3d-btn" data-v3d="dossier">CASE FILE</button>' +
      '    <button type="button" class="v3d-btn" data-v3d="hub">CITY HUB</button>' +
      '    <button type="button" class="v3d-btn primary" data-v3d="exit">EXIT</button>' +
      "  </div>" +
      "</div>" +
      '<div class="v3d-stagebar" data-hud="stagebar"></div>' +
      '<div class="v3d-log">' +
      '  <div class="v3d-log-head"><strong data-hud="loghead">EXHIBIT LEDGER</strong><span data-hud="count">0/0</span></div>' +
      '  <ul class="v3d-log-list" data-hud="list"></ul>' +
      '  <div class="v3d-log-note" data-hud="note"></div>' +
      "</div>" +
      '<div class="v3d-crosshair" data-hud="crosshair"></div>' +
      '<div class="v3d-toast" data-hud="toast"></div>' +
      '<div class="v3d-prompt" data-hud="prompt">Click the view to engage field controls.</div>' +
      '<div class="v3d-help"><b>W/S</b> walk &nbsp; <b>A/D</b> turn &nbsp; <b>Mouse</b> look (swipe down to look up) &nbsp; <b>Shift</b> sprint &nbsp; <b>E</b> review / inspect &nbsp; <b>Esc</b> release cursor<br>Find and review every intake exhibit to unlock the Forensic Lab.</div>';

    container.appendChild(hud);

    pauseMenu = document.createElement("section");
    pauseMenu.id = "v3dPauseMenu";
    pauseMenu.className = "v3d-pause-menu";
    pauseMenu.hidden = true;
    pauseMenu.innerHTML =
      '<div class="v3d-pause-card">' +
      "  <span class=\"v3d-pause-tag\">VERITASIUM // FIELD SYSTEM</span>" +
      "  <h2>Investigation Paused</h2>" +
      '  <label>Camera sensitivity <input id="v3dSensitivity" type="range" min="0.0008" max="0.0045" step="0.0001"></label>' +
      '  <label>Interface volume <input id="v3dVolume" type="range" min="0" max="1" step="0.05" value="0.35"></label>' +
      '  <div class="v3d-pause-actions">' +
      '    <button type="button" class="v3d-btn primary" data-v3d-pause="resume">Resume</button>' +
      '    <button type="button" class="v3d-btn" data-v3d-pause="save">Save Progress</button>' +
      '    <button type="button" class="v3d-btn" data-v3d-pause="exit">Exit to Dossiers</button>' +
      "  </div>" +
      "</div>";
    container.appendChild(pauseMenu);
    const sensitivity = pauseMenu.querySelector("#v3dSensitivity");
    sensitivity.value = String(mouseSensitivity);
    sensitivity.addEventListener("input", () => {
      mouseSensitivity = Number(sensitivity.value);
      try { localStorage.setItem("veritasium-camera-sensitivity", String(mouseSensitivity)); } catch (_) {}
    });
    pauseMenu.querySelector('[data-v3d-pause="resume"]').addEventListener("click", togglePause);
    pauseMenu.querySelector('[data-v3d-pause="save"]').addEventListener("click", () => {
      saveWorldProgress();
      toast("PROGRESS SAVED // evidence and position recorded", false);
    });
    pauseMenu.querySelector('[data-v3d-pause="exit"]').addEventListener("click", () => {
      togglePause();
      if (callbacks.onExit) callbacks.onExit();
      else if (typeof window.closeAetherCityHub === "function") window.closeAetherCityHub();
    });

    const stagebar = hud.querySelector('[data-hud="stagebar"]');
    const hubBtn = document.createElement("button");
    hubBtn.type = "button";
    hubBtn.className = "v3d-stage";
    hubBtn.dataset.stage = "hub";
    hubBtn.textContent = "CITY HUB";
    hubBtn.addEventListener("click", () => setRoom("hub", null, activeCaseId));
    stagebar.appendChild(hubBtn);

    STAGES.forEach((stage) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "v3d-stage";
      btn.dataset.stage = stage.key;
      btn.textContent = stage.label;
      btn.addEventListener("click", () => setRoom(stage.key, null, activeCaseId));
      stagebar.appendChild(btn);
    });

    hudRefs.code = hud.querySelector('[data-hud="code"]');
    hudRefs.title = hud.querySelector('[data-hud="title"]');
    hudRefs.count = hud.querySelector('[data-hud="count"]');
    hudRefs.loghead = hud.querySelector('[data-hud="loghead"]');
    hudRefs.list = hud.querySelector('[data-hud="list"]');
    hudRefs.note = hud.querySelector('[data-hud="note"]');
    hudRefs.prompt = hud.querySelector('[data-hud="prompt"]');
    hudRefs.crosshair = hud.querySelector('[data-hud="crosshair"]');
    hudRefs.toast = hud.querySelector('[data-hud="toast"]');
    hudRefs.stageButtons = stagebar.querySelectorAll(".v3d-stage");

    hud.querySelector('[data-v3d="dossier"]').addEventListener("click", () => {
      if (callbacks.onOpenStage) {
        callbacks.onOpenStage(activeCaseId, currentMode === "hub" ? "newsroom" : currentMode);
      }
    });

    hud.querySelector('[data-v3d="hub"]').addEventListener("click", () => {
      setRoom("hub", null, activeCaseId);
    });

    hud.querySelector('[data-v3d="exit"]').addEventListener("click", () => {
      if (callbacks.onExit) callbacks.onExit();
      else if (typeof window.closeAetherCityHub === "function") window.closeAetherCityHub();
    });

    setHudAccent(accentCss());
  }

  function setHudAccent(color) {
    if (!hud) return;
    hud.style.setProperty("--v3d-accent", color);
    hud.style.setProperty("--v3d-accent-soft", color + "2e");
  }

  function toast(message, warn) {
    if (!hudRefs.toast) return;
    hudRefs.toast.textContent = message;
    hudRefs.toast.classList.toggle("is-warn", !!warn);
    hudRefs.toast.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      hudRefs.toast.classList.remove("is-visible");
    }, 3200);
  }

  function togglePause(forceState) {
    if (!pauseMenu) return;
    paused = typeof forceState === "boolean" ? forceState : !paused;
    pauseMenu.hidden = !paused;
    if (hud) hud.classList.toggle("is-paused", paused);
    Object.keys(keys).forEach((key) => { keys[key] = false; });
    if (paused) {
      setPrompt(null);
      try { document.exitPointerLock(); } catch (_) {}
    }
  }

  function refreshStageButtons() {
    if (!hudRefs.stageButtons) return;
    hudRefs.stageButtons.forEach((btn) => {
      const stage = btn.dataset.stage;
      btn.classList.toggle("is-active", stage === currentMode);
      const locked =
        (currentMode === "hub" && stage !== "hub") ||
        (stage !== "hub" && callbacks.canEnterStage && !callbacks.canEnterStage(activeCaseId, stage)) ||
        (stage === "lab" && !intakeComplete(activeCaseId));
      btn.disabled = locked;
      btn.classList.toggle("is-locked", locked);
    });
  }

  function intakeComplete(key) {
    const cat = catalogFor(key);
    const total = cat && cat.evidences ? cat.evidences.length : 0;
    return total > 0 && collected[key].size >= total;
  }

  function updateHud() {
    if (!hud) return;
    const cat = catalogFor(activeCaseId);
    const meta = metaFor(activeCaseId);
    const vibrant = (cat && cat.theme) || meta.color;
    setHudAccent(vibrant);

    hudRefs.code.textContent = (cat && cat.code) || meta.code;
    hudRefs.title.textContent = (cat && cat.title) || meta.title;
    refreshStageButtons();

    const evidence = (cat && cat.evidences) || [];
    const witnesses = (cat && cat.witnesses) || [];
    const claims = (cat && cat.aiClaims) || [];
    const verdict = (cat && cat.verdict) || null;

    let items = [];
    let head = "EXHIBIT LEDGER";
    let count = "";
    let note = "";

    if (currentMode === "hub") {
      head = "CASE DIRECTORY";
      count = "03";
      items = Object.keys(CASE_META).map((key) => {
        const m = CASE_META[key];
        return { title: m.code + " // " + m.title, done: key === activeCaseId, tag: m.district };
      });
      note = "Walk up to a case beacon and press E to enter that investigation wing.";
    } else if (currentMode === "newsroom" || currentMode === "lab") {
      head = currentMode === "newsroom" ? "INTAKE EXHIBITS" : "LAB SCAN QUEUE";
      count = collected[activeCaseId].size + "/" + evidence.length;
      items = evidence.map((ev) => ({
        title: ev.name,
        done: collected[activeCaseId].has(ev.id),
        tag: ev.zone || ""
      }));
      note =
        currentMode === "newsroom"
          ? "Open the intake desk search system for one lead at a time, then move around and inspect each hidden record. Logging all exhibits unlocks the Forensic Lab."
          : "Scan pods display the laboratory finding tied to each intake exhibit. Re-read them before moving to witnesses.";
    } else if (currentMode === "witness") {
      head = "WITNESS DOSSIERS";
      count = String(witnesses.length).padStart(2, "0");
      items = witnesses.map((w) => ({
        title: w.name + " // " + (w.tag || ""),
        done: false,
        tag: w.role || ""
      }));
      note = "Read each statement and its evidentiary boundary. Testimony corroborates or limits claims; it never proves intent on its own.";
    } else if (currentMode === "ai") {
      head = "AI CLAIM AUDIT";
      count = String(claims.length).padStart(2, "0");
      items = claims.map((c) => ({
        title: c.code || c.id,
        done: false,
        tag: c.ruling || ""
      }));
      note = "AI confidence is not evidence. Compare every statement against the intake exhibits and municipal records.";
    } else if (currentMode === "verdict") {
      head = "CASE CONCLUSIONS";
      count = verdict && verdict.findings ? String(verdict.findings.length) : "0";
      items = (verdict && verdict.findings ? verdict.findings : []).map((f) => ({
        title: f,
        done: true,
        tag: ""
      }));
      note = verdict
        ? "The chamber displays the evidence-bound conclusion. Open the full case file for the scored 2D verdict."
        : "No verdict synced yet.";
    }

    hudRefs.loghead.textContent = head;
    hudRefs.count.textContent = count;
    hudRefs.note.textContent = note;

    if (hudRefs.list) {
      hudRefs.list.innerHTML = "";
      items.slice(0, 12).forEach((item) => {
        const li = document.createElement("li");
        li.className = "v3d-log-item" + (item.done ? " is-done" : "");
        const tick = document.createElement("span");
        tick.className = "v3d-tick";
        tick.textContent = item.done ? "OK" : "--";
        const body = document.createElement("span");
        const strong = document.createElement("strong");
        strong.style.display = "block";
        strong.style.fontWeight = "600";
        strong.textContent = item.title;
        body.appendChild(strong);
        if (item.tag) {
          const em = document.createElement("em");
          em.style.display = "block";
          em.style.fontStyle = "normal";
          em.style.opacity = "0.7";
          em.style.fontSize = "0.62rem";
          em.textContent = item.tag;
          body.appendChild(em);
        }
        li.appendChild(tick);
        li.appendChild(body);
        hudRefs.list.appendChild(li);
      });
    }

    hudRefs.crosshair.style.opacity = readerOpen ? "0" : "1";
  }

  function defaultPrompt() {
    if (currentMode === "hub") {
      return "<strong>W/S</strong> walk · <strong>A/D</strong> turn · swipe the mouse down to look up. Approach a case beacon and press <kbd>E</kbd> to enter.";
    }
    return "<strong>W/S</strong> walk · <strong>A/D</strong> turn · swipe the mouse down to look up. Inspect artifacts with <kbd>E</kbd>; side doors lead to the next chamber.";
  }

  function setPrompt(action) {
    promptAction = action;
    if (!hudRefs.prompt) return;
    if (readerOpen) {
      hudRefs.prompt.innerHTML = "<strong>HOLO-READER ACTIVE</strong> &nbsp; <kbd>E</kbd> closes the reader";
      hudRefs.prompt.classList.add("is-hot");
      hudRefs.crosshair.classList.remove("is-hot");
      return;
    }
    if (!action) {
      hudRefs.prompt.innerHTML = defaultPrompt();
      hudRefs.prompt.classList.remove("is-hot");
      hudRefs.crosshair.classList.remove("is-hot");
      return;
    }
    hudRefs.prompt.innerHTML =
      '<kbd>E</kbd> <strong>' + action.label + "</strong>" + (action.hint ? " &nbsp;·&nbsp; " + action.hint : "");
    hudRefs.prompt.classList.add("is-hot");
    hudRefs.crosshair.classList.add("is-hot");
  }

  // -----------------------------------------------------------------------
  // HOLO READER
  // -----------------------------------------------------------------------
  function initReader() {
    readerCanvas = canvasOf(1280, 820);
    readerCtx = readerCanvas.getContext("2d");
    readerTexture = new THREE.CanvasTexture(readerCanvas);
    readerTexture.encoding = THREE.sRGBEncoding;
    readerTexture.anisotropy = 8;

    reader = new THREE.Group();
    reader.position.set(0, 0, -2.18);
    reader.visible = false;
    camera.add(reader);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(3.46, 2.23, 0.09),
      new THREE.MeshStandardMaterial({
        color: 0x081725,
        metalness: 0.7,
        roughness: 0.3,
        emissive: 0x0b2a3d,
        emissiveIntensity: 0.55
      })
    );
    reader.add(frame);

    readerPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(3.28, 2.05),
      new THREE.MeshBasicMaterial({ map: readerTexture })
    );
    readerPanel.position.z = 0.052;
    reader.add(readerPanel);

    const railMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(accentHex()) });
    [-1.66, 1.66].forEach((x) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 2.16, 0.032), railMat);
      rail.position.set(x, 0, 0.06);
      reader.add(rail);
    });
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.03, 0.03), railMat);
    topRail.position.set(0, 1.1, 0.06);
    reader.add(topRail);
    const bottomRail = topRail.clone();
    bottomRail.position.y = -1.1;
    reader.add(bottomRail);

    readerScan = new THREE.Mesh(
      new THREE.PlaneGeometry(3.24, 0.055),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    readerScan.position.set(0, 0.9, 0.075);
    reader.add(readerScan);

    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.9, 2.6),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(accentHex()),
        transparent: true,
        opacity: 0.09,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    glow.position.z = -0.07;
    reader.add(glow);

    animated.push((t) => {
      if (!readerOpen) return;
      readerScan.position.y = Math.sin(t * 1.35) * 0.92;
      readerScan.material.opacity = 0.28 + (Math.sin(t * 2.2) + 1) * 0.13;
      readerScale += (1 - readerScale) * 0.16;
      reader.scale.setScalar(0.9 + readerScale * 0.1);
    });
  }

  function drawReader(spec) {
    const w = readerCanvas.width;
    const h = readerCanvas.height;
    const ctx = readerCtx;
    const accent = spec.accent || accentCss();

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#07192a");
    grad.addColorStop(0.55, "#040e19");
    grad.addColorStop(1, "#02070d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(105,200,232,0.1)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 10, h);
    ctx.fillRect(0, 0, w, 6);

    ctx.font = "600 24px Consolas, monospace";
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.95;
    ctx.fillText(String(spec.tag || "EXHIBIT").toUpperCase(), 58, 62);
    ctx.globalAlpha = 1;

    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(169,232,255,0.55)";
    ctx.fillText("HOLO-READER // V3", w - 58, 62);
    ctx.textAlign = "left";

    ctx.strokeStyle = "rgba(105,200,232,0.3)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(58, 88);
    ctx.lineTo(w - 58, 88);
    ctx.stroke();

    const title = String(spec.title || "");
    const titleSize = title.length > 74 ? 38 : title.length > 52 ? 43 : 50;
    ctx.font = "700 " + titleSize + "px Archivo, Arial, sans-serif";
    ctx.fillStyle = "#f4fdff";
    let y = 144;
    y = drawParagraph(ctx, title, 58, y, w - 116, titleSize + 10, 2);

    if (spec.subtitle) {
      ctx.font = "400 24px Georgia, serif";
      ctx.fillStyle = "rgba(169,232,255,0.78)";
      y = drawParagraph(ctx, spec.subtitle, 58, y + 6, w - 116, 30, 2);
    }

    y = Math.max(y + 20, 296);
    ctx.strokeStyle = "rgba(105,200,232,0.26)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(58, y - 22);
    ctx.lineTo(w - 58, y - 22);
    ctx.stroke();

    const body = spec.body || [];
    for (let i = 0; i < body.length; i += 1) {
      const isQuote = i === 0 && spec.quoteFirst;
      ctx.font = (isQuote ? "italic 400 27px Georgia, serif" : "400 24px Georgia, serif");
      ctx.fillStyle = isQuote ? "#eaf9ff" : "#c6dfef";
      if (spec.bullet) {
        ctx.fillStyle = accent;
        ctx.fillRect(60, y - 16, 9, 9);
        ctx.fillStyle = isQuote ? "#eaf9ff" : "#c6dfef";
      }
      y = drawParagraph(ctx, body[i], spec.bullet ? 84 : 58, y, w - 142, isQuote ? 34 : 30, 3);
      y += isQuote ? 14 : 12;
      if (y > h - 190) break;
    }

    if (spec.footer) {
      const top = h - 156;
      ctx.fillStyle = "rgba(56,189,248,0.1)";
      ctx.fillRect(46, top, w - 92, 88);
      ctx.fillStyle = accent;
      ctx.fillRect(46, top, 7, 88);
      ctx.font = "600 22px Consolas, monospace";
      ctx.fillStyle = "#a9e8ff";
      drawParagraph(ctx, spec.footer, 70, top + 34, w - 140, 27, 2);
    }

    ctx.font = "600 19px Consolas, monospace";
    ctx.fillStyle = "rgba(169,232,255,0.6)";
    ctx.fillText("[ E ]  CLOSE READER", 58, h - 26);
    ctx.textAlign = "right";
    ctx.fillText(spec.corner || "EVIDENCE IS NOT PROOF UNTIL CLASSIFIED", w - 58, h - 26);
    ctx.textAlign = "left";

    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.globalAlpha = 1;

    if (readerTexture) readerTexture.needsUpdate = true;
  }

  function openReader(spec) {
    if (!reader) return;
    drawReader(spec);
    readerOpen = true;
    readerScale = 0;
    reader.visible = true;
    reader.scale.setScalar(0.9);
    if (hud) hud.classList.add("is-reading");
    Object.keys(keys).forEach((k) => {
      keys[k] = false;
    });
    setPrompt(null);
  }

  function closeReader() {
    if (!reader) return;
    readerOpen = false;
    reader.visible = false;
    if (hud) hud.classList.remove("is-reading");
    setPrompt(null);
  }


  // -----------------------------------------------------------------------
  // INPUT / MOVEMENT / FOCUS
  // -----------------------------------------------------------------------
  const CENTER = new THREE.Vector2(0, 0);
  const tempForward = new THREE.Vector3();
  const tempMove = new THREE.Vector3();

  function bindEvents() {
    const canvas = renderer.domElement;

    canvas.addEventListener("click", (e) => {
      if (controlsPaused) return;
      if (readerOpen) {
        closeReader();
        return;
      }
      if (!pointerLocked) {
        if (canvas.requestPointerLock) {
          try {
            const req = canvas.requestPointerLock();
            if (req && req.catch) req.catch(() => {});
          } catch (_) {
            /* ignore */
          }
        }
        return;
      }
      if (promptAction) activate(promptAction);
    });

    canvas.addEventListener("mousedown", (e) => {
      if (!pointerLocked && e.button === 0) {
        lastPointer.x = e.clientX;
        lastPointer.y = e.clientY;
      }
    });

    window.addEventListener("mousemove", (e) => {
      if (currentMode === "none" || controlsPaused) return;
      if (document.pointerLockElement === canvas) {
        player.yaw -= (e.movementX || 0) * mouseSensitivity;
        player.pitch += (e.movementY || 0) * mouseSensitivity;
        player.pitch = clamp(player.pitch, -1.35, 1.35);
      } else if (e.buttons & 1) {
        const dx = e.clientX - lastPointer.x;
        const dy = e.clientY - lastPointer.y;
        player.yaw -= dx * mouseSensitivity;
        player.pitch = clamp(player.pitch + dy * mouseSensitivity, -1.35, 1.35);
        lastPointer.x = e.clientX;
        lastPointer.y = e.clientY;
      }
    });

    document.addEventListener("pointerlockchange", () => {
      pointerLocked = document.pointerLockElement === canvas;
      if (!pointerLocked && !readerOpen) {
        setPrompt(null);
      }
    });

    window.addEventListener("keydown", (e) => {
      if (currentMode === "none") return;
      const tag = (e.target && e.target.tagName ? e.target.tagName : "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      const k = e.key.toLowerCase();
      if (controlsPaused) {
        if (k === "escape" && callbacks.onCloseAssessment) {
          e.preventDefault();
          callbacks.onCloseAssessment();
        }
        return;
      }

      if (k === "w" || k === "arrowup") keys.forward = true;
      if (k === "s" || k === "arrowdown") keys.back = true;
      if (k === "a" || k === "arrowleft") keys.turnLeft = true;
      if (k === "d" || k === "arrowright") keys.turnRight = true;
      if (k === "shift") keys.sprint = true;

      if (k === "e") {
        e.preventDefault();
        if (readerOpen) {
          closeReader();
        } else if (promptAction) {
          activate(promptAction);
        }
        return;
      }

      if (k === "escape") {
        if (readerOpen) {
          closeReader();
        } else if (document.pointerLockElement) {
          document.exitPointerLock();
        } else {
          togglePause();
        }
        return;
      }

      if (k === "c" && callbacks.onOpenStage) {
        e.preventDefault();
        callbacks.onOpenStage(activeCaseId, currentMode === "hub" ? "newsroom" : currentMode);
        return;
      }

      if (["1", "2", "3", "4", "5"].indexOf(k) !== -1 && currentMode !== "hub") {
        const stage = STAGES[parseInt(k, 10) - 1];
        if (stage) {
          e.preventDefault();
          setRoom(stage.key, null, activeCaseId);
        }
      }

      if (k === " " || k.indexOf("arrow") === 0) e.preventDefault();
    });

    window.addEventListener("keyup", (e) => {
      const k = e.key.toLowerCase();
      if (k === "w" || k === "arrowup") keys.forward = false;
      if (k === "s" || k === "arrowdown") keys.back = false;
      if (k === "a" || k === "arrowleft") keys.turnLeft = false;
      if (k === "d" || k === "arrowright") keys.turnRight = false;
      if (k === "shift") keys.sprint = false;
    });

    window.addEventListener("blur", () => {
      Object.keys(keys).forEach((k) => {
        keys[k] = false;
      });
    });

    window.addEventListener("resize", onResize);
  }

  function onResize() {
    if (!renderer || !camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function blocked(x, z) {
    if (!activeRoom) return true;
    const b = activeRoom.bounds;
    if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) return true;
    const list = activeRoom.colliders;
    for (let i = 0; i < list.length; i += 1) {
      const c = list[i];
      if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) return true;
    }
    return false;
  }

  function updatePlayer(dt) {
    if (!camera) return;
    camera.rotation.order = "YXZ";

    if (!readerOpen && !controlsPaused) {
      if (keys.turnLeft) player.yaw += TURN_SPEED * dt;
      if (keys.turnRight) player.yaw -= TURN_SPEED * dt;
      tempForward.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
      tempMove.set(0, 0, 0);
      if (keys.forward) tempMove.add(tempForward);
      if (keys.back) tempMove.sub(tempForward);

      const moving = tempMove.lengthSq() > 0.0001;
      if (moving) {
        tempMove.normalize().multiplyScalar((keys.sprint ? SPRINT_SPEED : WALK_SPEED) * dt);
        const nx = player.pos.x + tempMove.x;
        const nz = player.pos.z + tempMove.z;
        if (!blocked(nx, player.pos.z)) player.pos.x = nx;
        if (!blocked(player.pos.x, nz)) player.pos.z = nz;
        player.bob += dt * (keys.sprint ? 11 : 7.5);
      } else {
        player.bob += dt * 1.4;
      }

      const bob = moving ? Math.sin(player.bob) * 0.03 : Math.sin(player.bob) * 0.006;
      camera.position.set(player.pos.x, EYE + bob, player.pos.z);
    } else {
      camera.position.set(player.pos.x, EYE, player.pos.z);
    }

    camera.rotation.x = player.pitch;
    camera.rotation.y = player.yaw;
    camera.rotation.z = 0;
  }

  function updateFocus(dt) {
    if (!raycaster || !camera) return;
    focusTimer += dt;
    if (focusTimer < 0.09) return;
    focusTimer = 0;

    if (currentMode === "none" || !activeRoom) {
      setPrompt(null);
      return;
    }
    if (readerOpen || controlsPaused) {
      if (promptAction) setPrompt(null);
      return;
    }

    raycaster.setFromCamera(CENTER, camera);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    let found = null;
    for (let i = 0; i < hits.length; i += 1) {
      const action = hits[i].object.userData.v3dAction;
      if (!action) continue;
      if (currentMode === "newsroom" && action.kind === "evidence" && !intakeSearchStarted.has(activeCaseId)) continue;
      if (hits[i].distance <= INTERACT_DIST) {
        found = action;
        break;
      }
    }
    setPrompt(found);
  }

  function activate(action) {
    if (!action) return;
    switch (action.kind) {
      case "evidence":
        if (currentMode === "newsroom" && !intakeSearchStarted.has(activeCaseId)) {
          toast("OPEN THE INTAKE SEARCH SYSTEM AT THE DESK TO GET YOUR FIRST LEAD.", true);
          break;
        }
        openEvidence(action.evidence, false);
        break;
      case "lab":
        openEvidence(action.evidence, true);
        break;
      case "witness":
        openWitness(action.witness);
        break;
      case "ai":
        openAiClaim(action.claim);
        break;
      case "verdict":
        if (callbacks.onOpenStage) callbacks.onOpenStage(activeCaseId, "verdict");
        else openVerdict();
        break;
      case "stage":
        setRoom(action.stage, null, activeCaseId);
        break;
      case "case":
        if (callbacks.onCaseLaunch) callbacks.onCaseLaunch(action.caseId);
        break;
      case "dossier":
        if (callbacks.onOpenStage) callbacks.onOpenStage(activeCaseId, currentMode);
        break;
      case "intakeHint":
        openIntakeHint();
        break;
      default:
        break;
    }
  }

  function openIntakeHint() {
    const cat = catalogFor(activeCaseId);
    const evidence = (cat && cat.evidences) || [];
    const nextIndex = evidence.findIndex((ev) => !collected[activeCaseId].has(ev.id));
    if (nextIndex === -1) {
      toast("ALL INTAKE EXHIBITS ARE LOGGED // THE FORENSIC LAB IS UNLOCKED.", false);
      return;
    }

    intakeSearchStarted.add(activeCaseId);
    const ev = evidence[nextIndex];
    openReader({
      tag: (cat.code || metaFor(activeCaseId).code) + " // INTAKE SEARCH SYSTEM",
      title: "Search Lead " + String(nextIndex + 1).padStart(2, "0") + " // " + ev.name,
      subtitle: "Desk terminal location note",
      body: [
        intakeSearchHints[nextIndex] || "Search the workstations and archive storage around the newsroom.",
        "Approach the item and press E to inspect and log the full evidence record."
      ],
      footer: "The next search lead is ready. Return to the room and investigate.",
      accent: accentCss(),
      corner: "FIELD SEARCH SYSTEM"
    });
    updateHud();
  }

  // -----------------------------------------------------------------------
  // READER CONTENT
  // -----------------------------------------------------------------------
  function openEvidence(ev, fromLab) {
    if (!ev) return;
    const cat = catalogFor(activeCaseId);
    const code = (cat && cat.code) || metaFor(activeCaseId).code;
    const body = [];
    if (fromLab) {
      body.push(ev.labFinding || "No laboratory finding recorded.");
      body.push("EXHIBIT // " + ev.name);
      body.push(ev.summary || "");
    } else {
      body.push(ev.summary || "");
      const details = ev.detailLines || [];
      details.forEach((line) => body.push("• " + line));
    }
    openReader({
      tag: code + " // " + (fromLab ? "FORENSIC LAB" : ev.zone || "EXHIBIT"),
      title: ev.name,
      subtitle: fromLab ? "Scanner result and provenance boundary" : "Intake exhibit",
      body: body,
      footer: fromLab ? "Cross-check this reading against the original intake artifact." : ev.labFinding,
      accent: accentCss(),
      quoteFirst: true,
      corner: fromLab ? "LABORATORY RECORD" : "INTAKE RECORD"
    });
    collectEvidence(ev);
  }

  function openWitness(witness) {
    if (!witness) return;
    const cat = catalogFor(activeCaseId);
    const code = (cat && cat.code) || metaFor(activeCaseId).code;
    openReader({
      tag: code + " // " + (witness.tag || "WITNESS"),
      title: witness.name,
      subtitle: witness.role,
      body: [
        witness.keyStatement || "",
        "CONTEXT // " + (witness.context || ""),
        "EVIDENTIARY BOUNDARY // " + (witness.boundary || "")
      ],
      footer: "TESTIMONY LOGGED // corroboration only; it does not establish intent by itself.",
      accent: accentCss(),
      quoteFirst: true,
      corner: "WITNESS RECORD"
    });
  }

  function openAiClaim(claim) {
    if (!claim) return;
    const cat = catalogFor(activeCaseId);
    const code = (cat && cat.code) || metaFor(activeCaseId).code;
    openReader({
      tag: code + " // " + (claim.code || "AI CLAIM"),
      title: claim.title,
      subtitle: claim.confidence,
      body: ["AUDIT NOTE // " + (claim.caveat || "")],
      footer: "CLASSIFICATION // " + (claim.ruling || "UNVERIFIED"),
      accent: accentCss(),
      corner: "AI OUTPUT UNDER AUDIT"
    });
  }

  function openVerdict() {
    const cat = catalogFor(activeCaseId);
    if (!cat || !cat.verdict) {
      toast("No verdict synced for this case yet.", true);
      return;
    }
    const v = cat.verdict;
    openReader({
      tag: cat.code + " // FINAL VERDICT",
      title: v.headline,
      subtitle: cat.objective,
      body: [v.summary].concat((v.findings || []).map((f) => "• " + f)),
      footer: "Use CASE FILE to enter your own rulings and view the AIR assessment.",
      accent: accentCss(),
      quoteFirst: true,
      corner: "EVIDENCE-BOUND CONCLUSION"
    });
  }

  function collectEvidence(ev) {
    if (!ev || !ev.id) return;
    const set = collected[activeCaseId];
    if (set.has(ev.id)) {
      updateHud();
      return;
    }
    set.add(ev.id);
    saveWorldProgress();
    if (callbacks.onEvidenceCollected) {
      try {
        callbacks.onEvidenceCollected(ev);
      } catch (err) {
        console.warn("[Veritasium3D] evidence sync failed:", err);
      }
    }
    const cat = catalogFor(activeCaseId);
    const total = (cat && cat.evidences ? cat.evidences.length : 0);
    if (total && set.size >= total) {
      toast("ALL EXHIBITS LOGGED // proceed to the Forensic Lab", false);
    } else {
      toast("EXHIBIT LOGGED // " + ev.name, false);
    }
    updateHud();
  }

  // -----------------------------------------------------------------------
  // ROOM LIFECYCLE
  // -----------------------------------------------------------------------
  function syncCollectedFromDom(key) {
    const cat = catalogs[key];
    if (!cat) return;
    const selector = cat.buttonSelector || ".collect-btn";
    let nodes = [];
    try {
      nodes = document.querySelectorAll(selector);
    } catch (_) {
      console.error("[Veritasium3D] Invalid evidence button selector for", key, selector);
      return;
    }
    if (!nodes.length) {
      console.error("[Veritasium3D] No evidence controls found for", key, selector);
      return;
    }
    const synced = new Set();
    nodes.forEach((node, index) => {
      const ev = cat.evidences && cat.evidences[index];
      if (!ev) return;
      if (node.disabled || node.classList.contains("is-collected")) {
        synced.add(ev.id);
      }
    });
    collected[key].clear();
    const saved = readWorldProgress();
    if (saved && saved.evidence && saved.evidence[key]) {
      saved.evidence[key].forEach((id) => collected[key].add(id));
    }
    synced.forEach((id) => collected[key].add(id));
  }

  function hideAllRooms() {
    if (hubRoom && hubRoom.root) hubRoom.root.visible = false;
    Object.keys(caseRooms).forEach((key) => {
      Object.keys(caseRooms[key]).forEach((stage) => {
        const room = caseRooms[key][stage];
        if (room && room.root) room.root.visible = false;
      });
    });
  }

  function showRoom(room) {
    if (!room) return;
    hideAllRooms();
    room.root.visible = true;
    activeRoom = room;
    hitMeshes = room.hitMeshes || [];
    player.pos.set(room.spawn.x, EYE, room.spawn.z);
    player.yaw = room.spawn.yaw;
    player.pitch = 0;
    player.bob = 0;
    closeReader();
    setPrompt(null);
  }

  function setRoom(roomKey, message, caseId) {
    let key = caseId == null ? activeCaseId : normKey(caseId);
    let mode = String(roomKey == null ? "hub" : roomKey).toLowerCase();
    if (mode === "intake") mode = "newsroom";

    if (mode === "none") {
      hideAllRooms();
      activeRoom = null;
      currentMode = "none";
      closeReader();
      return;
    }

    if (mode === "hub") {
      activeCaseId = key;
      currentCatalog = catalogFor(key);
      if (!hubRoom) hubRoom = buildHubWorld();
      currentMode = "hub";
      showRoom(hubRoom);
      refreshHubScreens();
      updateHud();
      if (message) toast(message);
      return;
    }

    if (STAGES.every((s) => s.key !== mode)) mode = "newsroom";

    if (callbacks.canEnterStage && !callbacks.canEnterStage(key, mode)) {
      toast("STAGE LOCKED // complete the previous room's assessment first.", true);
      updateHud();
      return;
    }

    syncCollectedFromDom(key);
    if (mode === "lab" && !intakeComplete(key)) {
      toast("INTAKE INCOMPLETE // review every exhibit before entering the Forensic Lab", true);
      updateHud();
      return;
    }
    activeCaseId = key;
    currentCatalog = catalogFor(key);
    const room = ensureCaseRoom(key, mode);
    currentMode = mode;
    showRoom(room);
    updateHud();
    if (message) toast(message);
  }

  function ensureCaseRoom(key, stage) {
    if (!caseRooms[key]) caseRooms[key] = {};
    if (!caseRooms[key][stage]) {
      caseRooms[key][stage] = buildStageRoom(key, stage);
    }
    return caseRooms[key][stage];
  }

  function setCaseData(data) {
    if (!data || !data.id) return;
    const key = normKey(data.id);
    catalogs[key] = data;

    if (hubRoom) refreshHubScreens();

    const rooms = caseRooms[key];
    Object.keys(rooms).forEach((stage) => {
      const room = rooms[stage];
      if (room && room.root && room.root.parent) room.root.parent.remove(room.root);
      delete rooms[stage];
    });

    if (currentMode !== "hub" && currentMode !== "none" && activeCaseId === key) {
      const mode = currentMode;
      activeRoom = null;
      setRoom(mode, null, key);
    } else {
      updateHud();
    }
  }

  // -----------------------------------------------------------------------
  // BOOT / LOOP / EXPORT
  // -----------------------------------------------------------------------
  function init(canvasId, options) {
    callbacks = options || {};
    const canvas = document.getElementById(canvasId);
    if (!canvas) throw new Error("[Veritasium3D] canvas not found: " + canvasId);

    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030810);
    scene.fog = new THREE.FogExp2(0x040b16, 0.011);

    camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 420);
    camera.rotation.order = "YXZ";
    scene.add(camera);

    scene.add(new THREE.HemisphereLight(0xa9d8f2, 0x08111d, 0.46));
    const keyLight = new THREE.DirectionalLight(0xd8f3ff, 0.36);
    keyLight.position.set(18, 26, 14);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.22);
    rimLight.position.set(-20, 12, -18);
    scene.add(rimLight);

    raycaster = new THREE.Raycaster();
    raycaster.far = 30;

    initReader();
    createHUD();
    bindEvents();
    setRoom("hub", null, "case001");

    renderer.setAnimationLoop(animate);
    return true;
  }

  function animate(now) {
    if (!renderer || !scene || !camera) return;
    const t = now * 0.001;
    const dt = Math.min(0.05, lastTime ? (now - lastTime) / 1000 : 0.016);
    lastTime = now;

    updatePlayer(dt);
    updateFocus(dt);

    for (let i = 0; i < animated.length; i += 1) {
      try {
        animated[i](t, dt);
      } catch (_) {
        /* keep rendering */
      }
    }

    renderer.render(scene, camera);
  }

  window.Veritasium3D = {
    init: init,
    setRoom: setRoom,
    setCaseData: setCaseData,
    isReaderOpen: function () {
      return readerOpen;
    },
    closeReader: closeReader,
    inspectEvidence: function (index, fromLab) {
      const cat = catalogFor(activeCaseId);
      const ev = cat && cat.evidences ? cat.evidences[index] : null;
      if (!ev) return false;
      openEvidence(ev, !!fromLab);
      return true;
    },
    inspectWitness: function (index) {
      const cat = catalogFor(activeCaseId);
      const witness = cat && cat.witnesses ? cat.witnesses[index] : null;
      if (!witness) return false;
      openWitness(witness);
      return true;
    },
    inspectAiClaim: function (index) {
      const cat = catalogFor(activeCaseId);
      const claim = cat && cat.aiClaims ? cat.aiClaims[index] : null;
      if (!claim) return false;
      openAiClaim(claim);
      return true;
    },
    openVerdict: function () {
      openVerdict();
      return true;
    },
    getState: function () {
      return {
        mode: currentMode,
        caseId: activeCaseId,
        collected: Array.from(collected[activeCaseId] || []),
        position: { x: Math.round(player.pos.x * 100) / 100, z: Math.round(player.pos.z * 100) / 100 },
        yaw: Math.round(player.yaw * 100) / 100,
        pointerLocked: pointerLocked
      };
    },
    notify: function (message, warn) {
      toast(String(message || ""), !!warn);
    },
    resetIntakeSearch: function (caseId) {
      intakeSearchStarted.delete(normKey(caseId));
    },
    resetCaseProgress: function (caseId) {
      const key = normKey(caseId);
      collected[key].clear();
      intakeSearchStarted.delete(key);
      try {
        const saved = readWorldProgress();
        if (saved && saved.evidence) {
          delete saved.evidence[key];
          localStorage.setItem(SAVE_KEY, JSON.stringify(saved));
        }
      } catch (_) {}
      updateHud();
    },
    setControlsPaused: function (paused) {
      controlsPaused = !!paused;
      if (hud) hud.classList.toggle("is-assessing", controlsPaused);
      if (controlsPaused) {
        Object.keys(keys).forEach((key) => {
          keys[key] = false;
        });
        setPrompt(null);
      }
    }
  };


  // -----------------------------------------------------------------------
  // AETHER CITY HUB
  // -----------------------------------------------------------------------
  function createBuildingTexture(seed, accent) {
    return makeTexture(256, 512, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#0a1828");
      grad.addColorStop(1, "#050c15");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      let rnd = seed * 9301 + 49297;
      const rand = () => {
        rnd = (rnd * 9301 + 49297) % 233280;
        return rnd / 233280;
      };

      for (let y = 18; y < h - 18; y += 26) {
        for (let x = 14; x < w - 14; x += 22) {
          const on = rand() > 0.42;
          ctx.fillStyle = on ? "rgba(150,220,255," + (0.25 + rand() * 0.5) + ")" : "rgba(20,40,60,0.5)";
          ctx.fillRect(x, y, 12, 14);
        }
      }

      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.6;
      ctx.fillRect(w - 10, 0, 4, h);
      ctx.globalAlpha = 1;

      ctx.strokeStyle = "rgba(105,200,232,0.25)";
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, w - 4, h - 4);
    });
  }

  function createAsphaltTexture() {
    return makeTexture(
      512,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = "#080f19";
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 4200; i += 1) {
          ctx.fillStyle = "rgba(180,210,235," + (Math.random() * 0.05).toFixed(3) + ")";
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        ctx.strokeStyle = "rgba(105,200,232,0.15)";
        ctx.lineWidth = 3;
        ctx.strokeRect(0, 0, w, h);
      },
      22,
      22
    );
  }

  function buildHubWorld() {
    const root = new THREE.Group();
    root.name = "hub";
    scene.add(root);

    const hit = [];
    const colliders = [];
    const meta = metaFor(activeCaseId);

    const asphalt = new THREE.Mesh(
      new THREE.PlaneGeometry(210, 210),
      new THREE.MeshStandardMaterial({ map: createAsphaltTexture(), roughness: 0.94, metalness: 0.08 })
    );
    asphalt.rotation.x = -Math.PI / 2;
    asphalt.position.y = -0.04;
    root.add(asphalt);

    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 18, 0.18, 64),
      new THREE.MeshStandardMaterial({
        map: floorTexture("#0a1828", "#38bdf8", true),
        roughness: 0.8,
        metalness: 0.18
      })
    );
    plaza.position.y = 0.02;
    root.add(plaza);

    const plazaRing = new THREE.Mesh(
      new THREE.RingGeometry(17.8, 18.7, 64),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    plazaRing.rotation.x = -Math.PI / 2;
    plazaRing.position.y = 0.13;
    root.add(plazaRing);

    const road = new THREE.Mesh(
      new THREE.RingGeometry(19, 28, 64),
      new THREE.MeshStandardMaterial({ color: 0x061019, roughness: 0.96, metalness: 0.05 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.y = -0.02;
    root.add(road);

    for (let i = 0; i < 36; i += 1) {
      const a = (i / 36) * Math.PI * 2;
      const dash = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.02, 1.6),
        new THREE.MeshBasicMaterial({ color: 0x2f7fa8, transparent: true, opacity: 0.55 })
      );
      dash.position.set(Math.sin(a) * 23.5, 0.03, Math.cos(a) * 23.5);
      dash.rotation.y = a;
      root.add(dash);
    }

    // Central civic holo core
    const core = new THREE.Group();
    core.position.set(0, 1.4, -1.5);
    root.add(core);

    const coreBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.9, 0.5, 48),
      std(0x0d2233, { metalness: 0.6, roughness: 0.3 })
    );
    coreBase.position.y = -1.2;
    core.add(coreBase);

    const coreBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.6, 6.4, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    coreBeam.position.y = 2.4;
    core.add(coreBeam);

    const globe = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.95, 2),
      new THREE.MeshStandardMaterial({
        color: 0x0e3b52,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.7,
        wireframe: true,
        transparent: true,
        opacity: 0.85
      })
    );
    globe.position.y = 2.6;
    core.add(globe);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.5, side: THREE.DoubleSide });
    const rings = [];
    [1.9, 2.7, 3.5].forEach((r, idx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 8, 80), ringMat);
      ring.position.y = 2.5;
      ring.rotation.x = Math.PI / 2 + idx * 0.22;
      core.add(ring);
      rings.push(ring);
    });

    core.add(new THREE.PointLight(0x38bdf8, 1.1, 30));

    colliders.push({ x0: -3.1, x1: 3.1, z0: -4.6, z1: 1.6 });

    animated.push((t) => {
      globe.rotation.y = t * 0.22;
      globe.rotation.x = Math.sin(t * 0.3) * 0.2;
      rings[0].rotation.z = t * 0.5;
      rings[1].rotation.z = -t * 0.36;
      rings[2].rotation.z = t * 0.24;
      coreBeam.material.opacity = 0.12 + (Math.sin(t * 1.7) + 1) * 0.04;
      coreBase.position.y = -1.2 + Math.sin(t * 1.3) * 0.04;
    });

    // Case beacons, arranged as an intake concourse in front of the civic core
    const slots = [
      { x: -5.8, z: 5.4, rot: 0 },
      { x: 0, z: 5.0, rot: 0 },
      { x: 5.8, z: 5.4, rot: 0 }
    ];
    Object.keys(CASE_META).forEach((key, idx) => {
      const m = CASE_META[key];
      const slot = slots[idx];
      const x = slot.x;
      const z = slot.z;
      const a = slot.rot;
      const kiosk = new THREE.Group();
      kiosk.position.set(x, 0, z);
      kiosk.rotation.y = a;
      root.add(kiosk);

      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(1.9, 2.35, 0.42, 36),
        std(0x0b1b2b, { metalness: 0.55, roughness: 0.35 })
      );
      plinth.position.y = 0.21;
      kiosk.add(plinth);

      const column = new THREE.Mesh(
        new THREE.BoxGeometry(3.5, 2.1, 0.55),
        std(0x081726, { metalness: 0.5, roughness: 0.4 })
      );
      column.position.set(0, 1.35, 0);
      kiosk.add(column);

      const screenTex = screenTexture({
        tag: m.code + " // CASE BEACON",
        title: m.title,
        lines: [m.district.toUpperCase() + " // " + m.sector.toUpperCase(), "Enter this wing to audit its exhibits, witnesses, AI claims and verdict."],
        footer: "LAUNCH CASE // PRESS E",
        accent: m.color,
        width: 1024,
        height: 640,
        titleSize: 46
      });
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(3.32, 2.08),
        new THREE.MeshBasicMaterial({ map: screenTex })
      );
      screen.position.set(0, 1.62, 0.29);
      kiosk.add(screen);

      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(3.52, 2.26, 0.12),
        emissive(m.hex, 0.28)
      );
      frame.position.set(0, 1.62, 0.22);
      kiosk.add(frame);

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.12, 2.5),
        std(0x0a1a29, { metalness: 0.5, roughness: 0.4 })
      );
      cap.position.set(0, 2.8, 0);
      kiosk.add(cap);

      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 10.5, 2.1),
        new THREE.MeshStandardMaterial({
          map: createBuildingTexture(idx + 3, m.color),
          emissive: m.hex,
          emissiveIntensity: 0.06,
          roughness: 0.7
        })
      );
      tower.position.set(x * 1.3, 5.25, -12.5 - idx * 1.2);
      root.add(tower);

      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 8.0, 8),
        new THREE.MeshBasicMaterial({ color: m.hex, transparent: true, opacity: 0.55 })
      );
      beacon.position.set(x * 1.3, 4.0, -12.5 - idx * 1.2);
      root.add(beacon);

      const hitPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(4.4, 3.4),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hitPlane.position.set(x + Math.sin(a) * 0.55, 1.7, z + Math.cos(a) * 0.55);
      hitPlane.rotation.y = a;
      hitPlane.userData.v3dAction = {
        kind: "case",
        caseId: key,
        label: "LAUNCH " + m.code,
        hint: m.title
      };
      root.add(hitPlane);
      hit.push(hitPlane);

      hubKiosks.push({ key: key, mesh: screen, texture: screenTex });

      colliders.push({ x0: x - 2.1, x1: x + 2.1, z0: z - 1.2, z1: z + 1.2 });
    });

    // Street lamps
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2 + 0.2;
      const x = Math.sin(a) * 19.6;
      const z = Math.cos(a) * 19.6;
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.16, 5.8, 8),
        std(0x2a3d50, { metalness: 0.7, roughness: 0.3 })
      );
      pole.position.set(x, 2.9, z);
      root.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), std(0x2a3d50));
      arm.position.set(x - Math.sin(a) * 0.7, 5.7, z - Math.cos(a) * 0.7);
      arm.rotation.y = -a;
      root.add(arm);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 10),
        emissive(0xfef3c7, 1.5)
      );
      bulb.position.set(x - Math.sin(a) * 1.4, 5.62, z - Math.cos(a) * 1.4);
      root.add(bulb);

      if (i % 3 === 0) {
        const light = new THREE.PointLight(0xfff2c4, 0.7, 22);
        light.position.copy(bulb.position);
        root.add(light);
      }
    }

    // Perimeter skyline
    for (let i = 0; i < 20; i += 1) {
      const a = (i / 20) * Math.PI * 2 + 0.16;
      const radius = 33 + (i % 4) * 3.6;
      const w = 6 + (i % 3) * 2.5;
      const d = 6 + (i % 4) * 1.8;
      const h = 11 + ((i * 7) % 5) * 7;
      const accent = i % 3 === 0 ? 0x38bdf8 : i % 3 === 1 ? 0x34d399 : 0xa78bfa;
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({
          map: createBuildingTexture(i + 11, "#38bdf8"),
          emissive: accent,
          emissiveIntensity: 0.045,
          roughness: 0.8,
          metalness: 0.2
        })
      );
      b.position.set(Math.sin(a) * radius, h / 2, Math.cos(a) * radius);
      b.rotation.y = -a;
      root.add(b);
    }

    // Stars
    const starGeo = new THREE.BufferGeometry();
    const starPos = [];
    for (let i = 0; i < 520; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const b = Math.random() * Math.PI * 0.45;
      const r = 150;
      starPos.push(Math.sin(a) * Math.cos(b) * r, Math.sin(b) * r + 18, Math.cos(a) * Math.cos(b) * r);
    }
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0x9fd8ff, size: 0.9, transparent: true, opacity: 0.75, sizeAttenuation: true })
    );
    root.add(stars);

    // Traffic
    const carColors = [0x38bdf8, 0x34d399, 0xa78bfa, 0xf59e0b];
    for (let i = 0; i < 5; i += 1) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.42, 2.2),
        std(carColors[i % carColors.length], { metalness: 0.6, roughness: 0.35 })
      );
      body.position.y = 0.42;
      car.add(body);

      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.36, 1.1),
        std(0x0c1a26, { metalness: 0.4, roughness: 0.2 })
      );
      cabin.position.set(0, 0.78, -0.05);
      car.add(cabin);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.08), emissive(0xfef9c3, 1.4));
      head.position.set(0, 0.5, -1.12);
      car.add(head);

      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.08), emissive(0xff4d4d, 1.6));
      tail.position.set(0, 0.5, 1.12);
      car.add(tail);

      root.add(car);
      animated.push((t) => {
        const radius = 23.5;
        const speed = 0.16 + i * 0.035;
        const phase = (i / 5) * Math.PI * 2;
        const a = t * speed + phase;
        car.position.set(Math.sin(a) * radius, 0.05, Math.cos(a) * radius);
        car.rotation.y = a + Math.PI / 2;
      });
    }

    // Drones
    for (let i = 0; i < 7; i += 1) {
      const drone = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), std(0x13293d, { metalness: 0.7, roughness: 0.3 }));
      drone.add(shell);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), emissive(0x7dd3fc, 2));
      eye.position.z = 0.16;
      drone.add(eye);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.03), std(0x2b4a63));
      drone.add(bar);
      root.add(drone);
      animated.push((t) => {
        const radius = 12 + i * 1.6;
        const a = t * (0.1 + i * 0.012) + i * 1.7;
        drone.position.set(Math.sin(a) * radius, 7 + Math.sin(t * 0.6 + i) * 1.4, Math.cos(a) * radius);
        drone.rotation.y = -a;
      });
    }

    // Plaza benches
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      const bench = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.55), std(0x20384b));
      seat.position.y = 0.5;
      bench.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.1), std(0x20384b));
      back.position.set(0, 0.75, 0.25);
      bench.add(back);
      [-0.9, 0.9].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.45), std(0x162a3a));
        leg.position.set(x, 0.25, 0);
        bench.add(leg);
      });
      bench.position.set(Math.sin(a) * 9.5, 0, Math.cos(a) * 9.5);
      bench.rotation.y = -a;
      root.add(bench);
    }

    root.visible = false;

    return {
      key: "hub",
      stage: "hub",
      root: root,
      hitMeshes: hit,
      colliders: colliders,
      bounds: { minX: -44, maxX: 44, minZ: -44, maxZ: 44 },
      spawn: { x: 0, z: 15.6, yaw: 0 }
    };
  }

  function refreshHubScreens() {
    if (!hubKiosks.length) return;
    hubKiosks.forEach((entry) => {
      const meta = metaFor(entry.key);
      const cat = catalogs[entry.key];
      const asset = (cat && cat.evidences ? cat.evidences.length : 0) + " EXHIBITS";
      const tex = screenTexture({
        tag: meta.code + " // CASE BEACON",
        title: (cat && cat.title) || meta.title,
        lines: [
          meta.district.toUpperCase() + " // " + meta.sector.toUpperCase(),
          (cat && cat.objective) || "Enter this wing to audit its exhibits, witnesses, AI claims and verdict.",
          asset
        ],
        footer: "LAUNCH CASE // PRESS E",
        accent: (cat && cat.theme) || meta.color,
        width: 1024,
        height: 640,
        titleSize: 46
      });
      if (entry.mesh.material.map) entry.mesh.material.map.dispose();
      entry.mesh.material.map = tex;
      entry.mesh.material.needsUpdate = true;
      entry.texture = tex;
    });
  }


  // -----------------------------------------------------------------------
  // SHARED ARCHITECTURE
  // -----------------------------------------------------------------------
  function addCollider(colliders, x, z, width, depth, pad) {
    const p = pad == null ? 0.35 : pad;
    colliders.push({
      x0: x - width / 2 - p,
      x1: x + width / 2 + p,
      z0: z - depth / 2 - p,
      z1: z + depth / 2 + p
    });
  }

  function addHitPlane(root, hit, x, y, z, rotY, width, height, action) {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    );
    plane.position.set(x, y, z);
    plane.rotation.y = rotY;
    plane.userData.v3dAction = action;
    root.add(plane);
    hit.push(plane);
    return plane;
  }

  function buildRoomShell(opts) {
    const width = opts.width || 21;
    const depth = opts.depth || 25;
    const height = opts.height || 5.6;
    const accent = opts.accent || 0x38bdf8;
    const accentCss = "#" + new THREE.Color(accent).getHexString();
    const root = new THREE.Group();
    const colliders = [];

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.22, depth),
      new THREE.MeshStandardMaterial({
        map: floorTexture(opts.floorColor || "#0a1622", accentCss, opts.grid !== false),
        roughness: 0.82,
        metalness: 0.2
      })
    );
    floor.position.y = -0.11;
    root.add(floor);

    const ceiling = addBox(root, width, 0.2, depth, 0, height + 0.1, 0, std(opts.ceilingColor || 0x060d16, { roughness: 0.9 }));
    ceiling.receiveShadow = false;

    const wallColor = opts.wallColor || 0x102233;
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTexture(wallColor, accent, opts.wallStyle || "office"),
      roughness: opts.wallRoughness == null ? 0.86 : opts.wallRoughness,
      metalness: 0.12,
      side: THREE.DoubleSide
    });

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(width, height), wallMat);
    backWall.position.set(0, height / 2, -depth / 2);
    root.add(backWall);

    const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(width, height), wallMat);
    frontWall.position.set(0, height / 2, depth / 2);
    frontWall.rotation.y = Math.PI;
    root.add(frontWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(depth, height), wallMat);
    leftWall.position.set(-width / 2, height / 2, 0);
    leftWall.rotation.y = Math.PI / 2;
    root.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(depth, height), wallMat);
    rightWall.position.set(width / 2, height / 2, 0);
    rightWall.rotation.y = -Math.PI / 2;
    root.add(rightWall);

    // Baseboards
    const baseMat = std(0x0a1724, { roughness: 0.6, metalness: 0.25 });
    addBox(root, width, 0.22, 0.12, 0, 0.11, -depth / 2 + 0.06, baseMat);
    addBox(root, width, 0.22, 0.12, 0, 0.11, depth / 2 - 0.06, baseMat);
    addBox(root, 0.12, 0.22, depth, -width / 2 + 0.06, 0.11, 0, baseMat);
    addBox(root, 0.12, 0.22, depth, width / 2 - 0.06, 0.11, 0, baseMat);

    // Vertical accent ribs
    for (let x = -width / 2 + 2.2; x < width / 2 - 1; x += 4.2) {
      const rib = addBox(root, 0.06, height - 0.5, 0.06, x, height / 2, -depth / 2 + 0.05, emissive(accent, 0.55));
      rib.material.transparent = true;
      rib.material.opacity = 0.7;
    }

    // Ceiling light fixtures
    for (let z = -depth / 2 + 4; z <= depth / 2 - 3; z += 6) {
      addBox(root, width * 0.42 + 0.28, 0.14, 0.72, 0, height - 0.05, z, std(0x0a1420, { metalness: 0.5, roughness: 0.4 }));
      const panel = addBox(root, width * 0.42, 0.07, 0.56, 0, height - 0.13, z, emissive(0xcfeaff, 0.9));
      panel.material.color.setHex(0xcfeaff);
    }

    // Horizontal accent trim across the back wall
    addBox(root, width - 2.4, 0.035, 0.03, 0, height - 0.55, -depth / 2 + 0.08, emissive(accent, 0.6));

    const lightColor = opts.lightColor || 0xcfeaff;
    const lightIntensity = opts.lightIntensity == null ? 0.62 : opts.lightIntensity;
    const l1 = new THREE.PointLight(lightColor, lightIntensity, 26);
    l1.position.set(0, height - 0.9, -depth / 4);
    root.add(l1);
    const l2 = new THREE.PointLight(lightColor, lightIntensity * 0.88, 26);
    l2.position.set(0, height - 0.9, depth / 4);
    root.add(l2);
    const accentLight = new THREE.PointLight(accent, 0.48, 24);
    accentLight.position.set(0, height - 1.3, -depth / 2 + 2.4);
    root.add(accentLight);

    // Room identity sign on the entry wall, so it never covers the exhibits.
    const title = signTexture(opts.title || "INVESTIGATION CHAMBER", opts.subtitle || "", accentCss);
    const titleMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 1.45),
      new THREE.MeshBasicMaterial({ map: title, transparent: true })
    );
    titleMesh.position.set(0, height - 0.72, depth / 2 - 0.09);
    titleMesh.rotation.y = Math.PI;
    root.add(titleMesh);

    // Side wall inset panels for depth
    [-1, 1].forEach((side) => {
      for (let z = -depth / 2 + 5; z <= depth / 2 - 5; z += 6.5) {
        const inset = new THREE.Mesh(
          new THREE.PlaneGeometry(3.6, 1.8),
          new THREE.MeshStandardMaterial({
            color: 0x0a1a28,
            roughness: 0.6,
            metalness: 0.35,
            emissive: accent,
            emissiveIntensity: 0.05
          })
        );
        inset.position.set(side * (width / 2 - 0.06), 3.3, z);
        inset.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        root.add(inset);
      }
    });

    return {
      root: root,
      colliders: colliders,
      width: width,
      depth: depth,
      height: height,
      accent: accent
    };
  }

  function addDesk(root, colliders, x, z, accent, seed) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    root.add(group);

    const top = addBox(group, 3.1, 0.1, 1.35, 0, 0.76, 0, std(0x2a2018, { roughness: 0.55 }));
    top.material.color.setHex(0x3a2a1c);

    [-1.35, 1.35].forEach((lx) => {
      [-0.52, 0.52].forEach((lz) => {
        addBox(group, 0.09, 0.74, 0.09, lx, 0.37, lz, std(0x1a2430, { metalness: 0.7, roughness: 0.3 }));
      });
    });

    const monitorTex = screenTexture({
      tag: "BUREAU TERMINAL // " + String((seed || 0) + 1).padStart(2, "0"),
      title: "Working file",
      lines: ["Draft verification note", "Awaiting exhibit comparison", "Classification pending"],
      accent: "#38bdf8",
      width: 640,
      height: 420,
      titleSize: 34
    });
    const bezel = addBox(group, 1.03, 0.66, 0.07, 0, 1.18, -0.28, std(0x0a1420, { metalness: 0.5 }));
    bezel.rotation.x = -0.06;
    const monitor = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.55), new THREE.MeshBasicMaterial({ map: monitorTex }));
    monitor.position.set(0, 1.18, -0.235);
    monitor.rotation.x = -0.06;
    group.add(monitor);

    addBox(group, 1.35, 0.035, 0.3, 0, 0.82, 0.12, std(0x111b26, { metalness: 0.4 }));
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.16, 12), std(0x9ca3af, { roughness: 0.4 }));
    mug.position.set(1.15, 0.89, 0.25);
    group.add(mug);

    addBox(group, 0.6, 0.02, 0.42, -1.0, 0.82, 0.2, std(0xd8d2c0, { roughness: 0.9 }));

    const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.56), std(0x0e1a26));
    chairSeat.position.set(0, 0.48, 1.3);
    group.add(chairSeat);
    addBox(group, 0.56, 0.62, 0.1, 0, 0.78, 1.56, std(0x0e1a26));
    addBox(group, 0.08, 0.42, 0.08, 0, 0.24, 1.3, std(0x22303e));

    addCollider(colliders, x, z + 0.3, 3.3, 2.0, 0.25);
    return group;
  }

  function addCabinet(root, colliders, x, z, accent) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    root.add(group);
    addBox(group, 1.25, 2.05, 0.6, 0, 1.02, 0, std(0x16232f, { metalness: 0.35, roughness: 0.5 }));
    for (let i = 0; i < 4; i += 1) {
      addBox(group, 1.12, 0.035, 0.02, 0, 0.55 + i * 0.45, 0.31, std(0x233341));
      addBox(group, 0.22, 0.04, 0.04, 0, 0.55 + i * 0.45, 0.34, emissive(accent, 0.5));
    }
    addCollider(colliders, x, z, 1.4, 0.8, 0.2);
    return group;
  }

  function addPlant(root, colliders, x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    root.add(group);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.44, 16), std(0x1f2937, { roughness: 0.8 }));
    pot.position.y = 0.22;
    group.add(pot);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.0, 8), std(0x365314));
    stem.position.y = 0.82;
    group.add(stem);
    for (let i = 0; i < 6; i += 1) {
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 8, 8),
        std(i % 2 ? 0x2f6b3d : 0x3d7a45, { roughness: 0.9 })
      );
      leaf.scale.set(1, 0.5, 1);
      leaf.position.set(Math.sin(i * 2.1) * 0.35, 1.15 + (i % 3) * 0.18, Math.cos(i * 2.1) * 0.35);
      group.add(leaf);
    }
    addCollider(colliders, x, z, 0.7, 0.7, 0.15);
    return group;
  }

  function addWaterCooler(root, colliders, x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    root.add(group);
    addBox(group, 0.5, 1.15, 0.5, 0, 0.58, 0, std(0xcbd5e1, { roughness: 0.5 }));
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.65, 16),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.6, roughness: 0.2 })
    );
    bottle.position.y = 1.5;
    group.add(bottle);
    addCollider(colliders, x, z, 0.6, 0.6, 0.1);
    return group;
  }

  function addStageDoor(root, hit, side, label, hint, stage, accent, width, depth) {
    const x = side === "left" ? -width / 2 + 0.07 : width / 2 - 0.07;
    const rotY = side === "left" ? Math.PI / 2 : -Math.PI / 2;
    const z = depth / 2 - 4.2;
    const colorCss = "#" + new THREE.Color(accent).getHexString();

    const frame = addBox(root, 0.22, 2.95, 2.3, x + (side === "left" ? 0.06 : -0.06), 1.48, z, std(0x0a1724, { metalness: 0.5, roughness: 0.3 }));
    frame.rotation.y = rotY;

    const door = addBox(root, 0.12, 2.7, 1.9, x + (side === "left" ? 0.14 : -0.14), 1.35, z, std(0x102433, { metalness: 0.4, roughness: 0.45 }));
    door.rotation.y = rotY;

    const stripMat = emissive(accent, 1.3);
    const stripA = addBox(root, 0.07, 2.75, 0.06, x + (side === "left" ? 0.2 : -0.2), 1.38, z - 0.98, stripMat);
    const stripB = stripA.clone();
    stripB.position.z = z + 0.98;
    root.add(stripB);

    const signTex = makeTexture(768, 220, (ctx, w, h) => {
      ctx.fillStyle = "#04101b";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = colorCss;
      ctx.fillRect(0, 0, 10, h);
      ctx.font = "700 42px Archivo, Arial, sans-serif";
      ctx.fillStyle = "#eef9ff";
      ctx.fillText(label.toUpperCase(), 40, 82);
      ctx.font = "400 25px Consolas, monospace";
      ctx.fillStyle = "rgba(169,232,255,0.7)";
      drawParagraph(ctx, hint, 40, 132, w - 80, 30, 2);
      ctx.fillStyle = colorCss;
      ctx.font = "600 20px Consolas, monospace";
      ctx.fillText("[ E ]  ENTER", 40, 192);
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.6), new THREE.MeshBasicMaterial({ map: signTex }));
    sign.position.set(x + (side === "left" ? 0.32 : -0.32), 2.95, z);
    sign.rotation.y = rotY;
    root.add(sign);

    addHitPlane(
      root,
      hit,
      x + (side === "left" ? 0.42 : -0.42),
      1.5,
      z,
      rotY,
      2.4,
      3.0,
      { kind: "stage", stage: stage, label: label, hint: hint }
    );
  }

  // -----------------------------------------------------------------------
  // EVIDENCE ARTIFACTS
  // -----------------------------------------------------------------------
  function artifactLabel(ev) {
    return String(ev && ev.name ? ev.name : "EXHIBIT");
  }

  function buildArtifact(kind, accent, ev) {
    const group = new THREE.Group();
    const colorCss = "#" + new THREE.Color(accent).getHexString();
    const evName = artifactLabel(ev);
    const summary = (ev && ev.summary) || "";

    if (kind === "screenshot") {
      const body = addBox(group, 0.86, 1.5, 0.09, 0, 0.78, 0, std(0x0b1520, { metalness: 0.6, roughness: 0.3 }));
      const tex = screenTexture({
        tag: "SOCIAL CAPTURE",
        title: summary.replace(/^["']|["']$/g, ""),
        lines: ["Captured crop // no expiry footer", "Source: resident upload"],
        accent: colorCss,
        width: 512,
        height: 900,
        titleSize: 32
      });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 1.28), new THREE.MeshBasicMaterial({ map: tex }));
      screen.position.set(0, 0.78, 0.055);
      group.add(screen);
      addBox(group, 0.34, 0.05, 0.34, 0, 0.05, 0, std(0x0a1520));
    } else if (kind === "article") {
      const stand = addBox(group, 1.2, 0.08, 0.8, 0, 0.5, 0, std(0x1a2836, { metalness: 0.4 }));
      stand.rotation.x = -0.48;
      const tex = screenTexture({
        tag: "PRESS COVERAGE",
        title: summary.replace(/^["']|["']$/g, ""),
        lines: ["Secondary reporting", "Source: social media reaction"],
        accent: colorCss,
        width: 640,
        height: 820,
        titleSize: 34,
        paper: true
      });
      const page = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.38), new THREE.MeshBasicMaterial({ map: tex }));
      page.position.set(0, 0.98, 0.04);
      page.rotation.x = -0.48;
      group.add(page);
    } else if (kind === "server") {
      const rack = addBox(group, 1.3, 1.6, 0.9, 0, 0.8, 0, std(0x0a1520, { metalness: 0.55, roughness: 0.35 }));
      for (let i = 0; i < 7; i += 1) {
        addBox(group, 1.1, 0.04, 0.02, 0, 0.2 + i * 0.2, 0.46, std(0x172a3c));
        for (let j = 0; j < 5; j += 1) {
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), emissive(j % 2 ? 0x5fd6a4 : accent, 1.6));
          led.position.set(-0.42 + j * 0.14, 0.2 + i * 0.2, 0.475);
          group.add(led);
        }
      }
      const tex = screenTexture({
        tag: "SERVER LEDGER",
        title: "Publication record",
        lines: ["AC-2026-0419 // V1 & V2", "Manual wipe: no entry"],
        accent: colorCss,
        width: 640,
        height: 420,
        titleSize: 32
      });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshBasicMaterial({ map: tex }));
      screen.position.set(0, 1.52, 0.47);
      group.add(screen);
    } else if (kind === "video") {
      const body = addBox(group, 0.98, 1.62, 0.1, 0, 0.81, 0, std(0x0a1520, { metalness: 0.5 }));
      const tex = screenTexture({
        tag: "VERTICAL VIDEO // 00:38",
        title: "Witness clip",
        lines: ["720 x 1280 // 29.97 fps", "No camera EXIF attached"],
        accent: colorCss,
        width: 512,
        height: 900,
        titleSize: 32
      });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.5), new THREE.MeshBasicMaterial({ map: tex }));
      screen.position.set(0, 0.81, 0.06);
      group.add(screen);
      const tri = new THREE.Shape();
      tri.moveTo(-0.13, 0.16);
      tri.lineTo(0.16, 0);
      tri.lineTo(-0.13, -0.16);
      tri.lineTo(-0.13, 0.16);
      const play = new THREE.Mesh(
        new THREE.ShapeGeometry(tri),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
      );
      play.position.set(0, 0.9, 0.075);
      group.add(play);
    } else if (kind === "metadata") {
      const base = addBox(group, 1.35, 0.1, 0.86, 0, 0.35, 0, std(0x111e2b, { metalness: 0.5 }));
      const tex = screenTexture({
        tag: "UPLOAD FORENSICS",
        title: "Container metadata",
        lines: ["EXIF / GPS: stripped", "Account age: 11 days", "Re-encoded in browser"],
        accent: colorCss,
        width: 640,
        height: 460,
        titleSize: 32
      });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.82), new THREE.MeshBasicMaterial({ map: tex }));
      screen.position.set(0, 0.82, 0);
      screen.rotation.x = -0.42;
      group.add(screen);
      addBox(group, 1.2, 0.08, 0.1, 0, 0.42, 0.36, std(0x0a1520));
    } else if (kind === "transcript") {
      const tex = screenTexture({
        tag: "VERBAL ASSERTIONS",
        title: "Witness transcript",
        lines: ["Four testable claims", "Identity: unverified", "Intent: unverified"],
        accent: colorCss,
        width: 700,
        height: 820,
        titleSize: 34,
        paper: true
      });
      const page = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.42), new THREE.MeshBasicMaterial({ map: tex }));
      page.position.set(0, 0.78, 0);
      page.rotation.x = -0.28;
      group.add(page);
      addBox(group, 1.3, 0.06, 0.5, 0, 0.4, 0, std(0x1c2a38));
    } else if (kind === "bulletin") {
      const board = addBox(group, 1.55, 1.55, 0.1, 0, 0.8, 0, std(0x3a2c1e, { roughness: 0.85 }));
      const tex = screenTexture({
        tag: "MUNICIPAL BULLETIN",
        title: summary,
        lines: ["Gate 4 // B7 trip confirmed", "Badge #4491: retired"],
        accent: colorCss,
        width: 640,
        height: 720,
        titleSize: 30,
        paper: true
      });
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 1.24), new THREE.MeshBasicMaterial({ map: tex }));
      sheet.position.set(0, 0.82, 0.062);
      group.add(sheet);
      [-0.55, 0.55].forEach((px) => {
        const pin = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), emissive(0xff6f61, 1.2));
        pin.position.set(px, 1.38, 0.09);
        group.add(pin);
      });
    } else if (kind === "memo") {
      const board = addBox(group, 1.0, 1.35, 0.08, 0, 0.78, 0, std(0x3a2c1e, { roughness: 0.85 }));
      const tex = screenTexture({
        tag: "METHODOLOGY NOTE",
        title: summary,
        lines: ["Realism is not provenance", "Confidence is not proof", "Classify every claim"],
        accent: colorCss,
        width: 620,
        height: 820,
        titleSize: 30,
        paper: true
      });
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.16), new THREE.MeshBasicMaterial({ map: tex }));
      sheet.position.set(0, 0.8, 0.05);
      group.add(sheet);
      addBox(group, 0.42, 0.1, 0.06, 0, 1.38, 0.06, std(0x94a3b8, { metalness: 0.8 }));
    } else if (kind === "timeline") {
      const board = addBox(group, 2.5, 1.35, 0.08, 0, 0.85, 0, std(0x0a1826));
      const tex = makeTexture(1024, 512, (ctx, w, h) => {
        ctx.fillStyle = "#06111d";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = colorCss;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(70, 300);
        ctx.lineTo(w - 70, 300);
        ctx.stroke();
        const points = [
          ["OCT 14", "20:45 staging"],
          ["OCT 15", "05:55 revision"],
          ["OCT 15", "06:10 live"]
        ];
        points.forEach((p, i) => {
          const x = 130 + i * 330;
          ctx.beginPath();
          ctx.arc(x, 300, 16, 0, Math.PI * 2);
          ctx.fillStyle = colorCss;
          ctx.fill();
          ctx.font = "700 34px Consolas, monospace";
          ctx.fillStyle = "#eef9ff";
          ctx.fillText(p[0], x - 48, 240);
          ctx.font = "400 24px Georgia, serif";
          ctx.fillStyle = "rgba(169,232,255,0.8)";
          ctx.fillText(p[1], x - 60, 360);
        });
        ctx.font = "600 22px Consolas, monospace";
        ctx.fillStyle = colorCss;
        ctx.fillText("PUBLICATION TIMELINE", 70, 90);
      });
      const timeline = new THREE.Mesh(new THREE.PlaneGeometry(2.34, 1.2), new THREE.MeshBasicMaterial({ map: tex }));
      timeline.position.set(0, 0.88, 0.05);
      group.add(timeline);
    } else if (kind === "document") {
      const desk = addBox(group, 1.35, 0.06, 0.95, 0, 0.45, 0, std(0x233240, { metalness: 0.4 }));
      desk.rotation.x = -0.5;
      const tex = screenTexture({
        tag: ev && ev.index === 0 ? "VERSION A // STAGING" : "VERSION B // LIVE",
        title: summary,
        lines: ["MT-2026-088", "Paragraph 2: " + (ev && ev.index === 0 ? "present" : "omitted")],
        accent: colorCss,
        width: 680,
        height: 880,
        titleSize: 30,
        paper: true
      });
      const page = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.5), new THREE.MeshBasicMaterial({ map: tex }));
      page.position.set(0, 0.96, 0.03);
      page.rotation.x = -0.5;
      group.add(page);
      const seal = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 28), emissive(accent, 1.2));
      seal.position.set(0.42, 0.52, 0.22);
      seal.rotation.x = -0.5;
      group.add(seal);
    } else if (kind === "archive") {
      addBox(group, 1.2, 0.9, 0.7, 0, 0.45, 0, std(0x0b1826, { metalness: 0.5 }));
      const tex = screenTexture({
        tag: "CIVIC ARCHIVE",
        title: "#ARC-2026-088",
        lines: ["Version B: live bulletin", "Version A: superseded draft"],
        accent: colorCss,
        width: 640,
        height: 460,
        titleSize: 32
      });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.72), new THREE.MeshBasicMaterial({ map: tex }));
      screen.position.set(0, 1.24, 0.02);
      screen.rotation.x = -0.35;
      group.add(screen);
      addBox(group, 1.3, 0.06, 0.8, 0, 0.9, 0, std(0x1b2a38));
    } else {
      const box = addBox(group, 1.0, 1.1, 0.8, 0, 0.6, 0, std(0x102030));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.03, 8, 40), emissive(accent, 1));
      ring.position.y = 1.25;
      ring.rotation.x = Math.PI / 2;
      group.add(ring);
    }

    // Keep the artifact name readable in-world even from a distance.
    const labelTex = makeTexture(768, 128, (ctx, w, h) => {
      ctx.fillStyle = "rgba(4,12,21,0.9)";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = colorCss;
      ctx.fillRect(0, 0, 8, h);
      ctx.font = "600 30px Consolas, monospace";
      ctx.fillStyle = "#dff4ff";
      drawParagraph(ctx, evName.toUpperCase(), 26, 48, w - 52, 32, 2);
    });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.27), new THREE.MeshBasicMaterial({ map: labelTex, transparent: true }));
    label.position.set(0, 0.12, 0.62);
    group.add(label);

    return group;
  }


  // -----------------------------------------------------------------------
  // INTAKE / NEWSROOM
  // -----------------------------------------------------------------------
  function buildPedestal(root, x, z, accent, index) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    root.add(group);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 1.02, 0.34, 28),
      std(0x0a1a28, { metalness: 0.55, roughness: 0.35 })
    );
    base.position.y = 0.17;
    group.add(base);

    addBox(group, 1.34, 0.82, 1.18, 0, 0.74, 0, std(0x0d1e2e, { metalness: 0.35, roughness: 0.5 }));
    addBox(group, 1.56, 0.08, 1.38, 0, 1.17, 0, std(0x122a3d, { metalness: 0.5, roughness: 0.4 }));

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.024, 8, 48), emissive(accent, 1.2));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.22;
    group.add(ring);

    const plateTex = makeTexture(512, 128, (ctx, w, h) => {
      ctx.fillStyle = "#06121e";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#" + new THREE.Color(accent).getHexString();
      ctx.fillRect(0, 0, 8, h);
      ctx.font = "600 34px Consolas, monospace";
      ctx.fillStyle = "#dff4ff";
      ctx.fillText("EXHIBIT " + String(index + 1).padStart(2, "0"), 34, 56);
      ctx.font = "400 20px Consolas, monospace";
      ctx.fillStyle = "rgba(169,232,255,0.6)";
      ctx.fillText("INTAKE // VERIFIED SURFACE", 34, 92);
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.245), new THREE.MeshBasicMaterial({ map: plateTex, transparent: true }));
    plate.position.set(0, 0.78, 0.61);
    group.add(plate);

    return group;
  }

  function buildAssessmentTerminal(root, hit, colliders, x, z, accent, title, actionLabel) {
    const colorCss = "#" + new THREE.Color(accent).getHexString();
    const terminal = new THREE.Group();
    terminal.position.set(x, 0, z);
    root.add(terminal);

    addBox(terminal, 1.8, 0.18, 1.35, 0, 0.72, 0, std(0x102536, { metalness: 0.48, roughness: 0.36 }));
    addBox(terminal, 0.18, 0.62, 0.18, 0, 0.35, -0.2, std(0x1a2c39, { metalness: 0.55 }));
    addBox(terminal, 1.55, 1.05, 0.1, 0, 1.58, -0.34, std(0x07121d, { metalness: 0.55, emissive: accent, emissiveIntensity: 0.08 }));

    const isIntakeHint = actionLabel === "OPEN SEARCH LEAD";
    const screenTex = screenTexture({
      tag: isIntakeHint ? "EVIDENCE INTAKE // SEARCH SYSTEM" : "FIELD BUREAU // ASSESSMENT",
      title: title,
      lines: isIntakeHint
        ? ["Open the desk system to reveal your next search lead.", "Find and inspect the physical records around this room."]
        : ["Review evidence and enter your findings.", "Scoring is recorded in the case dossier."],
      footer: isIntakeHint ? "[ E ]  REVEAL NEXT SEARCH LEAD" : "[ E ]  OPEN INTERACTIVE CASE FILE",
      accent: colorCss,
      width: 900,
      height: 600,
      titleSize: 40
    });
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 0.92),
      new THREE.MeshBasicMaterial({ map: screenTex })
    );
    screen.position.set(0, 1.58, -0.275);
    terminal.add(screen);

    addBox(terminal, 0.78, 0.035, 0.3, 0, 0.83, 0.37, std(0x091522, { metalness: 0.42 }));
    const status = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.035, 0.035),
      emissive(accent, 1.5)
    );
    status.position.set(0.62, 0.83, 0.32);
    terminal.add(status);

    addHitPlane(root, hit, x, 1.58, z + 0.7, 0, 1.65, 1.15, {
      kind: isIntakeHint ? "intakeHint" : "dossier",
      label: actionLabel,
      hint: isIntakeHint ? "open the desk search system" : "open interactive assessment"
    });
    addCollider(colliders, x, z, 1.9, 1.5, 0.2);
    return terminal;
  }

  function buildEvidenceStation(root, hit, colliders, x, z, ev, accent, labMode, facingYaw) {
    const cat = catalogFor(activeCaseId);
    const code = (cat && cat.code) || metaFor(activeCaseId).code;
    const kind = (ev && ev.kind) || "document";
    const index = ev && typeof ev.index === "number" ? ev.index : 0;
    const yaw = typeof facingYaw === "number" ? facingYaw : 0;
    const frontX = Math.sin(yaw);
    const frontZ = Math.cos(yaw);

    if (!labMode) {
      const itemX = x + frontX * 0.58;
      const itemZ = z + frontZ * 0.58;
      const surfaceY = index === 3 ? 2.08 : 0.82;
      const artifact = buildArtifact(kind, accent, ev);
      const nameLabel = artifact.children[artifact.children.length - 1];
      if (nameLabel) {
        artifact.remove(nameLabel);
        nameLabel.geometry.dispose();
        if (nameLabel.material.map) nameLabel.material.map.dispose();
        nameLabel.material.dispose();
      }
      artifact.position.set(itemX, surfaceY - 0.17, itemZ);
      artifact.rotation.y = yaw;
      artifact.scale.setScalar(index === 3 ? 0.3 : 0.36);
      root.add(artifact);

      const folder = addBox(
        root,
        0.92,
        0.035,
        0.66,
        itemX - frontX * 0.12,
        surfaceY + 0.015,
        itemZ - frontZ * 0.12,
        std(index === 3 ? 0x26323a : 0x786447, { roughness: 0.88 })
      );
      folder.rotation.y = yaw;
      addHitPlane(root, hit, itemX, surfaceY + 0.42, itemZ, yaw, 1.35, 1.05, {
        kind: "evidence",
        evidence: ev,
        label: "SEARCH " + (ev.name || "EXHIBIT"),
        hint: "inspect the evidence"
      });
      return;
    }

    const pedestal = buildPedestal(root, x, z, accent, index);
    pedestal.rotation.y = yaw;

    const artifact = buildArtifact(kind, accent, ev);
    artifact.position.set(0, 1.25, 0);
    artifact.scale.setScalar(labMode ? 0.66 : 1);
    pedestal.add(artifact);

    if (labMode) {
      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.86, 0.94, 1.55, 28, 1, true),
        new THREE.MeshStandardMaterial({
          color: accent,
          transparent: true,
          opacity: 0.14,
          roughness: 0.12,
          metalness: 0.2,
          side: THREE.DoubleSide
        })
      );
      glass.position.y = 1.95;
      pedestal.add(glass);

      const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.03, 8, 40), emissive(accent, 1.4));
      topRing.position.y = 2.7;
      topRing.rotation.x = Math.PI / 2;
      pedestal.add(topRing);

      const scanRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.88, 0.016, 6, 40),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.8 })
      );
      scanRing.position.y = 1.45;
      scanRing.rotation.x = Math.PI / 2;
      pedestal.add(scanRing);

      animated.push((t) => {
        scanRing.position.y = 1.35 + (Math.sin(t * 1.5 + index) + 1) * 0.6;
        scanRing.material.opacity = 0.35 + (Math.sin(t * 2.4 + index) + 1) * 0.22;
        topRing.rotation.z = t * 0.6;
      });
    }

    const tag = labMode ? code + " // LAB SCAN " + String(index + 1).padStart(2, "0") : (ev && ev.zone) || code + " // EXHIBIT";
    const summaryLines = labMode
      ? [ev.labFinding || "No finding recorded."]
      : [ev.summary || "", "Open the reader for the full evidence detail."];

    const panelTex = screenTexture({
      tag: tag,
      title: ev.name,
      lines: summaryLines,
      footer: labMode ? "Scanner result derived from the intake artifact." : ev.labFinding,
      accent: "#" + new THREE.Color(accent).getHexString(),
      width: 1024,
      height: 640,
      titleSize: 38
    });

    const panelX = x + frontX * 0.92;
    const panelZ = z + frontZ * 0.92;
    const panelY = 3.42;
    const frame = addBox(
      root,
      3.05,
      1.72,
      0.1,
      panelX,
      panelY,
      panelZ,
      std(0x081725, { metalness: 0.4, roughness: 0.4, emissive: accent, emissiveIntensity: 0.07 })
    );
    frame.rotation.x = 0.1;
    frame.rotation.y = yaw;

    const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.92, 1.58), new THREE.MeshBasicMaterial({ map: panelTex }));
    panel.position.set(panelX + frontX * 0.06, panelY, panelZ + frontZ * 0.06);
    panel.rotation.x = 0.1;
    panel.rotation.y = yaw;
    root.add(panel);

    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.85),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.07,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    glow.position.set(panelX + frontX * 0.03, panelY, panelZ + frontZ * 0.03);
    glow.rotation.x = 0.1;
    glow.rotation.y = yaw;
    root.add(glow);

    addHitPlane(root, hit, x + frontX * 0.98, 1.95, z + frontZ * 0.98, yaw, 3.3, 3.1, {
      kind: labMode ? "lab" : "evidence",
      evidence: ev,
      label: (labMode ? "SCAN " : "INSPECT ") + (ev.name || "EXHIBIT"),
      hint: labMode ? "laboratory finding" : "full exhibit record"
    });

    addCollider(colliders, x, z, 2.4, 2.4, 0.18);
  }

  function buildNewsroom(key) {
    const cat = catalogFor(key) || {};
    const meta = metaFor(key);
    const accent = (cat && cat.themeHex) || meta.hex;
    const shell = buildRoomShell({
      width: 26,
      depth: 28,
      height: 5.4,
      accent: accent,
      wallColor: 0x293038,
      wallStyle: "office",
      floorColor: "#171b1d",
      grid: false,
      lightColor: 0xffe0b0,
      lightIntensity: 0.48,
      title: "EVIDENCE INTAKE // NEWSROOM",
      subtitle: ((cat && cat.code) || meta.code) + " // " + ((cat && cat.district) || meta.district)
    });
    const root = shell.root;
    const hit = [];
    const colliders = shell.colliders;

    const evs = (cat && cat.evidences) || [];
    const evidenceSpots = [
      { x: -10.4, z: -7.6, yaw: Math.PI / 2 },
      { x: 10.4, z: -7.6, yaw: -Math.PI / 2 },
      { x: -10.4, z: -1.2, yaw: Math.PI / 2 },
      { x: 11.9, z: 4.6, yaw: -Math.PI / 2 },
      { x: 10.4, z: -1.2, yaw: -Math.PI / 2 }
    ];

    // Editing bullpen along both side walls
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 2; i += 1) {
        addDesk(root, colliders, side * (shell.width / 2 - 2.6), -7.6 + i * 6.4, accent, i + (side > 0 ? 2 : 0));
      }
      addCabinet(root, colliders, side * (shell.width / 2 - 1.1), 4.6, accent);
      addPlant(root, colliders, side * (shell.width / 2 - 1.1), 9.4);
    });

    addWaterCooler(root, colliders, -shell.width / 2 + 1.1, 0.6);

    evs.forEach((ev, i) => {
      const spot = evidenceSpots[i % evidenceSpots.length];
      buildEvidenceStation(root, hit, colliders, spot.x, spot.z, ev, accent, false, spot.yaw);
    });

    // Central verification huddle table
    const table = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.2, 0.16, 40),
      std(0x26303a, { metalness: 0.35, roughness: 0.45 })
    );
    table.position.set(0, 0.78, 2.4);
    root.add(table);
    const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 0.78, 20), std(0x16232f));
    tableLeg.position.set(0, 0.39, 2.4);
    root.add(tableLeg);
    addCollider(colliders, 0, 2.4, 4.0, 4.0, 0.25);

    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const chair = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.55), std(0x16232f));
      seat.position.y = 0.48;
      chair.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.09), std(0x16232f));
      back.position.set(0, 0.76, 0.28);
      chair.add(back);
      chair.position.set(Math.sin(a) * 3.0, 0, 2.4 + Math.cos(a) * 3.0);
      chair.rotation.y = -a;
      root.add(chair);
    }

    // A wall of muted monitors in the bullpen
    for (let i = 0; i < 3; i += 1) {
      const tvTex = screenTexture({
        tag: "CIVIC FEED // RECORDED",
        title: ["18:02 feed transition", "18:04 revised advisory", "Press review queue"][i],
        lines: ["ARCHIVE MONITOR", "No live signal in intake"],
        accent: "#" + new THREE.Color(accent).getHexString(),
        width: 640,
        height: 380,
        titleSize: 30
      });
      const tv = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.36), new THREE.MeshBasicMaterial({ map: tvTex }));
      tv.position.set(-5.8 + i * 5.8, 3.28, shell.depth / 2 - 0.08);
      tv.rotation.y = Math.PI;
      root.add(tv);
      const tvFrame = addBox(root, 2.46, 1.5, 0.08, -5.8 + i * 5.8, 3.28, shell.depth / 2 - 0.14, std(0x08131e));
      tvFrame.rotation.y = 0;
    }

    addStageDoor(root, hit, "left", "CITY HUB", "Return to Aether City", "hub", accent, shell.width, shell.depth);
    addStageDoor(root, hit, "right", "FORENSIC LAB", "Scan exhibits for provenance", "lab", accent, shell.width, shell.depth);
    buildAssessmentTerminal(root, hit, colliders, 0, 7.6, accent, "Find the hidden intake exhibits", "OPEN SEARCH LEAD");

    scene.add(root);
    root.visible = false;

    return {
      key: key,
      stage: "newsroom",
      root: root,
      hitMeshes: hit,
      colliders: colliders,
      bounds: {
        minX: -shell.width / 2 + 0.68,
        maxX: shell.width / 2 - 0.68,
        minZ: -shell.depth / 2 + 0.68,
        maxZ: shell.depth / 2 - 0.68
      },
      spawn: { x: 0, z: shell.depth / 2 - 2.3, yaw: 0 }
    };
  }

  // -----------------------------------------------------------------------
  // FORENSIC LABORATORY
  // -----------------------------------------------------------------------
  function buildLab(key) {
    const cat = catalogFor(key) || {};
    const meta = metaFor(key);
    const accent = (cat && cat.themeHex) || meta.hex;
    const shell = buildRoomShell({
      width: 20,
      depth: 23,
      height: 5.1,
      accent: accent,
      wallColor: 0x26343b,
      wallStyle: "laboratory",
      floorColor: "#111c20",
      grid: false,
      lightColor: 0xd7efff,
      lightIntensity: 0.72,
      title: "FORENSIC LABORATORY",
      subtitle: ((cat && cat.code) || meta.code) + " // PROVENANCE // METADATA // CORROBORATION"
    });
    const root = shell.root;
    const hit = [];
    const colliders = shell.colliders;
    const evs = (cat && cat.evidences) || [];
    const evidenceSpots = [
      { x: -4.5, z: -8.5, yaw: Math.PI / 2 },
      { x: 4.5, z: 6.0, yaw: -Math.PI / 2 },
      { x: 0, z: -9.7, yaw: 0 },
      { x: -4.5, z: 6.0, yaw: Math.PI / 2 },
      { x: 4.5, z: -8.5, yaw: -Math.PI / 2 }
    ];
    evs.forEach((ev, i) => {
      const spot = evidenceSpots[i % evidenceSpots.length];
      buildEvidenceStation(root, hit, colliders, spot.x, spot.z, ev, accent, true, spot.yaw);
    });

    // Central scanning console
    const consoleGroup = new THREE.Group();
    consoleGroup.position.set(0, 0, 1.2);
    root.add(consoleGroup);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 2.1, 0.4, 44),
      std(0x0c1a26, { metalness: 0.6, roughness: 0.3 })
    );
    base.position.y = 0.2;
    consoleGroup.add(base);

    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.45, 0.12, 44),
      std(0x12293a, { metalness: 0.5, roughness: 0.4 })
    );
    deck.position.y = 0.92;
    consoleGroup.add(deck);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 1.0, 2.7, 32, 1, true),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.1,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    beam.position.y = 2.35;
    consoleGroup.add(beam);

    const holoTex = screenTexture({
      tag: "SCAN COMPARISON",
      title: "Provenance chain",
      lines: ["Source / container / claim", "Classify only against records", "Confidence is not evidence"],
      accent: "#" + new THREE.Color(accent).getHexString(),
      width: 900,
      height: 560,
      titleSize: 44
    });
    const holo = new THREE.Mesh(
      new THREE.PlaneGeometry(2.25, 1.38),
      new THREE.MeshBasicMaterial({ map: holoTex, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
    );
    holo.position.y = 2.28;
    consoleGroup.add(holo);

    const holoRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.025, 8, 64), emissive(accent, 1.4));
    holoRing.rotation.x = Math.PI / 2;
    holoRing.position.y = 1.02;
    consoleGroup.add(holoRing);

    animated.push((t) => {
      holoRing.rotation.z = t * 0.5;
      holo.position.y = 2.28 + Math.sin(t * 1.1) * 0.05;
      holo.rotation.y = Math.sin(t * 0.22) * 0.12;
      beam.material.opacity = 0.07 + (Math.sin(t * 1.6) + 1) * 0.025;
    });

    addCollider(colliders, 0, 1.2, 4.2, 4.2, 0.3);

    // Side benches, analyzers and racks
    [-1, 1].forEach((side) => {
      const benchX = side * (shell.width / 2 - 2.3);
      for (let i = 0; i < 2; i += 1) {
        addDesk(root, colliders, benchX, -7.4 + i * 6.8, accent, i + (side > 0 ? 2 : 0));
      }

      // Microscope-style analyzer
      const scope = new THREE.Group();
      scope.position.set(side * (shell.width / 2 - 1.35), 0, 0.4);
      root.add(scope);
      addBox(scope, 0.9, 0.12, 1.4, 0, 0.9, 0, std(0x1b2c3a, { metalness: 0.5 }));
      addBox(scope, 0.35, 0.7, 0.35, 0, 1.3, -0.2, std(0x0e1b26, { metalness: 0.6 }));
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 12), std(0x243b4d, { metalness: 0.8 }));
      lens.position.set(0, 1.55, 0.0);
      lens.rotation.x = 0.4;
      scope.add(lens);
      addCollider(colliders, side * (shell.width / 2 - 1.35), 0.4, 1.2, 1.8, 0.2);

      // Server rack
      const rack = new THREE.Group();
      rack.position.set(side * (shell.width / 2 - 1.1), 0, 7.0);
      root.add(rack);
      addBox(rack, 1.0, 2.2, 1.0, 0, 1.1, 0, std(0x0a1622, { metalness: 0.5 }));
      for (let i = 0; i < 8; i += 1) {
        addBox(rack, 0.8, 0.02, 0.02, 0, 0.35 + i * 0.2, 0.51, std(0x1c3042));
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), emissive(i % 3 ? accent : 0x5fd6a4, 1.4));
        led.position.set(-0.24, 0.35 + i * 0.2, 0.52);
        rack.add(led);
      }
      addCollider(colliders, side * (shell.width / 2 - 1.1), 7.0, 1.2, 1.2, 0.2);
      addPlant(root, colliders, side * (shell.width / 2 - 1.0), 10.6);
    });

    // Overhead examination rails distinguish the laboratory from the office wings.
    [-3.6, 3.6].forEach((x) => {
      addBox(root, 0.12, 0.12, 15.5, x, shell.height - 0.52, -0.3, std(0x203746, { metalness: 0.62 }));
      for (let i = 0; i < 3; i += 1) {
        const z = -5.8 + i * 5.2;
        addBox(root, 1.3, 0.1, 1.9, x, shell.height - 0.35, z, emissive(0xd7efff, 0.7));
      }
    });

    buildAssessmentTerminal(root, hit, colliders, 0, 6.3, accent, "Forensic assessment", "OPEN LAB ASSESSMENT");
    addStageDoor(root, hit, "left", "EVIDENCE INTAKE", "Review the original exhibits", "newsroom", accent, shell.width, shell.depth);
    addStageDoor(root, hit, "right", "WITNESS ROOM", "Take witness statements", "witness", accent, shell.width, shell.depth);

    scene.add(root);
    root.visible = false;

    return {
      key: key,
      stage: "lab",
      root: root,
      hitMeshes: hit,
      colliders: colliders,
      bounds: {
        minX: -shell.width / 2 + 0.68,
        maxX: shell.width / 2 - 0.68,
        minZ: -shell.depth / 2 + 0.68,
        maxZ: shell.depth / 2 - 0.68
      },
      spawn: { x: 0, z: shell.depth / 2 - 2.3, yaw: 0 }
    };
  }


  // -----------------------------------------------------------------------
  // WITNESS ROOM
  // -----------------------------------------------------------------------
  function buildWitnessBooth(root, hit, colliders, x, z, witness, accent) {
    const cat = catalogFor(activeCaseId);
    const code = (cat && cat.code) || metaFor(activeCaseId).code;
    const colorCss = "#" + new THREE.Color(accent).getHexString();
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    root.add(group);

    const dais = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.95, 0.26, 36),
      std(0x0b1a27, { metalness: 0.55, roughness: 0.35 })
    );
    dais.position.y = 0.13;
    group.add(dais);

    const table = addBox(group, 2.3, 0.1, 1.0, 0, 0.8, 0.1, std(0x1b2b38, { metalness: 0.4 }));
    addBox(group, 0.14, 0.78, 0.7, -0.9, 0.4, 0.1, std(0x122130));
    addBox(group, 0.14, 0.78, 0.7, 0.9, 0.4, 0.1, std(0x122130));

    const chair = addBox(group, 0.62, 0.12, 0.62, 0, 0.5, 0.9, std(0x122130));
    addBox(group, 0.62, 0.7, 0.1, 0, 0.86, 1.18, std(0x122130));

    // Holographic witness bust
    const bust = new THREE.Group();
    bust.position.set(0, 1.55, 0.15);
    group.add(bust);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 20, 20),
      new THREE.MeshStandardMaterial({
        color: accent,
        emissive: accent,
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.55,
        roughness: 0.3
      })
    );
    head.position.y = 0.55;
    bust.add(head);

    const shoulders = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({
        color: accent,
        emissive: accent,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.38,
        roughness: 0.4,
        side: THREE.DoubleSide
      })
    );
    shoulders.position.y = 0.02;
    shoulders.scale.set(1.25, 0.9, 0.7);
    bust.add(shoulders);

    const bustRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.012, 6, 48), emissive(accent, 1.4));
    bustRing.rotation.x = Math.PI / 2;
    bustRing.position.y = 0.06;
    bust.add(bustRing);

    const scanBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.9, 2.0, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.07,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    scanBeam.position.y = 0.5;
    bust.add(scanBeam);

    const scanLine = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.035),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    scanLine.rotation.x = -Math.PI / 2;
    scanLine.position.y = 0.1;
    bust.add(scanLine);

    animated.push((t) => {
      head.position.y = 0.55 + Math.sin(t * 1.4 + x) * 0.02;
      bustRing.rotation.z = t * 0.5;
      scanLine.position.y = 0.15 + (Math.sin(t * 1.6 + x) + 1) * 0.45;
      scanBeam.material.opacity = 0.05 + (Math.sin(t * 1.2) + 1) * 0.025;
    });

    // Dossier panel behind the booth
    const panelTex = screenTexture({
      tag: code + " // WITNESS " + (witness.tag || ""),
      title: witness.name,
      lines: [witness.role || "", witness.keyStatement || ""],
      footer: "BOUNDARY // " + (witness.boundary || ""),
      accent: colorCss,
      width: 1024,
      height: 700,
      titleSize: 42
    });
    addBox(root, 3.7, 2.25, 0.12, x, 2.95, z - 1.35, std(0x08141f, { metalness: 0.4, emissive: accent, emissiveIntensity: 0.06 }));
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(3.55, 2.1), new THREE.MeshBasicMaterial({ map: panelTex }));
    panel.position.set(x, 2.95, z - 1.28);
    root.add(panel);

    addHitPlane(root, hit, x, 2.0, z + 0.85, 0, 3.8, 3.1, {
      kind: "witness",
      witness: witness,
      label: "INTERVIEW " + witness.name,
      hint: "statement and boundary"
    });

    addCollider(colliders, x, z + 0.2, 3.2, 2.6, 0.3);
  }

  function buildWitnessRoom(key) {
    const cat = catalogFor(key) || {};
    const meta = metaFor(key);
    const accent = (cat && cat.themeHex) || meta.hex;
    const shell = buildRoomShell({
      width: 19,
      depth: 22,
      height: 4.8,
      accent: accent,
      wallColor: 0x17212b,
      wallStyle: "acoustic",
      floorColor: "#101316",
      grid: false,
      lightColor: 0xffdca8,
      lightIntensity: 0.34,
      title: "WITNESS ROOM",
      subtitle: ((cat && cat.code) || meta.code) + " // TESTIMONY // BOUNDARIES // CORROBORATION"
    });
    const root = shell.root;
    const hit = [];
    const colliders = shell.colliders;
    const witnesses = (cat && cat.witnesses) || [];

    // Two-way observation mirror
    const mirror = new THREE.Mesh(
      new THREE.PlaneGeometry(7.4, 2.2),
      new THREE.MeshStandardMaterial({
        color: 0x1a3a52,
        metalness: 0.85,
        roughness: 0.14,
        emissive: accent,
        emissiveIntensity: 0.08
      })
    );
    mirror.position.set(0, 3.2, -shell.depth / 2 + 0.08);
    root.add(mirror);

    const mirrorFrame = addBox(root, 7.9, 2.6, 0.12, 0, 3.2, -shell.depth / 2 + 0.03, std(0x0a1722, { metalness: 0.6 }));
    const mirrorLabel = makeTexture(1024, 128, (ctx, w, h) => {
      ctx.fillStyle = "rgba(4,12,20,0.92)";
      ctx.fillRect(0, 0, w, h);
      ctx.font = "600 26px Consolas, monospace";
      ctx.fillStyle = "rgba(169,232,255,0.7)";
      ctx.fillText("OBSERVATION // TWO-WAY MIRROR", 28, 52);
      ctx.fillStyle = "#" + new THREE.Color(accent).getHexString();
      ctx.font = "600 22px Consolas, monospace";
      ctx.fillText("RECORDING ACTIVE // CONSENT LOGGED", 28, 92);
    });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 0.75), new THREE.MeshBasicMaterial({ map: mirrorLabel, transparent: true }));
    label.position.set(0, 4.62, -shell.depth / 2 + 0.1);
    root.add(label);

    // Acoustic panels on the entry wall and flanks
    for (let i = 0; i < 8; i += 1) {
      const px = -8 + i * 2.3;
      addBox(root, 1.9, 1.15, 0.1, px, 1.9, shell.depth / 2 - 0.07, std(0x0c1924, { roughness: 0.95 }));
    }
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 5; i += 1) {
        addBox(
          root,
          0.1,
          1.3,
          1.7,
          side * (shell.width / 2 - 0.08),
          2.1,
          -6.4 + i * 3.4,
          std(0x0c1924, { roughness: 0.95 })
        );
      }
    });
    for (let i = 0; i < 5; i += 1) {
      addBox(root, 8.5, 0.14, 0.58, 0, shell.height - 0.32, -7.2 + i * 3.5, std(0x0b1722, { roughness: 0.92 }));
    }

    if (witnesses.length === 1) {
      buildWitnessBooth(root, hit, colliders, 0, -3.4, witnesses[0], accent);
    } else {
      witnesses.slice(0, 2).forEach((w, i) => {
        buildWitnessBooth(root, hit, colliders, i === 0 ? -4.4 : 4.4, -3.4, w, accent);
      });
    }

    if (!witnesses.length) {
      const emptyTex = screenTexture({
        tag: "WITNESS LINK",
        title: "No witness dossiers synced",
        lines: ["Open the case file to load witness records."],
        accent: "#" + new THREE.Color(accent).getHexString(),
        width: 900,
        height: 520
      });
      const empty = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.95), new THREE.MeshBasicMaterial({ map: emptyTex }));
      empty.position.set(0, 3.0, -shell.depth / 2 + 0.1);
      root.add(empty);
    }

    // Interview table lamps
    [-4.4, 4.4].forEach((x) => {
      const lamp = new THREE.PointLight(0xffe6b0, 0.55, 9);
      lamp.position.set(x, 3.9, -3.0);
      root.add(lamp);
    });

    addStageDoor(root, hit, "left", "FORENSIC LAB", "Return to the scanner pods", "lab", accent, shell.width, shell.depth);
    addStageDoor(root, hit, "right", "AI ANALYSIS CENTRE", "Audit machine claims", "ai", accent, shell.width, shell.depth);
    buildAssessmentTerminal(root, hit, colliders, 0, 5.5, accent, "Witness assessment", "OPEN WITNESS ASSESSMENT");

    scene.add(root);
    root.visible = false;

    return {
      key: key,
      stage: "witness",
      root: root,
      hitMeshes: hit,
      colliders: colliders,
      bounds: {
        minX: -shell.width / 2 + 0.68,
        maxX: shell.width / 2 - 0.68,
        minZ: -shell.depth / 2 + 0.68,
        maxZ: shell.depth / 2 - 0.68
      },
      spawn: { x: 0, z: shell.depth / 2 - 2.3, yaw: 0 }
    };
  }

  // -----------------------------------------------------------------------
  // AI ANALYSIS CENTRE
  // -----------------------------------------------------------------------
  function buildAiCentre(key) {
    const cat = catalogFor(key) || {};
    const meta = metaFor(key);
    const accent = (cat && cat.themeHex) || meta.hex;
    const shell = buildRoomShell({
      width: 24,
      depth: 27,
      height: 6.5,
      accent: accent,
      wallColor: 0x121d2b,
      wallStyle: "command",
      floorColor: "#080f19",
      grid: true,
      lightColor: 0xb9e8ff,
      lightIntensity: 0.52,
      title: "AI ANALYSIS CENTRE",
      subtitle: ((cat && cat.code) || meta.code) + " // CLAIMS // CONFIDENCE // CAVEATS"
    });
    const root = shell.root;
    const hit = [];
    const colliders = shell.colliders;
    const claims = (cat && cat.aiClaims) || [];

    // Core
    const core = new THREE.Group();
    core.position.set(0, 0, -1.6);
    root.add(core);

    const canopy = new THREE.Mesh(
      new THREE.TorusGeometry(5.9, 0.08, 12, 96),
      emissive(accent, 0.9)
    );
    canopy.position.set(0, shell.height - 0.66, -1.6);
    canopy.rotation.x = Math.PI / 2;
    root.add(canopy);
    const canopyInner = new THREE.Mesh(
      new THREE.TorusGeometry(4.9, 0.025, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.6 })
    );
    canopyInner.position.copy(canopy.position);
    canopyInner.rotation.x = Math.PI / 2;
    root.add(canopyInner);

    const dais = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.9, 0.4, 48),
      std(0x0a1726, { metalness: 0.6, roughness: 0.3 })
    );
    dais.position.y = 0.2;
    core.add(dais);

    const brain = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.35, 2),
      new THREE.MeshStandardMaterial({
        color: 0x0c2a40,
        emissive: accent,
        emissiveIntensity: 0.85,
        wireframe: true,
        transparent: true,
        opacity: 0.9
      })
    );
    brain.position.y = 2.6;
    core.add(brain);

    const inner = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 24, 24),
      new THREE.MeshStandardMaterial({
        color: accent,
        emissive: accent,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.22,
        roughness: 0.2
      })
    );
    inner.position.y = 2.6;
    core.add(inner);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.56, side: THREE.DoubleSide });
    const coreRings = [];
    [1.9, 2.5, 3.1].forEach((r, idx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 8, 80), ringMat);
      ring.position.y = 2.6;
      ring.rotation.x = Math.PI / 2 + idx * 0.28;
      core.add(ring);
      coreRings.push(ring);
    });

    core.add(new THREE.PointLight(accent, 0.85, 20));

    animated.push((t) => {
      brain.rotation.y = t * 0.24;
      brain.rotation.x = Math.sin(t * 0.3) * 0.25;
      inner.scale.setScalar(1 + Math.sin(t * 1.4) * 0.05);
      coreRings[0].rotation.z = t * 0.42;
      coreRings[1].rotation.z = -t * 0.3;
      coreRings[2].rotation.z = t * 0.2;
    });

    addCollider(colliders, 0, -1.6, 5.4, 5.4, 0.4);

    // Claim pillars left and right
    const slots = [
      { x: -6.3, z: -6.4, rot: Math.PI / 2 - 0.52 },
      { x: -6.3, z: 0.4, rot: Math.PI / 2 - 0.52 },
      { x: 6.3, z: -6.4, rot: -Math.PI / 2 + 0.52 },
      { x: 6.3, z: 0.4, rot: -Math.PI / 2 + 0.52 }
    ];

    claims.slice(0, 4).forEach((claim, i) => {
      const slot = slots[i];
      const colorCss = "#" + new THREE.Color(accent).getHexString();

      const plinth = addBox(root, 1.5, 0.35, 1.5, slot.x, 0.18, slot.z, std(0x0a1826, { metalness: 0.5 }));
      const column = addBox(root, 1.0, 3.0, 1.0, slot.x, 1.85, slot.z, std(0x0c1c2a, { metalness: 0.35 }));
      const crown = addBox(root, 1.2, 0.12, 1.2, slot.x, 3.4, slot.z, emissive(accent, 0.6));

      const tex = screenTexture({
        tag: claim.code || "AI STATEMENT",
        title: claim.title,
        lines: [claim.confidence || "", claim.caveat || ""],
        footer: "CLASSIFICATION // " + (claim.ruling || "UNVERIFIED"),
        accent: colorCss,
        width: 1024,
        height: 640,
        titleSize: 34
      });

      const nx = Math.sin(slot.rot);
      const nz = Math.cos(slot.rot);

      const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 1.72), new THREE.MeshBasicMaterial({ map: tex }));
      panel.position.set(slot.x + nx * 0.62, 2.15, slot.z + nz * 0.62);
      panel.rotation.y = slot.rot;
      root.add(panel);

      const panelFrame = addBox(root, 2.95, 1.9, 0.08, slot.x + nx * 0.56, 2.15, slot.z + nz * 0.56, std(0x081522));
      panelFrame.rotation.y = slot.rot;

      addHitPlane(
        root,
        hit,
        slot.x + nx * 1.08,
        2.1,
        slot.z + nz * 1.08,
        slot.rot,
        2.9,
        2.0,
        {
          kind: "ai",
          claim: claim,
          label: "AUDIT " + (claim.code || "AI CLAIM"),
          hint: claim.confidence || ""
        }
      );

      addCollider(colliders, slot.x, slot.z, 1.7, 1.7, 0.2);
    });

    if (!claims.length) {
      const emptyTex = screenTexture({
        tag: "AI LINK",
        title: "No AI claims synced",
        lines: ["Open the case file to load the audit statements."],
        accent: "#" + new THREE.Color(accent).getHexString(),
        width: 900,
        height: 520
      });
      const empty = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.95), new THREE.MeshBasicMaterial({ map: emptyTex }));
      empty.position.set(0, 3.2, -shell.depth / 2 + 0.1);
      root.add(empty);
    }

    // Data columns flanking the entry
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 3; i += 1) {
        const col = addBox(
          root,
          1.2,
          2.4 + i * 0.3,
          1.2,
          side * (shell.width / 2 - 1.4),
          0.2,
          5.6 + i * 1.5,
          std(0x0a1522, { metalness: 0.5 })
        );
        for (let j = 0; j < 5; j += 1) {
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), emissive(j % 2 ? accent : 0x5fd6a4, 1.4));
          led.position.set(side * (shell.width / 2 - 1.4) - 0.4 + j * 0.2, 0.7, 5.6 + i * 1.5 + 0.61);
          root.add(led);
        }
        addCollider(colliders, side * (shell.width / 2 - 1.4), 5.6 + i * 1.5, 1.5, 1.5, 0.2);
      }
    });

    addStageDoor(root, hit, "left", "WITNESS ROOM", "Review statements and boundaries", "witness", accent, shell.width, shell.depth);
    addStageDoor(root, hit, "right", "VERDICT CHAMBER", "Deliver the evidence-bound conclusion", "verdict", accent, shell.width, shell.depth);
    buildAssessmentTerminal(root, hit, colliders, 0, 8.0, accent, "AI claim audit", "OPEN AI ASSESSMENT");

    scene.add(root);
    root.visible = false;

    return {
      key: key,
      stage: "ai",
      root: root,
      hitMeshes: hit,
      colliders: colliders,
      bounds: {
        minX: -shell.width / 2 + 0.68,
        maxX: shell.width / 2 - 0.68,
        minZ: -shell.depth / 2 + 0.68,
        maxZ: shell.depth / 2 - 0.68
      },
      spawn: { x: 0, z: shell.depth / 2 - 2.3, yaw: 0 }
    };
  }

  // -----------------------------------------------------------------------
  // VERDICT CHAMBER
  // -----------------------------------------------------------------------
  function buildVerdictRoom(key) {
    const cat = catalogFor(key) || {};
    const meta = metaFor(key);
    const accent = (cat && cat.themeHex) || meta.hex;
    const colorCss = "#" + new THREE.Color(accent).getHexString();
    const shell = buildRoomShell({
      width: 27,
      depth: 24,
      height: 7,
      accent: accent,
      wallColor: 0x28251f,
      wallStyle: "civic",
      floorColor: "#171512",
      grid: false,
      lightColor: 0xffe8c4,
      lightIntensity: 0.58,
      title: "VERDICT CHAMBER",
      subtitle: ((cat && cat.code) || meta.code) + " // EVIDENCE-BOUND CONCLUSION"
    });
    const root = shell.root;
    const hit = [];
    const colliders = shell.colliders;
    const verdict = (cat && cat.verdict) || null;

    // Circular judgment table
    const tableGroup = new THREE.Group();
    tableGroup.position.set(0, 0, -1.2);
    root.add(tableGroup);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(2.8, 3.1, 0.36, 52),
      std(0x0c1724, { metalness: 0.55, roughness: 0.35 })
    );
    base.position.y = 0.18;
    tableGroup.add(base);

    const table = new THREE.Mesh(
      new THREE.CylinderGeometry(2.55, 2.65, 0.16, 52),
      std(0x1a2a38, { metalness: 0.35, roughness: 0.45 })
    );
    table.position.y = 0.92;
    tableGroup.add(table);

    const sealRing = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.03, 8, 72), emissive(accent, 1.2));
    sealRing.rotation.x = Math.PI / 2;
    sealRing.position.y = 1.01;
    tableGroup.add(sealRing);

    const holoTex = screenTexture({
      tag: (cat && cat.code ? cat.code : "CASE") + " // VERDICT",
      title: "Your evidence-based ruling",
      lines: ["Review the case record before deciding.", "Classify each claim and explain your evidence."],
      footer: "PRESS E // SUBMIT YOUR RULING",
      accent: colorCss,
      width: 1200,
      height: 700,
      titleSize: 44
    });
    const holo = new THREE.Mesh(
      new THREE.PlaneGeometry(4.0, 2.34),
      new THREE.MeshBasicMaterial({ map: holoTex, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
    );
    holo.position.set(0, 2.55, 0.05);
    tableGroup.add(holo);

    const holoFrame = addBox(tableGroup, 4.25, 2.55, 0.08, 0, 2.55, -0.04, std(0x081522, { metalness: 0.4 }));
    holoFrame.material.emissive = new THREE.Color(accent);
    holoFrame.material.emissiveIntensity = 0.08;

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 2.1, 1.4, 40, 1, true),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.08,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    beam.position.y = 1.7;
    tableGroup.add(beam);

    animated.push((t) => {
      sealRing.rotation.z = t * 0.16;
      holo.position.y = 2.55 + Math.sin(t * 0.8) * 0.035;
      beam.material.opacity = 0.05 + (Math.sin(t * 1.2) + 1) * 0.02;
    });

    addCollider(colliders, 0, -1.2, 5.8, 5.8, 0.4);

    addHitPlane(root, hit, 0, 2.0, 1.9, 0, 4.6, 3.2, {
      kind: "verdict",
      label: "SUBMIT YOUR VERDICT",
      hint: "classify claims and cite the evidence"
    });

    // Findings along the back wall, split left and right of the bench
    const findings = (verdict && verdict.findings) || [];
    findings.slice(0, 4).forEach((finding, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const x = side * 6.2;
      const y = 2.4 + row * 1.35;
      const tex = screenTexture({
        tag: "FINDING " + String(i + 1).padStart(2, "0"),
        title: finding,
        lines: [],
        accent: colorCss,
        width: 1024,
        height: 360,
        titleSize: 34
      });
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 1.25), new THREE.MeshBasicMaterial({ map: tex }));
      panel.position.set(x, y, -shell.depth / 2 + 0.1);
      root.add(panel);
      addBox(root, 4.05, 1.4, 0.1, x, y, -shell.depth / 2 + 0.04, std(0x08131f));
    });

    // Judgment bench and civic seal
    const bench = addBox(root, 10, 1.15, 1.4, 0, 0.58, -shell.depth / 2 + 1.4, std(0x1c2836, { metalness: 0.3, roughness: 0.5 }));
    addBox(root, 10.2, 0.12, 1.7, 0, 1.2, -shell.depth / 2 + 1.35, std(0x28394a, { metalness: 0.4 }));
    addCollider(colliders, 0, -shell.depth / 2 + 1.4, 10.4, 1.8, 0.25);

    const seal = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.05, 10, 64), emissive(accent, 1.1));
    seal.position.set(0, 2.9, -shell.depth / 2 + 0.12);
    root.add(seal);
    const sealStar = new THREE.Mesh(new THREE.CircleGeometry(0.72, 5), emissive(accent, 0.5));
    sealStar.position.set(0, 2.9, -shell.depth / 2 + 0.1);
    root.add(sealStar);

    // Tall colonnade and a continuous lintel give the verdict room a civic-hall silhouette.
    [-1, 1].forEach((side) => {
      [-4.3, 3.8].forEach((z) => {
        const x = side * 11.1;
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.52, 5.6, 12),
          std(0x5a4a32, { metalness: 0.35, roughness: 0.6 })
        );
        shaft.position.set(x, 2.8, z);
        root.add(shaft);
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.7, 0.76, 0.24, 12),
          std(0x8e7449, { metalness: 0.45, roughness: 0.45 })
        );
        base.position.set(x, 0.12, z);
        root.add(base);
        const capital = new THREE.Mesh(
          new THREE.CylinderGeometry(0.72, 0.56, 0.3, 12),
          std(0x8e7449, { metalness: 0.45, roughness: 0.45 })
        );
        capital.position.set(x, 5.65, z);
        root.add(capital);
        addCollider(colliders, x, z, 1.3, 1.3, 0.25);
      });
    });
    addBox(root, 23.2, 0.24, 0.36, 0, shell.height - 0.32, -0.25, std(0x443a2b, { metalness: 0.38, roughness: 0.55 }));

    // Gallery seating strips
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 3; i += 1) {
        const benchRow = addBox(root, 2.6, 0.42, 0.7, side * 7.6, 0.5, 2.4 + i * 1.6, std(0x14202c));
        addBox(root, 2.6, 0.55, 0.12, side * 7.6, 0.9, 2.4 + i * 1.6 + 0.32, std(0x14202c));
      }
    });

    addStageDoor(root, hit, "left", "AI ANALYSIS CENTRE", "Return to the claim audit", "ai", accent, shell.width, shell.depth);
    addStageDoor(root, hit, "right", "CITY HUB", "Close the case and return to Aether City", "hub", accent, shell.width, shell.depth);

    scene.add(root);
    root.visible = false;

    return {
      key: key,
      stage: "verdict",
      root: root,
      hitMeshes: hit,
      colliders: colliders,
      bounds: {
        minX: -shell.width / 2 + 0.68,
        maxX: shell.width / 2 - 0.68,
        minZ: -shell.depth / 2 + 0.68,
        maxZ: shell.depth / 2 - 0.68
      },
      spawn: { x: 0, z: shell.depth / 2 - 2.3, yaw: 0 }
    };
  }

  function buildStageRoom(key, stage) {
    switch (stage) {
      case "newsroom":
        return buildNewsroom(key);
      case "lab":
        return buildLab(key);
      case "witness":
        return buildWitnessRoom(key);
      case "ai":
        return buildAiCentre(key);
      case "verdict":
        return buildVerdictRoom(key);
      default:
        return buildNewsroom(key);
    }
  }
})();

