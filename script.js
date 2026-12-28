(function () {
  "use strict";

  var CONFIG = window.SITE_CONFIG || {};
  var HAS_SDK = typeof window.supabase !== "undefined" && window.supabase && typeof window.supabase.createClient === "function";
  var REMOTE = Boolean(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey && HAS_SDK);

  var COLORS = [
    "#000000", "#ffffff", "#9ca3af", "#ef4444", "#f97316", "#f59e0b",
    "#fde047", "#22c55e", "#14b8a6", "#38bdf8", "#3b82f6", "#6366f1",
    "#a855f7", "#ec4899", "#92400e", "#f9a8d4"
  ];
  var STORAGE_LOCAL = "pixel-local-data";
  var STORAGE_PSEUDO = "pixel-pseudo";
  var STORAGE_SESSION = "pixel-account";
  var STORAGE_FLASH = "pixel-flash";
  var MIN_SCALE = 3;
  var MAX_SCALE = 96;
  var DEFAULT_SCALE = 24;
  var MAX_COORD = 1000000;
  var FLUSH_DELAY = 250;

  function $(sel) {
    return document.querySelector(sel);
  }

  function storageGet(key) {
    try {
      return localStorage.getItem(key);
    } catch (err) {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (err) {
      /* stockage indisponible : on ignore */
    }
  }

  function storageRemove(key) {
    try {
      localStorage.removeItem(key);
    } catch (err) {
      /* stockage indisponible : on ignore */
    }
  }

  function readStoredAccount() {
    if (!REMOTE) return null;
    var raw = storageGet(STORAGE_SESSION);
    if (!raw) return null;
    try {
      var a = JSON.parse(raw);
      if (!a || typeof a.token !== "string" || typeof a.username !== "string" || typeof a.account_id !== "string") return null;
      return {
        token: a.token,
        username: a.username,
        account_id: a.account_id,
        is_admin: Boolean(a.is_admin)
      };
    } catch (err) {
      return null;
    }
  }

  var canvas = $("#canvas");
  var ctx = canvas.getContext("2d");
  var wrap = $("#canvas-wrap");
  var paletteEl = $("#palette");
  var customColorEl = $("#custom-color");
  var eraserBtn = $("#eraser");
  var selectBtn = $("#select-tool");
  var selBar = $("#selection-bar");
  var selSwatch = $("#selection-swatch");
  var selCount = $("#selection-count");
  var selColorBtn = $("#selection-color");
  var selDeleteBtn = $("#selection-delete");
  var selCancelBtn = $("#selection-cancel");
  var pseudoBtn = $("#pseudo-btn");
  var zoomLabel = $("#zoom-label");
  var zoomInBtn = $("#zoom-in");
  var zoomOutBtn = $("#zoom-out");
  var resetViewBtn = $("#reset-view");
  var statusEl = $("#status");
  var tipEl = $("#tip");
  var modal = $("#account-modal");
  var accountForm = $("#account-form");
  var accountTitle = $("#account-title");
  var accountText = $("#account-text");
  var accountTabs = $("#account-tabs");
  var accountUsername = $("#account-username");
  var accountPasswordField = $("#account-password-field");
  var accountPassword = $("#account-password");
  var accountError = $("#account-error");
  var accountCancel = $("#account-cancel");
  var accountSubmit = $("#account-submit");
  var profileModal = $("#profile-modal");
  var profileName = $("#profile-name");
  var profileBadge = $("#profile-badge");
  var profileText = $("#profile-text");
  var profileLogout = $("#profile-logout");
  var profileClose = $("#profile-close");
  var toastEl = $("#toast");
  var platformMenu = $("#platform-menu");
  var menuAccountBtn = $("#menu-account");
  var menuBtn = $("#menu-btn");
  var appEl = $("#app");
  var chatView = $("#chat-view");
  var chatJoin = $("#chat-join");
  var chatRoom = $("#chat-room");
  var chatForm = $("#chat-form");
  var chatTabs = $("#chat-tabs");
  var chatTitle = $("#chat-title");
  var chatText = $("#chat-text");
  var chatName = $("#chat-name");
  var chatCode = $("#chat-code");
  var chatError = $("#chat-error");
  var chatSubmit = $("#chat-submit");
  var chatRoomName = $("#chat-room-name");
  var chatAlias = $("#chat-alias");
  var chatMessages = $("#chat-messages");
  var chatEmpty = $("#chat-empty");
  var chatLeave = $("#chat-leave");
  var chatSendForm = $("#chat-send-form");
  var chatInput = $("#chat-input");
  var chatSend = $("#chat-send");
  var chatRecent = $("#chat-recent");
  var chatRecentList = $("#chat-recent-list");
  var boardView = $("#board-view");
  var boardWrap = $("#board-wrap");
  var boardCanvas = $("#board-canvas");
  var bctx = boardCanvas.getContext("2d");
  var boardStatus = $("#board-status");
  var boardTools = $("#board-tools");
  var boardModal = $("#board-modal");
  var boardForm = $("#board-form");
  var boardModalTitle = $("#board-modal-title");
  var boardModalText = $("#board-modal-text");
  var boardPhotoFields = $("#board-photo-fields");
  var boardPhotoFile = $("#board-photo-file");
  var boardPhotoLabel = $("#board-photo-label");
  var boardPhotoPreview = $("#board-photo-preview");
  var boardPostitFields = $("#board-postit-fields");
  var boardPostitText = $("#board-postit-text");
  var boardPostitColors = $("#board-postit-colors");
  var boardLetterFields = $("#board-letter-fields");
  var boardLetterTo = $("#board-letter-to");
  var boardLetterNoFriends = $("#board-letter-nofriends");
  var boardLetterText = $("#board-letter-text");
  var boardAudioFields = $("#board-audio-fields");
  var boardAudioFileFields = $("#board-audio-file-fields");
  var boardAudioFile = $("#board-audio-file");
  var boardAudioLabel = $("#board-audio-label");
  var boardMicFields = $("#board-mic-fields");
  var boardMicBtn = $("#board-mic-btn");
  var boardMicState = $("#board-mic-state");
  var boardAudioPreview = $("#board-audio-preview");
  var boardRotationField = $("#board-rotation-field");
  var boardRotation = $("#board-rotation");
  var boardRotationLabel = $("#board-rotation-label");
  var boardRotationRandom = $("#board-rotation-random");
  var boardModalError = $("#board-modal-error");
  var boardCancel = $("#board-cancel");
  var boardSubmit = $("#board-submit");
  var boardViewModal = $("#board-view-modal");
  var boardViewTitle = $("#board-view-title");
  var boardViewMeta = $("#board-view-meta");
  var boardViewImage = $("#board-view-image");
  var boardViewText = $("#board-view-text");
  var boardViewSoundLabel = $("#board-view-sound-label");
  var boardViewAudio = $("#board-view-audio");
  var boardViewDelete = $("#board-view-delete");
  var boardViewClose = $("#board-view-close");
  var menuFriends = $("#menu-friends");
  var friendAuth = $("#friend-auth");
  var friendSearchForm = $("#friend-search-form");
  var friendSearchInput = $("#friend-search-input");
  var friendSearchResults = $("#friend-search-results");
  var friendLists = $("#friend-lists");
  var friendIncoming = $("#friend-incoming");
  var friendOutgoing = $("#friend-outgoing");
  var friendFriends = $("#friend-friends");
  var htmlView = $("#html-view");
  var htmlViewerLogo = $("#html-viewer-logo");
  var htmlViewerTitle = $("#html-viewer-title");
  var htmlViewerMeta = $("#html-viewer-meta");
  var htmlQuit = $("#html-quit");
  var htmlFrame = $("#html-frame");
  var creativityView = $("#creativity-view");
  var creativityGrid = $("#creativity-grid");
  var creativityEmpty = $("#creativity-empty");
  var creativityCount = $("#creativity-count");
  var creativityRefresh = $("#creativity-refresh");
  var expNewBtn = $("#exp-new");
  var expModal = $("#exp-modal");
  var expForm = $("#exp-form");
  var expName = $("#exp-name");
  var expLogoFile = $("#exp-logo-file");
  var expLogoLabel = $("#exp-logo-label");
  var expLogoPreview = $("#exp-logo-preview");
  var expHtmlFile = $("#exp-html-file");
  var expHtmlLabel = $("#exp-html-label");
  var expError = $("#exp-error");
  var expCancel = $("#exp-cancel");
  var expSubmit = $("#exp-submit");
  var homeSearchForm = $("#home-search-form");
  var homeSearchInput = $("#home-search-input");
  var homeSearchResults = $("#home-search-results");
  var openCreativityBtn = $("#open-creativity");
  var sideToggle = $("#side-toggle");
  var sidePanel = $("#side-panel");
  var sideOverlay = $("#side-overlay");
  var sideClose = $("#side-close");
  var sideCreativity = $("#side-creativity");
  var sideAccount = $("#side-account");
  var sideAccountLabel = $("#side-account-label");
  var sideFriends = $("#side-friends");
  var waypointToggle = $("#waypoint-toggle");
  var waypointPanel = $("#waypoint-panel");
  var waypointClose = $("#waypoint-close");
  var waypointForm = $("#waypoint-form");
  var waypointLabel = $("#waypoint-label");
  var waypointSubmit = $("#waypoint-submit");
  var waypointList = $("#waypoint-list");
  var pixelStatsMe = $("#pixel-stats-me");
  var pixelStatsTop = $("#pixel-stats-top");
  var menuBadge = $("#menu-badge");
  var sideFriendsBadge = $("#side-friends-badge");
  var profilePasswordToggle = $("#profile-password-toggle");
  var passwordForm = $("#password-form");
  var passwordOld = $("#password-old");
  var passwordNew = $("#password-new");
  var passwordError = $("#password-error");
  var passwordCancel = $("#password-cancel");
  var passwordSubmit = $("#password-submit");
  var boardReactionsEl = $("#board-reactions");
  var reactHeart = $("#react-heart");
  var reactHeartCount = $("#react-heart-count");
  var reactThumb = $("#react-thumb");
  var reactThumbCount = $("#react-thumb-count");

  var state = {
    pixels: new Map(),
    cam: { x: 0, y: 0, scale: DEFAULT_SCALE },
    tool: "paint",
    sel: null,
    color: COLORS[3],
    pseudo: storageGet(STORAGE_PSEUDO) || "",
    account: readStoredAccount(),
    accountMode: "signup",
    viewW: 0,
    viewH: 0,
    viewInit: false,
    pointerInside: false,
    spaceDown: false,
    gesture: null,
    pending: new Map(),
    pendingDeletes: new Set(),
    flushTimer: null,
    flushRetry: null,
    saveTimer: null,
    client: null,
    pendingPlatform: "",
    chat: {
      mode: "create",
      room: null,
      alias: "",
      lastId: 0,
      pollBusy: false,
      pollTimer: null,
      sending: false
    },
    board: {
      items: new Map(),
      order: [],
      images: {},
      cam: { x: 0, y: 0, scale: 1 },
      viewW: 0,
      viewH: 0,
      viewInit: false,
      tool: "move",
      pointerInside: false,
      hoverHit: false,
      gesture: null,
      draft: null,
      hoverId: "",
      spaceDown: false,
      pollTimer: null,
      pollBusy: false,
      compose: null,
      viewItem: null,
      playingId: null,
      status: REMOTE ? "connecting" : "local"
    },
    html: {
      pages: [],
      pagesLoaded: false,
      current: null,
      backTo: "menu"
    },
    exp: {
      logoData: "",
      htmlFile: null
    },
    sideOpen: false,
    homeSearchTimer: null,
    waypoints: {
      items: new Map(),
      panelOpen: false
    },
    notif: {
      incoming: 0,
      timer: null,
      busy: false
    },
    status: REMOTE ? "connecting" : "local"
  };

  var active = new Map();
  var rafId = 0;
  var toastTimer = null;

  function keyOf(x, y) {
    return x + "," + y;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function requestDraw() {
    if (rafId) return;
    rafId = requestAnimationFrame(function () {
      rafId = 0;
      draw();
    });
  }

  /* ---------- Affichage ---------- */

  function resizeCanvas() {
    var rect = wrap.getBoundingClientRect();
    var dpr = window.devicePixelRatio || 1;
    state.viewW = rect.width;
    state.viewH = rect.height;
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    canvas.style.width = rect.width + "px";
    canvas.style.height = rect.height + "px";
    if (!state.viewInit && rect.width > 0 && rect.height > 0) {
      state.viewInit = true;
      state.cam.x = rect.width / 2;
      state.cam.y = rect.height / 2;
    }
    updateZoomLabel();
    requestDraw();
  }

  function draw() {
    var dpr = window.devicePixelRatio || 1;
    var w = state.viewW;
    var h = state.viewH;
    if (!w || !h) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#0b0b0d";
    ctx.fillRect(0, 0, w, h);

    var s = state.cam.scale;
    var ox = state.cam.x;
    var oy = state.cam.y;
    var minX = Math.floor((0 - ox) / s);
    var maxX = Math.floor((w - ox) / s);
    var minY = Math.floor((0 - oy) / s);
    var maxY = Math.floor((h - oy) / s);

    // Grille
    if (s >= 6) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var gx = minX; gx <= maxX + 1; gx++) {
        var lx = Math.round(ox + gx * s) + 0.5;
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, h);
      }
      for (var gy = minY; gy <= maxY + 1; gy++) {
        var ly = Math.round(oy + gy * s) + 0.5;
        ctx.moveTo(0, ly);
        ctx.lineTo(w, ly);
      }
      ctx.stroke();
    }

    // Axes du point (0, 0)
    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    var ax = Math.round(ox) + 0.5;
    var ay = Math.round(oy) + 0.5;
    if (ax >= 0 && ax <= w) {
      ctx.moveTo(ax, 0);
      ctx.lineTo(ax, h);
    }
    if (ay >= 0 && ay <= h) {
      ctx.moveTo(0, ay);
      ctx.lineTo(w, ay);
    }
    ctx.stroke();

    // Pixels
    state.pixels.forEach(function (p) {
      if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) return;
      ctx.fillStyle = p.color;
      ctx.fillRect(ox + p.x * s, oy + p.y * s, s, s);
    });

    // Repères partagés
    drawWaypoints(ox, oy, s, w, h);

    // Sélection en cours
    if (state.sel) {
      var sx = ox + state.sel.x0 * s;
      var sy = oy + state.sel.y0 * s;
      var sw = (state.sel.x1 - state.sel.x0 + 1) * s;
      var sh = (state.sel.y1 - state.sel.y0 + 1) * s;
      ctx.fillStyle = "rgba(56, 189, 248, 0.2)";
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
      ctx.lineWidth = Math.max(1, Math.min(2, s / 12));
      ctx.strokeRect(sx + 0.5, sy + 0.5, Math.max(1, sw - 1), Math.max(1, sh - 1));
    }

    // Aperçu de la case sous le curseur
    if (state.pointerInside && !state.gesture && s >= 3) {
      var c = cellAt(state.pointerX, state.pointerY);
      if (c && state.pointerType !== "touch") {
        var px = ox + c.x * s;
        var py = oy + c.y * s;
        if (state.tool === "paint") {
          ctx.globalAlpha = 0.35;
          ctx.fillStyle = state.color;
          ctx.fillRect(px, py, s, s);
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
        ctx.lineWidth = Math.max(1, Math.min(2, s / 12));
        ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
      }
    }
  }

  function updateZoomLabel() {
    zoomLabel.textContent = Math.round((state.cam.scale / DEFAULT_SCALE) * 100) + " %";
  }

  /* ---------- Coordonnées ---------- */

  function localPoint(e) {
    var rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function cellAt(px, py) {
    var s = state.cam.scale;
    var x = Math.floor((px - state.cam.x) / s);
    var y = Math.floor((py - state.cam.y) / s);
    if (Math.abs(x) > MAX_COORD || Math.abs(y) > MAX_COORD) return null;
    return { x: x, y: y };
  }

  /* ---------- Statut ---------- */

  function setStatus(status) {
    state.status = status;
    var labels = {
      local: "Mode local",
      connecting: "Connexion…",
      online: "En ligne",
      offline: "Hors ligne"
    };
    statusEl.textContent = labels[status] || status;
    statusEl.className = "status status--" + status;
  }

  /* ---------- Compte ---------- */

  var USERNAME_RE = /^[A-Za-z0-9_-]{3,24}$/;

  function isAdmin() {
    return Boolean(REMOTE && state.account && state.account.is_admin);
  }

  function canModify(pixel) {
    if (!REMOTE) return true;
    if (!state.account) return false;
    return isAdmin() || Boolean(pixel && pixel.account_id === state.account.account_id);
  }

  function myName() {
    return REMOTE ? (state.account ? state.account.username : "") : state.pseudo;
  }

  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.hidden = true;
    }, 2800);
  }

  function showAccountError(message) {
    accountError.textContent = message;
    accountError.hidden = false;
  }

  function refreshAccountButton() {
    var name = REMOTE ? (state.account ? state.account.username : "") : state.pseudo;
    [pseudoBtn, menuAccountBtn].forEach(function (btn) {
      if (!btn) return;
      if (name) {
        btn.textContent = name + (isAdmin() ? " · Admin" : "");
        btn.classList.remove("pseudo-btn--empty");
        btn.classList.toggle("pseudo-btn--admin", isAdmin());
        btn.title = "Mon compte";
      } else {
        btn.textContent = "Se connecter";
        btn.classList.remove("pseudo-btn--admin");
        btn.classList.add("pseudo-btn--empty");
        btn.title = "Créer un compte ou se connecter";
      }
    });
    refreshSideAccount();
  }

  /* ---------- Enregistrement des pixels ---------- */

  function paintCell(x, y) {
    if (Math.abs(x) > MAX_COORD || Math.abs(y) > MAX_COORD) return;
    var key = keyOf(x, y);

    if (state.tool === "erase") {
      var target = state.pixels.get(key);
      if (!target) return;
      if (!canModify(target)) {
        toast("Ce pixel appartient à " + (target.author || "quelqu'un d'autre") + ".");
        return;
      }
      state.pixels.delete(key);
      if (!state.pending.delete(key)) {
        state.pendingDeletes.add(key);
      }
    } else {
      if (!myName()) return;
      var existing = state.pixels.get(key);
      if (existing) {
        if (!canModify(existing)) {
          toast("Ce pixel appartient à " + (existing.author || "quelqu'un d'autre") + ".");
          return;
        }
        if (existing.color === state.color && existing.author === myName()) return;
      }
      var row = {
        x: x,
        y: y,
        color: state.color,
        author: myName(),
        account_id: REMOTE && state.account ? state.account.account_id : null,
        updated_at: new Date().toISOString()
      };
      state.pixels.set(key, row);
      state.pendingDeletes.delete(key);
      state.pending.set(key, row);
    }

    if (!REMOTE) {
      scheduleLocalSave();
    } else {
      scheduleFlush();
    }
    requestDraw();
  }

  function paintLine(x0, y0, x1, y1) {
    var dx = Math.abs(x1 - x0);
    var sx = x0 < x1 ? 1 : -1;
    var dy = -Math.abs(y1 - y0);
    var sy = y0 < y1 ? 1 : -1;
    var err = dx + dy;
    for (;;) {
      paintCell(x0, y0);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  function scheduleLocalSave() {
    if (state.saveTimer) return;
    state.saveTimer = setTimeout(function () {
      state.saveTimer = null;
      var arr = [];
      state.pixels.forEach(function (row) {
        arr.push({ x: row.x, y: row.y, color: row.color, author: row.author });
      });
      storageSet(STORAGE_LOCAL, JSON.stringify(arr));
    }, 300);
  }

  function loadLocal() {
    var raw = storageGet(STORAGE_LOCAL);
    if (!raw) return;
    try {
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return;
      arr.forEach(function (row) {
        if (!row) return;
        if (typeof row.x !== "number" || typeof row.y !== "number") return;
        if (typeof row.color !== "string" || typeof row.author !== "string") return;
        state.pixels.set(keyOf(row.x, row.y), {
          x: row.x,
          y: row.y,
          color: row.color,
          author: row.author
        });
      });
    } catch (err) {
      /* données locales illisibles : on repart de zéro */
    }
  }

  /* ---------- Envoi vers Supabase ---------- */

  function scheduleFlush() {
    if (!state.client) return;
    if (state.flushTimer) return;
    state.flushTimer = setTimeout(function () {
      state.flushTimer = null;
      flush();
    }, FLUSH_DELAY);
  }

  function restoreCells(cells) {
    if (!state.client || !cells || !cells.length) return;
    cells.forEach(function (c) {
      var key = keyOf(c.x, c.y);
      if (state.pending.has(key) || state.pendingDeletes.has(key)) return;
      state.pixels.delete(key);
      state.client
        .from("pixels")
        .select("x,y,color,author,account_id")
        .eq("x", c.x)
        .eq("y", c.y)
        .maybeSingle()
        .then(function (res) {
          if (res.data) applyRemoteRow(res.data);
          requestDraw();
        });
    });
    requestDraw();
  }

  function lostSession(message) {
    state.pending.clear();
    state.pendingDeletes.clear();
    try {
      sessionStorage.setItem(STORAGE_FLASH, message);
    } catch (err) {
      /* ignore */
    }
    window.location.reload();
  }

  function flush() {
    if (!state.client) return;
    if (state.pending.size === 0 && state.pendingDeletes.size === 0) return;
    if (REMOTE && !state.account) {
      state.pending.clear();
      state.pendingDeletes.clear();
      return;
    }

    var token = state.account ? state.account.token : "";
    var rows = [];
    state.pending.forEach(function (row) {
      rows.push({ x: row.x, y: row.y, color: row.color });
    });
    var dels = [];
    state.pendingDeletes.forEach(function (key) {
      dels.push(key);
    });
    state.pending.clear();
    state.pendingDeletes.clear();

    var work = Promise.resolve();

    if (rows.length) {
      work = work.then(function () {
        return state.client.rpc("pixel_upsert", { p_token: token, p_rows: rows }).then(function (res) {
          if (res.error) throw res.error;
          var data = res.data || {};
          if (data.error) {
            var err = new Error(data.error);
            err.session = /^Session/.test(data.error);
            throw err;
          }
          if (data.refused && data.refused.length) restoreCells(data.refused);
        });
      });
    }

    if (dels.length) {
      var cells = dels.map(function (key) {
        var parts = key.split(",");
        return { x: Number(parts[0]), y: Number(parts[1]) };
      });
      work = work.then(function () {
        return state.client.rpc("pixel_delete_cells", { p_token: token, p_cells: cells }).then(function (res) {
          if (res.error) throw res.error;
          var data = res.data || {};
          if (data.error) {
            var err = new Error(data.error);
            err.session = /^Session/.test(data.error);
            throw err;
          }
          if (data.refused && data.refused.length) restoreCells(data.refused);
        });
      });
    }

    work
      .then(function () {
        if (state.status === "offline" || state.status === "connecting") {
          setStatus("online");
        }
        loadPixelStats();
      })
      .catch(function (err) {
        if (err && err.session) {
          lostSession(err.message || "Session expirée. Reconnecte-toi.");
          return;
        }
        console.warn("Envoi impossible :", err);
        setStatus("offline");
        rows.forEach(function (row) {
          var key = keyOf(row.x, row.y);
          if (!state.pending.has(key)) state.pending.set(key, row);
        });
        dels.forEach(function (key) {
          if (!state.pendingDeletes.has(key)) state.pendingDeletes.add(key);
        });
        if (!state.flushRetry) {
          state.flushRetry = setTimeout(function () {
            state.flushRetry = null;
            flush();
          }, 3000);
        }
      });
  }

  function applyRemoteRow(row) {
    if (!row || typeof row.x !== "number" || typeof row.y !== "number") return;
    var key = keyOf(row.x, row.y);
    if (state.pending.has(key) || state.pendingDeletes.has(key)) return;
    state.pixels.set(key, {
      x: row.x,
      y: row.y,
      color: row.color,
      author: row.author,
      account_id: row.account_id || null
    });
    requestDraw();
  }

  function initRemote() {
    setStatus("connecting");
    state.client = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    // Vérifier le compte enregistré dans ce navigateur
    if (state.account) {
      state.client
        .rpc("account_me", { p_token: state.account.token })
        .then(function (res) {
          if (res.error || !res.data || res.data.error) {
            clearAccount(false);
            openAccountModal("login", "Session expirée. Reconnecte-toi.");
            return;
          }
          state.account.username = res.data.username;
          state.account.account_id = res.data.account_id;
          state.account.is_admin = Boolean(res.data.is_admin);
          storageSet(STORAGE_SESSION, JSON.stringify(state.account));
          refreshAccountButton();
        })
        .catch(function () {
          /* réseau indisponible : on garde le compte enregistré */
        });
    }

    // Charger tous les pixels (par pages de 1000)
    var PAGE = 1000;
    var from = 0;
    function loadPage() {
      return state.client
        .from("pixels")
        .select("x,y,color,author,account_id")
        .order("x", { ascending: true })
        .order("y", { ascending: true })
        .range(from, from + PAGE - 1)
        .then(function (res) {
          if (res.error) throw res.error;
          var data = res.data || [];
          data.forEach(applyRemoteRow);
          from += data.length;
          if (data.length === PAGE) return loadPage();
          return null;
        });
    }

    loadPage()
      .then(function () {
        setStatus("online");
        requestDraw();
      })
      .catch(function (err) {
        console.error("Chargement impossible :", err);
        setStatus("offline");
      });

    // Temps réel
    state.client
      .channel("pixels-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pixels" },
        function (payload) {
          if (payload.eventType === "DELETE") {
            var old = payload.old || {};
            if (typeof old.x === "number" && typeof old.y === "number") {
              var key = keyOf(old.x, old.y);
              if (!state.pending.has(key)) {
                state.pixels.delete(key);
                requestDraw();
              }
            }
          } else {
            applyRemoteRow(payload.new);
          }
        }
      )
      .subscribe(function (status) {
        if (status === "SUBSCRIBED") {
          setStatus("online");
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          if (state.status === "online") setStatus("offline");
        }
      });

    // Temps réel des repères
    state.client
      .channel("waypoints-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "waypoints" },
        function (payload) {
          if (payload.eventType === "DELETE") {
            var old = payload.old || {};
            if (old.id) waypointRemove(old.id);
          } else if (payload.new && payload.new.id) {
            waypointSet(payload.new);
          }
        }
      )
      .subscribe(function () {});

    loadWaypoints();
    startNotifPoll();
    loadPixelStats();
  }

  /* ---------- Souris et tactile ---------- */

  /* ---------- Fenêtre de compte ---------- */

  function applyAccountMode() {
    var isLogin = state.accountMode === "login";
    accountTitle.textContent = isLogin ? "Connecte-toi" : "Crée ton compte";
    accountText.textContent = isLogin
      ? "Entre ton nom de compte et ton mot de passe."
      : "Ton nom de compte sera affiché sur tes créations. Choisis aussi un mot de passe.";
    accountSubmit.textContent = isLogin ? "Se connecter" : "Créer mon compte";
    accountPassword.setAttribute("autocomplete", isLogin ? "current-password" : "new-password");
    accountTabs.querySelectorAll(".tab").forEach(function (tab) {
      var on = tab.getAttribute("data-mode") === state.accountMode;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  function openAccountModal(mode, message) {
    accountError.hidden = true;
    accountError.textContent = "";
    accountUsername.value = "";
    accountPassword.value = "";
    accountCancel.hidden = false;
    modal.hidden = false;

    if (!REMOTE) {
      accountTitle.textContent = state.pseudo ? "Change ton pseudo" : "Quel est ton pseudo ?";
      accountText.textContent = "Mode local : tes pixels restent dans ce navigateur.";
      accountTabs.hidden = true;
      accountPasswordField.hidden = true;
      accountUsername.placeholder = "Ex. : Alice";
      accountSubmit.textContent = "C'est parti";
      accountUsername.value = state.pseudo;
      setTimeout(function () {
        accountUsername.focus();
        accountUsername.select();
      }, 30);
      return;
    }

    accountTabs.hidden = false;
    accountPasswordField.hidden = false;
    accountUsername.placeholder = "Nom de compte";
    state.accountMode = mode === "login" ? "login" : "signup";
    applyAccountMode();
    if (message) accountText.textContent = message;
    setTimeout(function () {
      accountUsername.focus();
    }, 30);
  }

  function closeAccountModal() {
    modal.hidden = true;
    state.pendingPlatform = "";
  }

  function acceptAccount(data) {
    state.account = {
      token: data.token,
      username: data.username,
      account_id: data.account_id,
      is_admin: Boolean(data.is_admin)
    };
    storageSet(STORAGE_SESSION, JSON.stringify(state.account));
    var next = state.pendingPlatform;
    state.pendingPlatform = "";
    closeAccountModal();
    profileModal.hidden = true;
    refreshAccountButton();
    loadFriendsPanel();
    startNotifPoll();
    loadPixelStats();
    if (REMOTE && state.client) loadExperiences();
    toast("Bienvenue " + state.account.username + " !");
    requestDraw();
    if (next) enterPlatform(next);
  }

  function clearAccount(callServer) {
    if (callServer && REMOTE && state.account && state.client) {
      state.client
        .rpc("account_logout", { p_token: state.account.token })
        .then(function () {}, function () {});
    }
    state.account = null;
    storageRemove(STORAGE_SESSION);
    stopNotifPoll();
    setFriendBadge(0);
    refreshAccountButton();
    loadFriendsPanel();
    loadPixelStats();
    if (REMOTE && state.client) loadExperiences();
    requestDraw();
  }

  function openProfileModal() {
    if (!REMOTE || !state.account) {
      openAccountModal("signup");
      return;
    }
    profileName.textContent = state.account.username;
    profileBadge.hidden = !state.account.is_admin;
    profileText.textContent = state.account.is_admin
      ? "Tu es administrateur : tu peux effacer les pixels de tout le monde."
      : "Tes pixels sont protégés : seul toi peux les modifier ou les effacer.";
    passwordForm.hidden = true;
    passwordError.hidden = true;
    passwordError.textContent = "";
    passwordOld.value = "";
    passwordNew.value = "";
    profilePasswordToggle.hidden = false;
    profileModal.hidden = false;
  }

  function submitAccount(e) {
    e.preventDefault();

    if (!REMOTE) {
      var pseudo = accountUsername.value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 24);
      if (!pseudo) {
        accountUsername.focus();
        return;
      }
      state.pseudo = pseudo;
      storageSet(STORAGE_PSEUDO, pseudo);
      refreshAccountButton();
      closeAccountModal();
      toast("Bienvenue " + pseudo + " !");
      return;
    }

    if (accountSubmit.disabled) return;
    var username = accountUsername.value.trim();
    var password = accountPassword.value;

    if (!USERNAME_RE.test(username)) {
      showAccountError("Le nom de compte doit faire 3 à 24 caractères : lettres, chiffres, _ ou -.");
      accountUsername.focus();
      return;
    }
    if (password.length < 6) {
      showAccountError("Le mot de passe doit faire au moins 6 caractères.");
      accountPassword.focus();
      return;
    }
    if (password.length > 72) {
      showAccountError("Le mot de passe doit faire au plus 72 caractères.");
      accountPassword.focus();
      return;
    }
    if (!state.client) {
      showAccountError("Connexion au serveur impossible. Réessaie.");
      return;
    }

    accountError.hidden = true;
    accountSubmit.disabled = true;
    var fn = state.accountMode === "login" ? "account_login" : "account_signup";
    state.client
      .rpc(fn, { p_username: username, p_password: password })
      .then(function (res) {
        accountSubmit.disabled = false;
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          showAccountError(data.error);
          return;
        }
        acceptAccount(data);
      })
      .catch(function (err) {
        accountSubmit.disabled = false;
        console.warn("Compte :", err);
        showAccountError("Connexion au serveur impossible. Réessaie.");
      });
  }

  function ensureAccount(message) {
    if (REMOTE) {
      if (state.account) return true;
      openAccountModal("signup", message || "Il faut un compte pour continuer. Crée-le, ou connecte-toi.");
      return false;
    }
    if (state.pseudo) return true;
    openAccountModal("signup");
    return false;
  }

  function ensureCanDraw() {
    return ensureAccount("Il faut un compte pour dessiner. Crée-le, ou connecte-toi.");
  }

  /* ---------- Discussion anonyme ---------- */

  function showChatError(message) {
    chatError.textContent = message;
    chatError.hidden = false;
  }

  function applyChatMode() {
    var isJoin = state.chat.mode === "join";
    chatTitle.textContent = isJoin ? "Rejoindre un salon" : "Créer un salon";
    chatText.textContent = isJoin
      ? "Entre le nom et le code du salon que tu veux rejoindre."
      : "Choisis un nom et un code secrets. Partage-les à tes amis pour qu'ils rejoignent le salon.";
    chatSubmit.textContent = isJoin ? "Rejoindre" : "Créer le salon";
    chatTabs.querySelectorAll(".tab").forEach(function (tab) {
      var on = tab.getAttribute("data-chat-mode") === state.chat.mode;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  function stopChatPoll() {
    if (state.chat.pollTimer) {
      clearInterval(state.chat.pollTimer);
      state.chat.pollTimer = null;
    }
  }

  /* Salons deja visites : nom + code gardes dans ce navigateur, pour ce compte. */

  function chatRoomsKey() {
    return "chat-rooms-" + (state.account ? state.account.account_id : "");
  }

  function readSavedRooms() {
    if (!state.account) return [];
    var raw = storageGet(chatRoomsKey());
    if (!raw) return [];
    try {
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (r) {
        return r && typeof r.id === "string" && typeof r.name === "string" && typeof r.code === "string";
      });
    } catch (err) {
      return [];
    }
  }

  function writeSavedRooms(list) {
    if (!state.account) return;
    storageSet(chatRoomsKey(), JSON.stringify(list.slice(0, 30)));
  }

  function saveRoom(room, code) {
    if (!state.account || !room || !room.id) return;
    var list = readSavedRooms().filter(function (r) {
      return r.id !== room.id;
    });
    list.unshift({ id: room.id, name: room.name, code: code });
    writeSavedRooms(list);
    renderRecentRooms();
  }

  function forgetRoom(roomId) {
    writeSavedRooms(
      readSavedRooms().filter(function (r) {
        return r.id !== roomId;
      })
    );
    renderRecentRooms();
  }

  function renderRecentRooms() {
    var list = readSavedRooms();
    chatRecent.hidden = !list.length;
    chatRecentList.innerHTML = "";
    list.forEach(function (r) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chat-recent-item";
      var name = document.createElement("span");
      name.className = "chat-recent-name";
      name.textContent = r.name;
      var go = document.createElement("span");
      go.className = "chat-recent-go";
      go.textContent = "Ouvrir →";
      btn.appendChild(name);
      btn.appendChild(go);
      btn.addEventListener("click", function () {
        openSavedRoom(r);
      });
      chatRecentList.appendChild(btn);
    });
  }

  function openSavedRoom(saved) {
    if (!REMOTE) return;
    if (!ensureAccount("Il faut un compte pour la discussion. Crée-le, ou connecte-toi.")) return;
    if (!state.client || !state.account) return;
    chatError.hidden = true;
    state.client
      .rpc("chat_join_room", { p_token: state.account.token, p_name: saved.name, p_code: saved.code })
      .then(function (res) {
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          if (/^Session/.test(data.error)) {
            lostSession(data.error);
            return;
          }
          if (/incorrect/.test(data.error)) {
            forgetRoom(saved.id);
            showChatError("Ce salon n'existe plus. Recrée-le, ou rejoins-en un autre.");
            return;
          }
          showChatError(data.error);
          return;
        }
        if (data.room) joinRoom(data.room);
      })
      .catch(function (err) {
        console.warn("Salon :", err);
        showChatError("Connexion au serveur impossible. Réessaie.");
      });
  }

  function leaveRoom() {
    stopChatPoll();
    state.chat.room = null;
    state.chat.lastId = 0;
    state.chat.pollBusy = false;
    state.chat.sending = false;
    chatMessages.innerHTML = "";
    chatMessages.appendChild(chatEmpty);
    chatEmpty.hidden = false;
    chatInput.value = "";
    chatRoom.hidden = true;
    chatJoin.hidden = false;
  }

  function aliasFor(roomId) {
    var key = "chat-alias-" + roomId;
    var alias = "";
    try {
      alias = sessionStorage.getItem(key) || "";
    } catch (err) {
      alias = "";
    }
    if (!alias) {
      alias = "Anonyme " + (100 + Math.floor(Math.random() * 900));
      try {
        sessionStorage.setItem(key, alias);
      } catch (err) {
        /* ignore */
      }
    }
    return alias;
  }

  function joinRoom(room) {
    stopChatPoll();
    state.chat.room = { id: room.id, name: room.name };
    state.chat.alias = aliasFor(room.id);
    state.chat.lastId = 0;
    state.chat.pollBusy = false;
    chatError.hidden = true;
    chatMessages.innerHTML = "";
    chatMessages.appendChild(chatEmpty);
    chatEmpty.hidden = false;
    chatRoomName.textContent = "Salon « " + room.name + " »";
    chatAlias.textContent = "Tu apparais comme " + state.chat.alias + ". Les autres ne voient pas ton compte.";
    chatJoin.hidden = true;
    chatRoom.hidden = false;
    chatCode.value = "";
    chatName.value = "";
    state.chat.pollTimer = setInterval(pollChat, 2500);
    pollChat();
    setTimeout(function () {
      chatInput.focus();
    }, 30);
  }

  function formatTime(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  }

  function addChatMessage(msg) {
    if (!msg || typeof msg.id !== "number" || msg.id <= state.chat.lastId) return;
    state.chat.lastId = msg.id;
    var box = document.createElement("div");
    box.className = "chat-msg" + (msg.alias === state.chat.alias ? " chat-msg--mine" : "");
    var head = document.createElement("div");
    head.className = "chat-msg-head";
    var who = document.createElement("span");
    who.textContent = String(msg.alias || "Anonyme");
    var when = document.createElement("span");
    when.textContent = formatTime(msg.created_at);
    head.appendChild(who);
    head.appendChild(when);
    var body = document.createElement("p");
    body.className = "chat-msg-body";
    body.textContent = String(msg.body || "");
    box.appendChild(head);
    box.appendChild(body);
    chatMessages.appendChild(box);
    chatEmpty.hidden = true;
  }

  function pollChat() {
    if (!state.client || !state.account || !state.chat.room || state.chat.pollBusy) return;
    state.chat.pollBusy = true;
    state.client
      .rpc("chat_read", {
        p_token: state.account.token,
        p_room_id: state.chat.room.id,
        p_after: state.chat.lastId
      })
      .then(function (res) {
        state.chat.pollBusy = false;
        if (!state.chat.room) return;
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          if (/^Session/.test(data.error)) {
            leaveRoom();
            lostSession(data.error);
            return;
          }
          if (/n'existe plus/.test(data.error)) {
            toast(data.error);
            leaveRoom();
          }
          return;
        }
        var list = data.messages || [];
        if (!list.length) return;
        var nearBottom = chatMessages.scrollHeight - chatMessages.scrollTop - chatMessages.clientHeight < 60;
        list.forEach(addChatMessage);
        if (nearBottom) chatMessages.scrollTop = chatMessages.scrollHeight;
      })
      .catch(function (err) {
        state.chat.pollBusy = false;
        console.warn("Discussion :", err);
      });
  }

  function sendChat(e) {
    e.preventDefault();
    if (state.chat.sending || !state.chat.room || !state.client || !state.account) return;
    var text = chatInput.value.trim();
    if (!text) {
      chatInput.focus();
      return;
    }
    state.chat.sending = true;
    chatSend.disabled = true;
    state.client
      .rpc("chat_send", {
        p_token: state.account.token,
        p_room_id: state.chat.room.id,
        p_alias: state.chat.alias,
        p_body: text
      })
      .then(function (res) {
        state.chat.sending = false;
        chatSend.disabled = false;
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          if (/^Session/.test(data.error)) {
            leaveRoom();
            lostSession(data.error);
            return;
          }
          if (/n'existe plus/.test(data.error)) {
            toast(data.error);
            leaveRoom();
            return;
          }
          toast(data.error);
          return;
        }
        chatInput.value = "";
        if (data.message) {
          addChatMessage(data.message);
          chatMessages.scrollTop = chatMessages.scrollHeight;
        }
        chatInput.focus();
      })
      .catch(function (err) {
        state.chat.sending = false;
        chatSend.disabled = false;
        console.warn("Envoi du message impossible :", err);
        toast("Message non envoyé. Vérifie ta connexion.");
      });
  }

  function submitChat(e) {
    e.preventDefault();
    chatError.hidden = true;
    if (!REMOTE) {
      showChatError("La discussion a besoin de la connexion au serveur. Réessaie plus tard.");
      return;
    }
    if (!ensureAccount("Il faut un compte pour discuter. Crée-le, ou connecte-toi.")) return;
    if (chatSubmit.disabled) return;
    var name = chatName.value.trim();
    var code = chatCode.value;
    if (name.length < 3 || name.length > 24) {
      showChatError("Le nom du salon doit faire 3 à 24 caractères.");
      chatName.focus();
      return;
    }
    if (code.length < 4 || code.length > 32) {
      showChatError("Le code du salon doit faire 4 à 32 caractères.");
      chatCode.focus();
      return;
    }
    if (!state.client || !state.account) {
      showChatError("Connexion au serveur impossible. Réessaie.");
      return;
    }
    chatSubmit.disabled = true;
    var fn = state.chat.mode === "join" ? "chat_join_room" : "chat_create_room";
    state.client
      .rpc(fn, { p_token: state.account.token, p_name: name, p_code: code })
      .then(function (res) {
        chatSubmit.disabled = false;
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          if (/^Session/.test(data.error)) {
            lostSession(data.error);
            return;
          }
          showChatError(data.error);
          return;
        }
        chatSubmit.disabled = false;
        if (data.room) {
          saveRoom(data.room, code);
          joinRoom(data.room);
        }
      })
      .catch(function (err) {
        chatSubmit.disabled = false;
        console.warn("Salon :", err);
        showChatError("Connexion au serveur impossible. Réessaie.");
      });
  }

  /* ---------- Le tableau des souvenirs ---------- */

  var BOARD_DIMS = {
    postit: { w: 320, h: 320 },
    photo: { w: 360, h: 432 },
    letter: { w: 320, h: 218 },
    audio: { w: 420, h: 145 }
  };
  var POSTIT_COLORS = ["#f7e27a", "#f9b8c8", "#b8e0c2", "#bcd8f7", "#d9c2f0", "#f9c49a"];
  var BOARD_MIN_SCALE = 0.2;
  var BOARD_MAX_SCALE = 4;
  var BOARD_DEFAULT_SCALE = 1;
  var BOARD_COMPOSERS = {
    photo: { title: "Ajouter une photo", text: "Choisis une photo. Elle sera accrochée sur le tableau comme un polaroïd.", submit: "Accrocher la photo" },
    postit: { title: "Écrire un post-it", text: "Écris un souvenir sur un post-it coloré, puis colle-le sur le tableau.", submit: "Coller le post-it" },
    letter: { title: "Écrire une lettre", text: "Écris une lettre à un ami. Seul cette personne pourra l'ouvrir.", submit: "Sceller la lettre" },
    audio: { title: "Ajouter un son", text: "Choisis un fichier son, ou enregistre un vocal avec le micro.", submit: "Ajouter le son" },
    mic: { title: "Enregistrer un vocal", text: "Enregistre un petit message vocal avec ton micro.", submit: "Ajouter le vocal" }
  };
  var bActive = new Map();
  var bRaf = 0;

  function currentView() {
    return appEl.getAttribute("data-view") || "pixel";
  }

  function bRound(n) {
    return Math.round(n * 100) / 100;
  }

  function requestBoardDraw() {
    if (bRaf) return;
    bRaf = requestAnimationFrame(function () {
      bRaf = 0;
      drawBoard();
    });
  }

  function resizeBoard() {
    if (!boardWrap) return;
    var rect = boardWrap.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var dpr = window.devicePixelRatio || 1;
    state.board.viewW = rect.width;
    state.board.viewH = rect.height;
    boardCanvas.width = Math.max(1, Math.round(rect.width * dpr));
    boardCanvas.height = Math.max(1, Math.round(rect.height * dpr));
    boardCanvas.style.width = rect.width + "px";
    boardCanvas.style.height = rect.height + "px";
    if (!state.board.viewInit) {
      state.board.viewInit = true;
      state.board.cam.x = rect.width / 2;
      state.board.cam.y = rect.height / 2;
    }
    updateBoardZoomLabel();
    requestBoardDraw();
  }

  function updateBoardZoomLabel() {
    if (currentView() !== "board") return;
    zoomLabel.textContent = Math.round(state.board.cam.scale * 100) + " %";
  }

  function boardSetStatus(status) {
    state.board.status = status;
    if (!boardStatus) return;
    var labels = { local: "Mode local", connecting: "Connexion…", online: "En ligne", offline: "Hors ligne" };
    boardStatus.textContent = labels[status] || status;
    boardStatus.className = "status status--" + status;
  }

  function boardDims(item) {
    return (item && BOARD_DIMS[item.type]) || { w: 0, h: 0 };
  }

  function roundRect(c, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr);
    c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr);
    c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  }

  function shortDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0");
  }

  function longDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  }

  function formatDuration(sec) {
    var s = Math.max(0, Math.round(Number(sec) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ":" + (r < 10 ? "0" + r : String(r));
  }

  function wrapCanvasText(c, text, maxWidth, maxLines) {
    var paragraphs = String(text || "").split(/\r?\n/);
    var lines = [];
    paragraphs.forEach(function (p) {
      var words = p.split(/\s+/).filter(Boolean);
      if (!words.length) {
        lines.push("");
        return;
      }
      var cur = "";
      words.forEach(function (word) {
        var test = cur ? cur + " " + word : word;
        if (c.measureText(test).width <= maxWidth) {
          cur = test;
          return;
        }
        if (cur) {
          lines.push(cur);
          cur = "";
        }
        if (c.measureText(word).width <= maxWidth) {
          cur = word;
          return;
        }
        var chunk = "";
        for (var i = 0; i < word.length; i++) {
          var t2 = chunk + word[i];
          if (c.measureText(t2).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = word[i];
          } else {
            chunk = t2;
          }
        }
        cur = chunk;
      });
      if (cur) lines.push(cur);
    });
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var last = lines[maxLines - 1] || "";
      while (last.length && c.measureText(last + "…").width > maxWidth) last = last.slice(0, -1);
      lines[maxLines - 1] = last + "…";
    }
    return lines;
  }

  function boardMediaUrl(path) {
    if (!path || !state.client) return "";
    try {
      return state.client.storage.from("souvenirs").getPublicUrl(path).data.publicUrl;
    } catch (err) {
      return "";
    }
  }

  function getBoardImage(item) {
    if (!item || item.type !== "photo" || !item.media_path) return null;
    var entry = state.board.images[item.id];
    if (entry) return entry.loaded ? entry.img : null;
    var url = boardMediaUrl(item.media_path);
    if (!url) return null;
    var img = new Image();
    entry = { img: img, loaded: false };
    state.board.images[item.id] = entry;
    img.onload = function () {
      entry.loaded = true;
      requestBoardDraw();
    };
    img.onerror = function () {
      entry.failed = true;
      requestBoardDraw();
    };
    img.src = url;
    return null;
  }

  function drawBoard() {
    var dpr = window.devicePixelRatio || 1;
    var w = state.board.viewW;
    var h = state.board.viewH;
    if (!w || !h) return;
    var cam = state.board.cam;
    var s = cam.scale;

    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bctx.fillStyle = "#0b0b0d";
    bctx.fillRect(0, 0, w, h);

    var step = 100;
    while (step * s < 46) step *= 2;
    var minX = (0 - cam.x) / s;
    var maxX = (w - cam.x) / s;
    var minY = (0 - cam.y) / s;
    var maxY = (h - cam.y) / s;
    bctx.strokeStyle = "rgba(255, 255, 255, 0.055)";
    bctx.lineWidth = 1;
    bctx.beginPath();
    var gx;
    for (gx = Math.floor(minX / step) * step; gx <= maxX; gx += step) {
      var lx = Math.round(cam.x + gx * s) + 0.5;
      bctx.moveTo(lx, 0);
      bctx.lineTo(lx, h);
    }
    var gy;
    for (gy = Math.floor(minY / step) * step; gy <= maxY; gy += step) {
      var ly = Math.round(cam.y + gy * s) + 0.5;
      bctx.moveTo(0, ly);
      bctx.lineTo(w, ly);
    }
    bctx.stroke();

    bctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    bctx.beginPath();
    if (cam.x >= 0 && cam.x <= w) {
      bctx.moveTo(Math.round(cam.x) + 0.5, 0);
      bctx.lineTo(Math.round(cam.x) + 0.5, h);
    }
    if (cam.y >= 0 && cam.y <= h) {
      bctx.moveTo(0, Math.round(cam.y) + 0.5);
      bctx.lineTo(w, Math.round(cam.y) + 0.5);
    }
    bctx.stroke();

    bctx.save();
    bctx.translate(cam.x, cam.y);
    bctx.scale(s, s);

    var i;
    for (i = 0; i < state.board.order.length; i++) {
      var st = state.board.items.get(state.board.order[i]);
      if (st && st.type === "stroke") drawBoardStroke(st.points, st.size, s, st.id === state.board.hoverId);
    }
    for (i = 0; i < state.board.order.length; i++) {
      var it = state.board.items.get(state.board.order[i]);
      if (it && it.type !== "stroke") drawBoardItem(it);
    }
    for (i = 0; i < state.board.order.length; i++) {
      var bi = state.board.items.get(state.board.order[i]);
      if (bi && bi.type !== "stroke" && bi.type !== "letter") drawBoardReactionBadge(bi);
    }
    if (state.board.draft && state.board.draft.length) drawBoardStroke(state.board.draft, 4, s);

    bctx.restore();
  }

  function drawBoardStroke(points, size, s, highlight) {
    if (!points || !points.length) return;
    var lw = Math.max(1, Number(size) || 4);
    bctx.save();
    bctx.lineJoin = "round";
    bctx.lineCap = "round";
    bctx.beginPath();
    bctx.moveTo(points[0][0], points[0][1]);
    if (points.length === 1) {
      bctx.lineTo(points[0][0] + 0.01, points[0][1] + 0.01);
    } else {
      for (var i = 1; i < points.length; i++) {
        if (!points[i]) continue;
        bctx.lineTo(points[i][0], points[i][1]);
      }
    }
    if (highlight) {
      bctx.save();
      bctx.globalAlpha = 0.22;
      bctx.strokeStyle = "#ffffff";
      bctx.lineWidth = lw + 12 / Math.max(s, 0.05);
      bctx.stroke();
      bctx.restore();
    }
    bctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    bctx.lineWidth = lw * 2.4;
    bctx.shadowColor = "rgba(255, 255, 255, 0.95)";
    bctx.shadowBlur = Math.max(10, 20 * s);
    bctx.stroke();
    bctx.shadowBlur = 0;
    bctx.strokeStyle = "rgba(255, 255, 255, 0.97)";
    bctx.lineWidth = lw;
    bctx.stroke();
    bctx.restore();
  }

  function drawBoardItem(item) {
    var d = boardDims(item);
    if (!d.w) return;
    var w = d.w;
    var h = d.h;
    bctx.save();
    bctx.translate(item.x, item.y);
    bctx.rotate(((Number(item.rotation) || 0) * Math.PI) / 180);

    if (item.type === "postit") {
      bctx.shadowColor = "rgba(0, 0, 0, 0.55)";
      bctx.shadowBlur = 24;
      bctx.shadowOffsetY = 10;
      roundRect(bctx, -w / 2, -h / 2, w, h, 5);
      bctx.fillStyle = item.color || "#f7e27a";
      bctx.fill();
      bctx.shadowColor = "transparent";
      bctx.shadowBlur = 0;
      bctx.shadowOffsetY = 0;
      bctx.beginPath();
      bctx.moveTo(w / 2 - 40, h / 2);
      bctx.lineTo(w / 2, h / 2 - 40);
      bctx.lineTo(w / 2, h / 2);
      bctx.closePath();
      bctx.fillStyle = "rgba(0, 0, 0, 0.12)";
      bctx.fill();
      bctx.fillStyle = "#18181b";
      bctx.font = "600 27px system-ui, -apple-system, 'Segoe UI', sans-serif";
      bctx.textAlign = "left";
      bctx.textBaseline = "top";
      var lines = wrapCanvasText(bctx, String(item.body || ""), w - 52, 7);
      for (var i = 0; i < lines.length; i++) {
        bctx.fillText(lines[i], -w / 2 + 26, -h / 2 + 36 + i * 37);
      }
      bctx.font = "500 18px ui-monospace, Menlo, monospace";
      bctx.fillStyle = "rgba(24, 24, 27, 0.58)";
      bctx.textAlign = "right";
      bctx.textBaseline = "bottom";
      bctx.fillText(String(item.owner_name || ""), w / 2 - 44, h / 2 - 16);
      bctx.restore();
      return;
    }

    if (item.type === "photo") {
      var pad = 26;
      var imgSize = w - pad * 2;
      bctx.shadowColor = "rgba(0, 0, 0, 0.55)";
      bctx.shadowBlur = 24;
      bctx.shadowOffsetY = 10;
      roundRect(bctx, -w / 2, -h / 2, w, h, 5);
      bctx.fillStyle = "#f2efe8";
      bctx.fill();
      bctx.shadowColor = "transparent";
      bctx.shadowBlur = 0;
      bctx.shadowOffsetY = 0;
      var x0 = -w / 2 + pad;
      var y0 = -h / 2 + pad;
      bctx.save();
      bctx.beginPath();
      bctx.rect(x0, y0, imgSize, imgSize);
      bctx.clip();
      var img = getBoardImage(item);
      if (img && img.naturalWidth) {
        var iw = img.naturalWidth;
        var ih = img.naturalHeight;
        var k = Math.max(imgSize / iw, imgSize / ih);
        bctx.drawImage(img, x0 + (imgSize - iw * k) / 2, y0 + (imgSize - ih * k) / 2, iw * k, ih * k);
      } else {
        bctx.fillStyle = "#d6d2c8";
        bctx.fillRect(x0, y0, imgSize, imgSize);
        bctx.fillStyle = "#8a867c";
        bctx.font = "500 22px system-ui, sans-serif";
        bctx.textAlign = "center";
        bctx.textBaseline = "middle";
        bctx.fillText("Photo…", 0, y0 + imgSize / 2);
      }
      bctx.restore();
      bctx.fillStyle = "#57534e";
      bctx.font = "500 20px system-ui, sans-serif";
      bctx.textAlign = "center";
      bctx.textBaseline = "middle";
      bctx.fillText("souvenir · " + shortDate(item.created_at), 0, h / 2 - 46);
      bctx.restore();
      return;
    }

    if (item.type === "letter") {
      bctx.shadowColor = "rgba(0, 0, 0, 0.55)";
      bctx.shadowBlur = 24;
      bctx.shadowOffsetY = 10;
      roundRect(bctx, -w / 2, -h / 2, w, h, 8);
      bctx.fillStyle = "#f2efe8";
      bctx.fill();
      bctx.shadowColor = "transparent";
      bctx.shadowBlur = 0;
      bctx.shadowOffsetY = 0;
      bctx.strokeStyle = "rgba(0, 0, 0, 0.14)";
      bctx.lineWidth = 2.5;
      bctx.beginPath();
      bctx.moveTo(-w / 2 + 3, -h / 2 + 2);
      bctx.lineTo(0, 15);
      bctx.lineTo(w / 2 - 3, -h / 2 + 2);
      bctx.stroke();
      bctx.beginPath();
      bctx.arc(0, 12, 26, 0, Math.PI * 2);
      bctx.fillStyle = "#18181b";
      bctx.fill();
      bctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
      bctx.lineWidth = 2;
      bctx.stroke();
      bctx.fillStyle = "#ffffff";
      bctx.font = "600 24px system-ui, sans-serif";
      bctx.textAlign = "center";
      bctx.textBaseline = "middle";
      bctx.fillText("✉", 0, 13);
      bctx.fillStyle = "#292524";
      bctx.font = "600 22px system-ui, sans-serif";
      bctx.textBaseline = "bottom";
      bctx.fillText("Pour " + String(item.recipient_name || "?"), 0, h / 2 - 20);
      bctx.textAlign = "left";
      bctx.textBaseline = "top";
      if (item.opened) {
        bctx.fillStyle = "rgba(41, 37, 36, 0.6)";
        bctx.font = "500 16px ui-monospace, Menlo, monospace";
        bctx.fillText("OUVERTE", -w / 2 + 16, -h / 2 + 16);
      } else if (item.is_recipient) {
        bctx.fillStyle = "#18181b";
        bctx.font = "700 16px ui-monospace, Menlo, monospace";
        bctx.fillText("POUR TOI", -w / 2 + 16, -h / 2 + 16);
      }
      bctx.restore();
      return;
    }

    if (item.type === "audio") {
      roundRect(bctx, -w / 2, -h / 2, w, h, 30);
      bctx.fillStyle = "#16161b";
      bctx.fill();
      bctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
      bctx.lineWidth = 2.2;
      bctx.stroke();
      var bx = -w / 2 + 66;
      bctx.beginPath();
      bctx.arc(bx, 0, 34, 0, Math.PI * 2);
      bctx.fillStyle = "#f4f4f5";
      bctx.fill();
      bctx.fillStyle = "#0a0a0b";
      if (state.board.playingId === item.id) {
        bctx.fillRect(bx - 10, -12, 7, 24);
        bctx.fillRect(bx + 3, -12, 7, 24);
      } else {
        bctx.beginPath();
        bctx.moveTo(bx - 8, -13);
        bctx.lineTo(bx + 13, 0);
        bctx.lineTo(bx - 8, 13);
        bctx.closePath();
        bctx.fill();
      }
      var seed = 0;
      var idStr = String(item.id || "");
      for (var q = 0; q < idStr.length; q++) seed = (seed * 31 + idStr.charCodeAt(q)) % 9973;
      var barX = -w / 2 + 122;
      for (var b = 0; b < 16; b++) {
        var bh = 10 + ((seed * (b * 7 + 11)) % 34);
        bctx.fillStyle = "rgba(255, 255, 255, " + (0.4 + ((b * 5 + seed) % 5) * 0.1) + ")";
        roundRect(bctx, barX + b * 13.2, -14 - bh / 2, 5.5, bh, 2.7);
        bctx.fill();
      }
      bctx.fillStyle = "#c9c9d1";
      bctx.font = "500 19px system-ui, sans-serif";
      bctx.textAlign = "left";
      bctx.textBaseline = "middle";
      bctx.fillText(
        "Son de " + String(item.owner_name || "") + (item.duration ? " · " + formatDuration(item.duration) : ""),
        barX,
        38
      );
      bctx.restore();
      return;
    }

    bctx.restore();
  }

  function bLocalPoint(e) {
    var rect = boardCanvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function bWorld(px, py) {
    var cam = state.board.cam;
    return { x: (px - cam.x) / cam.scale, y: (py - cam.y) / cam.scale };
  }

  function strokeHit(it, wx, wy, s) {
    var pts = it && it.points;
    if (!pts || !pts.length) return false;
    var tol = Math.max(1, Number(it.size) || 4) / 2 + 10 / Math.max(s, 0.05);
    if (pts.length === 1) return Math.hypot(wx - pts[0][0], wy - pts[0][1]) <= tol;
    for (var i = 1; i < pts.length; i++) {
      var ax = pts[i - 1][0];
      var ay = pts[i - 1][1];
      var bx = pts[i][0];
      var by = pts[i][1];
      var dx = bx - ax;
      var dy = by - ay;
      var len2 = dx * dx + dy * dy;
      var t = len2 ? clamp(((wx - ax) * dx + (wy - ay) * dy) / len2, 0, 1) : 0;
      if (Math.hypot(wx - (ax + t * dx), wy - (ay + t * dy)) <= tol) return true;
    }
    return false;
  }

  function boardHit(wx, wy) {
    var order = state.board.order;
    var i;
    var it;
    for (i = order.length - 1; i >= 0; i--) {
      it = state.board.items.get(order[i]);
      if (!it || it.type === "stroke") continue;
      var d = boardDims(it);
      if (!d.w) continue;
      var dx = wx - it.x;
      var dy = wy - it.y;
      var a = -((Number(it.rotation) || 0) * Math.PI) / 180;
      var lx = dx * Math.cos(a) - dy * Math.sin(a);
      var ly = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(lx) <= d.w / 2 && Math.abs(ly) <= d.h / 2) return it;
    }
    var s = state.board.cam.scale;
    for (i = order.length - 1; i >= 0; i--) {
      it = state.board.items.get(order[i]);
      if (!it || it.type !== "stroke") continue;
      if (strokeHit(it, wx, wy, s)) return it;
    }
    return null;
  }

  function addBoardItem(item) {
    if (!item || !item.id || state.board.items.has(item.id)) return;
    state.board.items.set(item.id, item);
    state.board.order.push(item.id);
    if (item.type === "photo") getBoardImage(item);
    requestBoardDraw();
  }

  function removeBoardItem(id) {
    if (!state.board.items.has(id)) return;
    state.board.items.delete(id);
    delete state.board.images[id];
    state.board.order = state.board.order.filter(function (x) {
      return x !== id;
    });
    if (state.board.playingId === id) state.board.playingId = null;
    requestBoardDraw();
  }

  function mergeBoardItems(list) {
    var seen = {};
    var changed = false;
    list.forEach(function (it) {
      if (!it || !it.id) return;
      seen[it.id] = true;
      if (!state.board.items.has(it.id)) {
        state.board.items.set(it.id, it);
        state.board.order.push(it.id);
        if (it.type === "photo") getBoardImage(it);
        changed = true;
      } else {
        var cur = state.board.items.get(it.id);
        if (
          Boolean(cur.opened) !== Boolean(it.opened) ||
          Boolean(cur.is_recipient) !== Boolean(it.is_recipient) ||
          Boolean(cur.is_owner) !== Boolean(it.is_owner) ||
          JSON.stringify(cur.reactions || {}) !== JSON.stringify(it.reactions || {}) ||
          (cur.my_reaction || "") !== (it.my_reaction || "")
        ) {
          cur.opened = it.opened;
          cur.is_recipient = it.is_recipient;
          cur.is_owner = it.is_owner;
          cur.reactions = it.reactions;
          cur.my_reaction = it.my_reaction || null;
          if (state.board.viewItem && state.board.viewItem.id === cur.id) {
            state.board.viewItem.reactions = cur.reactions;
            state.board.viewItem.my_reaction = cur.my_reaction;
            updateBoardReactionBar(state.board.viewItem);
          }
          changed = true;
        }
      }
    });
    var before = state.board.order.length;
    state.board.order = state.board.order.filter(function (id) {
      if (seen[id]) return true;
      state.board.items.delete(id);
      delete state.board.images[id];
      return false;
    });
    if (state.board.order.length !== before) changed = true;
    if (changed) requestBoardDraw();
  }

  function startBoardPoll() {
    stopBoardPoll();
    if (!REMOTE || !state.client) {
      boardSetStatus("local");
      return;
    }
    boardSetStatus(state.board.status === "online" ? "online" : "connecting");
    state.board.pollTimer = setInterval(pollBoard, 3000);
    pollBoard();
  }

  function stopBoardPoll() {
    if (state.board.pollTimer) {
      clearInterval(state.board.pollTimer);
      state.board.pollTimer = null;
    }
    state.board.pollBusy = false;
  }

  function pollBoard() {
    if (!state.client || state.board.pollBusy) return;
    state.board.pollBusy = true;
    var token = state.account ? state.account.token : "";
    state.client
      .rpc("board_list", { p_token: token })
      .then(function (res) {
        state.board.pollBusy = false;
        if (res.error) throw res.error;
        var data = res.data || {};
        mergeBoardItems(data.items || []);
        boardSetStatus("online");
      })
      .catch(function (err) {
        state.board.pollBusy = false;
        console.warn("Tableau :", err);
        boardSetStatus("offline");
      });
  }

  function refreshBoardCursor() {
    var tool = state.board.tool;
    var c = "default";
    if (tool === "pencil") c = "crosshair";
    else if (tool !== "move") c = "copy";
    else if (state.board.hoverHit) c = "pointer";
    boardCanvas.style.cursor = c;
  }

  function setBoardTool(tool) {
    if (["move", "pencil", "photo", "postit", "letter", "audio", "mic"].indexOf(tool) === -1) return;
    state.board.tool = tool;
    state.board.hoverHit = false;
    state.board.hoverId = "";
    if (tool !== "pencil") state.board.draft = null;
    if (state.board.gesture && state.board.gesture.type === "draw") state.board.gesture = null;
    if (boardTools) {
      boardTools.querySelectorAll("[data-board-tool]").forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-board-tool") === tool ? "true" : "false");
      });
    }
    refreshBoardCursor();
    requestBoardDraw();
  }

  function boardPress(pt) {
    var tool = state.board.tool;
    if (tool === "pencil") {
      if (!ensureAccount("Il faut un compte pour dessiner sur le tableau. Crée-le, ou connecte-toi.")) return;
      var wp = bWorld(pt.x, pt.y);
      state.board.gesture = { type: "draw" };
      state.board.draft = [[bRound(wp.x), bRound(wp.y)]];
      boardCanvas.classList.add("is-drawing");
      requestBoardDraw();
      return;
    }
    if (tool === "move") {
      var w2 = bWorld(pt.x, pt.y);
      var hit = boardHit(w2.x, w2.y);
      if (hit) openBoardItem(hit);
      return;
    }
    if (tool === "photo" || tool === "postit" || tool === "letter" || tool === "audio" || tool === "mic") {
      if (!ensureAccount("Il faut un compte pour ajouter un souvenir sur le tableau. Crée-le, ou connecte-toi.")) return;
      var w3 = bWorld(pt.x, pt.y);
      openBoardComposer(tool, w3.x, w3.y);
    }
  }

  function startBoardPan(x, y) {
    state.board.gesture = { type: "pan", x: x, y: y, camX: state.board.cam.x, camY: state.board.cam.y };
    boardCanvas.classList.add("is-panning");
  }

  function continueBoardPan(x, y) {
    var g = state.board.gesture;
    if (!g || g.type !== "pan") return;
    state.board.cam.x = g.camX + (x - g.x);
    state.board.cam.y = g.camY + (y - g.y);
    requestBoardDraw();
  }

  function startBoardPinch() {
    var pts = [];
    bActive.forEach(function (p) {
      pts.push(p);
    });
    if (pts.length < 2) return;
    var a = pts[0];
    var b = pts[1];
    var midX = (a.x + b.x) / 2;
    var midY = (a.y + b.y) / 2;
    var cam = state.board.cam;
    state.board.gesture = {
      type: "pinch",
      dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
      worldX: (midX - cam.x) / cam.scale,
      worldY: (midY - cam.y) / cam.scale,
      scale: cam.scale
    };
    state.board.draft = null;
    boardCanvas.classList.remove("is-drawing");
    requestBoardDraw();
  }

  function continueBoardPinch() {
    var pts = [];
    bActive.forEach(function (p) {
      pts.push(p);
    });
    var g = state.board.gesture;
    if (pts.length < 2 || !g || g.type !== "pinch") return;
    var a = pts[0];
    var b = pts[1];
    var midX = (a.x + b.x) / 2;
    var midY = (a.y + b.y) / 2;
    var factor = (Math.hypot(a.x - b.x, a.y - b.y) || 1) / g.dist;
    var ns = clamp(g.scale * factor, BOARD_MIN_SCALE, BOARD_MAX_SCALE);
    state.board.cam.scale = ns;
    state.board.cam.x = midX - g.worldX * ns;
    state.board.cam.y = midY - g.worldY * ns;
    updateBoardZoomLabel();
    requestBoardDraw();
  }

  function endBoardGesture() {
    state.board.gesture = null;
    boardCanvas.classList.remove("is-drawing", "is-panning");
    requestBoardDraw();
  }

  function finishBoardStroke() {
    var pts = state.board.draft;
    state.board.draft = null;
    state.board.gesture = null;
    boardCanvas.classList.remove("is-drawing");
    requestBoardDraw();
    if (!pts || !pts.length) return;
    if (pts.length === 1) pts.push([bRound(pts[0][0] + 0.5), bRound(pts[0][1] + 0.5)]);
    if (pts.length > 4000) {
      var step = Math.ceil(pts.length / 4000);
      var thin = [];
      for (var i = 0; i < pts.length; i += step) thin.push(pts[i]);
      var last = pts[pts.length - 1];
      if (thin[thin.length - 1] !== last) thin.push(last);
      pts = thin;
    }
    if (!state.client || !state.account) return;
    state.client
      .rpc("board_add_stroke", { p_token: state.account.token, p_points: pts, p_size: 4 })
      .then(function (res) {
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          if (/^Session/.test(data.error)) lostSession(data.error);
          else toast(data.error);
          return;
        }
        if (data.item) addBoardItem(data.item);
      })
      .catch(function (err) {
        console.warn("Dessin non enregistré :", err);
        toast("Dessin non enregistré. Vérifie ta connexion.");
      });
  }

  boardCanvas.addEventListener("pointerdown", function (e) {
    if (e.target !== boardCanvas) return;
    try {
      boardCanvas.setPointerCapture(e.pointerId);
    } catch (err) {
      /* ignore */
    }
    var pt = bLocalPoint(e);
    bActive.set(e.pointerId, { x: pt.x, y: pt.y });
    if (e.pointerType === "touch") {
      if (bActive.size === 1) {
        boardPress(pt);
      } else if (bActive.size === 2) {
        state.board.gesture = null;
        state.board.draft = null;
        startBoardPinch();
      }
      return;
    }
    if (e.button === 2 || e.button === 1 || state.board.spaceDown) {
      startBoardPan(pt.x, pt.y);
    } else if (e.button === 0) {
      boardPress(pt);
    }
  });

  boardCanvas.addEventListener("pointermove", function (e) {
    var pt = bLocalPoint(e);
    if (bActive.has(e.pointerId)) bActive.set(e.pointerId, { x: pt.x, y: pt.y });
    state.board.pointerX = pt.x;
    state.board.pointerY = pt.y;
    state.board.pointerInside = true;
    var g = state.board.gesture;
    if (g) {
      if (g.type === "draw") {
        var wp = bWorld(pt.x, pt.y);
        var draft = state.board.draft || [];
        var last = draft[draft.length - 1];
        var minDist = 1.5 / state.board.cam.scale;
        if (!last || Math.hypot(wp.x - last[0], wp.y - last[1]) >= minDist) {
          if (draft.length < 4000) draft.push([bRound(wp.x), bRound(wp.y)]);
          state.board.draft = draft;
        }
      } else if (g.type === "pan") {
        continueBoardPan(pt.x, pt.y);
      } else if (g.type === "pinch") {
        continueBoardPinch();
      }
      requestBoardDraw();
      return;
    }
    if (state.board.tool === "move" && e.pointerType !== "touch") {
      var w = bWorld(pt.x, pt.y);
      var hoverItem = boardHit(w.x, w.y);
      var hoverId = hoverItem ? hoverItem.id : "";
      var prevId = state.board.hoverId || "";
      var prevHit = state.board.hoverHit;
      state.board.hoverId = hoverId;
      state.board.hoverHit = Boolean(hoverItem);
      if (hoverId !== prevId) requestBoardDraw();
      if (state.board.hoverHit !== prevHit) refreshBoardCursor();
    }
  });

  function releaseBoardPointer(e) {
    bActive.delete(e.pointerId);
    var g = state.board.gesture;
    if (!g) return;
    if (g.type === "pinch") {
      if (bActive.size === 0) endBoardGesture();
      return;
    }
    if (g.type === "draw") {
      finishBoardStroke();
      return;
    }
    endBoardGesture();
  }

  boardCanvas.addEventListener("pointerup", releaseBoardPointer);
  boardCanvas.addEventListener("pointercancel", releaseBoardPointer);

  boardCanvas.addEventListener("pointerleave", function () {
    state.board.pointerInside = false;
    if (state.board.hoverHit || state.board.hoverId) {
      state.board.hoverHit = false;
      state.board.hoverId = "";
      refreshBoardCursor();
      requestBoardDraw();
    }
  });

  boardCanvas.addEventListener("contextmenu", function (e) {
    e.preventDefault();
  });

  boardCanvas.addEventListener(
    "wheel",
    function (e) {
      e.preventDefault();
      var pt = bLocalPoint(e);
      var factor = Math.exp(-e.deltaY * 0.0015);
      bZoomAt(pt.x, pt.y, factor);
    },
    { passive: false }
  );

  /* ---------- Réactions sur les souvenirs ---------- */

  function reactionCounts(item) {
    var r = (item && item.reactions) || {};
    return { heart: Number(r.heart) || 0, thumb: Number(r.thumb) || 0 };
  }

  function updateBoardReactionBar(item) {
    if (!boardReactionsEl) return;
    if (!item || item.type === "letter") {
      boardReactionsEl.hidden = true;
      return;
    }
    var counts = reactionCounts(item);
    boardReactionsEl.hidden = false;
    reactHeartCount.textContent = String(counts.heart);
    reactThumbCount.textContent = String(counts.thumb);
    var mine = item.my_reaction || "";
    reactHeart.setAttribute("aria-pressed", mine === "heart" ? "true" : "false");
    reactThumb.setAttribute("aria-pressed", mine === "thumb" ? "true" : "false");
  }

  function reactToBoardItem(reaction) {
    var item = state.board.viewItem;
    if (!item || item.type === "letter") return;
    if (!REMOTE || !state.client) {
      toast("Les réactions ont besoin de la connexion au serveur.");
      return;
    }
    if (!ensureAccount("Il faut un compte pour réagir. Crée-le, ou connecte-toi.")) return;
    var btn = reaction === "heart" ? reactHeart : reactThumb;
    if (btn.disabled) return;
    btn.disabled = true;
    var next = item.my_reaction === reaction ? null : reaction;
    state.client
      .rpc("board_react", { p_token: state.account.token, p_id: item.id, p_reaction: next })
      .then(function (res) {
        btn.disabled = false;
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          if (/^Session/.test(data.error)) {
            lostSession(data.error);
            return;
          }
          toast(data.error);
          return;
        }
        item.reactions = data.reactions || { heart: 0, thumb: 0 };
        item.my_reaction = data.my_reaction || null;
        updateBoardReactionBar(item);
        requestBoardDraw();
      })
      .catch(function (err) {
        btn.disabled = false;
        console.warn("Réaction :", err);
        toast("Réaction non enregistrée. Vérifie ta connexion.");
      });
  }

  function drawBoardReactionBadge(item) {
    var counts = reactionCounts(item);
    if (!counts.heart && !counts.thumb) return;
    var d = boardDims(item);
    if (!d.w) return;
    var text =
      (counts.heart ? "❤ " + counts.heart : "") +
      (counts.heart && counts.thumb ? "  " : "") +
      (counts.thumb ? "👍 " + counts.thumb : "");
    bctx.save();
    bctx.font = "600 20px system-ui, -apple-system, 'Segoe UI', sans-serif";
    var tw = bctx.measureText(text).width;
    var bx = item.x - d.w / 2 + 14;
    var by = item.y - d.h / 2 - 34;
    roundRect(bctx, bx, by, tw + 24, 34, 17);
    bctx.fillStyle = "rgba(11, 11, 13, 0.88)";
    bctx.fill();
    bctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    bctx.lineWidth = 2;
    bctx.stroke();
    bctx.fillStyle = "#ffffff";
    bctx.textAlign = "left";
    bctx.textBaseline = "middle";
    bctx.fillText(text, bx + 12, by + 18);
    bctx.restore();
  }

  function bZoomAt(px, py, factor) {
    var cam = state.board.cam;
    var s = cam.scale;
    var ns = clamp(s * factor, BOARD_MIN_SCALE, BOARD_MAX_SCALE);
    if (ns === s) return;
    var wx = (px - cam.x) / s;
    var wy = (py - cam.y) / s;
    cam.scale = ns;
    cam.x = px - wx * ns;
    cam.y = py - wy * ns;
    updateBoardZoomLabel();
    requestBoardDraw();
  }

  function bZoomCenter(factor) {
    bZoomAt(state.board.viewW / 2, state.board.viewH / 2, factor);
  }

  function bResetView() {
    state.board.cam.scale = BOARD_DEFAULT_SCALE;
    state.board.cam.x = state.board.viewW / 2;
    state.board.cam.y = state.board.viewH / 2;
    updateBoardZoomLabel();
    requestBoardDraw();
  }

  function boardPostitColorDefault() {
    return POSTIT_COLORS[Math.floor(Math.random() * POSTIT_COLORS.length)];
  }

  function randomTilt() {
    var t = Math.floor(Math.random() * 19) - 9;
    return t === 0 ? 4 : t;
  }

  function boardErrorReset() {
    boardModalError.hidden = true;
    boardModalError.textContent = "";
  }

  function showBoardError(message) {
    boardModalError.textContent = message;
    boardModalError.hidden = false;
  }

  function setBoardRotation(value) {
    var t = clamp(Math.round(Number(value) || 0), -30, 30);
    boardRotation.value = String(t);
    boardRotationLabel.textContent = t + "°";
  }

  function clearBoardCompose() {
    var c = state.board.compose;
    if (c) {
      if (c.timer) {
        clearInterval(c.timer);
        c.timer = null;
      }
      if (c.recorder) {
        try {
          if (c.recorder.state !== "inactive") c.recorder.stop();
        } catch (err) {
          /* ignore */
        }
        c.recorder = null;
      }
      if (c.stream) {
        c.stream.getTracks().forEach(function (t) {
          t.stop();
        });
        c.stream = null;
      }
      if (c.photoUrl) URL.revokeObjectURL(c.photoUrl);
      if (c.previewUrl) URL.revokeObjectURL(c.previewUrl);
      c.recording = false;
      state.board.compose = null;
    }
    boardAudioPreview.pause();
    boardAudioPreview.removeAttribute("src");
    boardAudioPreview.hidden = true;
    boardModal.hidden = true;
    boardErrorReset();
  }

  function renderPostitColors() {
    var c = state.board.compose;
    boardPostitColors.innerHTML = "";
    POSTIT_COLORS.forEach(function (color) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "postit-swatch";
      btn.style.background = color;
      btn.title = "Couleur du post-it";
      btn.setAttribute("aria-label", "Couleur du post-it " + color);
      btn.setAttribute("aria-pressed", c && c.color === color ? "true" : "false");
      btn.addEventListener("click", function () {
        if (!state.board.compose) return;
        state.board.compose.color = color;
        renderPostitColors();
      });
      boardPostitColors.appendChild(btn);
    });
  }

  function openBoardComposer(kind, x, y) {
    var cfg = BOARD_COMPOSERS[kind];
    if (!cfg) return;
    clearBoardCompose();
    state.board.compose = {
      kind: kind,
      x: x,
      y: y,
      file: null,
      duration: 0,
      color: boardPostitColorDefault(),
      photoUrl: "",
      previewUrl: "",
      recording: false,
      recorder: null,
      stream: null,
      chunks: [],
      timer: null,
      startedAt: 0
    };
    boardErrorReset();
    boardModalTitle.textContent = cfg.title;
    boardModalText.textContent = cfg.text;
    boardSubmit.textContent = cfg.submit;
    boardSubmit.disabled = false;
    boardPhotoFields.hidden = kind !== "photo";
    boardPostitFields.hidden = kind !== "postit";
    boardLetterFields.hidden = kind !== "letter";
    boardAudioFields.hidden = !(kind === "audio" || kind === "mic");
    boardAudioFileFields.hidden = kind !== "audio";
    boardMicFields.hidden = kind !== "mic";
    boardRotationField.hidden = false;
    boardPhotoFile.value = "";
    boardPhotoLabel.textContent = "Choisir une photo";
    boardPhotoPreview.hidden = true;
    boardPhotoPreview.removeAttribute("src");
    boardPostitText.value = "";
    boardLetterText.value = "";
    boardLetterText.disabled = false;
    boardLetterTo.disabled = false;
    boardLetterNoFriends.hidden = true;
    boardAudioFile.value = "";
    boardAudioLabel.textContent = "Choisir un son";
    boardMicBtn.disabled = false;
    boardMicBtn.textContent = "● Enregistrer";
    boardMicState.textContent = "Appuie pour t'enregistrer (20 s max).";
    setBoardRotation(randomTilt());
    renderPostitColors();
    if (kind === "letter") loadLetterRecipients();
    boardModal.hidden = false;
    setTimeout(function () {
      if (kind === "postit") boardPostitText.focus();
      else if (kind === "letter" && !boardLetterTo.disabled) boardLetterText.focus();
    }, 40);
  }

  function boardFileExt(file, kind) {
    var name = String(file && file.name ? file.name : "");
    var m = name.match(/\.([A-Za-z0-9]{1,5})$/);
    if (m) {
      var ext = "." + m[1].toLowerCase();
      if (kind === "photo" && /^\.(jpe?g|png|webp|gif)$/.test(ext)) return ext;
      if (kind !== "photo" && /^\.(mp3|wav|ogg|oga|m4a|webm|aac|opus)$/.test(ext)) return ext;
    }
    var type = String(file && file.type ? file.type : "").toLowerCase();
    var map = {
      "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif",
      "audio/mpeg": ".mp3", "audio/mp3": ".mp3", "audio/mp4": ".m4a", "audio/x-m4a": ".m4a",
      "audio/ogg": ".ogg", "audio/wav": ".wav", "audio/x-wav": ".wav", "audio/webm": ".webm", "audio/aac": ".aac"
    };
    if (map[type]) return map[type];
    return kind === "photo" ? ".jpg" : ".webm";
  }

  function boardUuid() {
    try {
      if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    } catch (err) {
      /* ignore */
    }
    var s = "";
    for (var i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
    return s.slice(0, 8) + "-" + s.slice(8, 12) + "-" + s.slice(12, 16) + "-" + s.slice(16, 20) + "-" + s.slice(20);
  }

  function uploadBoardFile(file, kind) {
    var ext = boardFileExt(file, kind);
    var path = state.account.account_id + "/" + boardUuid() + ext;
    var type;
    if (kind === "photo") type = file.type || "image/jpeg";
    else if (file.type && file.type.indexOf(";") === -1 && /^audio\//i.test(file.type)) type = file.type;
    else type = "audio/webm";
    return state.client.storage
      .from("souvenirs")
      .upload(path, file, { cacheControl: "3600", upsert: false, contentType: type })
      .then(function (res) {
        if (res.error) throw res.error;
        return path;
      });
  }

  // Réduit une photo dans le navigateur avant l'envoi : 1600 px au plus grand côté.
  // Les GIF passent tels quels pour garder l'animation.
  function compressBoardPhoto(file) {
    return new Promise(function (resolve) {
      if (!file || /^image\/gif$/i.test(file.type || "") || typeof document.createElement !== "function") {
        resolve(file);
        return;
      }
      var url = URL.createObjectURL(file);
      var finish = function (out) {
        URL.revokeObjectURL(url);
        resolve(out || file);
      };
      var img = new Image();
      img.onerror = function () {
        finish(file);
      };
      img.onload = function () {
        var MAX = 1600;
        var iw = img.naturalWidth;
        var ih = img.naturalHeight;
        if (!iw || !ih) {
          finish(file);
          return;
        }
        var factor = Math.min(1, MAX / Math.max(iw, ih));
        var w = Math.max(1, Math.round(iw * factor));
        var h = Math.max(1, Math.round(ih * factor));
        if (factor === 1 && file.size <= 500 * 1024) {
          finish(file);
          return;
        }
        try {
          var cv = document.createElement("canvas");
          cv.width = w;
          cv.height = h;
          var c2 = cv.getContext("2d");
          c2.imageSmoothingQuality = "high";
          c2.drawImage(img, 0, 0, w, h);
          var type = /png|webp/i.test(file.type || "") ? "image/webp" : "image/jpeg";
          cv.toBlob(function (blob) {
            if (!blob || blob.size >= file.size) finish(file);
            else finish(blob);
          }, type, 0.82);
        } catch (err) {
          finish(file);
        }
      };
      img.src = url;
    });
  }

  function onBoardPhotoChange() {
    var c = state.board.compose;
    if (!c || c.kind !== "photo") return;
    var file = boardPhotoFile.files && boardPhotoFile.files[0];
    if (!file) return;
    boardErrorReset();
    if (!/^image\/(jpeg|png|webp|gif)$/i.test(file.type || "")) {
      showBoardError("Formats acceptés : JPG, PNG, WEBP ou GIF.");
      boardPhotoFile.value = "";
      return;
    }
    if (c.photoUrl) URL.revokeObjectURL(c.photoUrl);
    c.file = file;
    c.photoUrl = URL.createObjectURL(file);
    boardPhotoLabel.textContent = file.name;
    boardPhotoPreview.src = c.photoUrl;
    boardPhotoPreview.hidden = false;
  }

  function onBoardAudioChange() {
    var c = state.board.compose;
    if (!c || (c.kind !== "audio" && c.kind !== "mic")) return;
    var file = boardAudioFile.files && boardAudioFile.files[0];
    if (!file) return;
    boardErrorReset();
    if (!/^audio\/(mpeg|mp3|wav|x-wav|ogg|webm|mp4|m4a|x-m4a|aac)/i.test(file.type || "")) {
      showBoardError("Formats acceptés : MP3, WAV, OGG, M4A, WEBM ou AAC.");
      boardAudioFile.value = "";
      return;
    }
    if (c.previewUrl) URL.revokeObjectURL(c.previewUrl);
    c.file = file;
    c.duration = 0;
    c.previewUrl = URL.createObjectURL(file);
    boardAudioLabel.textContent = file.name;
    boardAudioPreview.src = c.previewUrl;
    boardAudioPreview.hidden = false;
  }

  function stopBoardMic() {
    var c = state.board.compose;
    if (c && c.recorder && c.recording) {
      try {
        c.recorder.stop();
      } catch (err) {
        /* ignore */
      }
    }
  }

  function toggleBoardMic() {
    var c = state.board.compose;
    if (!c) return;
    if (c.recording) {
      stopBoardMic();
      return;
    }
    boardErrorReset();
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function" || typeof window.MediaRecorder === "undefined") {
      showBoardError("Le micro n'est pas disponible dans ce navigateur. Choisis plutôt un fichier son.");
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then(function (stream) {
        if (state.board.compose !== c) {
          stream.getTracks().forEach(function (t) {
            t.stop();
          });
          return;
        }
        var recorder;
        try {
          recorder = new MediaRecorder(stream);
        } catch (err) {
          stream.getTracks().forEach(function (t) {
            t.stop();
          });
          showBoardError("Enregistrement impossible dans ce navigateur. Choisis plutôt un fichier son.");
          return;
        }
        c.stream = stream;
        c.recorder = recorder;
        c.chunks = [];
        c.recording = true;
        c.startedAt = Date.now();
        boardSubmit.disabled = true;
        boardMicBtn.disabled = false;
        boardMicBtn.textContent = "■ Arrêter";
        boardMicState.textContent = "Enregistrement… 0:00";
        boardAudioPreview.pause();
        boardAudioPreview.hidden = true;

        recorder.ondataavailable = function (ev) {
          if (ev.data && ev.data.size) c.chunks.push(ev.data);
        };
        recorder.onstop = function () {
          var secs = Math.max(1, Math.round((Date.now() - c.startedAt) / 1000));
          c.recording = false;
          if (c.timer) {
            clearInterval(c.timer);
            c.timer = null;
          }
          if (c.stream) {
            c.stream.getTracks().forEach(function (t) {
              t.stop();
            });
            c.stream = null;
          }
          var blob = null;
          if (c.chunks.length) {
            try {
              blob = new Blob(c.chunks, { type: recorder.mimeType || "audio/webm" });
            } catch (err) {
              blob = null;
            }
          }
          if (state.board.compose !== c) return;
          boardSubmit.disabled = false;
          boardMicBtn.disabled = false;
          if (!blob) {
            boardMicBtn.textContent = "● Enregistrer";
            boardMicState.textContent = "Rien n'a été enregistré. Réessaie.";
            return;
          }
          if (c.previewUrl) URL.revokeObjectURL(c.previewUrl);
          c.file = blob;
          c.duration = secs;
          c.previewUrl = URL.createObjectURL(blob);
          boardAudioPreview.src = c.previewUrl;
          boardAudioPreview.hidden = false;
          boardMicBtn.textContent = "Recommencer";
          boardMicState.textContent = "Vocal enregistré (" + formatDuration(secs) + "). Écoute-le, ou recommence.";
        };

        recorder.start();
        c.timer = setInterval(function () {
          var sec = Math.floor((Date.now() - c.startedAt) / 1000);
          if (state.board.compose !== c) return;
          boardMicState.textContent = "Enregistrement… " + formatDuration(sec);
          if (sec >= 20) stopBoardMic();
        }, 250);
      })
      .catch(function (err) {
        console.warn("Micro :", err);
        if (state.board.compose === c) {
          showBoardError("Micro impossible. Autorise le micro dans le navigateur.");
        }
      });
  }

  function boardSubmitDone(res) {
    boardSubmit.disabled = false;
    if (res.error) throw res.error;
    var data = res.data || {};
    if (data.error) {
      if (/^Session/.test(data.error)) {
        lostSession(data.error);
        return;
      }
      showBoardError(data.error);
      return;
    }
    if (data.item) addBoardItem(data.item);
    clearBoardCompose();
    setBoardTool("move");
    toast("Souvenir ajouté sur le tableau.");
  }

  function boardSubmitFailed(err) {
    boardSubmit.disabled = false;
    console.warn("Souvenir non ajouté :", err);
    var msg = "Envoi impossible. Vérifie ta connexion et réessaie.";
    var text = String((err && err.message) || "");
    if (err && (String(err.statusCode) === "413" || /exceeded|too large|maximum/i.test(text))) {
      msg = "Le serveur a refusé ce fichier (trop lourd).";
    } else if (/mime|not supported/i.test(text)) {
      msg = "Ce format de fichier n'est pas accepté.";
    }
    showBoardError(msg);
  }

  function submitBoardCompose(e) {
    e.preventDefault();
    var c = state.board.compose;
    if (!c) return;
    if (!REMOTE) {
      showBoardError("Le tableau a besoin de la connexion au serveur. Réessaie plus tard.");
      return;
    }
    if (!ensureAccount("Il faut un compte pour ajouter un souvenir sur le tableau. Crée-le, ou connecte-toi.")) return;
    if (boardSubmit.disabled) return;
    if (c.recording) {
      showBoardError("Arrête d'abord l'enregistrement.");
      return;
    }
    boardErrorReset();
    var rotation = clamp(Number(boardRotation.value) || 0, -45, 45);
    var token = state.account.token;

    if (c.kind === "postit") {
      var text = boardPostitText.value.replace(/\r/g, "").trim();
      if (!text) {
        showBoardError("Écris quelque chose sur le post-it.");
        boardPostitText.focus();
        return;
      }
      boardSubmit.disabled = true;
      state.client
        .rpc("board_add_postit", {
          p_token: token,
          p_x: c.x,
          p_y: c.y,
          p_text: text,
          p_color: c.color || POSTIT_COLORS[0],
          p_rotation: rotation
        })
        .then(boardSubmitDone)
        .catch(boardSubmitFailed);
      return;
    }

    if (c.kind === "letter") {
      var to = boardLetterTo.value;
      if (!to) {
        showBoardError("Choisis un ami à qui envoyer la lettre.");
        return;
      }
      var letter = boardLetterText.value.replace(/\r/g, "").trim();
      if (!letter) {
        showBoardError("Écris le texte de ta lettre.");
        boardLetterText.focus();
        return;
      }
      boardSubmit.disabled = true;
      state.client
        .rpc("board_add_letter", {
          p_token: token,
          p_x: c.x,
          p_y: c.y,
          p_recipient: to,
          p_text: letter,
          p_rotation: rotation
        })
        .then(boardSubmitDone)
        .catch(boardSubmitFailed);
      return;
    }

    if (c.kind === "photo" || c.kind === "audio" || c.kind === "mic") {
      var isPhoto = c.kind === "photo";
      if (!c.file) {
        showBoardError(isPhoto ? "Choisis une photo." : "Choisis un son, ou enregistre un vocal.");
        return;
      }
      boardSubmit.disabled = true;
      var source = isPhoto ? compressBoardPhoto(c.file) : Promise.resolve(c.file);
      source
        .then(function (ready) {
          return uploadBoardFile(ready, isPhoto ? "photo" : "audio");
        })
        .then(function (path) {
          return state.client.rpc("board_add_media", {
            p_token: token,
            p_type: isPhoto ? "photo" : "audio",
            p_x: c.x,
            p_y: c.y,
            p_rotation: rotation,
            p_width: isPhoto ? 360 : 420,
            p_media_path: path,
            p_duration: isPhoto ? null : Number(c.duration) || 0
          });
        })
        .then(boardSubmitDone)
        .catch(boardSubmitFailed);
    }
  }

  function clearBoardPlaying() {
    if (state.board.playingId) {
      state.board.playingId = null;
      requestBoardDraw();
    }
  }

  function stopBoardAudio() {
    try {
      boardViewAudio.pause();
    } catch (err) {
      /* ignore */
    }
    boardViewAudio.removeAttribute("src");
    boardViewAudio.hidden = true;
    boardViewSoundLabel.hidden = true;
    clearBoardPlaying();
  }

  function closeBoardView() {
    stopBoardAudio();
    boardViewImage.hidden = true;
    boardViewImage.removeAttribute("src");
    boardViewText.hidden = true;
    boardViewText.textContent = "";
    boardViewDelete.hidden = true;
    state.board.viewItem = null;
    boardViewModal.hidden = true;
  }

  function showBoardView(opts) {
    stopBoardAudio();
    state.board.viewItem = opts.item || null;
    boardViewTitle.textContent = opts.title || "Souvenir";
    boardViewMeta.textContent = opts.meta || "";
    boardViewMeta.hidden = !opts.meta;
    if (opts.imageUrl) {
      boardViewImage.src = opts.imageUrl;
      boardViewImage.hidden = false;
    } else {
      boardViewImage.hidden = true;
      boardViewImage.removeAttribute("src");
    }
    if (opts.text) {
      boardViewText.textContent = opts.text;
      boardViewText.hidden = false;
    } else {
      boardViewText.hidden = true;
      boardViewText.textContent = "";
    }
    if (opts.audioUrl) {
      boardViewSoundLabel.textContent = opts.soundLabel || "Son";
      boardViewSoundLabel.hidden = false;
      boardViewAudio.src = opts.audioUrl;
      boardViewAudio.hidden = false;
      if (opts.autoplay) {
        var p = boardViewAudio.play();
        if (p && typeof p.catch === "function") p.catch(function () {});
      }
    } else {
      boardViewAudio.hidden = true;
      boardViewAudio.removeAttribute("src");
      boardViewSoundLabel.hidden = true;
    }
    var item = opts.item;
    var canDelete = Boolean(item && state.account && (item.is_owner || isAdmin()));
    boardViewDelete.hidden = !canDelete;
    boardViewDelete.disabled = false;
    updateBoardReactionBar(item);
    boardViewModal.hidden = false;
  }

  function openBoardItem(item) {
    var me = state.account;

    if (item.type === "stroke") {
      var canDeleteStroke = Boolean(me && (item.is_owner || isAdmin()));
      showBoardView({
        item: item,
        title: "Dessin de " + (item.owner_name || ""),
        meta:
          "Dessiné le " +
          longDate(item.created_at) +
          (canDeleteStroke
            ? ". Clique sur « Supprimer » pour l'effacer."
            : me
              ? ". Seul son auteur peut l'effacer."
              : ". Connecte-toi et crée ton compte pour effacer tes dessins.")
      });
      return;
    }

    if (item.type === "letter") {
      if (me && item.is_recipient) {
        if (!state.client) {
          toast("Connexion au serveur impossible. Réessaie.");
          return;
        }
        state.client
          .rpc("board_open_letter", { p_token: me.token, p_id: item.id })
          .then(function (res) {
            if (res.error) throw res.error;
            var data = res.data || {};
            if (data.error) {
              if (/^Session/.test(data.error)) {
                lostSession(data.error);
                return;
              }
              toast(data.error);
              return;
            }
            var letter = data.letter || {};
            if (!item.opened) {
              item.opened = true;
              requestBoardDraw();
            }
            showBoardView({
              item: item,
              title: "Lettre de " + (letter.owner_name || item.owner_name),
              meta: "Pour toi · écrite le " + longDate(letter.created_at || item.created_at),
              text: letter.body || ""
            });
          })
          .catch(function (err) {
            console.warn("Lettre :", err);
            toast("Impossible d'ouvrir la lettre. Réessaie.");
          });
        return;
      }
      if (me && item.is_owner) {
        showBoardView({
          item: item,
          title: "Lettre pour " + (item.recipient_name || "?"),
          meta: "Scellée le " + longDate(item.created_at) + ". Seul " + (item.recipient_name || "le destinataire") + " peut l'ouvrir."
        });
        return;
      }
      toast(
        "Cette lettre est pour " + (item.recipient_name || "quelqu'un") + ". Seul " + (item.recipient_name || "son destinataire") + " peut l'ouvrir."
      );
      return;
    }

    if (item.type === "postit") {
      showBoardView({
        item: item,
        title: "Post-it de " + (item.owner_name || ""),
        meta: "Écrit le " + longDate(item.created_at),
        text: String(item.body || "")
      });
      return;
    }

    if (item.type === "photo") {
      showBoardView({
        item: item,
        title: "Photo de " + (item.owner_name || ""),
        meta: "Accrochée le " + longDate(item.created_at) + " · inclinaison " + Math.round(Number(item.rotation) || 0) + "°",
        imageUrl: boardMediaUrl(item.media_path)
      });
      return;
    }

    if (item.type === "audio") {
      showBoardView({
        item: item,
        title: "Son de " + (item.owner_name || ""),
        meta: "Ajouté le " + longDate(item.created_at) + (item.duration ? " · " + formatDuration(item.duration) : ""),
        audioUrl: boardMediaUrl(item.media_path),
        soundLabel: "Écoute le son",
        autoplay: true
      });
    }
  }

  function deleteBoardViewItem() {
    var item = state.board.viewItem;
    if (!item || !state.client || !state.account) return;
    if (boardViewDelete.disabled) return;
    boardViewDelete.disabled = true;
    state.client
      .rpc("board_delete_item", { p_token: state.account.token, p_id: item.id })
      .then(function (res) {
        boardViewDelete.disabled = false;
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          if (/^Session/.test(data.error)) {
            lostSession(data.error);
            return;
          }
          toast(data.error);
          return;
        }
        removeBoardItem(item.id);
        closeBoardView();
        toast("Souvenir supprimé.");
      })
      .catch(function (err) {
        boardViewDelete.disabled = false;
        console.warn("Suppression :", err);
        toast("Suppression impossible. Vérifie ta connexion.");
      });
  }

  function loadLetterRecipients() {
    boardLetterTo.innerHTML = "";
    boardLetterTo.disabled = false;
    boardLetterText.disabled = false;
    boardLetterNoFriends.hidden = true;
    if (!state.client || !state.account) return;
    state.client
      .rpc("friend_list", { p_token: state.account.token })
      .then(function (res) {
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) throw new Error(data.error);
        if (!state.board.compose || state.board.compose.kind !== "letter") return;
        var friends = data.friends || [];
        if (!friends.length) {
          boardLetterTo.disabled = true;
          boardLetterText.disabled = true;
          boardLetterNoFriends.hidden = false;
          boardSubmit.disabled = true;
          return;
        }
        boardLetterTo.disabled = false;
        friends.forEach(function (f) {
          var opt = document.createElement("option");
          opt.value = f.username;
          opt.textContent = f.username;
          boardLetterTo.appendChild(opt);
        });
      })
      .catch(function (err) {
        console.warn("Amis :", err);
        showBoardError("Impossible de charger tes amis. Vérifie ta connexion.");
      });
  }

  /* ---------- Panneau de créativité (expériences HTML) ---------- */

  function normalizeText(s) {
    var t = String(s || "").toLowerCase();
    try {
      t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    } catch (err) {
      /* ignore */
    }
    return t;
  }

  function showExpError(message) {
    expError.textContent = message;
    expError.hidden = false;
  }

  function expErrorReset() {
    expError.hidden = true;
    expError.textContent = "";
  }

  function resetExpForm() {
    state.exp.logoData = "";
    state.exp.htmlFile = null;
    expName.value = "";
    expLogoFile.value = "";
    expHtmlFile.value = "";
    expLogoLabel.textContent = "Choisir un logo (facultatif)";
    expHtmlLabel.textContent = "Choisir un fichier .html";
    expLogoPreview.hidden = true;
    expLogoPreview.removeAttribute("src");
  }

  function openExpModal() {
    resetExpForm();
    expErrorReset();
    expSubmit.disabled = false;
    expModal.hidden = false;
    setTimeout(function () {
      expName.focus();
    }, 40);
  }

  function closeExpModal() {
    expModal.hidden = true;
    resetExpForm();
    expErrorReset();
  }

  function onExpLogoChange() {
    var file = expLogoFile.files && expLogoFile.files[0];
    if (!file) return;
    expErrorReset();
    if (!/^image\/(png|jpeg|webp|gif)$/i.test(file.type || "")) {
      showExpError("Le logo doit être une image PNG, JPG, WEBP ou GIF.");
      expLogoFile.value = "";
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var data = String(reader.result || "");
      if (data.indexOf("data:image/") !== 0) {
        showExpError("Le logo doit être une image PNG, JPG, WEBP ou GIF.");
        expLogoFile.value = "";
        return;
      }
      state.exp.logoData = data;
      expLogoLabel.textContent = file.name + " (logo choisi)";
      expLogoPreview.src = data;
      expLogoPreview.hidden = false;
    };
    reader.onerror = function () {
      showExpError("Impossible de lire le logo.");
      expLogoFile.value = "";
    };
    reader.readAsDataURL(file);
  }

  function onExpHtmlChange() {
    var file = expHtmlFile.files && expHtmlFile.files[0];
    if (!file) return;
    state.exp.htmlFile = null;
    expErrorReset();
    var name = String(file.name || "");
    if (!/\.html?$/i.test(name) && file.type !== "text/html") {
      showExpError("Choisis un fichier .html ou .htm.");
      expHtmlFile.value = "";
      expHtmlLabel.textContent = "Choisir un fichier .html";
      return;
    }
    state.exp.htmlFile = file;
    expHtmlLabel.textContent = name;
  }

  function submitExp(e) {
    e.preventDefault();
    expErrorReset();
    if (!REMOTE) {
      showExpError("Le panneau de créativité a besoin de la connexion au serveur. Réessaie plus tard.");
      return;
    }
    if (!ensureAccount("Il faut un compte pour poster une expérience. Crée-le, ou connecte-toi.")) return;
    if (expSubmit.disabled) return;
    if (!state.client || !state.account) {
      showExpError("Connexion au serveur impossible. Réessaie.");
      return;
    }
    var name = expName.value.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
    if (!name) {
      showExpError("Donne un nom à ton expérience.");
      expName.focus();
      return;
    }
    if (name.length > 60) {
      showExpError("Le nom doit faire 60 caractères au plus.");
      expName.focus();
      return;
    }
    var file = state.exp.htmlFile;
    if (!file) {
      showExpError("Choisis un fichier .html.");
      return;
    }
    var token = state.account.token;
    var logo = state.exp.logoData || null;
    expSubmit.disabled = true;
    var reader = new FileReader();
    reader.onload = function () {
      var code = String(reader.result || "");
      if (!code.trim()) {
        expSubmit.disabled = false;
        showExpError("Ce fichier est vide.");
        return;
      }
      state.client
        .rpc("html_add", { p_token: token, p_title: name, p_code: code, p_logo: logo })
        .then(function (res) {
          expSubmit.disabled = false;
          if (res.error) throw res.error;
          var data = res.data || {};
          if (data.error) {
            if (/^Session/.test(data.error)) {
              lostSession(data.error);
              return;
            }
            showExpError(data.error);
            return;
          }
          closeExpModal();
          toast("Expérience postée : " + name);
          loadExperiences();
        })
        .catch(function (err) {
          expSubmit.disabled = false;
          console.warn("Expérience :", err);
          showExpError("Envoi impossible. Vérifie ta connexion et réessaie.");
        });
    };
    reader.onerror = function () {
      expSubmit.disabled = false;
      showExpError("Impossible de lire ce fichier.");
    };
    reader.readAsText(file);
  }

  function appendExpLogo(container, page, extraClass) {
    var cls = "exp-logo" + (extraClass ? " " + extraClass : "");
    if (page.logo) {
      var img = document.createElement("img");
      img.className = cls;
      img.alt = "";
      img.src = page.logo;
      container.appendChild(img);
      return;
    }
    var span = document.createElement("span");
    span.className = cls + " exp-logo--fallback";
    span.setAttribute("aria-hidden", "true");
    span.textContent = String(page.title || "?").trim().charAt(0).toUpperCase() || "?";
    container.appendChild(span);
  }

  function loadExperiences(done) {
    if (!state.client) {
      state.html.pages = [];
      state.html.pagesLoaded = true;
      renderCreativity();
      renderHomeSearch();
      if (done) done();
      return;
    }
    var token = state.account ? state.account.token : "";
    state.client
      .rpc("html_list", { p_token: token })
      .then(function (res) {
        if (res.error) throw res.error;
        var data = res.data || {};
        state.html.pages = data.pages || [];
        state.html.pagesLoaded = true;
        renderCreativity();
        renderHomeSearch();
        if (done) done();
      })
      .catch(function (err) {
        console.warn("Expériences :", err);
        state.html.pagesLoaded = true;
        renderCreativity();
        renderHomeSearch();
        if (done) done();
      });
  }

  function renderCreativity() {
    if (!creativityGrid) return;
    creativityGrid.innerHTML = "";
    var pages = (state.html.pages || []).slice();
    pages.sort(function (a, b) {
      var ao = a.is_owner ? 0 : 1;
      var bo = b.is_owner ? 0 : 1;
      if (ao !== bo) return ao - bo;
      return String(b.created_at).localeCompare(String(a.created_at));
    });
    if (creativityEmpty) creativityEmpty.hidden = Boolean(pages.length);
    if (creativityCount) {
      creativityCount.textContent = pages.length
        ? pages.length + (pages.length > 1 ? " expériences publiées" : " expérience publiée")
        : "";
    }
    pages.forEach(function (p) {
      var card = document.createElement("article");
      card.className = "exp-card";
      var top = document.createElement("div");
      top.className = "exp-card-top";
      appendExpLogo(top, p, "");
      var info = document.createElement("div");
      info.className = "exp-card-info";
      var name = document.createElement("div");
      name.className = "exp-card-name";
      name.textContent = p.title || "Sans titre";
      var meta = document.createElement("div");
      meta.className = "exp-card-meta";
      meta.textContent = (p.is_owner ? "Toi" : "par " + (p.owner_name || "?")) + " · " + longDate(p.created_at);
      info.appendChild(name);
      info.appendChild(meta);
      top.appendChild(info);
      card.appendChild(top);
      var actions = document.createElement("div");
      actions.className = "exp-card-actions";
      var open = document.createElement("button");
      open.type = "button";
      open.className = "btn btn-primary";
      open.textContent = "Ouvrir";
      open.addEventListener("click", function () {
        openHtmlPage(p, "creativity");
      });
      actions.appendChild(open);
      if (p.is_owner || isAdmin()) {
        var del = document.createElement("button");
        del.type = "button";
        del.className = "btn btn-ghost";
        del.textContent = "Supprimer";
        del.addEventListener("click", function () {
          deleteHtmlPage(p, "creativity", del);
        });
        actions.appendChild(del);
      }
      card.appendChild(actions);
      creativityGrid.appendChild(card);
    });
  }

  function renderHomeSearch() {
    var raw = homeSearchInput.value.trim();
    var q = normalizeText(raw);
    var pages = (state.html.pages || []).slice();
    pages.sort(function (a, b) {
      return String(b.created_at).localeCompare(String(a.created_at));
    });
    var hits = q
      ? pages.filter(function (p) {
          return normalizeText(p.title).indexOf(q) !== -1 || normalizeText(p.owner_name).indexOf(q) !== -1;
        })
      : pages;
    homeSearchResults.hidden = false;
    homeSearchResults.innerHTML = "";
    var title = document.createElement("p");
    title.className = "friend-subtitle";
    if (q) {
      title.textContent = hits.length ? "Expériences trouvées" : "Aucune expérience trouvée pour « " + raw + " »";
    } else {
      title.textContent = hits.length
        ? "Toutes les expériences (" + hits.length + ")"
        : "Aucune expérience publiée pour l'instant";
    }
    homeSearchResults.appendChild(title);
    if (!hits.length) return;
    var grid = document.createElement("div");
    grid.className = "home-exp-grid";
    homeSearchResults.appendChild(grid);
    hits.forEach(function (p) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "exp-block";
      appendExpLogo(btn, p, "exp-logo--sm");
      var nm = document.createElement("span");
      nm.className = "exp-block-name";
      nm.textContent = p.title || "Sans titre";
      var mt = document.createElement("span");
      mt.className = "exp-block-meta";
      mt.textContent = "par " + (p.owner_name || "?") + " · " + longDate(p.created_at);
      var go = document.createElement("span");
      go.className = "exp-block-go";
      go.setAttribute("aria-hidden", "true");
      go.textContent = "Ouvrir →";
      btn.appendChild(nm);
      btn.appendChild(mt);
      btn.appendChild(go);
      btn.addEventListener("click", function () {
        openHtmlPage(p, "menu");
      });
      grid.appendChild(btn);
    });
  }

  function runHomeSearch(force) {
    if (!REMOTE || !state.client) {
      renderHomeSearch();
      if (force) toast("La recherche a besoin de la connexion au serveur.");
      return;
    }
    if (!state.html.pagesLoaded || force) loadExperiences(renderHomeSearch);
    else renderHomeSearch();
  }

    function openHtmlPage(page, backTo) {
    if (!state.client) {
      toast("Connexion au serveur impossible. Réessaie.");
      return;
    }
    state.html.backTo = backTo === "creativity" ? "creativity" : "menu";
    var token = state.account ? state.account.token : "";
    htmlViewerTitle.textContent = page.title || "Expérience";
    htmlViewerMeta.textContent = "par " + (page.owner_name || "?") + " · " + longDate(page.created_at);
    if (page.logo) {
      htmlViewerLogo.src = page.logo;
      htmlViewerLogo.hidden = false;
    } else {
      htmlViewerLogo.hidden = true;
      htmlViewerLogo.removeAttribute("src");
    }
    state.client
      .rpc("html_get", { p_token: token, p_id: page.id })
      .then(function (res) {
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          toast(data.error);
          loadExperiences();
          return;
        }
        var code = data.page && typeof data.page.code === "string" ? data.page.code : "";
        state.html.current = page;
        htmlFrame.srcdoc = code;
        platformMenu.hidden = true;
        closeSidePanel();
        showView("html");
      })
      .catch(function (err) {
        console.warn("Ouverture expérience :", err);
        toast("Impossible d'ouvrir l'expérience. Vérifie ta connexion.");
      });
  }

  function clearHtmlFrame() {
    state.html.current = null;
    if (htmlFrame) {
      htmlFrame.removeAttribute("srcdoc");
      htmlFrame.src = "about:blank";
    }
  }

  function closeHtmlPage() {
    clearHtmlFrame();
    if (currentView() !== "html") return;
    if (state.html.backTo === "creativity") {
      platformMenu.hidden = true;
      showView("creativity");
      loadExperiences();
      return;
    }
    openMenu();
  }

  function deleteHtmlPage(page, from, button) {
    if (!state.client || !state.account) return;
    if (button.disabled) return;
    button.disabled = true;
    state.client
      .rpc("html_delete", { p_token: state.account.token, p_id: page.id })
      .then(function (res) {
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          button.disabled = false;
          if (/^Session/.test(data.error)) {
            lostSession(data.error);
            return;
          }
          toast(data.error);
          return;
        }
        toast("Expérience supprimée.");
        if (state.html.current && state.html.current.id === page.id) {
          clearHtmlFrame();
          if (currentView() === "html") closeHtmlPage();
        }
        loadExperiences();
      })
      .catch(function (err) {
        button.disabled = false;
        console.warn("Suppression expérience :", err);
        toast("Suppression impossible. Vérifie ta connexion.");
      });
  }

  /* ---------- Menu latéral (panneau de droite déroulant) ---------- */

  function refreshSideAccount() {
    if (!sideAccountLabel) return;
    var name = REMOTE ? (state.account ? state.account.username : "") : state.pseudo;
    sideAccountLabel.textContent = name ? name + (isAdmin() ? " · Admin" : "") : "Se connecter";
  }

  function openSidePanel() {
    if (!sidePanel || state.sideOpen) return;
    state.sideOpen = true;
    refreshSideAccount();
    sidePanel.classList.add("is-open");
    sidePanel.setAttribute("aria-hidden", "false");
    sideOverlay.hidden = false;
    sideToggle.setAttribute("aria-expanded", "true");
  }

  function closeSidePanel() {
    if (!sidePanel || !state.sideOpen) return;
    state.sideOpen = false;
    sidePanel.classList.remove("is-open");
    sidePanel.setAttribute("aria-hidden", "true");
    sideOverlay.hidden = true;
    sideToggle.setAttribute("aria-expanded", "false");
  }

  /* ---------- Amis (menu d'accueil) ---------- */

  function friendRow(username) {
    var row = document.createElement("div");
    row.className = "friend-row";
    var name = document.createElement("span");
    name.className = "friend-name";
    name.textContent = username;
    row.appendChild(name);
    return row;
  }

  function friendButton(label, primary, onClick) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn " + (primary ? "btn-primary" : "btn-ghost");
    btn.textContent = label;
    btn.addEventListener("click", onClick);
    return btn;
  }

  function friendState(label) {
    var s = document.createElement("span");
    s.className = "friend-state";
    s.textContent = label;
    return s;
  }

  function friendNote(text) {
    var p = document.createElement("p");
    p.className = "friend-note";
    p.textContent = text;
    return p;
  }

  function loadFriendsPanel() {
    if (!menuFriends) return;
    if (!REMOTE || !state.account) {
      friendAuth.hidden = false;
      friendSearchForm.hidden = true;
      friendSearchResults.hidden = true;
      friendLists.hidden = true;
      friendSearchResults.innerHTML = "";
      friendIncoming.innerHTML = "";
      friendOutgoing.innerHTML = "";
      friendFriends.innerHTML = "";
      friendIncoming.hidden = true;
      friendOutgoing.hidden = true;
      friendFriends.hidden = true;
      return;
    }
    friendAuth.hidden = true;
    friendSearchForm.hidden = false;
    friendLists.hidden = false;
    refreshFriendLists();
  }

  function refreshFriendLists() {
    if (!state.client || !state.account) return;
    state.client
      .rpc("friend_list", { p_token: state.account.token })
      .then(function (res) {
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          if (/^Session/.test(data.error)) lostSession(data.error);
          return;
        }
        renderFriendLists(data);
        setFriendBadge((data.incoming || []).length);
      })
      .catch(function (err) {
        console.warn("Amis :", err);
      });
  }

  function renderFriendLists(data) {
    friendIncoming.innerHTML = "";
    friendOutgoing.innerHTML = "";
    friendFriends.innerHTML = "";
    var incoming = data.incoming || [];
    var outgoing = data.outgoing || [];
    var friends = data.friends || [];

    friendIncoming.hidden = !incoming.length;
    if (incoming.length) {
      var t1 = document.createElement("p");
      t1.className = "friend-subtitle";
      t1.textContent = "Demandes reçues";
      friendIncoming.appendChild(t1);
      incoming.forEach(function (r) {
        var row = friendRow(r.username);
        var actions = document.createElement("span");
        actions.className = "friend-row-actions";
        var accept = friendButton("Accepter", true, function () {
          respondFriend(r.request_id, true, accept, refuse);
        });
        var refuse = friendButton("Refuser", false, function () {
          respondFriend(r.request_id, false, accept, refuse);
        });
        actions.appendChild(accept);
        actions.appendChild(refuse);
        row.appendChild(actions);
        friendIncoming.appendChild(row);
      });
    }

    friendOutgoing.hidden = !outgoing.length;
    if (outgoing.length) {
      var t2 = document.createElement("p");
      t2.className = "friend-subtitle";
      t2.textContent = "Demandes envoyées";
      friendOutgoing.appendChild(t2);
      outgoing.forEach(function (r) {
        var row = friendRow(r.username);
        row.appendChild(friendState("En attente"));
        friendOutgoing.appendChild(row);
      });
    }

    friendFriends.hidden = !friends.length;
    if (friends.length) {
      var t3 = document.createElement("p");
      t3.className = "friend-subtitle";
      t3.textContent = "Mes amis";
      friendFriends.appendChild(t3);
      friends.forEach(function (f) {
        var row = friendRow(f.username);
        var actions = document.createElement("span");
        actions.className = "friend-row-actions";
        var rm = friendButton("Retirer", false, function () {
          removeFriend(f.account_id, f.username, rm);
        });
        actions.appendChild(rm);
        row.appendChild(actions);
        friendFriends.appendChild(row);
      });
    }

    if (!incoming.length && !outgoing.length && !friends.length) {
      friendFriends.hidden = false;
      friendFriends.appendChild(friendNote("Aucun ami pour l'instant. Cherche un pseudo ci-dessus pour envoyer une demande."));
    }
  }

  function submitFriendSearch(e) {
    e.preventDefault();
    if (!state.client || !state.account) {
      loadFriendsPanel();
      return;
    }
    var q = friendSearchInput.value.trim();
    if (q.length < 2) {
      toast("Tape au moins 2 caractères pour chercher un ami.");
      friendSearchInput.focus();
      return;
    }
    friendSearchResults.hidden = false;
    friendSearchResults.innerHTML = "";
    friendSearchResults.appendChild(friendNote("Recherche…"));
    state.client
      .rpc("friend_search", { p_token: state.account.token, p_query: q })
      .then(function (res) {
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          if (/^Session/.test(data.error)) {
            lostSession(data.error);
            return;
          }
          toast(data.error);
          return;
        }
        renderFriendSearch(q, data.accounts || []);
        refreshFriendLists();
      })
      .catch(function (err) {
        console.warn("Recherche d'amis :", err);
        friendSearchResults.innerHTML = "";
        friendSearchResults.appendChild(friendNote("Recherche impossible. Vérifie ta connexion."));
      });
  }

  function renderFriendSearch(q, accounts) {
    friendSearchResults.innerHTML = "";
    friendSearchResults.hidden = false;
    var title = document.createElement("p");
    title.className = "friend-subtitle";
    title.textContent = "Résultats pour « " + q + " »";
    friendSearchResults.appendChild(title);
    if (!accounts.length) {
      friendSearchResults.appendChild(friendNote("Aucun compte trouvé."));
      return;
    }
    accounts.forEach(function (a) {
      var row = friendRow(a.username);
      var actions = document.createElement("span");
      actions.className = "friend-row-actions";
      if (a.relation === "friend") {
        actions.appendChild(friendState("Ami ✓"));
      } else if (a.relation === "pending_out") {
        actions.appendChild(friendState("Demande envoyée"));
      } else if (a.relation === "pending_in") {
        var accept = friendButton("Accepter", true, function () {
          respondFriend(a.request_id, true, accept, null);
        });
        actions.appendChild(accept);
      } else {
        var add = friendButton("Ajouter", true, function () {
          sendFriendRequest(a.username, add);
        });
        actions.appendChild(add);
      }
      row.appendChild(actions);
      friendSearchResults.appendChild(row);
    });
  }

  function sendFriendRequest(username, button) {
    if (!state.client || !state.account) {
      openAccountModal("signup", "Il faut un compte pour ajouter des amis. Crée-le, ou connecte-toi.");
      return;
    }
    if (button.disabled) return;
    button.disabled = true;
    state.client
      .rpc("friend_request", { p_token: state.account.token, p_username: username })
      .then(function (res) {
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          button.disabled = false;
          if (/^Session/.test(data.error)) {
            lostSession(data.error);
            return;
          }
          toast(data.error);
          return;
        }
        button.textContent = "Demande envoyée";
        button.disabled = true;
        button.className = "btn btn-ghost";
        toast("Demande envoyée à " + username + ".");
        refreshFriendLists();
      })
      .catch(function (err) {
        button.disabled = false;
        console.warn("Demande d'ami :", err);
        toast("Connexion au serveur impossible. Réessaie.");
      });
  }

  function respondFriend(requestId, accept, btnAccept, btnRefuse) {
    if (!state.client || !state.account) return;
    if (btnAccept) btnAccept.disabled = true;
    if (btnRefuse) btnRefuse.disabled = true;
    state.client
      .rpc("friend_respond", { p_token: state.account.token, p_request_id: requestId, p_accept: accept })
      .then(function (res) {
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          if (btnAccept) btnAccept.disabled = false;
          if (btnRefuse) btnRefuse.disabled = false;
          if (/^Session/.test(data.error)) {
            lostSession(data.error);
            return;
          }
          toast(data.error);
          return;
        }
        toast(accept ? "Ami ajouté !" : "Demande refusée.");
        refreshFriendLists();
        var q = friendSearchInput.value.trim();
        if (q.length >= 2) {
          state.client
            .rpc("friend_search", { p_token: state.account.token, p_query: q })
            .then(
              function (r2) {
                if (!r2.error && r2.data && !r2.data.error) renderFriendSearch(q, r2.data.accounts || []);
              },
              function () {}
            );
        }
      })
      .catch(function (err) {
        if (btnAccept) btnAccept.disabled = false;
        if (btnRefuse) btnRefuse.disabled = false;
        console.warn("Réponse demande d'ami :", err);
        toast("Connexion au serveur impossible. Réessaie.");
      });
  }

  function removeFriend(accountId, username, button) {
    if (!state.client || !state.account) return;
    if (button) button.disabled = true;
    state.client
      .rpc("friend_remove", { p_token: state.account.token, p_account_id: accountId })
      .then(function (res) {
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          if (button) button.disabled = false;
          if (/^Session/.test(data.error)) {
            lostSession(data.error);
            return;
          }
          toast(data.error);
          return;
        }
        toast(username + " retiré de tes amis.");
        refreshFriendLists();
      })
      .catch(function (err) {
        if (button) button.disabled = false;
        console.warn("Retrait ami :", err);
        toast("Connexion au serveur impossible. Réessaie.");
      });
  }

  function startDraw(x, y) {
    if (!ensureCanDraw()) return;
    var c = cellAt(x, y);
    if (!c) return;
    state.gesture = { type: "draw", x: c.x, y: c.y };
    canvas.classList.add("is-drawing");
    paintCell(c.x, c.y);
  }

  function continueDraw(x, y) {
    if (!state.gesture || state.gesture.type !== "draw") return;
    var c = cellAt(x, y);
    if (!c) return;
    if (c.x === state.gesture.x && c.y === state.gesture.y) return;
    paintLine(state.gesture.x, state.gesture.y, c.x, c.y);
    state.gesture.x = c.x;
    state.gesture.y = c.y;
  }

  function startPan(x, y) {
    state.gesture = { type: "pan", x: x, y: y, camX: state.cam.x, camY: state.cam.y };
    canvas.classList.add("is-panning");
  }

  function continuePan(x, y) {
    if (!state.gesture || state.gesture.type !== "pan") return;
    state.cam.x = state.gesture.camX + (x - state.gesture.x);
    state.cam.y = state.gesture.camY + (y - state.gesture.y);
    requestDraw();
  }

  function startPinch() {
    var pts = [];
    active.forEach(function (p) {
      pts.push(p);
    });
    if (pts.length < 2) return;
    var a = pts[0];
    var b = pts[1];
    var midX = (a.x + b.x) / 2;
    var midY = (a.y + b.y) / 2;
    var s = state.cam.scale;
    state.gesture = {
      type: "pinch",
      dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
      worldX: (midX - state.cam.x) / s,
      worldY: (midY - state.cam.y) / s,
      scale: s
    };
    canvas.classList.remove("is-drawing");
    requestDraw();
  }

  function continuePinch() {
    var pts = [];
    active.forEach(function (p) {
      pts.push(p);
    });
    if (pts.length < 2 || !state.gesture || state.gesture.type !== "pinch") return;
    var a = pts[0];
    var b = pts[1];
    var midX = (a.x + b.x) / 2;
    var midY = (a.y + b.y) / 2;
    var g = state.gesture;
    var factor = (Math.hypot(a.x - b.x, a.y - b.y) || 1) / g.dist;
    var newScale = clamp(g.scale * factor, MIN_SCALE, MAX_SCALE);
    state.cam.scale = newScale;
    state.cam.x = midX - g.worldX * newScale;
    state.cam.y = midY - g.worldY * newScale;
    updateZoomLabel();
    requestDraw();
  }

  function endGesture() {
    state.gesture = null;
    canvas.classList.remove("is-drawing", "is-panning");
    hideTip();
    requestDraw();
  }

  canvas.addEventListener("pointerdown", function (e) {
    if (e.target !== canvas) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {
      /* ignore */
    }
    var pt = localPoint(e);
    active.set(e.pointerId, { x: pt.x, y: pt.y, type: e.pointerType });

    if (e.pointerType === "touch") {
      if (active.size === 1) {
        if (state.tool === "select") startSelect(pt.x, pt.y);
        else startDraw(pt.x, pt.y);
      } else if (active.size === 2) {
        state.gesture = null;
        startPinch();
      }
      return;
    }

    if (e.button === 2 || e.button === 1 || state.spaceDown) {
      startPan(pt.x, pt.y);
    } else if (e.button === 0) {
      if (state.tool === "select") startSelect(pt.x, pt.y);
      else startDraw(pt.x, pt.y);
    }
  });

  canvas.addEventListener("pointermove", function (e) {
    var pt = localPoint(e);
    if (active.has(e.pointerId)) {
      active.set(e.pointerId, { x: pt.x, y: pt.y, type: e.pointerType });
    }
    state.pointerX = pt.x;
    state.pointerY = pt.y;
    state.pointerType = e.pointerType;
    state.pointerInside = true;

    if (state.gesture) {
      if (state.gesture.type === "draw") {
        continueDraw(pt.x, pt.y);
      } else if (state.gesture.type === "select") {
        continueSelect(pt.x, pt.y);
      } else if (state.gesture.type === "pan") {
        continuePan(pt.x, pt.y);
      } else if (state.gesture.type === "pinch") {
        continuePinch();
      }
      hideTip();
      requestDraw();
      return;
    }

    if (e.pointerType !== "touch") updateTip(pt.x, pt.y);
    requestDraw();
  });

  function releasePointer(e) {
    active.delete(e.pointerId);
    if (state.gesture && state.gesture.type === "pinch") {
      if (active.size === 0) endGesture();
      return;
    }
    if (state.gesture && state.gesture.type === "select") {
      endGesture();
      updateSelectionBar();
      return;
    }
    if (state.gesture && state.gesture.type !== "pinch") endGesture();
  }

  canvas.addEventListener("pointerup", releasePointer);
  canvas.addEventListener("pointercancel", releasePointer);

  canvas.addEventListener("pointerleave", function () {
    state.pointerInside = false;
    hideTip();
    requestDraw();
  });

  canvas.addEventListener("contextmenu", function (e) {
    e.preventDefault();
  });

  canvas.addEventListener(
    "wheel",
    function (e) {
      e.preventDefault();
      var pt = localPoint(e);
      var factor = Math.exp(-e.deltaY * 0.0015);
      zoomAt(pt.x, pt.y, factor);
    },
    { passive: false }
  );

  function zoomAt(px, py, factor) {
    var s = state.cam.scale;
    var newScale = clamp(s * factor, MIN_SCALE, MAX_SCALE);
    if (newScale === s) return;
    var wx = (px - state.cam.x) / s;
    var wy = (py - state.cam.y) / s;
    state.cam.scale = newScale;
    state.cam.x = px - wx * newScale;
    state.cam.y = py - wy * newScale;
    updateZoomLabel();
    requestDraw();
  }

  function zoomCenter(factor) {
    zoomAt(state.viewW / 2, state.viewH / 2, factor);
  }

  function resetView() {
    state.cam.scale = DEFAULT_SCALE;
    state.cam.x = state.viewW / 2;
    state.cam.y = state.viewH / 2;
    updateZoomLabel();
    requestDraw();
  }

  /* ---------- Infobulle (auteur du pixel) ---------- */

  function hideTip() {
    if (!tipEl.hidden) tipEl.hidden = true;
  }

  function updateTip(px, py) {
    if (!state.pointerInside) return;
    if (state.gesture) {
      hideTip();
      return;
    }
    var c = cellAt(px, py);
    if (!c) {
      hideTip();
      return;
    }
    var p = state.pixels.get(keyOf(c.x, c.y));
    if (!p) {
      hideTip();
      return;
    }
    var sw = document.createElement("span");
    sw.className = "tip-swatch";
    sw.style.background = p.color;
    var label = document.createElement("span");
    label.textContent = "(" + c.x + ", " + c.y + ") · " + p.author;
    tipEl.innerHTML = "";
    tipEl.appendChild(sw);
    tipEl.appendChild(label);
    tipEl.hidden = false;
    var tw = tipEl.offsetWidth;
    var th = tipEl.offsetHeight;
    var x = px + 12;
    var y = py + 12;
    if (x + tw > state.viewW - 4) x = px - tw - 12;
    if (y + th > state.viewH - 4) y = py - th - 12;
    tipEl.style.left = Math.max(4, x) + "px";
    tipEl.style.top = Math.max(4, y) + "px";
  }

  /* ---------- Interface ---------- */

  function buildPalette() {
    COLORS.forEach(function (color) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch";
      btn.style.background = color;
      btn.title = color;
      btn.setAttribute("aria-label", "Couleur " + color);
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", function () {
        state.color = color;
        if (state.tool !== "select") state.tool = "paint";
        customColorEl.value = color;
        refreshToolButtons();
        updateSelectionBar();
      });
      paletteEl.appendChild(btn);
    });
  }

  function refreshToolButtons() {
    var swatches = paletteEl.querySelectorAll(".swatch");
    swatches.forEach(function (btn) {
      var isCurrent = state.tool === "paint" && btn.title.toLowerCase() === state.color.toLowerCase();
      btn.setAttribute("aria-pressed", isCurrent ? "true" : "false");
    });
    eraserBtn.setAttribute("aria-pressed", state.tool === "erase" ? "true" : "false");
    selectBtn.setAttribute("aria-pressed", state.tool === "select" ? "true" : "false");
    canvas.classList.toggle("is-selecting", state.tool === "select");
    requestDraw();
  }

  /* ---------- Sélection de pixels ---------- */

  function countSelected() {
    var r = state.sel;
    if (!r) return 0;
    var n = 0;
    state.pixels.forEach(function (p) {
      if (p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1) n++;
    });
    return n;
  }

  function updateSelectionBar() {
    if (!selBar) return;
    if (!state.sel) {
      selBar.hidden = true;
      return;
    }
    var n = countSelected();
    selBar.hidden = false;
    selSwatch.style.background = state.color;
    selCount.textContent = n + (n > 1 ? " pixels sélectionnés" : " pixel sélectionné");
  }

  function clearSelection() {
    if (!state.sel) return;
    state.sel = null;
    updateSelectionBar();
    requestDraw();
  }

  function setPixelTool(tool) {
    if (tool !== "select") clearSelection();
    state.tool = tool;
    refreshToolButtons();
  }

  function toggleSelectTool() {
    setPixelTool(state.tool === "select" ? "paint" : "select");
  }

  function startSelect(x, y) {
    var c = cellAt(x, y);
    if (!c) return;
    state.gesture = { type: "select", sx: c.x, sy: c.y };
    state.sel = { x0: c.x, y0: c.y, x1: c.x, y1: c.y };
    updateSelectionBar();
    requestDraw();
  }

  function continueSelect(x, y) {
    var g = state.gesture;
    if (!g || g.type !== "select") return;
    var c = cellAt(x, y);
    if (!c) return;
    state.sel = {
      x0: Math.min(g.sx, c.x),
      y0: Math.min(g.sy, c.y),
      x1: Math.max(g.sx, c.x),
      y1: Math.max(g.sy, c.y)
    };
  }

  function applySelection(action) {
    var r = state.sel;
    if (!r) return;
    if (!ensureCanDraw()) return;
    var color = state.color;
    var name = myName();
    var keys = [];
    state.pixels.forEach(function (p, key) {
      if (p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1) keys.push(key);
    });
    if (!keys.length) {
      toast("Aucun pixel dans la sélection.");
      return;
    }
    var done = 0;
    var refused = 0;
    keys.forEach(function (key) {
      var p = state.pixels.get(key);
      if (!p) return;
      if (!canModify(p)) {
        refused++;
        return;
      }
      if (action === "color") {
        if (p.color === color && p.author === name) return;
        var row = {
          x: p.x,
          y: p.y,
          color: color,
          author: name,
          account_id: REMOTE && state.account ? state.account.account_id : null,
          updated_at: new Date().toISOString()
        };
        state.pixels.set(key, row);
        state.pendingDeletes.delete(key);
        state.pending.set(key, row);
      } else {
        state.pixels.delete(key);
        if (!state.pending.delete(key)) state.pendingDeletes.add(key);
      }
      done++;
    });
    if (done > 0) {
      if (!REMOTE) {
        scheduleLocalSave();
      } else {
        scheduleFlush();
      }
      requestDraw();
      clearSelection();
    }
    var other = refused ? " " + refused + (refused > 1 ? " autres appartiennent" : " autre appartient") + " à quelqu'un d'autre." : "";
    if (done > 0) {
      toast(done + (done > 1 ? " pixels " : " pixel ") + (action === "color" ? "coloriés." : "supprimés.") + other);
    } else if (refused > 0) {
      toast(refused > 1 ? "Ces pixels appartiennent à quelqu'un d'autre." : "Ce pixel appartient à quelqu'un d'autre.");
    } else {
      toast("Ces pixels ont déjà cette couleur.");
    }
  }

  /* ---------- Repères (waypoints) partagés ---------- */

  function waypointIsMine(wp) {
    return Boolean(
      wp && state.account && (wp.is_owner || wp.owner_id === state.account.account_id || isAdmin())
    );
  }

  function waypointSet(row) {
    if (!row || !row.id) return;
    var wp = {
      id: row.id,
      owner_id: row.owner_id || null,
      owner_name: row.owner_name || "",
      x: Number(row.x) || 0,
      y: Number(row.y) || 0,
      label: row.label || "Repère",
      is_owner: Boolean(state.account && row.owner_id === state.account.account_id),
      created_at: row.created_at || ""
    };
    state.waypoints.items.set(wp.id, wp);
    requestDraw();
    if (state.waypoints.panelOpen) renderWaypoints();
  }

  function waypointRemove(id) {
    if (!state.waypoints.items.has(id)) return;
    state.waypoints.items.delete(id);
    requestDraw();
    if (state.waypoints.panelOpen) renderWaypoints();
  }

  function loadWaypoints() {
    if (!REMOTE || !state.client) return;
    state.client
      .from("waypoints")
      .select("id,owner_id,owner_name,x,y,label,created_at")
      .order("created_at", { ascending: true })
      .then(function (res) {
        if (res.error) throw res.error;
        (res.data || []).forEach(waypointSet);
      })
      .catch(function (err) {
        console.warn("Repères :", err);
      });
  }

  function drawWaypoints(ox, oy, s, w, h) {
    if (!state.waypoints.items.size) return;
    ctx.save();
    state.waypoints.items.forEach(function (wp) {
      var px = ox + (wp.x + 0.5) * s;
      var py = oy + (wp.y + 0.5) * s;
      if (px < -260 || px > w + 260 || py < -80 || py > h + 80) return;
      ctx.save();
      ctx.translate(px, py);
      ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-5.5, -10);
      ctx.lineTo(5.5, -10);
      ctx.closePath();
      ctx.fillStyle = "#facc15";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -15, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#facc15";
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(0, 0, 0, 0.65)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -15, 3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
      ctx.fill();
      var text = wp.label + " · " + (wp.owner_name || "?");
      ctx.font = "600 12px system-ui, -apple-system, 'Segoe UI', sans-serif";
      var tw = ctx.measureText(text).width;
      var bx = 12;
      var by = -27;
      roundRect(ctx, bx, by, tw + 16, 22, 11);
      ctx.fillStyle = "rgba(11, 11, 13, 0.86)";
      ctx.fill();
      ctx.strokeStyle = "rgba(250, 204, 21, 0.75)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(text, bx + 8, by + 11.5);
      ctx.restore();
    });
    ctx.restore();
  }

  function openWaypointPanel() {
    if (!REMOTE) {
      toast("Les repères ont besoin de la connexion au serveur.");
      return;
    }
    state.waypoints.panelOpen = true;
    waypointPanel.hidden = false;
    waypointToggle.setAttribute("aria-pressed", "true");
    renderWaypoints();
    setTimeout(function () {
      waypointLabel.focus();
    }, 30);
  }

  function closeWaypointPanel() {
    state.waypoints.panelOpen = false;
    if (waypointPanel) waypointPanel.hidden = true;
    if (waypointToggle) waypointToggle.setAttribute("aria-pressed", "false");
  }

  function renderWaypoints() {
    if (!waypointList) return;
    waypointList.innerHTML = "";
    var list = [];
    state.waypoints.items.forEach(function (wp) {
      list.push(wp);
    });
    list.sort(function (a, b) {
      return String(a.label).localeCompare(String(b.label), "fr", { sensitivity: "base" });
    });
    if (!list.length) {
      var empty = document.createElement("p");
      empty.className = "waypoint-empty";
      empty.textContent = "Aucun repère pour l'instant. Écris un nom et clique sur « Poser ici ».";
      waypointList.appendChild(empty);
      return;
    }
    list.forEach(function (wp) {
      var row = document.createElement("div");
      row.className = "waypoint-row";
      var info = document.createElement("div");
      info.className = "waypoint-info";
      var nm = document.createElement("span");
      nm.className = "waypoint-name";
      nm.textContent = wp.label;
      var meta = document.createElement("span");
      meta.className = "waypoint-meta";
      meta.textContent = "par " + (wp.owner_name || "?") + " · (" + wp.x + ", " + wp.y + ")";
      info.appendChild(nm);
      info.appendChild(meta);
      row.appendChild(info);
      var actions = document.createElement("span");
      actions.className = "waypoint-actions";
      var go = document.createElement("button");
      go.type = "button";
      go.className = "btn btn-primary";
      go.textContent = "Aller";
      go.addEventListener("click", function () {
        gotoWaypoint(wp);
      });
      actions.appendChild(go);
      if (waypointIsMine(wp)) {
        var del = document.createElement("button");
        del.type = "button";
        del.className = "btn btn-ghost";
        del.textContent = "Supprimer";
        del.addEventListener("click", function () {
          deleteWaypoint(wp, del);
        });
        actions.appendChild(del);
      }
      row.appendChild(actions);
      waypointList.appendChild(row);
    });
  }

  function gotoWaypoint(wp) {
    var s = state.cam.scale;
    state.cam.x = state.viewW / 2 - (wp.x + 0.5) * s;
    state.cam.y = state.viewH / 2 - (wp.y + 0.5) * s;
    updateZoomLabel();
    requestDraw();
    toast("Repère : " + wp.label);
  }

  function submitWaypoint(e) {
    e.preventDefault();
    if (!REMOTE || !state.client) return;
    if (!ensureAccount("Il faut un compte pour poser un repère. Crée-le, ou connecte-toi.")) return;
    if (!state.account || waypointSubmit.disabled) return;
    var label = waypointLabel.value.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
    if (!label) {
      toast("Donne un nom à ton repère.");
      waypointLabel.focus();
      return;
    }
    if (label.length > 30) {
      toast("Le nom du repère doit faire 30 caractères au plus.");
      return;
    }
    var c = cellAt(state.viewW / 2, state.viewH / 2);
    if (!c) {
      toast("Position invalide. Recentre la vue.");
      return;
    }
    waypointSubmit.disabled = true;
    state.client
      .rpc("waypoint_add", { p_token: state.account.token, p_x: c.x, p_y: c.y, p_label: label })
      .then(function (res) {
        waypointSubmit.disabled = false;
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          if (/^Session/.test(data.error)) {
            lostSession(data.error);
            return;
          }
          toast(data.error);
          return;
        }
        waypointLabel.value = "";
        if (data.waypoint) waypointSet(data.waypoint);
        toast("Repère posé : " + label);
      })
      .catch(function (err) {
        waypointSubmit.disabled = false;
        console.warn("Repère :", err);
        toast("Connexion au serveur impossible. Réessaie.");
      });
  }

  function deleteWaypoint(wp, button) {
    if (!state.client || !state.account) return;
    if (button && button.disabled) return;
    if (button) button.disabled = true;
    state.client
      .rpc("waypoint_delete", { p_token: state.account.token, p_id: wp.id })
      .then(function (res) {
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          if (button) button.disabled = false;
          if (/^Session/.test(data.error)) {
            lostSession(data.error);
            return;
          }
          toast(data.error);
          return;
        }
        waypointRemove(wp.id);
        toast("Repère supprimé.");
      })
      .catch(function (err) {
        if (button) button.disabled = false;
        console.warn("Suppression repère :", err);
        toast("Suppression impossible. Vérifie ta connexion.");
      });
  }

  /* ---------- Compteur de pixels ---------- */

  function renderPixelStats(info) {
    if (!pixelStatsMe || !pixelStatsTop) return;
    var total = Number(info.total) || 0;
    var mine = Number(info.mine) || 0;
    if (REMOTE && state.account) {
      pixelStatsMe.textContent = "Toi : " + mine + (mine === 1 ? " pixel" : " pixels") + " · Total : " + total;
    } else {
      pixelStatsMe.textContent = total + (total === 1 ? " pixel" : " pixels") + " sur la toile";
    }
    pixelStatsTop.innerHTML = "";
    var top = info.top || [];
    top.forEach(function (row, index) {
      var li = document.createElement("li");
      li.className = "pixel-stats-row";
      if (state.account && row.username === state.account.username) li.classList.add("is-me");
      if (!REMOTE && state.pseudo && row.username === state.pseudo) li.classList.add("is-me");
      var rank = document.createElement("span");
      rank.className = "pixel-stats-rank";
      rank.textContent = index + 1 + ".";
      var who = document.createElement("span");
      who.className = "pixel-stats-name";
      who.textContent = row.username || "?";
      var n = document.createElement("span");
      n.className = "pixel-stats-count";
      n.textContent = String(Number(row.count) || 0);
      li.appendChild(rank);
      li.appendChild(who);
      li.appendChild(n);
      pixelStatsTop.appendChild(li);
    });
  }

  function localPixelStats() {
    var counts = {};
    var total = 0;
    state.pixels.forEach(function (p) {
      total++;
      var name = p.author || "?";
      counts[name] = (counts[name] || 0) + 1;
    });
    var top = Object.keys(counts)
      .map(function (name) {
        return { username: name, count: counts[name] };
      })
      .sort(function (a, b) {
        return b.count - a.count || String(a.username).localeCompare(String(b.username));
      })
      .slice(0, 10);
    var mine = state.pseudo ? counts[state.pseudo] || 0 : 0;
    renderPixelStats({ total: total, mine: mine, top: top });
  }

  function loadPixelStats() {
    if (!REMOTE || !state.client) {
      localPixelStats();
      return;
    }
    var token = state.account ? state.account.token : "";
    state.client
      .rpc("pixel_stats", { p_token: token })
      .then(function (res) {
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) return;
        renderPixelStats(data);
      })
      .catch(function (err) {
        console.warn("Compteur de pixels :", err);
      });
  }

  /* ---------- Notifications (demandes d'ami) ---------- */

  function setFriendBadge(count) {
    var n = Math.max(0, Number(count) || 0);
    state.notif.incoming = n;
    [menuBadge, sideFriendsBadge].forEach(function (el) {
      if (!el) return;
      el.textContent = n > 99 ? "99+" : String(n);
      el.hidden = n <= 0;
    });
  }

  function refreshFriendBadge() {
    if (!REMOTE || !state.client || !state.account || state.notif.busy) return;
    state.notif.busy = true;
    state.client
      .rpc("friend_list", { p_token: state.account.token })
      .then(function (res) {
        state.notif.busy = false;
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) return;
        setFriendBadge((data.incoming || []).length);
      })
      .catch(function (err) {
        state.notif.busy = false;
        console.warn("Notifications :", err);
      });
  }

  function startNotifPoll() {
    stopNotifPoll();
    if (!REMOTE) return;
    setFriendBadge(0);
    refreshFriendBadge();
    state.notif.timer = setInterval(refreshFriendBadge, 20000);
  }

  function stopNotifPoll() {
    if (state.notif.timer) {
      clearInterval(state.notif.timer);
      state.notif.timer = null;
    }
    state.notif.busy = false;
  }

  function submitPassword(e) {
    e.preventDefault();
    if (!REMOTE || !state.client || !state.account || passwordSubmit.disabled) return;
    passwordError.hidden = true;
    passwordError.textContent = "";
    var oldPw = passwordOld.value;
    var newPw = passwordNew.value;
    if (!oldPw) {
      passwordError.textContent = "Entre ton mot de passe actuel.";
      passwordError.hidden = false;
      passwordOld.focus();
      return;
    }
    if (newPw.length < 6) {
      passwordError.textContent = "Le nouveau mot de passe doit faire au moins 6 caractères.";
      passwordError.hidden = false;
      passwordNew.focus();
      return;
    }
    if (newPw.length > 72) {
      passwordError.textContent = "Le nouveau mot de passe doit faire au plus 72 caractères.";
      passwordError.hidden = false;
      passwordNew.focus();
      return;
    }
    passwordSubmit.disabled = true;
    state.client
      .rpc("account_change_password", {
        p_token: state.account.token,
        p_old_password: oldPw,
        p_new_password: newPw
      })
      .then(function (res) {
        passwordSubmit.disabled = false;
        if (res.error) throw res.error;
        var data = res.data || {};
        if (data.error) {
          if (/^Session/.test(data.error)) {
            lostSession(data.error);
            return;
          }
          passwordError.textContent = data.error;
          passwordError.hidden = false;
          return;
        }
        passwordOld.value = "";
        passwordNew.value = "";
        passwordForm.hidden = true;
        toast("Mot de passe changé.");
      })
      .catch(function (err) {
        passwordSubmit.disabled = false;
        console.warn("Mot de passe :", err);
        passwordError.textContent = "Connexion au serveur impossible. Réessaie.";
        passwordError.hidden = false;
      });
  }

  function bindUI() {
    buildPalette();
    customColorEl.value = state.color;
    refreshToolButtons();

    customColorEl.addEventListener("input", function () {
      state.color = customColorEl.value;
      if (state.tool !== "select") state.tool = "paint";
      refreshToolButtons();
      updateSelectionBar();
    });

    eraserBtn.addEventListener("click", function () {
      setPixelTool(state.tool === "erase" ? "paint" : "erase");
    });

    selectBtn.addEventListener("click", toggleSelectTool);
    selColorBtn.addEventListener("click", function () {
      applySelection("color");
    });
    selDeleteBtn.addEventListener("click", function () {
      applySelection("delete");
    });
    selCancelBtn.addEventListener("click", clearSelection);

    waypointToggle.addEventListener("click", function () {
      if (state.waypoints.panelOpen) closeWaypointPanel();
      else openWaypointPanel();
    });
    waypointClose.addEventListener("click", closeWaypointPanel);
    waypointForm.addEventListener("submit", submitWaypoint);
    reactHeart.addEventListener("click", function () {
      reactToBoardItem("heart");
    });
    reactThumb.addEventListener("click", function () {
      reactToBoardItem("thumb");
    });
    profilePasswordToggle.addEventListener("click", function () {
      passwordError.hidden = true;
      passwordError.textContent = "";
      passwordForm.hidden = !passwordForm.hidden;
      if (!passwordForm.hidden) passwordOld.focus();
    });
    passwordCancel.addEventListener("click", function () {
      passwordForm.hidden = true;
      passwordOld.value = "";
      passwordNew.value = "";
    });
    passwordForm.addEventListener("submit", submitPassword);
    setInterval(function () {
      if (currentView() === "pixel") loadPixelStats();
    }, 15000);

    zoomInBtn.addEventListener("click", function () {
      if (currentView() === "board") bZoomCenter(1.25);
      else zoomCenter(1.25);
    });

    zoomOutBtn.addEventListener("click", function () {
      if (currentView() === "board") bZoomCenter(0.8);
      else zoomCenter(0.8);
    });

    resetViewBtn.addEventListener("click", function () {
      if (currentView() === "board") bResetView();
      else resetView();
    });

    function onAccountButton() {
      if (REMOTE && state.account) {
        openProfileModal();
      } else {
        openAccountModal("signup");
      }
    }

    pseudoBtn.addEventListener("click", onAccountButton);
    menuAccountBtn.addEventListener("click", onAccountButton);

    accountCancel.addEventListener("click", closeAccountModal);
    accountForm.addEventListener("submit", submitAccount);

    accountTabs.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest(".tab") : null;
      if (!btn) return;
      state.accountMode = btn.getAttribute("data-mode") === "login" ? "login" : "signup";
      applyAccountMode();
      accountError.hidden = true;
      accountError.textContent = "";
    });

    platformMenu.addEventListener("click", function (e) {
      var card = e.target && e.target.closest ? e.target.closest("[data-platform]") : null;
      if (!card) return;
      enterPlatform(card.getAttribute("data-platform"));
    });

    menuBtn.addEventListener("click", openMenu);
    chatForm.addEventListener("submit", submitChat);
    chatSendForm.addEventListener("submit", sendChat);
    chatLeave.addEventListener("click", function () {
      leaveRoom();
      chatName.focus();
    });
    chatTabs.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest(".tab") : null;
      if (!btn) return;
      state.chat.mode = btn.getAttribute("data-chat-mode") === "join" ? "join" : "create";
      applyChatMode();
      chatError.hidden = true;
      chatError.textContent = "";
    });

    if (boardTools) {
      boardTools.addEventListener("click", function (e) {
        var btn = e.target && e.target.closest ? e.target.closest("[data-board-tool]") : null;
        if (!btn) return;
        setBoardTool(btn.getAttribute("data-board-tool"));
      });
    }
    boardForm.addEventListener("submit", submitBoardCompose);
    boardCancel.addEventListener("click", function () {
      clearBoardCompose();
      setBoardTool("move");
    });
    boardRotation.addEventListener("input", function () {
      setBoardRotation(boardRotation.value);
    });
    boardRotationRandom.addEventListener("click", function () {
      setBoardRotation(randomTilt());
    });
    boardPhotoFile.addEventListener("change", onBoardPhotoChange);
    boardAudioFile.addEventListener("change", onBoardAudioChange);
    boardMicBtn.addEventListener("click", toggleBoardMic);
    boardAudioPreview.addEventListener("loadedmetadata", function () {
      var c = state.board.compose;
      if (c && c.kind === "audio" && isFinite(boardAudioPreview.duration) && boardAudioPreview.duration > 0) {
        c.duration = Math.round(boardAudioPreview.duration);
      }
    });
    boardViewClose.addEventListener("click", closeBoardView);
    boardViewDelete.addEventListener("click", deleteBoardViewItem);
    boardViewAudio.addEventListener("play", function () {
      var it = state.board.viewItem;
      if (it) {
        state.board.playingId = it.id;
        requestBoardDraw();
      }
    });
    boardViewAudio.addEventListener("pause", clearBoardPlaying);
    boardViewAudio.addEventListener("ended", clearBoardPlaying);
    friendSearchForm.addEventListener("submit", submitFriendSearch);

    htmlQuit.addEventListener("click", closeHtmlPage);
    expForm.addEventListener("submit", submitExp);
    expName.addEventListener("input", expErrorReset);
    expLogoFile.addEventListener("change", onExpLogoChange);
    expHtmlFile.addEventListener("change", onExpHtmlChange);
    expCancel.addEventListener("click", closeExpModal);
    expNewBtn.addEventListener("click", function () {
      if (!ensureAccount("Il faut un compte pour poster une expérience. Crée-le, ou connecte-toi.")) return;
      openExpModal();
    });
    creativityRefresh.addEventListener("click", function () {
      loadExperiences();
    });
    openCreativityBtn.addEventListener("click", function () {
      enterPlatform("creativity");
    });
    homeSearchForm.addEventListener("submit", function (e) {
      e.preventDefault();
      runHomeSearch(true);
    });
    homeSearchInput.addEventListener("input", function () {
      if (state.homeSearchTimer) clearTimeout(state.homeSearchTimer);
      state.homeSearchTimer = setTimeout(function () {
        runHomeSearch(false);
      }, 160);
    });

    sideToggle.addEventListener("click", function () {
      if (state.sideOpen) closeSidePanel();
      else openSidePanel();
    });
    sideOverlay.addEventListener("click", closeSidePanel);
    sideClose.addEventListener("click", closeSidePanel);
    sidePanel.addEventListener("click", function (e) {
      var item = e.target && e.target.closest ? e.target.closest("[data-side-platform]") : null;
      if (!item) return;
      closeSidePanel();
      if (state.chat.room) leaveRoom();
      stopBoardPoll();
      clearHtmlFrame();
      if (!boardModal.hidden) clearBoardCompose();
      enterPlatform(item.getAttribute("data-side-platform"));
    });
    sideCreativity.addEventListener("click", function () {
      closeSidePanel();
      if (state.chat.room) leaveRoom();
      stopBoardPoll();
      clearHtmlFrame();
      enterPlatform("creativity");
    });
    sideAccount.addEventListener("click", function () {
      closeSidePanel();
      if (REMOTE && state.account) openProfileModal();
      else openAccountModal("signup");
    });
    sideFriends.addEventListener("click", function () {
      closeSidePanel();
      openMenu();
      setTimeout(function () {
        if (!friendSearchForm.hidden) {
          friendSearchForm.scrollIntoView({ block: "center", behavior: "smooth" });
          friendSearchInput.focus();
        }
      }, 80);
    });

    profileClose.addEventListener("click", function () {
      profileModal.hidden = true;
    });

    profileLogout.addEventListener("click", function () {
      if (state.chat.room) leaveRoom();
      stopBoardPoll();
      closeBoardView();
      if (!boardModal.hidden) clearBoardCompose();
      if (REMOTE && state.account) {
        if (state.pending.size || state.pendingDeletes.size) flush();
        clearAccount(true);
      } else {
        state.pseudo = "";
        storageRemove(STORAGE_PSEUDO);
        refreshAccountButton();
      }
      profileModal.hidden = true;
      if (currentView() === "board") startBoardPoll();
      toast("Déconnecté.");
    });

    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (state.sideOpen) closeSidePanel();
        if (state.waypoints.panelOpen) closeWaypointPanel();
        if (!expModal.hidden) closeExpModal();
        if (!boardViewModal.hidden) closeBoardView();
        if (!boardModal.hidden) {
          clearBoardCompose();
          setBoardTool("move");
        }
        if (!modal.hidden) closeAccountModal();
        if (!profileModal.hidden) profileModal.hidden = true;
        clearSelection();
        return;
      }
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      var view = currentView();
      if (view === "chat") return;

      if (e.code === "Space") {
        e.preventDefault();
        if (!state.spaceDown) {
          state.spaceDown = true;
          state.board.spaceDown = true;
          canvas.classList.add("is-space");
          boardCanvas.classList.add("is-space");
        }
        return;
      }
      if (e.key === "+" || e.key === "=") {
        if (view === "board") bZoomCenter(1.25);
        else zoomCenter(1.25);
      } else if (e.key === "-") {
        if (view === "board") bZoomCenter(0.8);
        else zoomCenter(0.8);
      } else if (e.key === "0") {
        if (view === "board") bResetView();
        else resetView();
      } else if (view === "board" && (e.key === "c" || e.key === "C")) {
        setBoardTool("pencil");
      } else if (view === "board" && (e.key === "m" || e.key === "M")) {
        setBoardTool("move");
      } else if (view === "pixel" && (e.key === "e" || e.key === "E")) {
        setPixelTool(state.tool === "erase" ? "paint" : "erase");
      } else if (view === "pixel" && (e.key === "s" || e.key === "S")) {
        toggleSelectTool();
      }
    });

    window.addEventListener("keyup", function (e) {
      if (e.code === "Space") {
        state.spaceDown = false;
        state.board.spaceDown = false;
        canvas.classList.remove("is-space");
        boardCanvas.classList.remove("is-space");
      }
    });

    window.addEventListener("blur", function () {
      state.spaceDown = false;
      state.board.spaceDown = false;
      canvas.classList.remove("is-space");
      boardCanvas.classList.remove("is-space");
    });

    window.addEventListener("resize", function () {
      resizeCanvas();
      resizeBoard();
    });
    if (window.ResizeObserver) {
      new ResizeObserver(resizeCanvas).observe(wrap);
      new ResizeObserver(resizeBoard).observe(boardWrap);
    }

    window.addEventListener("online", function () {
      if (REMOTE && state.status === "offline") {
        if (state.pending.size || state.pendingDeletes.size) scheduleFlush();
      }
    });
    window.addEventListener("offline", function () {
      if (REMOTE) setStatus("offline");
    });

    window.addEventListener("beforeunload", function () {
      if (REMOTE && state.client && (state.pending.size || state.pendingDeletes.size)) {
        flush();
      }
    });
  }

  /* ---------- Démarrage ---------- */

  function showView(view) {
    appEl.setAttribute("data-view", view);
    wrap.hidden = view !== "pixel";
    chatView.hidden = view !== "chat";
    boardView.hidden = view !== "board";
    htmlView.hidden = view !== "html";
    creativityView.hidden = view !== "creativity";
  }

  function enterPlatform(name) {
    if (name !== "pixel" && name !== "chat" && name !== "board" && name !== "creativity") return;
    if (name === "chat") {
      if (!REMOTE) {
        toast("La discussion a besoin de la connexion au serveur.");
        return;
      }
      if (!state.account) {
        state.pendingPlatform = "chat";
        openAccountModal("signup", "Il faut un compte pour la discussion. Crée-le, ou connecte-toi.");
        return;
      }
    }
    if (name === "board" && !REMOTE) {
      toast("Le tableau des souvenirs a besoin de la connexion au serveur.");
      return;
    }
    if (name === "creativity" && !REMOTE) {
      toast("Le panneau de créativité a besoin de la connexion au serveur.");
      return;
    }
    closeSidePanel();
    platformMenu.hidden = true;
    clearHtmlFrame();
    showView(name);
    if (name === "pixel") {
      if ((REMOTE && !state.account) || (!state.account && !state.pseudo)) {
        openAccountModal("signup");
      }
      updateZoomLabel();
      loadPixelStats();
      requestDraw();
      return;
    }
    if (name === "board") {
      setBoardTool("move");
      resizeBoard();
      updateBoardZoomLabel();
      startBoardPoll();
      requestBoardDraw();
      return;
    }
    if (name === "creativity") {
      renderCreativity();
      loadExperiences();
      return;
    }
    applyChatMode();
    renderRecentRooms();
    if (!state.chat.room) {
      chatJoin.hidden = false;
      chatRoom.hidden = true;
    }
  }

  function openMenu() {
    if (state.chat.room) leaveRoom();
    stopChatPoll();
    stopBoardPoll();
    closeBoardView();
    closeSidePanel();
    clearHtmlFrame();
    if (!boardModal.hidden) clearBoardCompose();
    if (!expModal.hidden) closeExpModal();
    setBoardTool("move");
    showView("pixel");
    platformMenu.hidden = false;
    refreshAccountButton();
    loadFriendsPanel();
    updateZoomLabel();
    requestDraw();
    if (REMOTE) loadExperiences();
  }

  function init() {
    bindUI();
    refreshAccountButton();
    loadFriendsPanel();
    resizeCanvas();
    setStatus(REMOTE ? "connecting" : "local");

    if (REMOTE) {
      initRemote();
      loadExperiences();
    } else {
      loadLocal();
      requestDraw();
    }

    var flash = "";
    try {
      flash = sessionStorage.getItem(STORAGE_FLASH) || "";
      sessionStorage.removeItem(STORAGE_FLASH);
    } catch (err) {
      /* ignore */
    }
    if (flash) toast(flash);

    showView("pixel");
    platformMenu.hidden = false;
    var hasAccount = REMOTE ? Boolean(state.account) : Boolean(state.pseudo);
    if (!hasAccount) {
      openAccountModal("signup");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
