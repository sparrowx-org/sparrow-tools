/*!
 * Adapted from LeiBox "FluidTooltip" React package.
 * Source: https://leibox.pantoria.cn/docs/animations/fluid-tooltip
 * Implementation: LeiBox DOM/CSS/GSAP fluid navigation tooltip.
 *
 * Lucide icons: Copyright (c) 2026 Lucide Icons and Contributors, ISC License.
 * Derived Feather icons: Copyright (c) 2013-present Cole Bemis, MIT License.
 * The upstream demo font and painting are intentionally not bundled here.
 */
import { gsap } from "gsap";
import { createSurface } from "./motion-runtime";

const CSS = `
.ft-scene {
  position: relative;
  width: 100%;
  height: var(--motion-height, 360px);
  overflow: visible;
  isolation: isolate;
  background: transparent;
  color: var(--foreground, #18181b);
  font-family: ui-sans-serif, system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}
.ft-stage {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.ft-rail {
  position: absolute;
  left: 0;
  display: flex;
  width: 72px;
  flex-direction: column;
  gap: 4px;
}
.ft-trigger {
  position: relative;
  display: grid;
  width: 44px;
  height: 44px;
  flex: 0 0 44px;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 14px;
  background: transparent;
  color: var(--foreground, #18181b);
  cursor: pointer;
  pointer-events: auto;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.ft-trigger:focus-visible {
  outline: 2px solid color-mix(in oklch, var(--primary, #7c5cff) 72%, transparent);
  outline-offset: 2px;
}
.ft-trigger svg {
  width: 20px;
  height: 20px;
  pointer-events: none;
}
.ft-tooltip {
  position: absolute;
  left: 52px;
  top: 0;
  width: 0;
  height: 34px;
  overflow: hidden;
  border: 1px solid var(--border, rgba(24, 24, 27, 0.12));
  border-radius: 17px;
  background: var(--popover, #18181b);
  color: var(--popover-foreground, #fafafa);
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.16);
  pointer-events: none;
  opacity: 0;
  will-change: transform, width, opacity;
  z-index: 10;
}
.ft-label-track {
  position: absolute;
  left: 14px;
  top: 0;
  will-change: transform;
}
.ft-label-row {
  position: absolute;
  left: 0;
  display: flex;
  align-items: center;
  height: 34px;
  width: max-content;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
}
`;

const DEFAULT_ITEMS = [
  { id: "home", label: "全部工具" },
  { id: "client", label: "客户端工具" },
  { id: "server", label: "服务端工具" },
  { id: "recent", label: "最近使用" },
  { id: "search", label: "搜索工具" },
  { id: "theme", label: "切换主题" },
];

const ICONS = {
  home: '<rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect><rect x="14" y="14" width="7" height="7" rx="1.5"></rect>',
  client:
    '<rect width="20" height="14" x="2" y="3" rx="2"></rect><line x1="8" x2="16" y1="21" y2="21"></line><line x1="12" x2="12" y1="17" y2="21"></line>',
  server:
    '<rect width="20" height="8" x="2" y="2" rx="2"></rect><rect width="20" height="8" x="2" y="14" rx="2"></rect><line x1="6" x2="6.01" y1="6" y2="6"></line><line x1="6" x2="6.01" y1="18" y2="18"></line>',
  recent:
    '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path><path d="M12 7v5l4 2"></path>',
  search:
    '<circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path>',
  theme:
    '<path d="M12 8a2.83 2.83 0 0 0 4 4 4 4 0 1 1-4-4"></path><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.9 4.9 1.4 1.4"></path><path d="m17.7 17.7 1.4 1.4"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.3 17.7-1.4 1.4"></path><path d="m19.1 4.9-1.4 1.4"></path>',
};

