import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import '@fontsource-variable/inter-tight/wght.css';
import './styles/main.css';

import { applyLang, initialLang, onLangChange } from './lib/i18n';
import { initHeader } from './ui/header';
import { heroIntro, initTerrain, revertHeroSplit } from './ui/hero';
import { initMagnetic, initSmoothScroll, revertSplits, ScrollTrigger } from './ui/motion';
import { initMarquee, initRail, renderPlaces } from './ui/places';
import { initReviews, renderReviews } from './ui/reviews';
import { initDayChart, initFaq, initReveals, initStatement, initSteps, initTitles, injectIcons } from './ui/sections';
import { getUpcoming, initTours, onToursReady, renderTours } from './ui/tours';

// Language first, so animations split the right text.
applyLang(initialLang());
injectIcons();
document.getElementById('year')!.textContent = String(new Date().getFullYear());

initSmoothScroll();
initHeader();
heroIntro();
initTerrain();
initMarquee();
renderPlaces();
initRail();
initTitles();
initStatement();
initDayChart();
initSteps();
initReveals();
initFaq();
initMagnetic();

onToursReady((upcoming) => renderPlaces(upcoming));
initTours();
initReviews();

// Language switch: undo text splits, swap texts, rebuild dynamic parts.
let switching = false;
document.querySelectorAll('[data-lang]').forEach((b) =>
  b.addEventListener(
    'click',
    () => {
      if (switching) return;
      switching = true;
      revertSplits();
      revertHeroSplit();
      queueMicrotask(() => (switching = false));
    },
    { capture: true },
  ),
);
onLangChange(() => {
  injectIcons();
  initStatement();
  renderTours();
  renderPlaces(getUpcoming());
  renderReviews();
  ScrollTrigger.refresh();
});

// Fonts change line metrics; re-measure once they are in.
document.fonts?.ready.then(() => ScrollTrigger.refresh());
