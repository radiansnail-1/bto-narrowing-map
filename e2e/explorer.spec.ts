import { GUIDES } from '../data/guides';
import { ARTICLE_BUNDLES, ARTICLE_LANGUAGES, articlePath } from '../data/article-bundles';

for (const width of [390, 1440]) {
  test('article bundles support keyboard language roundtrips at ' + width, async ({ page }) => {
    // Exercise every content-driven article, including new records discovered by the loader.
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    expect(ARTICLE_BUNDLES.length).toBeGreaterThan(0);
    for (const bundle of ARTICLE_BUNDLES) {
      await page.goto('/guides');
      const discovery = page.locator('.guide-row h2 a[href="' + articlePath(bundle.slug) + '"]');
      await expect(discovery).toHaveCount(1);
      await discovery.focus();
      await expect(discovery).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.locator('article h1')).toHaveText(bundle.translations.en.title);
      let current = 'en';
      for (const language of [...ARTICLE_LANGUAGES.slice(1), 'en'] as const) {
        const currentLink = page.locator('.article-languages a[lang="' + current + '"]');
        const target = page.locator('.article-languages a[lang="' + language + '"]');
        await expect(currentLink).toBeVisible();
        await currentLink.focus();
        if (language === 'en') {
          for (let index = 1; index < ARTICLE_LANGUAGES.length; index++) await page.keyboard.press('Shift+Tab');
        } else {
          await page.keyboard.press('Tab');
        }
        await expect(target).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(new RegExp(articlePath(bundle.slug, language) + '$'));
        await expect(page.locator('html')).toHaveAttribute('lang', language);
        await expect(page.locator('article h1')).toHaveText(bundle.translations[language].title);
        await expect(page.locator('.article-languages a[aria-current="page"]')).toHaveAttribute('lang', language);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        current = language;
      }
    }
  });
}

import { btoProjects } from '../data/bto-projects';
import { LEGACY_PROJECT_SLUG_REDIRECTS } from '../lib/project-slug-redirects';
const projectCount = btoProjects.length;
const announcedCount = btoProjects.filter(project => project.launchStatus === 'announced_upcoming').length;

