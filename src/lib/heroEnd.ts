/**
 * Where the page hero ends (Contribute, Participate): the section after it (`.ml-snap-join`,
 * base.css) fills the rest of the first screen from `--ml-hero-end`. SnapPage keeps the value up to
 * date; this inline script (components/site/HeroEndScript, placed right after the hero) sets it as
 * soon as the hero is parsed, before that section is first painted, so the section has its final
 * height from the start and nothing shifts when the page hydrates. Elsewhere the variable is unused.
 */
export const HERO_END_SCRIPT = `(function () {
  var hero = document.querySelector('main .ml-page-hero');
  if (!hero) return;
  hero.closest('main').style.setProperty('--ml-hero-end', Math.round(hero.getBoundingClientRect().bottom + scrollY) + 'px');
})();`;
