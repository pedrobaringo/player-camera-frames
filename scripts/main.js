const MODULE_ID = "player-camera-frames";
const SETTING_KEY = "playerFrames";
const CLIENT_HIDE_KEY = "hideOverlays";
const CLIENT_DOCK_KEY = "showOverlaysInDock";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/**
 * Resolves the default display name for a user:
 * assigned character name if present, otherwise the user's name.
 */
function getDefaultUserLabel(user) {
  return user?.character?.name?.trim() || user?.name || "";
}

/**
 * Converts a #rrggbb hex color into an rgba(...) string with alpha in [0..1].
 */
function hexToRgba(hex, alpha = 0.78) {
  const clampedAlpha = Math.max(0, Math.min(1, Number(alpha)));
  const clean = String(hex || "#000000").replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `rgba(0, 0, 0, ${clampedAlpha})`;
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${clampedAlpha})`;
}

class CameraFramesConfig extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "player-camera-frames-config",
    tag: "form",
    window: {
      title: "Player Camera Frames Configuration",
      icon: "fas fa-portrait",
      resizable: true
    },
    position: {
      width: 540,
      height: 780
    },
    form: {
      handler: CameraFramesConfig.#onSubmit,
      submitOnChange: false,
      closeOnSubmit: true
    }
  };

  static PARTS = {
    form: {
      template: `modules/${MODULE_ID}/templates/config.hbs`
    }
  };

  async _prepareContext() {
    const saved = game.settings.get(MODULE_ID, SETTING_KEY) || {};

    const configuredFonts = Object.values(CONFIG.fontDefinitions || {})
      .map((def) => def?.family || def?.name)
      .filter(Boolean);

    const savedFonts = Object.values(saved)
      .map((entry) => entry?.fontFamily)
      .filter(Boolean);

    const fontSet = new Set([
      "Signika",
      "Modesto Condensed",
      "Amiri",
      "Courier Prime",
      ...Object.keys(CONFIG.fontDefinitions || {}),
      ...configuredFonts,
      ...savedFonts
    ]);
    const fonts = Array.from(fontSet).sort((a, b) => a.localeCompare(b));

    const players = game.users.map((user, index) => {
      const data = saved[user.id] || {};
      const selectedFont = data.fontFamily || "Signika";
      const fontOptions = fonts.map((fontName) => ({
        name: fontName,
        selected: fontName === selectedFont
      }));
      const defaultLabel = getDefaultUserLabel(user);

      // Migrate legacy pixel offsets to percentage equivalents if present
      const defaultBottomPct = data.bottomOffsetPct ?? (data.bottomOffset != null ? Number((Number(data.bottomOffset) / 4.62).toFixed(1)) : 8);
      const defaultLeftPct = data.leftOffsetPct ?? (data.leftOffset != null ? Number((Number(data.leftOffset) / 4.62).toFixed(1)) : 0);

      const frameImg = data.frameImg || "";

      return {
        id: user.id,
        name: user.name,
        defaultLabel,
        color: user.color?.css || "#ffffff",
        hasFrame: Boolean(frameImg),
        expanded: index === 0 || Boolean(frameImg),
        frameImg,
        frameShadow: Boolean(data.frameShadow ?? false),
        frameShadowColor: data.frameShadowColor || "#000000",
        frameShadowOpacity: data.frameShadowOpacity ?? 78,
        frameShadowBlur: data.frameShadowBlur ?? 10,
        frameShadowOffsetX: data.frameShadowOffsetX ?? 0,
        frameShadowOffsetY: data.frameShadowOffsetY ?? 4,
        showNameplate: Boolean(data.showNameplate ?? true),
        customName: data.customName || "",
        fontFamily: selectedFont,
        fontOptions,
        fontSize: data.fontSize ?? 18,
        textColor: data.textColor || "#f7f3e8",
        maxWidth: data.maxWidth ?? 104,
        bottomOffsetPct: defaultBottomPct,
        leftOffsetPct: defaultLeftPct
      };
    });

    return { players };
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    this.bringToFront();

    const root = this.element;
    root.querySelectorAll(".pcf-player-card").forEach((card) => {
      const toggle = card.querySelector(".pcf-shadow-toggle");
      const optionsBox = card.querySelector(".pcf-shadow-options");
      if (!toggle || !optionsBox) return;

      const syncVisibility = () => {
        optionsBox.classList.toggle("is-hidden", !toggle.checked);
      };

      syncVisibility();
      toggle.addEventListener("change", syncVisibility);
    });
  }

  static async #onSubmit(event, form, formData) {
    const raw = formData.object;
    const expanded = raw.players ? raw : foundry.utils.expandObject(raw);
    const current = foundry.utils.deepClone(game.settings.get(MODULE_ID, SETTING_KEY) || {});
    const submittedPlayers = expanded.players || {};

    for (const [userId, playerCfg] of Object.entries(submittedPlayers)) {
      current[userId] = {
        ...(current[userId] || {}),
        ...playerCfg
      };
    }

    await game.settings.set(MODULE_ID, SETTING_KEY, current);
  }
}

/**
 * Applies or updates the frame overlay and nameplate on a single .camera-view element
 * (works for both docked views inside #camera-views and popped-out views).
 */
function applyFrameToView(viewEl) {
  const userId = viewEl.dataset?.user;
  if (!userId) return;

  const videoContainer = viewEl.querySelector(".video-container");
  if (!videoContainer) return;

  let overlay = videoContainer.querySelector(".pcf-frame-overlay");

  // Per-client opt-out: hide overlays locally without affecting other players
  if (game.settings.get(MODULE_ID, CLIENT_HIDE_KEY)) {
    overlay?.remove();
    viewEl.classList.remove("pcf-has-frame");
    return;
  }

  // Per-client dock preference: hide overlays inside #camera-views if unchecked
  const isDocked = Boolean(viewEl.closest("#camera-views"));
  if (isDocked && !game.settings.get(MODULE_ID, CLIENT_DOCK_KEY)) {
    overlay?.remove();
    viewEl.classList.remove("pcf-has-frame");
    return;
  }

  const user = game.users.get(userId);
  if (!user) return;

  const allConfigs = game.settings.get(MODULE_ID, SETTING_KEY) || {};
  const cfg = allConfigs[userId];

  if (!cfg?.frameImg) {
    overlay?.remove();
    viewEl.classList.remove("pcf-has-frame");
    return;
  }

  viewEl.classList.add("pcf-has-frame");

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "pcf-frame-overlay";
    overlay.innerHTML = `
      <img class="pcf-frame-img" alt="" />
      <div class="pcf-nameplate"></div>
    `;
    videoContainer.appendChild(overlay);
  }

  const imgEl = overlay.querySelector(".pcf-frame-img");
  const nameEl = overlay.querySelector(".pcf-nameplate");

  if (imgEl.getAttribute("src") !== cfg.frameImg) {
    imgEl.src = cfg.frameImg;
  }

  const hasFrameShadow = Boolean(cfg.frameShadow);
  if (hasFrameShadow) {
    const opacity = Number(cfg.frameShadowOpacity ?? 78) / 100;
    const blur = Number(cfg.frameShadowBlur ?? 10);
    const offsetX = Number(cfg.frameShadowOffsetX ?? 0);
    const offsetY = Number(cfg.frameShadowOffsetY ?? 4);
    const shadowRgba = hexToRgba(cfg.frameShadowColor || "#000000", opacity);
    imgEl.style.filter = `drop-shadow(${offsetX}px ${offsetY}px ${blur}px ${shadowRgba})`;
  } else {
    imgEl.style.filter = "none";
  }

  const showNameplate = Boolean(cfg.showNameplate ?? true);
  if (!showNameplate) {
    nameEl.style.display = "none";
  } else {
    nameEl.style.display = "block";
    const manualName = cfg.customName?.trim();
    const displayName = manualName || getDefaultUserLabel(user);
    const bottomPct = Number(cfg.bottomOffsetPct ?? (cfg.bottomOffset != null ? Number(cfg.bottomOffset) / 4.62 : 8));
    const leftPct = Number(cfg.leftOffsetPct ?? (cfg.leftOffset != null ? Number(cfg.leftOffset) / 4.62 : 0));
    const maxWidthPct = Number(cfg.maxWidth ?? 104);
    const baseSize = Number(cfg.fontSize ?? 18);
    const minSize = Math.max(8, Math.round(baseSize * 0.55));
    const maxSize = Math.round(baseSize * 1.45);
    const fluidScale = (baseSize / 462) * 100;
    const textColor = cfg.textColor || "#f7f3e8";
    const fontFamily = cfg.fontFamily || "Signika";

    nameEl.textContent = displayName;
    nameEl.style.fontFamily = `"${fontFamily}", "${fontFamily}", sans-serif`;
    nameEl.style.fontSize = `clamp(${minSize}px, ${fluidScale.toFixed(2)}cqw, ${maxSize}px)`;
    nameEl.style.color = textColor;
    nameEl.style.width = `${maxWidthPct}%`;
    nameEl.style.maxWidth = `${maxWidthPct}%`;
    nameEl.style.bottom = `${bottomPct}cqw`;
    nameEl.style.transform = `translateX(calc(-50% + ${leftPct}cqw))`;
  }
}

/**
 * Scans the entire DOM for both docked and popped-out camera views.
 */
function refreshAllCameraFrames() {
  document.querySelectorAll(".camera-view[data-user]").forEach(applyFrameToView);
}

Hooks.once("init", () => {
  game.settings.register(MODULE_ID, CLIENT_HIDE_KEY, {
    name: "Hide Camera Frame Overlays",
    hint: "Disable custom camera frames and nameplates everywhere on your screen only. Other players will still see them.",
    scope: "client",
    config: true,
    type: Boolean,
    default: false,
    onChange: () => refreshAllCameraFrames()
  });

  game.settings.register(MODULE_ID, CLIENT_DOCK_KEY, {
    name: "Show Overlays in Camera Dock",
    hint: "Show custom frames and nameplates on docked cameras on your screen. Uncheck to show overlays only on popped-out cameras.",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => refreshAllCameraFrames()
  });

  game.settings.register(MODULE_ID, SETTING_KEY, {
    name: "Player Camera Frames Data",
    scope: "world",
    config: false,
    type: Object,
    default: {},
    onChange: () => refreshAllCameraFrames()
  });

  game.settings.registerMenu(MODULE_ID, "configMenu", {
    name: "Configure Camera Frames",
    label: "Configure Player Frames",
    hint: "Assign transparent border images and nameplate fonts for each player.",
    icon: "fas fa-portrait",
    type: CameraFramesConfig,
    restricted: true
  });
});

Hooks.once("ready", () => {
  refreshAllCameraFrames();

  const observer = new MutationObserver((mutations) => {
    let needsRefresh = false;
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        if (
          node.matches?.(".camera-view[data-user]") ||
          node.querySelector?.(".camera-view[data-user]") ||
          node.classList?.contains("video-container")
        ) {
          needsRefresh = true;
          break;
        }
      }
      if (needsRefresh) break;
    }
    if (needsRefresh) refreshAllCameraFrames();
  });

  observer.observe(document.body, { childList: true, subtree: true });
});

Hooks.on("renderCameraViews", () => refreshAllCameraFrames());
Hooks.on("updateUser", () => refreshAllCameraFrames());
Hooks.on("updateActor", () => refreshAllCameraFrames());