test('published November project facts stay readable at phone and desktop widths', async ({ page, request }) => {
  for (const [legacySlug, canonicalSlug] of LEGACY_PROJECT_SLUG_REDIRECTS) {
    const response = await request.get('/bto-projects/' + legacySlug, { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe('/bto-projects/' + canonicalSlug);
  }
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [slug, name, classification, wait] of [
      ['bayshore-sails', 'Bayshore Sails', 'Plus', '44 months'],
      ['nov-2026-bayshore-oasis', 'Bayshore Oasis', 'Plus', '38 months'],
      ['merpati-meadow', 'Merpati Meadow', 'Plus', null],
      ['sembawang-anchor', 'Sembawang Anchor', 'Standard', '34 months'],
      ['plantation-dew', 'Plantation Dew', 'Standard', '38 months'],
      ['chencharu-acres', 'Chencharu Acres', 'Standard', null],
      ['toa-payoh-hillside', 'Toa Payoh Hillside', 'Prime', '45 months'],
    ]) {
      await page.goto('/bto-projects/' + slug);
      await expect(page.getByRole('heading', { name: name!, exact: true })).toBeVisible();
      await expect(page.locator('.status-pill')).toHaveText('Launched');
      await expect(page.locator('.fact-grid div').filter({ has: page.getByText('Classification', { exact: true }) }).locator('dd')).toHaveText(classification!);
      await expect(page.locator('.fact-grid div').filter({ has: page.getByText('Estimated waiting time', { exact: true }) }).locator('dd')).toHaveText(wait ?? 'Not verified in this dated record');
      const location = page.locator('.fact-grid div').filter({ has: page.getByText('Map location', { exact: true }) }).locator('dd');
      await expect(page.locator('table tbody tr')).not.toHaveCount(0);
      if (slug === 'toa-payoh-hillside') {
        await expect(location).toContainText('Caldecott MRT anchor');
        await expect(page.getByRole('row', { name: /2-room Flexi/ })).toContainText('$243,000–$400,000');
        await expect(page.getByRole('row', { name: /4-room/ })).toContainText('$558,000–$832,000');
        await expect(page.getByRole('row', { name: /Community Care Apartment/ })).toContainText('$151,000–$192,000');
        await expect(page.locator('.project-hero')).toContainText('40-year lease');
        await expect(page.locator('a[href$="/Annex-A---Nov-2026-BTO---Final.pdf"]')).toBeVisible();
      } else {
        await expect(location).toHaveText('Not verified in this dated record');
        await expect(page.locator('table tbody tr td:nth-child(3)').first()).toHaveText('Not verified in this dated record');
      }
      await expect(page.locator('.project-hero')).toContainText('11:59pm Singapore time on 11 November');
      await expect(page.locator('a[href="https://www.mynicehome.gov.sg/get-started/hdb-bto-sales-launch/"]')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await page.goto('/bto-projects/toa-payoh-hillside');
    await expect(page.getByRole('row', { name: /Community Care Apartment/ })).toContainText('256');
    await expect(page.getByRole('row', { name: /Community Care Apartment/ })).not.toContainText('260');
    await expect(page.getByRole('row', { name: /Community Care Apartment/ })).not.toContainText('240');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

import { test, expect, type Page } from '@playwright/test';

test('opens the November project records from the map with a keyboard', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?lite=1');
    const intro = page.getByRole('complementary', { name: 'About Where To BTO' });
    const records = intro.getByRole('link', { name: 'See the November 2026 BTO project records' });
    await expect(records).toBeVisible();
    await expect(intro).toContainText('Applications closed on 11 November.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const methodology = intro.getByRole('link', { name: 'Check the sources and limitations' });
    await methodology.focus();
    await page.keyboard.press('Shift+Tab');
    await expect(records).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/bto-projects#november-launch-records$/);
    const heading = page.getByRole('heading', { name: 'November 2026 launch records' });
    await expect(heading).toHaveAttribute('id', 'november-launch-records');
    await expect(heading).toBeInViewport();
  }
});

async function openReadyMap(page: Page) {
  await page.goto('/?lite=1');
  const map = page.getByTestId('map-boundary-state');
  await expect(map).toHaveAttribute('data-map-quality', 'lite');
  await expect(map).toHaveAttribute('data-map-ready', 'true', { timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => Boolean((window as unknown as { __mapCamera?: unknown }).__mapCamera))).toBe(true);
}

test('finishes narrowing, shows grouped results, and preserves BTO context through amenity details', async ({ page }) => {
  // This complete map flow takes longer on software-WebGL runners than individual journeys.
  test.setTimeout(90_000);
  await openReadyMap(page);
  await expect(page).toHaveTitle('Where To BTO');
  await expect(page.getByText('Prototype — not an official Government service')).toHaveCount(0);
  await expect(page.getByTestId('question-card')).toBeVisible();

  const targetBefore = await page.evaluate(() => (window as unknown as { __mapCamera: { target: number[] } }).__mapCamera.target);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(220);
  await page.keyboard.up('ArrowRight');
  await expect.poll(async () => (await page.evaluate(() => (window as unknown as { __mapCamera: { target: number[] } }).__mapCamera.target))[0], { timeout: 15_000 }).not.toBeCloseTo(targetBefore[0], 2);

  await page.getByRole('button', { name: /Raffles Place CBD/ }).click();
  await page.getByTestId('next-question').click();
  await page.getByLabel('Preferred flat type').selectOption('4-room');
  await page.getByLabel('Maximum HDB published starting price').fill('500000');
  await page.getByTestId('next-question').click();

  await page.getByTestId('amenity-choice-mrt').click();
  await page.getByTestId('amenity-choice-food-shopping').click();
  await page.getByTestId('amenity-choice-parks-recreation').click();
  await expect(page.getByTestId('amenity-choice-healthcare')).toBeDisabled();
  await expect(page.locator('.tag-choice.is-selected')).toHaveCount(3);
  await page.getByTestId('next-question').click();
  await page.getByRole('button', { name: /Sooner/ }).click();

  await expect(page.getByTestId('next-question')).toHaveText(/Finish narrowing/);
  await page.getByTestId('next-question').click();
  await expect(page.getByTestId('right-panel')).toHaveAttribute('data-panel-view', 'results');
  await expect(page.getByTestId('results-card')).toBeVisible();
  await expect(page.getByTestId('result-bucket-fits')).toBeVisible();
  await expect(page.getByTestId('result-bucket-awaiting')).toBeVisible();
  await expect(page.getByTestId('result-bucket-tradeoffs')).toBeVisible();
  await expect(page.getByTestId('result-row')).toHaveCount(projectCount);
  const trayToggle = page.getByRole('button', { name: 'Explore sites', exact: true });
  await trayToggle.click();
  await expect(page.locator('.tray-label')).toHaveText(`Sites · ${projectCount}`);
  await expect(page.locator('.tray-list button')).toHaveCount(projectCount);

  await page.getByRole('button', { name: 'Redhill Peaks', exact: true }).click();
  await expect(page.getByTestId('project-card')).toBeVisible();
  await expect(page.getByTestId('map-boundary-state')).toHaveAttribute('data-boundary-state', 'approximate-1km');
  const selectedOpacity = await page.locator('.map-label-project', { hasText: 'Redhill Peaks' }).getAttribute('data-fit-opacity');

  await page.getByTestId('right-panel').evaluate((element) => { element.scrollTop = 120; });
  await page.locator('[data-testid="project-amenity"][data-amenity-id="park-tiong-bahru"]').click();
  await expect(page.getByTestId('right-panel')).toHaveAttribute('data-panel-view', 'amenity');
  await expect.poll(() => page.getByTestId('right-panel').evaluate((element) => element.scrollTop)).toBe(0);
  await expect(page.getByTestId('amenity-card')).toHaveAttribute('data-amenity-id', 'park-tiong-bahru');
  await expect(page.getByTestId('amenity-image')).toBeVisible();
  await expect(page.getByTestId('amenity-credit')).toContainText('Photo:');
  await expect(page.getByTestId('map-boundary-state')).toHaveAttribute('data-boundary-state', 'approximate-1km');
  await expect(page.locator('.map-label-project', { hasText: 'Redhill Peaks' })).toHaveAttribute('data-fit-opacity', selectedOpacity ?? '');

  await page.getByTestId('amenity-back').click();
  await expect(page.getByRole('heading', { name: 'Redhill Peaks' })).toBeVisible();
  await page.getByRole('button', { name: /Back to results/ }).click();
  await expect(page.getByTestId('results-card')).toBeVisible();
  await page.getByTestId('edit-answers').click();
  await expect(page.getByRole('heading', { name: 'Where do you work, study, or travel regularly?' })).toBeVisible();
});

test('legacy storage migrates to grouped amenities and the v2 key', async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('bto-narrowing-map:v1', JSON.stringify({
      answers: {
        workHubIds: [], maxBudget: null, flatType: null,
        amenityCategories: ['hawker', 'sports', 'shopping', 'mrt', 'bus'],
        waitingBand: null, customWorkplace: null,
      },
      visibleAmenities: ['mrt', 'parks', 'bus'],
      step: 2,
    }));
  });
  await openReadyMap(page);
  await expect(page.getByRole('heading', { name: 'What should be close by?' })).toBeVisible();
  await expect(page.getByTestId('amenity-choice-food-shopping')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('amenity-choice-parks-recreation')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('amenity-choice-mrt')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('layer-mrt')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('layer-parks-recreation')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.evaluate(() => ({ current: Boolean(localStorage.getItem('where-to-bto:v2')), legacy: Boolean(localStorage.getItem('bto-narrowing-map:v1')) }))).toEqual({ current: true, legacy: false });
});

test('explains result criteria, builds a shortlist, filters launch stages, and restores the flow from Guides', async ({ page }) => {
  await openReadyMap(page);
  await expect(page.getByTestId('question-promise')).toContainText(`${projectCount} projects`);
  for (let step = 0; step < 4; step += 1) await page.getByTestId('next-question').click();
  await expect(page.getByTestId('results-card')).toBeVisible();
  await expect(page.locator('.result-criterion')).toHaveCount(projectCount * 4);
  for (let index = 0; index < 4; index += 1) await page.locator('.result-row .shortlist-toggle').nth(index).click();
  await expect(page.getByTestId('shortlist-panel')).toContainText('4/4');
  await expect(page.locator('.result-row .shortlist-toggle:disabled')).toHaveCount(projectCount - 4);
  await expect(page.locator('.result-row .shortlist-toggle.is-added:disabled')).toHaveCount(0);
  await expect(page.locator('.compare-table')).toBeVisible();
  await page.getByLabel('Show launch stage').selectOption('announced_upcoming');
  await expect(page.locator('.result-row')).toHaveCount(announcedCount);
  await expect(page.locator('.tray-label')).toHaveText(`Sites · ${announcedCount}`);
  await expect(page.locator('.tray-list button')).toHaveCount(announcedCount);
  await page.getByTestId('result-row').first().click();
  await expect(page.getByTestId('project-card')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Shortlist full', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: /Back to results/ }).click();
  await expect(page.getByTestId('results-card')).toBeVisible();
  await page.getByRole('link', { name: 'Understand unknowns' }).click();
  await expect(page.getByRole('heading', { name: 'How to handle BTO information HDB has not published yet' })).toBeVisible();
  await page.getByRole('link', { name: 'Map', exact: true }).first().click();
  await expect(page.getByTestId('right-panel')).toHaveAttribute('data-panel-view', 'results');
  await expect(page.getByTestId('shortlist-panel')).toContainText('4/4');
  await expect(page.getByLabel('Show launch stage')).toHaveValue('announced_upcoming');
});

test('restores a project-origin amenity back through the original questions flow', async ({ page }) => {
  await openReadyMap(page);
  await page.locator('.map-label-project', { hasText: 'Redhill Peaks' }).click();
  await expect(page.getByTestId('project-card')).toBeVisible();
  await page.locator('[data-testid="project-amenity"][data-amenity-id="park-tiong-bahru"]').click();
  await expect(page.getByTestId('amenity-card')).toBeVisible();
  await page.getByRole('link', { name: 'Guides', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'BTO comparison guides' })).toBeVisible();
  await page.getByRole('link', { name: 'Map', exact: true }).first().click();
  await expect(page.getByTestId('amenity-card')).toBeVisible();
  await page.getByTestId('amenity-back').click();
  await expect(page.getByTestId('project-card')).toBeVisible();
  await page.getByRole('button', { name: /Back to narrowing/ }).click();
  await expect(page.getByRole('heading', { name: 'Where do you work, study, or travel regularly?' })).toBeVisible();
});

test('map amenity click opens the full panel and back restores the selected project', async ({ page }) => {
  await openReadyMap(page);
  await page.locator('.map-label-project', { hasText: 'Redhill Peaks' }).click();
  await expect(page.getByTestId('project-card')).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __mapCamera: { zoom: number } }).__mapCamera.zoom), { timeout: 15_000 }).toBeGreaterThanOrEqual(340);

  const footprintState = await page.evaluate(() => {
    type GeometryLike = { getIndex: () => { count: number } | null; computeBoundingBox: () => void; boundingBox: { getCenter: (target: VectorLike) => VectorLike } | null; getAttribute: (name: string) => { count: number } };
    type VectorLike = { x: number; y: number; z: number; project: (camera: { position: VectorLike }) => VectorLike };
    type SceneNode = { name: string; userData: { source?: string }; children: Array<{ type?: string; geometry?: GeometryLike }> };
    const win = window as unknown as { __mapCam: { position: VectorLike & { constructor: new (x: number, y: number, z: number) => VectorLike } }; __mapGl: { domElement: HTMLCanvasElement }; __mapScene: { traverse: (visitor: (object: SceneNode) => void) => void } };
    const groups: Array<{ source?: string; triangleCount: number; ringVertexCount: number }> = [];
    let point: { x: number; y: number } | null = null;
    win.__mapScene.traverse((object) => {
      if (!object.name.startsWith('amenity-highlight-')) return;
      const fill = object.children.find((child) => child.geometry?.getIndex());
      const ring = object.children.find((child) => child.type === 'LineLoop');
      if (!fill?.geometry) return;
      const index = fill.geometry.getIndex();
      if (!index) return;
      groups.push({ source: object.userData.source, triangleCount: index.count / 3, ringVertexCount: ring?.geometry?.getAttribute('position').count ?? 0 });
      if (object.name === 'amenity-highlight-park-tiong-bahru') {
        fill.geometry.computeBoundingBox();
        const centre = fill.geometry.boundingBox?.getCenter(new win.__mapCam.position.constructor(0, 0.055, 0));
        if (centre) {
          const projected = new win.__mapCam.position.constructor(centre.x, centre.y, centre.z).project(win.__mapCam);
          const rect = win.__mapGl.domElement.getBoundingClientRect();
          point = { x: rect.left + ((projected.x + 1) / 2) * rect.width, y: rect.top + ((1 - projected.y) / 2) * rect.height };
        }
      }
    });
    return { groups, point };
  });
  expect(footprintState.groups.length).toBeGreaterThan(0);
  expect(footprintState.groups.every((group) => group.triangleCount >= 1)).toBe(true);
  expect(footprintState.groups.some((group) => group.source === 'osm-footprint' && group.ringVertexCount > 12)).toBe(true);
  const point = footprintState.point as { x: number; y: number } | null;
  if (!point) throw new Error('Tiong Bahru amenity highlight was not found in the scene');
  await page.mouse.click(point.x, point.y);
  await expect(page.getByTestId('amenity-card')).toHaveAttribute('data-amenity-id', 'park-tiong-bahru');
  await expect(page.getByTestId('map-boundary-state')).toHaveAttribute('data-boundary-state', 'approximate-1km');
  await page.getByTestId('amenity-back').click();
  await expect(page.getByRole('heading', { name: 'Redhill Peaks' })).toBeVisible();
});

