// Behaviour for the roadmap map: draws the thread between patches from the
// rendered layout, stitches it in as stages scroll into view, traces a
// technology's prerequisite chain on hover or keyboard focus, and keeps the
// stage index in step with the stage on screen.

const SVG_NS = 'http://www.w3.org/2000/svg';
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let teardown = null;
let activeMap = null;

/** Mount behaviour on the map inside `root`, if there is one. Safe to call after every render. */
export function mountMap(root, { animate = false, focusId = null } = {}) {
  teardown?.();
  teardown = null;
  activeMap = null;
  const wrap = root.querySelector('.map-wrap');
  if (!wrap) return;
  const map = wrap.querySelector('.map');
  const svg = wrap.querySelector('.map-threads');
  activeMap = map;
  const stages = [...map.querySelectorAll('.stage')];
  stages.forEach((stage, index) => {
    stage.dataset.stageIndex = String(index);
  });
  const revealed = new Set();
  const shouldAnimate = animate && !reducedMotion() && 'IntersectionObserver' in window;

  const revealStage = (stage) => {
    const index = stage.dataset.stageIndex;
    revealed.add(index);
    stage.classList.add('revealed');
    svg.querySelector(`.stage-threads[data-stage="${index}"]`)?.classList.add('revealed');
  };

  let reveal = null;
  if (shouldAnimate) {
    // Every stage already on screen, even one just peeking in at the bottom, stitches in
    // with this render, in the same frame as the spine; the rest wait until they scroll in.
    wrap.classList.add('will-reveal');
    if (focusId) wrap.classList.add('is-locating');
    const waiting = stages.filter((stage) => {
      const rect = stage.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        revealStage(stage);
        return false;
      }
      return true;
    });
    reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          revealStage(entry.target);
          reveal.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    waiting.forEach((stage) => reveal.observe(stage));
  }

  let frame = 0;
  const draw = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => drawThreads(wrap, map, svg, revealed));
  };
  drawThreads(wrap, map, svg, revealed);

  const resize = new ResizeObserver(draw);
  resize.observe(map);
  document.fonts?.ready.then(() => wrap.isConnected && draw());

  const onEnter = (event) => trace(map, svg, event.target.closest?.('.node, .node-group'));
  const onLeave = () => trace(map, svg, null);
  const onFocusOut = (event) => {
    if (!map.contains(event.relatedTarget)) trace(map, svg, null);
  };
  map.addEventListener('pointerover', onEnter);
  map.addEventListener('focusin', onEnter);
  map.addEventListener('pointerleave', onLeave);
  map.addEventListener('focusout', onFocusOut);

  // The stage index marks whichever stage is crossing the upper part of the screen.
  const index = root.querySelector('.route-index');
  let spyFrame = 0;
  const spy = () => {
    cancelAnimationFrame(spyFrame);
    spyFrame = requestAnimationFrame(() => markViewing(index, stages));
  };
  if (index) {
    markViewing(index, stages);
    window.addEventListener('scroll', spy, { passive: true });
  }

  if (focusId) bringIntoView(map, focusId);

  teardown = () => {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(spyFrame);
    resize.disconnect();
    reveal?.disconnect();
    window.removeEventListener('scroll', spy);
    map.removeEventListener('pointerover', onEnter);
    map.removeEventListener('focusin', onEnter);
    map.removeEventListener('pointerleave', onLeave);
    map.removeEventListener('focusout', onFocusOut);
  };
}

/** Jump to a stage (`stage-3`) or technology id on the mounted map, without a re-render. */
export function jumpTo(id) {
  if (activeMap?.isConnected) bringIntoView(activeMap, id);
}

function markViewing(index, stages) {
  const line = window.innerHeight * 0.4;
  let viewing = stages[0];
  for (const stage of stages) {
    if (stage.getBoundingClientRect().top > line) break;
    viewing = stage;
  }
  for (const item of index.querySelectorAll('li')) item.classList.toggle('is-viewing', item.dataset.indexStage === viewing?.dataset.stageIndex);
}

