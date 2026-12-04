import assert from 'node:assert/strict';
import fs from 'node:fs';

const cases = [
  {
    lang: 'es',
    pages: ['site/index.html', 'site/soporte-app/index.html'],
    heading: 'Próximamente en App Store y Google Play.',
    description: 'La app estará disponible para iOS y Android cuando se publiquen las fichas oficiales.',
    platforms: ['iOS · App Store', 'Android · Google Play'],
    status: 'Próximamente',
  },
  {
    lang: 'ca',
    pages: ['site/ca/index.html', 'site/ca/suport-app/index.html'],
    heading: 'Properament a l’App Store i a Google Play.',
    description: "L'app estarà disponible per a iOS i Android quan es publiquin les fitxes oficials.",
    platforms: ['iOS · App Store', 'Android · Google Play'],
    status: 'Properament',
  },
];

for (const testCase of cases) {
  for (const page of testCase.pages) {
    const html = fs.readFileSync(page, 'utf8');
    assert.match(html, new RegExp(`<html\\s+lang="${testCase.lang}"`), `${page} locale`);

    const section = html.match(/<section\b(?=[^>]*\bid="app-availability")[^>]*>[\s\S]*?<\/section>/i)?.[0];
    assert.ok(section, `${page} includes the app availability section`);
    assert.ok(section.includes('aria-labelledby="app-availability-title"'), `${page} names the availability section`);
    assert.ok(section.includes(testCase.heading), `${page} has a localized coming-soon heading`);
    assert.ok(section.includes(testCase.description), `${page} explains that official listings are pending`);
    assert.doesNotMatch(section, /<a\b|<button\b|\bhref\s*=|apps\.apple\.com|play\.google\.com/i,
      `${page} does not add clickable or simulated store links`);
    assert.doesNotMatch(html, /apps\.apple\.com|play\.google\.com/i,
      `${page} does not link to unpublished store listings anywhere`);

    const cards = [...section.matchAll(/<article\b[^>]*class="availability-card"[^>]*>([\s\S]*?)<\/article>/gi)];
    assert.equal(cards.length, 2, `${page} has separate iOS and Android statuses`);
    const cardText = cards.map(([, markup]) => markup.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
    for (const platform of testCase.platforms) {
      assert.equal(cardText.filter((text) => text.includes(platform) && text.includes(testCase.status)).length, 1,
        `${page} marks ${platform} as ${testCase.status}`);
    }
  }
}

const docs = fs.readFileSync('docs/web-marketing-github-pages.md', 'utf8');
assert.ok(docs.includes('Estado temporal de disponibilidad'));
assert.ok(docs.includes('fichas públicas oficiales'));

console.log('App availability checks passed for ES and CA home and support pages');