test('branding and visible interface typography use Hanken Grotesk only', async ({ page }) => {
  await openReadyMap(page);
  await expect(page.getByRole('heading', { name: 'Where To BTO' })).toBeVisible();
  const families = await page.evaluate(() => ['body', 'h1', 'button', '.rail-label', '.map-label'].map((selector) => getComputedStyle(document.querySelector(selector)!).fontFamily));
  for (const family of families) {
    expect(family).toMatch(/hanken/i);
    expect(family).not.toMatch(/Inter|DM Mono/i);
  }
});

test('map and information pages share one stable service header', async ({ page }) => {
  await page.setViewportSize({ width: 834, height: 734 });
  await page.goto('/');
  const readHeader = () => page.locator('.site-header-inner').evaluate((element) => {
    const header = element.getBoundingClientRect();
    const brand = element.querySelector('.site-wordmark')!.getBoundingClientRect();
    const nav = element.querySelector('.site-nav')!.getBoundingClientRect();
    return { height: header.height, brandX: brand.x, brandY: brand.y, navX: nav.x, navY: nav.y };
  });
  const mapHeader = await readHeader();
  await page.getByRole('link', { name: 'Projects', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Singapore BTO projects' })).toBeVisible();
  expect(await readHeader()).toEqual(mapHeader);
  await expect(page.getByText('Independent BTO location explorer')).toHaveCount(0);
});

test('DIA cash explanation follows edited assumptions and resets at phone and desktop widths', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/tools/dia-calculator');
    const calculation = page.locator('#dia-cash-calculation');
    await expect(calculation).toContainText('Flat price $500,000 less signing payment $12,500, assumed grant $0, modelled loan $375,000 and CPF used at keys $60,000 leaves $52,500 to pay in cash.');
    await expect(page.getByText('$22,500 more cash needed beyond the amount you entered.', { exact: false })).toBeVisible();
    await page.locator('#dia-cpfAtKeys').fill('50000');
    await expect(calculation).toContainText('CPF used at keys $50,000 leaves $62,500 to pay in cash.');
    await page.locator('#dia-grant').fill('20000');
    await expect(calculation).toContainText('assumed grant $20,000, modelled loan $375,000');
    await expect(calculation).toContainText('leaves $42,500 to pay in cash.');
    await page.locator('#dia-cashAtKeys').fill('50000');
    await expect(calculation).toContainText('leaves $42,500 to pay in cash.');
    await expect(page.getByText('$7,500 of your entered cash remains after the flat-price payment.', { exact: false })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.locator('#dia-price').fill('');
    await expect(calculation).toHaveCount(0);
    await expect(page.getByText('Check the highlighted inputs to see your estimate.')).toBeVisible();
    await page.getByRole('button', { name: 'Reset example', exact: true }).click();
    await expect(calculation).toContainText('leaves $52,500 to pay in cash.');
  }
});


test('Hillside wait keeps its launch reference point and personal progress route across widths', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/bto-projects/nov-2026-toa-payoh-west-caldecott');
    await expect(page).toHaveURL(/\/bto-projects\/toa-payoh-hillside$/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://wheretobto.com/bto-projects/toa-payoh-hillside');
    const explanation = page.locator('section[aria-labelledby="hillside-wait-heading"]');
    await expect(explanation).toContainText('median month of flat selection');
    await expect(explanation).toContainText('median projected completion month');
    await expect(explanation).toContainText('not a countdown from today');
    await expect(explanation.getByRole('link', { name: 'Note 1 on page 2', exact: true })).toHaveAttribute('href', /Final\.pdf#page=2$/);
    await expect(explanation.getByRole('link', { name: 'HDB’s key-collection guidance', exact: true })).toHaveAttribute('href', /\/process-for-buying-a-new-flat\/key-collection$/);
    await expect(page.getByText('45 months', { exact: true })).toHaveCount(1);
    expect(await page.locator('.content-shell').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await explanation.getByRole('link', { name: 'key-collection preparation checklist', exact: true }).click();
    await expect(page).toHaveURL(/\/guides\/bto-key-collection-preparation$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  await page.goto('/bto-projects/kim-keat-crest');
  await expect(page.locator('#hillside-wait-heading')).toHaveCount(0);
});

test('crawlable project, FAQ, AI-info, sitemap, and robots surfaces are linked and source-conscious', async ({ page, request }) => {
  await page.goto('/bto-projects');
  await expect(page).toHaveTitle('Singapore BTO Projects | Where To BTO');
  await expect(page.getByRole('heading', { name: 'Singapore BTO projects' })).toBeVisible();
  await expect(page.locator('.directory-card')).toHaveCount(projectCount);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/bto-projects$/);

  await page.getByRole('link', { name: 'Sembawang Voyage', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Sembawang Voyage' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Official sources' })).toBeVisible();
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
  await expect.poll(() => page.locator('script[type="application/ld+json"]').evaluate((element) => element.textContent)).toContain('BreadcrumbList');
  await expect(page.getByText('44 months', { exact: true })).toBeVisible();

  await page.goto('/faq');
  await expect(page.locator('.faq-list details')).toHaveCount(11);
  await expect.poll(() => page.locator('script[type="application/ld+json"]').evaluate((element) => element.textContent)).toContain('FAQPage');

  await page.goto('/guides');
  await expect(page.locator('.guide-row')).toHaveCount(GUIDES.length);
  await page.getByRole('link', { name: 'How to compare commutes before choosing a BTO', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'How to compare commutes before choosing a BTO' })).toBeVisible();

  await page.goto('/ai-info');
  await expect(page.getByRole('heading', { name: 'Information for researchers and answer engines' })).toBeVisible();
  await expect(page.getByText(/not an HDB or Singapore Government service/i)).toBeVisible();

  const sitemapResponse = await request.get('/sitemap.xml');
  expect(sitemapResponse.ok()).toBe(true);
  const sitemapBody = await sitemapResponse.text();
  expect(sitemapBody).toContain('/bto-projects/sembawang-voyage');
  expect(sitemapBody).toContain('/guides/how-to-choose-a-bto-location');

  const robotsResponse = await request.get('/robots.txt');
  expect(robotsResponse.ok()).toBe(true);
  expect(await robotsResponse.text()).toContain('Sitemap:');
});