/** Scroll a technology's patch into view, focus it and flash it once. */
function bringIntoView(map, id) {
  const stage = /^stage-\d+$/.test(id) ? map.querySelector(`#${id}`) : null;
  const node = stage || map.querySelector(`#node-${CSS.escape(id)}`);
  if (!node || node.hidden) return;
  node.scrollIntoView({ block: stage ? 'start' : 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
  (stage ? stage.querySelector('h2') : node.querySelector('a'))?.focus({ preventScroll: true });
  node.classList.add('flash');
  setTimeout(() => node.classList.remove('flash'), 2400);
}

function el(name, attrs) {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
  return element;
}

/**
 * Layout box of `element` relative to `wrap`, from offsets. Offsets ignore transforms, so
 * threads are drawn to where patches land, not to where they are mid-rise on arrival.
 */
function boxIn(wrap, element) {
  let x = 0;
  let y = 0;
  let node = element;
  while (node && node !== wrap) {
    x += node.offsetLeft;
    y += node.offsetTop;
    const parent = node.offsetParent;
    if (parent && parent !== wrap) {
      x += parent.clientLeft;
      y += parent.clientTop;
    }
    node = parent;
  }
  if (node !== wrap) {
    // Not inside the wrap's offset chain: fall back to the rendered box.
    const rect = element.getBoundingClientRect();
    const base = wrap.getBoundingClientRect();
    return { x: rect.left - base.left, y: rect.top - base.top, w: rect.width, h: rect.height };
  }
  return { x, y, w: element.offsetWidth, h: element.offsetHeight };
}

/** A thread leaving the spine at `x0` with a small bend, then running level to `x1` at height `y`. */
function reachPath(x0, x1, y) {
  const direction = x1 > x0 ? 1 : -1;
  const bend = Math.min(14, Math.abs(x1 - x0) / 2);
  return `M${x0} ${y - bend}Q${x0} ${y} ${x0 + direction * bend} ${y}L${x1} ${y}`;
}

/**
 * Fit every thread to the current layout. Paths that already exist are reshaped in
 * place rather than rebuilt: re-inserting an element restarts its CSS animation, so
 * a redraw (first resize callback, late fonts, window resize) would otherwise jump
 * the stitch-in back to the start and drop an active trace.
 */
function drawThreads(wrap, map, svg, revealed) {
  const width = wrap.offsetWidth;
  if (!width) return;
  const height = Math.ceil(wrap.scrollHeight);
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));

  // Skip anything not laid out (hidden by a filter or by a compact layout).
  const shown = (element) => element && !element.hidden && element.getClientRects().length > 0;
  const stages = [...map.querySelectorAll('.stage')].filter(shown);
  const marks = stages.map((stage) => boxIn(wrap, stage.querySelector('.hub-mark')));
  if (!marks.length) return;
  const spineX = marks[0].x + marks[0].w / 2;
  const top = marks[0].y + marks[0].h / 2;

  let bottom = marks[marks.length - 1].y + marks[marks.length - 1].h / 2;
  let progressEnd = top;

  // Paint order: dashed spine, then the stage threads, then the gold progress on top.
  let spine = svg.querySelector('.spine-base');
  let progress = svg.querySelector('.spine-progress');
  if (!spine || !progress) {
    spine = el('path', { class: 'spine-base' });
    progress = el('path', { class: 'spine-progress', pathLength: '1' });
    svg.replaceChildren(spine, progress);
  }

  const groups = new Map([...svg.querySelectorAll('.stage-threads')].map((group) => [group.dataset.stage, group]));
  const liveGroups = new Set();
  for (const stage of stages) {
    const key = stage.dataset.stageIndex;
    liveGroups.add(key);
    let group = groups.get(key);
    if (!group) {
      group = el('g', { class: `stage-threads${revealed.has(key) ? ' revealed' : ''}`, 'data-stage': key });
      svg.insertBefore(group, progress);
    }
    const paths = new Map([...group.children].map((path) => [path.dataset.for, path]));
    const livePaths = new Set();
    let order = 0;
    const put = (id, status, d) => {
      let path = paths.get(id);
      if (!path) {
        const solid = status !== 'not_started';
        path = el('path', { class: `thread status-${status}${solid ? ' solid' : ''}`, 'data-for': id, style: `--d:${order}` });
        if (solid) path.setAttribute('pathLength', '1');
        group.append(path);
      }
      path.setAttribute('d', d);
      livePaths.add(id);
      order += 1;
    };

    const slots = stage.querySelectorAll(':scope > .stage-nodes > .node, :scope > .stage-nodes > .node-group');
    for (const slot of slots) {
      if (!shown(slot)) continue;
      if (slot.classList.contains('node-group')) {
        // A fork: the thread runs from the spine to the knot, then branches to each option.
        const knot = boxIn(wrap, slot.querySelector('.group-knot'));
        const kx = knot.x + knot.w / 2;
        const ky = knot.y + knot.h / 2;
        put(slot.id, slot.dataset.status || 'not_started', reachPath(spineX, kx, ky));
        const direction = kx > spineX ? 1 : -1;
        for (const member of slot.querySelectorAll('.group-members > .node')) {
          if (!shown(member)) continue;
          const link = boxIn(wrap, member.querySelector('.node-link'));
          const y = link.y + link.h / 2;
          const edge = direction > 0 ? link.x : link.x + link.w;
          const bend = Math.max(0, Math.min(10, Math.abs(edge - kx) / 2, (y - ky) / 2));
          put(member.id, member.dataset.status || 'not_started', `M${kx} ${ky}V${y - bend}Q${kx} ${y} ${kx + direction * bend} ${y}L${edge} ${y}`);
        }
        bottom = Math.max(bottom, ky);
        if (slot.classList.contains('is-next')) progressEnd = ky;
        continue;
      }
      const rect = boxIn(wrap, slot.querySelector('.node-link'));
      const y = rect.y + rect.h / 2;
      const edge = rect.x + rect.w / 2 > spineX ? rect.x : rect.x + rect.w;
      if (Math.abs(edge - spineX) < 4) continue;
      put(slot.id, slot.dataset.status || 'not_started', reachPath(spineX, edge, y));
      bottom = Math.max(bottom, y);
      if (slot.classList.contains('is-next')) progressEnd = y;
    }
    for (const [id, path] of paths) if (!livePaths.has(id)) path.remove();
  }
  for (const [key, group] of groups) if (!liveGroups.has(key)) group.remove();

  if (progressEnd === top) {
    const current = map.querySelector('.stage.is-current');
    progressEnd = shown(current) ? boxIn(wrap, current.querySelector('.hub-mark')).y + 24 : bottom;
  }

  spine.setAttribute('d', `M${spineX} ${top}V${bottom}`);
  progress.setAttribute('d', `M${spineX} ${top}V${progressEnd}`);
}

