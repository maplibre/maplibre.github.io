// Menus at every width: the top menu, its mega panels and burger panel, and the section bar.
//   node scripts/check-menus.mjs [url-or-folder] [--shots]
// For each width (320–1920 px) and page: nothing in a menu overflows the screen or is clipped,
// nothing overlaps, items stay on one line, the current page is visible, every control is at least
// 24 × 24 px (32 px tall on touch screens), the burger shows only where the links don't fit, the
// burger panel opens, scrolls and closes (button and Esc), and each mega panel opens on hover and
// fits the screen. Exits with 1 on any problem. --shots saves screenshots to /tmp/menus/.
import { mkdirSync } from 'node:fs';
import { launch, openTarget } from './lib/browser.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const args = process.argv.slice(2);
const SHOTS = args.includes('--shots');
const target = args.find((a) => !a.startsWith('--')) ?? 'dist';
const { base, stop } = await openTarget(target);
if (SHOTS) mkdirSync('/tmp/menus', { recursive: true });

const WIDTHS = [320, 360, 390, 600, 768, 900, 1024, 1280, 1440, 1920];
// Pages with each section bar, the longest ones first (About has 8 pages)
const PAGES = ['/about/governance/', '/products/gl-js/', '/developers/documentation/', '/community/participate/', '/'];
const problems = [];
const fail = (where, msg) => problems.push(`${where}: ${msg}`);

// Measures one bar (the top menu or the section bar) in the page
const measure = (sel) => {
  const bar = document.querySelector(sel);
  if (!bar) return null;
  const vw = document.documentElement.clientWidth;
  const visible = (e) => {
    const r = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05;
  };
  // A control is clipped if a scrolling or hidden-overflow ancestor inside the bar cuts it
  const clippedBy = (e) => {
    const r = e.getBoundingClientRect();
    for (let a = e.parentElement; a && a !== bar.parentElement; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (/(hidden|clip|auto|scroll)/.test(s.overflowX)) {
        const ar = a.getBoundingClientRect();
        if (r.left < ar.left - 1 || r.right > ar.right + 1) return a.className.toString().split(' ')[0] || a.tagName;
      }
    }
    return null;
  };
  const controls = [...bar.querySelectorAll('a, button')].filter(visible);
  const out = { controls: [], overlaps: [], scrollable: false };
  const scroller = [...bar.querySelectorAll('*')].find(
    (e) => /(auto|scroll)/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1,
  );
  out.scrollable = !!scroller;
  for (const c of controls) {
    const r = c.getBoundingClientRect();
    const lines = Math.round(r.height / parseFloat(getComputedStyle(c).lineHeight || '20'));
    out.controls.push({
      text: (c.textContent || c.getAttribute('aria-label') || '').trim().slice(0, 24),
      w: Math.round(r.width),
      h: Math.round(r.height),
      left: Math.round(r.left),
      right: Math.round(r.right),
      offscreen: r.left < -1 || r.right > vw + 1,
      clipped: clippedBy(c),
      current: c.getAttribute('aria-current') === 'page',
      wraps: c.scrollHeight > 0 && getComputedStyle(c).whiteSpace !== 'nowrap' && c.getClientRects().length > 1,
      lines,
    });
  }
  for (let i = 0; i < controls.length; i++)
    for (let j = i + 1; j < controls.length; j++) {
      const a = controls[i].getBoundingClientRect(),
        b = controls[j].getBoundingClientRect();
      if (controls[i].contains(controls[j]) || controls[j].contains(controls[i])) continue;
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left),
        oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 2 && oy > 2)
        out.overlaps.push(`${controls[i].textContent.trim().slice(0, 14)} × ${controls[j].textContent.trim().slice(0, 14)}`);
    }
  const r = bar.getBoundingClientRect();
  out.bar = {
    h: Math.round(r.height),
    w: Math.round(r.width),
    overflow: bar.scrollWidth > bar.clientWidth + 1 && !/(auto|scroll)/.test(getComputedStyle(bar).overflowX),
  };
  out.pageOverflow = document.documentElement.scrollWidth > vw + 1;
  return out;
};

