import assert from 'node:assert/strict';
import fs from 'node:fs';

const cases = [
  {
    file: 'site/index.html',
    lang: 'es',
    selfLabel: 'Comprar un vale para mí',
    giftLabel: 'Regalar un vale para el libro',
    betaLabel: 'Quiero inmortalizar mi vivencia',
    destination: 'https://mi-embarazo-7d5d6.web.app/gift/?lang=es',
    testNotice: 'Compra de prueba: no se realizará ningún cargo real.',
    heroDisclosure: 'El vale es para un libro impreso en A4. El envío se paga aparte al pedir el libro en la app.',
    heroShippingNoticeId: 'hero-shipping-notice',
    heroSelfNoticeId: 'hero-self-test-notice',
    heroGiftNoticeId: 'hero-gift-test-notice',
    purchaseShippingNoticeId: 'purchase-shipping-notice',
    purchaseSelfNoticeId: 'purchase-self-test-notice',
    purchaseGiftNoticeId: 'purchase-gift-test-notice',
    productCopy: /libro impreso en formato A4/i,
    shippingCopy: 'El envío se paga aparte al pedir el libro en la app.',
  },
  {
    file: 'site/ca/index.html',
    lang: 'ca',
    selfLabel: 'Comprar un val per a mi',
    giftLabel: 'Regalar un val per al llibre',
    betaLabel: 'Vull immortalitzar la meva vivència',
    destination: 'https://mi-embarazo-7d5d6.web.app/gift/?lang=ca',
    testNotice: 'Compra de prova: no es farà cap càrrec real.',
    heroDisclosure: 'El val és per a un llibre imprès en A4. L’enviament es paga a part quan demanis el llibre a l’app.',
    heroShippingNoticeId: 'hero-shipping-notice',
    heroSelfNoticeId: 'hero-self-test-notice',
    heroGiftNoticeId: 'hero-gift-test-notice',
    purchaseShippingNoticeId: 'purchase-shipping-notice',
    purchaseSelfNoticeId: 'purchase-self-test-notice',
    purchaseGiftNoticeId: 'purchase-gift-test-notice',
    productCopy: /llibre imprès en format A4/i,
    shippingCopy: 'L’enviament es paga a part quan demanis el llibre a l’app.',
  },
];

const attribute = (markup, name) => {
  const match = markup.match(new RegExp(`\\b${name}="([^"]*)"`, 'i'));
  return match?.[1];
};

for (const testCase of cases) {
  const html = fs.readFileSync(testCase.file, 'utf8');
  assert.match(html, new RegExp(`<html\\s+lang="${testCase.lang}"`), `${testCase.file} locale`);
  assert.ok(html.includes(testCase.heroDisclosure), `${testCase.file} hero discloses the voucher, test mode, and separate shipping`);

  const purchaseSection = html.match(/<section\b(?=[^>]*\bid="comprar")[^>]*>[\s\S]*?<\/section>/i)?.[0];
  assert.ok(purchaseSection, `${testCase.file} has a purchase section`);
  assert.equal((purchaseSection.match(/class="choice-card(?:\s|"|\b)/g) ?? []).length, 2,
    `${testCase.file} presents exactly two purchase choices`);
  assert.match(purchaseSection, testCase.productCopy, `${testCase.file} offers a printed A4 book`);
  assert.ok(purchaseSection.includes(testCase.shippingCopy), `${testCase.file} explains separate in-app shipping`);
  assert.doesNotMatch(purchaseSection, /\bPDF\b|pendrive/i, `${testCase.file} does not offer a digital or pendrive product`);

  const links = [...html.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/gi)].map(([markup]) => ({
    markup,
    label: markup.replace(/<[^>]*>/g, '').trim(),
    href: attribute(markup, 'href'),
    descriptionId: attribute(markup, 'aria-describedby'),
  }));

  for (const label of [testCase.selfLabel, testCase.giftLabel]) {
    const optionLinks = links.filter((link) => link.label === label);
    assert.equal(optionLinks.length, 2, `${testCase.file} exposes “${label}” in the hero and purchase section`);
    const isSelf = label === testCase.selfLabel;
    const expectedDescriptionIds = [
      [testCase.heroShippingNoticeId, isSelf ? testCase.heroSelfNoticeId : testCase.heroGiftNoticeId],
      [testCase.purchaseShippingNoticeId, isSelf ? testCase.purchaseSelfNoticeId : testCase.purchaseGiftNoticeId],
    ];
    for (const [index, link] of optionLinks.entries()) {
      assert.equal(link.href, testCase.destination, `${testCase.file} “${label}” checkout destination`);
      assert.deepEqual(link.descriptionId.split(/\s+/).sort(), [...expectedDescriptionIds[index]].sort(),
        `${testCase.file} “${label}” references shipping and no-charge notices`);
      assert.ok(html.includes(`id="${expectedDescriptionIds[index][0]}"`),
        `${testCase.file} “${label}” has its shipping notice`);
      assert.ok(html.includes(`id="${expectedDescriptionIds[index][1]}">${testCase.testNotice}</p>`),
        `${testCase.file} “${label}” has its ${expectedDescriptionIds[index][1]} no-charge notice`);
    }
  }

  const betaLink = links.find((link) =>
    link.label === testCase.betaLabel && /\bclass="hero-beta-link"/.test(link.markup));
  assert.equal(betaLink?.href, '#beta', `${testCase.file} preserves the private beta path`);
}

console.log('Home purchase options checks passed for ES and CA');