function createMarkup(items) {
  return `
<main class="ft-scene notranslate" translate="no" aria-label="主导航">
  <div class="ft-stage">
    <nav class="ft-rail" aria-label="主导航">
      ${items.map(
        (item, index) => `
        <button
          type="button"
          class="ft-trigger"
          data-item="${item.id}"
          aria-label="${item.label}"
          aria-keyshortcuts="${index < 5 ? `Meta+${index + 1} Control+${index + 1}` : ""}"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[item.id] ?? ICONS.home}</svg>
        </button>`,
      ).join("")}
    </nav>
    <div class="ft-tooltip" role="tooltip" aria-hidden="true">
      <div class="ft-label-track">
        ${items.map(
          (item) => `
          <div class="ft-label-row" data-label="${item.id}" aria-hidden="true">
            <span class="ft-label">${item.label}</span>
          </div>`,
        ).join("")}
      </div>
    </div>
  </div>
</main>
`;
}

function createFluidTooltip(target, initial, css, markup, items) {
  const scope = createSurface(target, { css, markup, width: 200, height: 360 }, initial);
  const { root, on } = scope;
  const scene = root.querySelector(".ft-scene");
  const rail = root.querySelector(".ft-rail");
  const tip = root.querySelector(".ft-tooltip");
  const track = root.querySelector(".ft-label-track");
  const buttons = [...root.querySelectorAll(".ft-trigger")];
  const rows = [...root.querySelectorAll(".ft-label-row")];
  const state = { y: 0, width: 0, opacity: 0 };
  const centers = [];
  const widths = [];
  let options = { ...initial };
  let active = items.some((item) => item.id === initial?.active)
    ? initial.active
    : void 0;
  let hint = -1;
  let tween = null;
  let hideTimer = 0;
  let dead = false;
  let ready = false;

  tip.id = `ft-tip-${Math.random().toString(36).slice(2, 10)}`;

  function paint() {
    if (dead) return;
    tip.style.transform = `translateY(${state.y}px)`;
    tip.style.width = `${state.width}px`;
    tip.style.opacity = String(state.opacity);
    track.style.transform = `translateY(${-state.y}px)`;
  }

  function cancelHide() {
    if (!hideTimer) return;
    scope.clearTimeout(hideTimer);
    hideTimer = 0;
  }

  function highlight(immediate = false) {
    buttons.forEach((button, index) => {
      const selected = items[index].id === active;
      button.setAttribute("aria-current", selected ? "page" : "false");
      const backgroundColor = selected
        ? "rgba(124,92,255,.16)"
        : index === hint
          ? "rgba(124,92,255,.08)"
          : "rgba(124,92,255,0)";
      if (immediate || scope.reduced()) {
        gsap.set(button, { backgroundColor });
      } else {
        gsap.to(button, { backgroundColor, duration: 0.13, overwrite: true });
      }
    });
  }

  function show(index, immediate = false) {
    if (dead || index < 0 || index >= items.length) return;
    cancelHide();
    hint = index;
    scene.dataset.hint = items[index].id;
    tip.setAttribute("aria-hidden", "false");
    tip.setAttribute("aria-label", rows[index].querySelector(".ft-label").textContent);
    buttons.forEach((button, itemIndex) => {
      if (itemIndex === index) button.setAttribute("aria-describedby", tip.id);
      else button.removeAttribute("aria-describedby");
    });
    if (!ready) return;
    tween?.kill();
    highlight(immediate);
    const next = { y: centers[index] - 17, width: widths[index], opacity: 1 };
    if (immediate || scope.reduced()) {
      Object.assign(state, next);
      paint();
      return;
    }
    const first = state.opacity < 0.01;
    if (first) {
      state.y = next.y;
      state.width = next.width;
      paint();
    }
    tween = gsap.to(state, {
      ...next,
      duration: first ? 0.15 : 0.43,
      ease: first ? "power2.out" : "expo.out",
      overwrite: true,
      onUpdate: paint,
    });
  }

  function hide(immediate = false) {
    cancelHide();
    hint = -1;
    scene.dataset.hint = "none";
    tip.setAttribute("aria-hidden", "true");
    buttons.forEach((button) => button.removeAttribute("aria-describedby"));
    tween?.kill();
    highlight(immediate);
    if (immediate || scope.reduced()) {
      state.opacity = 0;
      paint();
    } else {
      tween = gsap.to(state, {
        opacity: 0,
        duration: 0.15,
        ease: "power2.out",
        onUpdate: paint,
      });
    }
  }

  function leave() {
    cancelHide();
    hideTimer = scope.setTimeout(() => {
      hideTimer = 0;
      const focused = buttons.indexOf(root.activeElement);
      if (focused >= 0) show(focused);
      else hide();
    }, 75);
  }

  function select(index) {
    active = items[index].id;
    scene.dataset.active = active;
    highlight();
    show(index);
    options.onSelect?.(active);
  }

  function fit() {
    if (dead) return;
    rail.style.top = `${Math.max(0, (scene.clientHeight - rail.offsetHeight) / 2)}px`;
    buttons.forEach((button, index) => {
      centers[index] = rail.offsetTop + button.offsetTop + button.offsetHeight / 2;
      rows[index].style.top = `${centers[index] - 17}px`;
      widths[index] = Math.ceil(rows[index].offsetWidth + 28);
    });
    if (ready && hint >= 0) {
      tween?.kill();
      Object.assign(state, {
        y: centers[hint] - 17,
        width: widths[hint],
        opacity: 1,
      });
      tip.setAttribute("aria-label", rows[hint].querySelector(".ft-label").textContent);
    }
    paint();
  }

  buttons.forEach((button, index) => {
    on(button, "pointerenter", (event) => {
      if (event.pointerType !== "touch") show(index);
    });
    on(button, "pointerleave", (event) => {
      if (event.pointerType !== "touch") leave();
    });
    on(button, "focus", () => show(index));
    on(button, "blur", leave);
    on(button, "click", () => select(index));
    on(button, "keydown", (event) => {
      let next = index;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        next = (index + 1) % buttons.length;
      } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        next = (index + buttons.length - 1) % buttons.length;
      } else if (event.key === "Home") {
        next = 0;
      } else if (event.key === "End") {
        next = buttons.length - 1;
      } else if (event.key === "Escape") {
        event.preventDefault();
        hide(true);
        return;
      } else {
        return;
      }
      event.preventDefault();
      buttons[next].focus();
    });
  });

  on(scene, "pointerdown", (event) => {
    if (!event.target.closest(".ft-trigger")) {
      root.activeElement?.blur();
      hide();
    }
  });
  on(scope.document, "pointerdown", (event) => {
    if (!event.composedPath().includes(scope.element)) hide();
  });
  on(scene, "keydown", (event) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
    const index = Number(event.key) - 1;
    if (index >= 0 && index < 5) {
      event.preventDefault();
      buttons[index].focus();
      select(index);
    }
  });

  const media = scope.matchMedia("(prefers-reduced-motion: reduce)");
  on(media, "change", () => {
    if (!scope.reduced()) return;
    tween?.kill();
    gsap.killTweensOf(buttons);
    if (hint >= 0) show(hint, true);
    else hide(true);
  });
  on(scope.document, "visibilitychange", () => {
    if (scope.document.hidden) {
      cancelHide();
      tween?.pause();
    } else {
      tween?.resume();
    }
  });

  const resize = new scope.ResizeObserver(fit);
  resize.observe(scene);
  scope.addCleanup(() => resize.disconnect());

  fit();
  highlight(true);
  scene.dataset.active = active ?? "";
  scene.dataset.hint = "none";
  tip.setAttribute("aria-hidden", "true");
  ready = true;
  scope.ready();

  scope.addCleanup(() => {
    dead = true;
    cancelHide();
    tween?.kill();
    gsap.killTweensOf([state, ...buttons]);
  });

  return {
    ...scope.controller,
    update(next) {
      if (dead) return;
      options = { ...options, ...next };
      scope.controller.update(next);
      if (Object.prototype.hasOwnProperty.call(next, "active")) {
        active = items.some((item) => item.id === next.active)
          ? next.active
          : void 0;
        scene.dataset.active = active ?? "";
        highlight();
      }
      fit();
    },
  };
}

export function mountFluidTooltip(target, options = {}) {
  const items =
    Array.isArray(options.items) && options.items.length > 0
      ? options.items
      : DEFAULT_ITEMS;
  return createFluidTooltip(target, options, CSS, createMarkup(items), items);
}