/**
 * Highlight the prerequisite chain of a patch and dim everything else. `data-pre` holds
 * the element ids of a patch's prerequisites; a pick-one choice counts as one patch.
 */
function trace(map, svg, slot) {
  map.querySelectorAll('.in-chain, .is-source').forEach((item) => item.classList.remove('in-chain', 'is-source'));
  svg.querySelectorAll('.thread.lit').forEach((path) => path.classList.remove('lit'));
  if (!slot) {
    map.classList.remove('tracing');
    svg.classList.remove('tracing');
    return;
  }
  const find = (id) => map.querySelector(`#${CSS.escape(id)}`);
  const chain = new Set();
  const queue = (slot.dataset.pre || '').split(' ').filter(Boolean);
  while (queue.length) {
    const id = queue.pop();
    if (chain.has(id)) continue;
    chain.add(id);
    const prerequisite = find(id);
    if (prerequisite) queue.push(...(prerequisite.dataset.pre || '').split(' ').filter(Boolean));
  }
  slot.classList.add('is-source');
  const lit = new Set([slot.id]);
  // An option inside a fork: its branch and the trunk it hangs from light up together.
  const parentGroup = slot.classList.contains('node') ? slot.closest('.node-group') : null;
  if (parentGroup) {
    parentGroup.classList.add('in-chain');
    lit.add(parentGroup.id);
  }
  for (const id of chain) {
    const prerequisite = find(id);
    if (!prerequisite) continue;
    prerequisite.classList.add('in-chain');
    lit.add(prerequisite.id);
    const group = prerequisite.closest('.node-group');
    if (group && group !== prerequisite) {
      lit.add(group.id);
      group.classList.add('in-chain');
    }
  }
  map.classList.toggle('tracing', chain.size > 0);
  svg.classList.toggle('tracing', chain.size > 0);
  svg.querySelectorAll('.thread').forEach((path) => path.classList.toggle('lit', lit.has(path.dataset.for)));
}
