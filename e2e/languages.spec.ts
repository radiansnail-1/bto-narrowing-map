import { test, expect } from '@playwright/test';

test('Singapore language links keep the guide and project in the selected language', async ({ page, request }) => {
  const guide = '/guides/handling-unpublished-bto-information';
  const project = '/bto-projects/tampines-bliss';
  const languages = ['en', 'zh-Hans', 'ms', 'ta'];
  for (const language of ['de', 'fr', 'es']) {
    for (const target of [guide, project]) {
      const response = await request.get('/' + language + target, { maxRedirects: 0 });
      expect(response.status()).toBe(308);
      expect(response.headers().location).toBe(target);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/guides');
  await page.locator('.site-language-links [lang="ms"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ms');
  await page.locator(`a[href="/ms${guide}"]`).click();
  await expect(page).toHaveURL('/ms' + guide);
  await page.locator('.article-languages [lang="ta"]').click();
  await expect(page).toHaveURL('/ta' + guide);
  await page.locator(`a[href="/ta${project}"]`).click();
  await expect(page).toHaveURL('/ta' + project);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ta');
  await expect(page.locator('.article-languages [aria-current=page]')).toHaveText('தமிழ்');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://wheretobto.com/ta' + project);
  expect(await page.locator('.article-languages a').evaluateAll(links => links.map(link => link.lang))).toEqual(languages);
  await page.locator('.article-languages [lang="zh-Hans"]').click();
  await expect(page).toHaveURL('/zh-Hans' + project);
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');
});
