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

  var state = {
    pixels: new Map(),
    cam: { x: 0, y: 0, scale: DEFAULT_SCALE },
    tool: "paint",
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
    refreshAccountButton();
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
        startDraw(pt.x, pt.y);
      } else if (active.size === 2) {
        state.gesture = null;
        startPinch();
      }
      return;
    }

    if (e.button === 2 || e.button === 1 || state.spaceDown) {
      startPan(pt.x, pt.y);
    } else if (e.button === 0) {
      startDraw(pt.x, pt.y);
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
        state.tool = "paint";
        customColorEl.value = color;
        refreshToolButtons();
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
    requestDraw();
  }

  function bindUI() {
    buildPalette();
    customColorEl.value = state.color;
    refreshToolButtons();

    customColorEl.addEventListener("input", function () {
      state.color = customColorEl.value;
      state.tool = "paint";
      refreshToolButtons();
    });

    eraserBtn.addEventListener("click", function () {
      state.tool = state.tool === "erase" ? "paint" : "erase";
      refreshToolButtons();
    });

    zoomInBtn.addEventListener("click", function () {
      zoomCenter(1.25);
    });

    zoomOutBtn.addEventListener("click", function () {
      zoomCenter(0.8);
    });

    resetViewBtn.addEventListener("click", resetView);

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

    profileClose.addEventListener("click", function () {
      profileModal.hidden = true;
    });

    profileLogout.addEventListener("click", function () {
      if (state.chat.room) leaveRoom();
      if (REMOTE && state.account) {
        if (state.pending.size || state.pendingDeletes.size) flush();
        clearAccount(true);
      } else {
        state.pseudo = "";
        storageRemove(STORAGE_PSEUDO);
        refreshAccountButton();
      }
      profileModal.hidden = true;
      toast("Déconnecté.");
    });

    window.addEventListener("keydown", function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea") return;
      if (appEl.getAttribute("data-view") === "chat") return;

      if (e.code === "Space") {
        e.preventDefault();
        if (!state.spaceDown) {
          state.spaceDown = true;
          canvas.classList.add("is-space");
        }
        return;
      }
      if (e.key === "+" || e.key === "=") {
        zoomCenter(1.25);
      } else if (e.key === "-") {
        zoomCenter(0.8);
      } else if (e.key === "0") {
        resetView();
      } else if (e.key === "e" || e.key === "E") {
        state.tool = state.tool === "erase" ? "paint" : "erase";
        refreshToolButtons();
      } else if (e.key === "Escape") {
        if (!modal.hidden) closeAccountModal();
        if (!profileModal.hidden) profileModal.hidden = true;
      }
    });

    window.addEventListener("keyup", function (e) {
      if (e.code === "Space") {
        state.spaceDown = false;
        canvas.classList.remove("is-space");
      }
    });

    window.addEventListener("blur", function () {
      state.spaceDown = false;
      canvas.classList.remove("is-space");
    });

    window.addEventListener("resize", resizeCanvas);
    if (window.ResizeObserver) {
      new ResizeObserver(resizeCanvas).observe(wrap);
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
  }

  function enterPlatform(name) {
    if (name !== "pixel" && name !== "chat") return;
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
    platformMenu.hidden = true;
    showView(name);
    if (name === "pixel") {
      if ((REMOTE && !state.account) || (!state.account && !state.pseudo)) {
        openAccountModal("signup");
      }
      requestDraw();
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
    showView("pixel");
    platformMenu.hidden = false;
    refreshAccountButton();
    requestDraw();
  }

  function init() {
    bindUI();
    refreshAccountButton();
    resizeCanvas();
    setStatus(REMOTE ? "connecting" : "local");

    if (REMOTE) {
      initRemote();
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
