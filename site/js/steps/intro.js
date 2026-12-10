// The introduction view (ux-flow section 2, visual-system 16.11). It is not a sixth step: the Lab opens on it, the stepper is hidden
// until "Start with step 1", and a small "Introduction" link plus the header mark bring it back. Static art, no formulas.
import { t } from './copy.js';
import { h, icon, lessonIcon } from './ui.js';

export function createIntro({ onStart }) {
  // The key message is the page's h1. Its three sentences each get their own line, and the text stays one string for screen readers.
  const sentences = t('intro.title').match(/[^.]+\./g) || [t('intro.title')];
  const title = h('h1', { class: 'intro-title', id: 'intro-title', tabindex: '-1' },
    ...sentences.map((s, i) => h('span', { class: 'intro-line' }, s.trim(), i < sentences.length - 1 ? ' ' : '')));

  const start = h('button', { type: 'button', class: 'btn btn-primary intro-cta', id: 'intro-start' }, t('intro.cta'));
  start.addEventListener('click', onStart);

  const picture = h('picture', {},
    h('source', { media: '(max-width: 37.5rem)', srcset: 'img/identity-narrow.svg' }),
    h('img', { src: 'img/identity.svg', alt: t('intro.illustration.alt'), class: 'intro-art', width: 800, height: 250 }));

  const models = ['rgb', 'bgr', 'rgba', 'hsv'].map((m) => [
    h('dt', {}, t(`intro.${m}.title`)),
    h('dd', {}, t(`intro.${m}.body`)),
  ]);

  const el = h('div', { class: 'intro', id: 'intro-view' },
    h('header', { class: 'intro-hero' },
      h('p', { class: 'intro-kicker' }, t('intro.kicker')),
      title,
      h('p', { class: 'intro-lead' }, t('intro.lead'))),
    h('figure', { class: 'content-panel intro-figure' },
      picture,
      h('figcaption', {}, h('p', { class: 'intro-caption' }, t('intro.ill.caption')), h('p', { class: 'intro-rule num' }, t('intro.ill.rule')))),
    h('section', { class: 'intro-why', 'aria-labelledby': 'intro-why-title' },
      h('div', { class: 'intro-why-text' },
        h('h2', { id: 'intro-why-title' }, t('intro.why.title')),
        h('p', {}, t('intro.why.body')),
        h('dl', { class: 'model-list' }, ...models.flat())),
      h('figure', { class: 'content-panel intro-models' },
        h('img', { src: 'img/color-models.svg', alt: '', width: 408, height: 336 }),   // the figcaption carries the same words
        h('figcaption', { class: 'num' }, t('intro.example')))),
    h('section', { class: 'intro-how' },
      h('ul', { class: 'intro-points' },
        h('li', {}, lessonIcon('lb-try'), h('span', {}, t('intro.how'))),
        h('li', {}, icon('lock'), h('span', {}, t('intro.unlock'))),
        h('li', {}, lessonIcon('lb-understand'), h('span', {}, t('intro.noformulas')))),
      start));
  return { el, title, start };
}