for (const width of WIDTHS) {
  const b = await launch(); // one per width: map pages use a lot of memory
  const touch = width < 900;
  for (const route of PAGES) {
    const where = `${route} @${width}`;
    const p = await b.newPage();
    await p.setViewport({ width, height: 800, isMobile: width < 800, hasTouch: touch });
    try {
      await p.goto(base + route, { waitUntil: 'load', timeout: 120000 });
      await sleep(1500);
      const top = await p.evaluate(measure, '.ml-nav');
      const sec = await p.evaluate(measure, '.ml-devnav');
      const minH = touch ? 32 : 24;
      for (const [name, m] of [
        ['top menu', top],
        ['section bar', sec],
      ]) {
        if (!m) continue;
        if (m.pageOverflow) fail(where, `the page scrolls sideways`);
        if (m.bar.overflow) fail(where, `${name} overflows its box`);
        for (const c of m.controls) {
          if (c.offscreen && !m.scrollable) fail(where, `${name}: "${c.text}" is off screen (${c.left}–${c.right})`);
          if (c.clipped && !m.scrollable) fail(where, `${name}: "${c.text}" is cut off by ${c.clipped}`);
          if (c.h < minH || c.w < 24) fail(where, `${name}: "${c.text}" is ${c.w}×${c.h} px, under ${24}×${minH}`);
          if (c.wraps) fail(where, `${name}: "${c.text}" wraps onto two lines`);
        }
        for (const o of m.overlaps) fail(where, `${name}: ${o} overlap`);
      }
      // The section bar's current page is in view (scrolled into view when the bar scrolls)
      if (sec) {
        const cur = sec.controls.find((c) => c.current);
        if (route !== '/' && route !== '/products/gl-js/' && !cur) fail(where, 'section bar: the current page is not shown');
        if (cur && cur.offscreen) fail(where, `section bar: the current page "${cur.text}" is scrolled out of view`);
      }
      // Burger only where the links don't fit; links only where they do
      const shown = await p.evaluate(() => {
        const vis = (e) =>
          !!e &&
          e.getBoundingClientRect().width > 0 &&
          getComputedStyle(e).display !== 'none' &&
          getComputedStyle(e).visibility !== 'hidden';
        return {
          burger: vis(document.querySelector('.ml-nav__burger')),
          links: [...document.querySelectorAll('.ml-nav__trigger')].filter(vis).length,
        };
      });
      if (shown.burger && shown.links) fail(where, 'burger and menu links are both shown');
      // The Sponsor button stays in the bar at every width (the burger menu has none of its own)
      if (
        !(await p.evaluate(() => {
          const s = document.querySelector('.ml-nav__sponsor');
          return !!s && s.getBoundingClientRect().width > 0 && getComputedStyle(s).display !== 'none';
        }))
      )
        fail(where, 'the Sponsor button is not shown in the bar');
      if (!shown.burger && !shown.links) fail(where, 'neither the burger nor the menu links are shown');
      if (SHOTS && route === PAGES[0])
        await p.screenshot({ path: `/tmp/menus/bars-${width}.png`, clip: { x: 0, y: 0, width, height: 110 } });
      // The menus open on an inner page and on the home page (its bar sits over the live map)
      if (route === PAGES[0] || route === '/') {
        if (shown.burger) {
          // Burger panel: opens, fits, scrolls if taller than the screen, closes with the button and Esc
          await p.click('.ml-nav__burger');
          await sleep(600);
          const panel = await p.evaluate(() => {
            const btn = document.querySelector('.ml-nav__burger');
            const links = [...document.querySelectorAll('.ml-nav a')].filter((a) => {
              const r = a.getBoundingClientRect();
              return r.width > 0 && getComputedStyle(a).visibility !== 'hidden' && r.top >= 0;
            });
            const vw = document.documentElement.clientWidth;
            const wide = links
              .filter((a) => a.getBoundingClientRect().right > vw + 1 || a.getBoundingClientRect().left < -1)
              .map((a) => a.textContent.trim());
            const small = links
              .filter((a) => a.getBoundingClientRect().height < 32)
              .map((a) => `${a.textContent.trim().slice(0, 16)} ${Math.round(a.getBoundingClientRect().height)}px`);
            const body = getComputedStyle(document.body).overflow + getComputedStyle(document.documentElement).overflow;
            // Phone-sized type: group titles at most 22 px, link text at most 17 px
            const px = (e) => parseFloat(getComputedStyle(e).fontSize);
            const big = [
              ...[...document.querySelectorAll('.ml-mnav__group summary')].filter((e) => px(e) > 22),
              ...[...document.querySelectorAll('.ml-mnav__link-label, .ml-mnav__sublink')].filter((e) => px(e) > 17),
            ].map((e) => `${e.textContent.trim().slice(0, 16)} ${px(e)}px`);
            return {
              expanded: btn.getAttribute('aria-expanded'),
              links: links.length,
              wide,
              small,
              big,
              bodyLocked: /hidden/.test(body),
            };
          });
          if (panel.expanded !== 'true' || panel.links < 4) fail(`${where} burger`, `did not open (${JSON.stringify(panel)})`);
          if (panel.wide.length) fail(`${where} burger`, `links off screen: ${panel.wide.join(', ')}`);
          if (panel.big.length) fail(`${where} burger`, `text too large for a phone menu: ${panel.big.slice(0, 3).join(', ')}`);
          if (panel.small.length) fail(`${where} burger`, `links under 32 px tall: ${panel.small.slice(0, 4).join(', ')}`);
          // Each group opens to show its links, tall enough to tap
          const groups = await p.$$('.ml-mnav__group summary');
          for (const g of groups) {
            const name = await g.evaluate((e) => e.textContent.trim());
            await g.click();
            await sleep(350);
            const inner = await p.evaluate((name) => {
              const d = [...document.querySelectorAll('.ml-mnav__group')].find(
                (x) => x.querySelector('summary').textContent.trim() === name,
              );
              const links = [...d.querySelectorAll('a')].filter((a) => a.getBoundingClientRect().height > 0);
              // A link's description stays under its label (not beside it)
              const sideBySide = links
                .filter((a) => {
                  const label = a.querySelector('[class*="label"], strong');
                  const desc = label?.nextElementSibling;
                  if (!label || !desc) return false;
                  return desc.getBoundingClientRect().top < label.getBoundingClientRect().bottom - 2;
                })
                .map((a) => a.textContent.trim().slice(0, 20));
              // The second-column headings of the desktop panel (Transparency, …) are shown here too
              const headings = [...d.querySelectorAll('.ml-mnav__heading')].filter(
                (h) => h.getBoundingClientRect().height > 0,
              ).length;
              return {
                headings,
                sideBySide,
                open: d.open,
                links: links.length,
                small: links.filter((a) => !a.className.includes('mfeat') && a.getBoundingClientRect().height < 32).length,
                wide: links.filter((a) => a.getBoundingClientRect().right > document.documentElement.clientWidth + 1).length,
              };
            }, name);
            if (!inner.open || inner.links < 2)
              fail(`${where} burger "${name}"`, `the group did not open (${JSON.stringify(inner)})`);
            if (inner.small) fail(`${where} burger "${name}"`, `${inner.small} links under 32 px tall`);
            if (inner.wide) fail(`${where} burger "${name}"`, `${inner.wide} links off screen`);
            if (inner.headings < 1) fail(`${where} burger "${name}"`, 'the second-column heading is missing');
            if (inner.sideBySide.length)
              fail(`${where} burger "${name}"`, `label and description on one line: ${inner.sideBySide.join(', ')}`);
            const openCount = await p.evaluate(() => document.querySelectorAll('.ml-mnav__group[open]').length);
            if (openCount !== 1) fail(`${where} burger "${name}"`, `${openCount} groups open at once (one at a time)`);
            if (SHOTS && name === 'Products')
              await p.screenshot({ path: `/tmp/menus/burger-${width}${route === '/' ? '-home' : ''}-products.png` });
            // (left open: opening the next group must close this one)
          }
          // The bar and the menu are one frosted sheet in the section's theme, and its text is readable
          const sheet = await p.evaluate(() => {
            // rgb()/rgba(), or color(srgb r g b / a) as Chrome reports color-mix(); returns [r, g, b (0–255), alpha]
            const rgba = (c) => {
              const srgb = /color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.e-]+))?\)/.exec(c);
              if (srgb) return [+srgb[1] * 255, +srgb[2] * 255, +srgb[3] * 255, srgb[4] === undefined ? 1 : +srgb[4]];
              return (/rgba?\(([^)]+)\)/.exec(c)?.[1] ?? '0,0,0,0').split(',').map(Number).concat(1).slice(0, 4);
            };
            const lum = ([r, g, b]) => {
              const f = (v) => {
                v /= 255;
                return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
              };
              return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
            };
            const nav = document.querySelector('.ml-nav'),
              menu = document.querySelector('.ml-mnav');
            const bar = getComputedStyle(nav),
              m = getComputedStyle(menu);
            const bg = rgba(m.backgroundColor);
            const contrast = (el) => {
              const a = lum(rgba(getComputedStyle(el).color)),
                c = lum(bg);
              return (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05);
            };
            const label = menu.querySelector('.ml-mnav__group summary');
            const desc = [...menu.querySelectorAll('.ml-mnav__link-desc')][0];
            return {
              theme: nav.dataset.theme,
              same: bar.backgroundColor === m.backgroundColor,
              barBg: bar.backgroundColor,
              menuBg: m.backgroundColor,
              alpha: bg[3],
              frosted:
                /blur/.test(m.backdropFilter || m.webkitBackdropFilter || '') &&
                /blur/.test(
                  getComputedStyle(nav, '::before').backdropFilter ||
                    getComputedStyle(nav, '::before').webkitBackdropFilter ||
                    '',
                ),
              // the menu fills the screen under the bar (a filter on the bar would squash it)
              fills: menu.getBoundingClientRect().height >= innerHeight - nav.getBoundingClientRect().height - 2,
              title: contrast(label),
              desc: desc ? contrast(desc) : 99,
            };
          });
          if (!sheet.same) fail(`${where} burger`, `the bar (${sheet.barBg}) and the menu (${sheet.menuBg}) differ`);
          if (!sheet.fills) fail(`${where} burger`, 'the menu does not fill the screen under the bar');
          if (!sheet.frosted) fail(`${where} burger`, 'the menu is not frosted (no backdrop blur)');
          if (sheet.alpha < 0.7 || sheet.alpha > 0.95)
            fail(`${where} burger`, `menu background alpha ${sheet.alpha}: too see-through or not frosted`);
          if (sheet.title < 7 || sheet.desc < 4.5)
            fail(
              `${where} burger`,
              `text contrast too low (titles ${sheet.title.toFixed(1)}, descriptions ${sheet.desc.toFixed(1)})`,
            );
          if (route === '/' && sheet.theme !== 'dark')
            fail(`${where} burger`, `over the dark home hero the menu should be dark (theme ${sheet.theme})`);
          if (SHOTS) await p.screenshot({ path: `/tmp/menus/burger-${width}${route === '/' ? '-home' : ''}.png` });
          await p.keyboard.press('Escape');
          await sleep(500);
          if ((await p.evaluate(() => document.querySelector('.ml-nav__burger').getAttribute('aria-expanded'))) === 'true') {
            fail(`${where} burger`, 'Esc does not close it');
            await p.click('.ml-nav__burger');
            await sleep(500);
          }
        } else {
          // Mega panels: each opens on hover and fits the screen
          const triggers = await p.$$('.ml-nav__trigger');
          for (const t of triggers) {
            const label = await t.evaluate((e) => e.textContent.trim());
            await t.hover();
            await sleep(500);
            const m = await p.evaluate(() => {
              const panel = document.querySelector('#nav-panel');
              const r = panel?.getBoundingClientRect();
              const vw = document.documentElement.clientWidth,
                vh = innerHeight;
              const links = [...(panel?.querySelectorAll('a') ?? [])].filter((a) => a.getBoundingClientRect().width > 0);
              const out = links
                .filter((a) => {
                  const q = a.getBoundingClientRect();
                  return q.right > vw + 1 || q.left < -1 || q.bottom > vh + 1;
                })
                .map((a) => a.textContent.trim().slice(0, 20));
              // The page must not show through, and the feature card keeps its stacked layout
              const bg = getComputedStyle(panel).backgroundColor;
              const alpha = /rgba?\(([^)]+)\)/.exec(bg)?.[1].split(',').map(Number)[3] ?? 1;
              const k = panel.querySelector('.ml-mfeat__k')?.getBoundingClientRect();
              const t = panel.querySelector('.ml-mfeat__t')?.getBoundingClientRect();
              const stacked = !k || !t || t.top >= k.bottom - 2;
              // (the big links show their description beside the label on hover, by design)
              const sideBySide = links.filter((a) => {
                if (a.classList.contains('ml-mpanel__big')) return false;
                const label = a.querySelector('[class*="label"], strong');
                const desc = label?.nextElementSibling;
                return label && desc && desc.getBoundingClientRect().top < label.getBoundingClientRect().bottom - 2;
              }).length;
              const barBg = getComputedStyle(document.querySelector('.ml-nav')).backgroundColor;
              return {
                barBg,
                panelBg: bg,
                open: panel?.getAttribute('data-open'),
                w: Math.round(r?.width ?? 0),
                h: Math.round(r?.height ?? 0),
                right: Math.round(r?.right ?? 0),
                vw,
                vh,
                links: links.length,
                out,
                alpha,
                stacked,
                sideBySide,
              };
            });
            if (m.open !== 'true' || m.links < 2)
              fail(`${where} panel "${label}"`, `did not open on hover (${JSON.stringify(m)})`);
            if (m.out.length) fail(`${where} panel "${label}"`, `links outside the screen: ${m.out.join(', ')}`);
            if (m.alpha < 0.99) fail(`${where} panel "${label}"`, `background is see-through (alpha ${m.alpha})`);
            // the bar fades to the panel's colour (240 ms); under load, measure again once it has settled
            if (m.barBg !== m.panelBg) {
              await sleep(800);
              m.barBg = await p.evaluate(() => getComputedStyle(document.querySelector('.ml-nav')).backgroundColor);
            }
            if (m.barBg !== m.panelBg)
              fail(`${where} panel "${label}"`, `the bar (${m.barBg}) and the open panel (${m.panelBg}) differ in colour`);
            if (!m.stacked) fail(`${where} panel "${label}"`, 'the feature card lost its layout (label and title side by side)');
            if (m.sideBySide)
              fail(`${where} panel "${label}"`, `${m.sideBySide} links show their label and description on one line`);
            if (SHOTS)
              await p.screenshot({
                path: `/tmp/menus/panel-${width}${route === '/' ? '-home' : ''}-${label}.png`,
                clip: { x: 0, y: 0, width, height: Math.min(800, m.h + 60) },
              });
          }
          await p.mouse.move(width / 2, 700);
          await sleep(500);
        }
      }
    } catch (e) {
      fail(where, e.message.slice(0, 140));
    }
    await p.close();
  }
  await b.close();
  console.log(`${problems.some((x) => x.includes(`@${width}`)) ? 'FAIL' : 'ok  '} ${width} px`);
}
stop();
if (problems.length) {
  console.log(`\n${problems.length} problem(s):\n  ` + [...new Set(problems)].join('\n  '));
  process.exit(1);
}
console.log('\nMenus pass at every width.');
