import { expect, test } from '@playwright/test';

// The routes that exist and are linked from the primary navigation.
// /packages was removed in the October 2026 redesign and replaced by
// /gallery; the nav below is what src/layouts/SiteLayout.astro renders.
const publicRoutes = ['/services', '/gallery', '/protection', '/rodim', '/estimate', '/why-crest', '/locations', '/faq', '/contact'];
const navLabels = ['Services', 'Protection', 'Rodim PPF', 'Estimate', 'Locations', 'Gallery', 'Contact'];

// Routes whose opening is a full-height hero rather than a compact
// header-sized block. /services and /gallery are deliberately taller:
// their intros are vertically centred in a near-viewport-height
// section, so the h1 sits lower than on the other inner pages. The
// "compact and header-safe" check below applies to the rest.
const tallHeroRoutes = new Set(['/services', '/gallery']);

test.describe('Crest Automotive multi-page navigation', () => {
  test('homepage opens the scrollable garage experience and links to dedicated detail pages', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('Crest Automotive Care — The Garage Experience');
    await expect(page.locator('.garage-intro-card')).toContainText('Walk into');
    // The carousel is video-first. The <img> fallback is deliberately
    // hidden by CSS (display:none), and the video element is the one
    // that is laid out. Asserting the image is visible would fail on
    // a correct page.
    await expect(page.locator('.garage-carousel-image')).toBeHidden();
    await expect(page.locator('.garage-carousel-video')).toBeAttached();
    await expect(page.locator('section.garage-carousel-step')).toHaveCount(5);
    await expect(page.locator('section.garage-carousel-step[data-station="02"]')).toHaveAttribute('data-station-name', 'Rodim PPF wall');
    await expect(page.locator('section.garage-carousel-step[data-station="03"]')).toHaveAttribute('data-station-name', 'Ceramic coating wall');
    await expect(page.locator('section.garage-carousel-step[data-station="04"]')).toHaveAttribute('data-station-name', 'Wash services wall');
    await expect(page.getByRole('button', { name: /Watch PPF application/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Start an evaluation/i }).last()).toBeVisible();
    await expect(page.locator('table')).toHaveCount(0);
    for (const label of navLabels) await expect(page.locator('.desktop-nav').getByRole('link', { name: label, exact: true })).toBeVisible();
  });

  for (const route of publicRoutes) {
    test(`${route} renders successfully`, async ({ page }) => {
      const response = await page.goto(route);
      expect(response?.ok()).toBeTruthy();
      await expect(page.locator('header.site-header')).toBeVisible();
      await expect(page.locator('footer')).toBeVisible();
      await expect(page.locator('body')).not.toContainText('404 Not Found');
    });
  }

  test('inner-page openings stay compact and header-safe at desktop and mobile widths', async ({ page }) => {
    test.setTimeout(60000);
    for (const viewport of [{ width: 1440, height: 900, maxOffset: 280 }, { width: 390, height: 844, maxOffset: 210 }]) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      for (const route of publicRoutes) {
        await page.goto(route);
        const opening = await page.locator('main h1').first().evaluate((h1) => {
          const rect = (selector) => document.querySelector(selector)?.getBoundingClientRect() ?? null;
          const header = rect('.site-header');
          const heading = h1.getBoundingClientRect();
          return {
            headerBottom: header?.bottom ?? 0,
            headingTop: heading.top,
            bodyWidth: document.body.scrollWidth,
            viewportWidth: document.documentElement.clientWidth,
            mainCount: document.querySelectorAll('main').length,
            h1Count: document.querySelectorAll('main h1').length,
          };
        });
        expect(opening.mainCount, `${route} should have one main landmark`).toBe(1);
        expect(opening.h1Count, `${route} should have one main heading`).toBe(1);
        expect(opening.bodyWidth, `${route} should not overflow horizontally`).toBeLessThanOrEqual(opening.viewportWidth);
        expect(opening.headingTop, `${route} h1 should be inside the initial viewport`).toBeLessThan(viewport.height);
        // A tall hero centres its heading in a near-viewport-height
        // section, so it sits lower by design. It still has to be
        // inside the first screen, which the assertion above covers.
        if (!tallHeroRoutes.has(route)) {
          expect(opening.headingTop - opening.headerBottom, `${route} h1 should start near the header`).toBeLessThanOrEqual(viewport.maxOffset);
        }
      }
    }
  });

  test('desktop navigation reaches services from homepage', async ({ page }) => {
    await page.goto('/');
    await page.locator('.desktop-nav').getByRole('link', { name: 'Services', exact: true }).click();
    await expect(page).toHaveURL(/\/services\/?$/);
    await expect(page.getByRole('heading', { name: /Detailing that respects/i })).toBeVisible();
    // The treatments are rendered as cards inside five chapters. All
    // 16 of them must be present.
    await expect(page.locator('.service-card')).toHaveCount(16);
    await expect(page.locator('.service-chapter')).toHaveCount(5);
  });

  test('Rodim page presents verified product links and no removed legacy film offering', async ({ page }) => {
    await page.goto('/rodim');
    await expect(page).toHaveTitle(/Rodim PPF Information & Consultation/);
    await expect(page.getByRole('heading', { name: /Protection with a point of view/i })).toBeVisible();
    await expect(page.getByText(/legacy film/i)).toHaveCount(0);
    await expect(page.locator('a[href="https://rodim.in/rodim-r1/"]')).toHaveAttribute('target', '_blank');
    await expect(page.locator('a[href="https://rodim.in/rodim-r2/"]')).toHaveAttribute('rel', /noopener/);
    await expect(page.getByRole('link', { name: /View warranty terms on Rodim.in/i })).toHaveAttribute('href', 'https://rodim.in/product-warranty-service-description/');
  });

  test('mobile navigation opens and closes', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const toggle = page.locator('.menu-toggle');
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(page.locator('.mobile-menu')).toHaveClass(/is-open/);
    await expect(page.locator('.mobile-menu a', { hasText: 'Services' })).toBeVisible();
    await toggle.click();
    await expect(page.locator('.mobile-menu')).not.toHaveClass(/is-open/);
  });
});

test.describe('Crest Automotive booking calculator', () => {
  test('preselects a treatment from a service-page link and calculates GST', async ({ page }) => {
    await page.goto('/estimate?service=13');
    await expect(page.locator('#calc-service')).toHaveValue('13');
    await page.locator('#calc-category').selectOption({ label: 'Luxury' });
    await expect(page.locator('#calc-base')).toHaveText('₹38,000');
    await expect(page.locator('#calc-gst')).toHaveText('₹6,840');
    await expect(page.locator('#calc-total')).toHaveText('₹44,840');
  });

  test('adds leather, R Star PPF, and ceramic add-ons using exact category prices', async ({ page }) => {
    await page.goto('/estimate?service=13');
    await page.locator('#calc-category').selectOption({ label: 'Super luxury (GLE)' });
    await page.locator('#calc-ppf').check();
    await page.locator('#calc-ppf-film').selectOption({ value: 'Rodim R Star' });
    await page.locator('#calc-ppf-category').selectOption({ label: 'Super luxury (GLE)' });
    await page.locator('#calc-leather').check();
    await page.locator('#calc-exterior-ceramic').check();
    await page.locator('#calc-interior-ceramic').check();
    await expect(page.locator('#calc-base')).toHaveText('₹42,000');
    await expect(page.locator('#calc-addons-total')).toHaveText('₹1,51,500');
    await expect(page.locator('#calc-gst')).toHaveText('₹34,830');
    await expect(page.locator('#calc-total')).toHaveText('₹2,28,330');
    await expect(page.locator('#calc-breakdown')).toContainText('Premium graphene coating');
    await expect(page.locator('#calc-breakdown')).toContainText('PPF · Super luxury (GLE)');
  });

  test('ignores a stale PPF query token and starts on a current Rodim film', async ({ page }) => {
    await page.goto('/estimate?service=13&ppf=legacy-film');
    await page.locator('#calc-category').selectOption({ label: 'Luxury' });
    await page.locator('#calc-ppf').check();
    await expect(page.locator('#calc-ppf-film')).toHaveValue('Rodim R Star');
  });

  test('requires a core treatment before enabling add-ons', async ({ page }) => {
    await page.goto('/estimate');
    await expect(page.locator('#calc-addons')).toHaveAttribute('disabled', '');
    await expect(page.locator('#calc-addons-notice')).toHaveText('Select a core treatment above before choosing any add-ons.');
    await expect(page.locator('#calc-exterior-ceramic')).toBeDisabled();

    await page.locator('#calc-category').selectOption({ label: 'Premium (Ioniq)' });
    await page.locator('#calc-service').selectOption({ label: '01 — Premium waterless wash & wax' });
    await expect(page.locator('#calc-addons')).not.toHaveAttribute('disabled', '');
    await expect(page.locator('#calc-addons-notice')).toHaveText('Core treatment selected. You can now add optional protection upgrades.');
    await page.locator('#calc-exterior-ceramic').check();
    await expect(page.locator('#calc-breakdown')).toContainText('Premium waterless wash & wax');
    await expect(page.locator('#calc-breakdown')).toContainText('exterior ceramic add-on');
  });

  test('transfers the estimate into the Google Form contact handoff', async ({ page }) => {
    await page.goto('/estimate?service=12');
    await page.locator('#calc-category').selectOption({ label: 'Premium (Ioniq)' });
    await page.locator('#calc-cta').click();
    await expect(page).toHaveURL(/\/contact\/?$/);
    await expect(page.locator('#estimate-context')).toBeVisible();
    await expect(page.locator('#estimate-context-service')).toContainText('Premium ceramic coating');
    await expect(page.locator('#estimate-context-category')).toContainText('Premium (Ioniq)');
    await expect(page.locator('.form-embed iframe')).toBeVisible();
  });
});

test.describe('Crest Automotive interactions', () => {
  test('FAQ accordion expands and collapses', async ({ page }) => {
    await page.goto('/faq');
    const item = page.locator('details.faq-item').first();
    await expect(item).toHaveAttribute('open', '');
    await item.locator('summary').click();
    await expect(item).not.toHaveAttribute('open', '');
    await item.locator('summary').click();
    await expect(item).toHaveAttribute('open', '');
  });

  test('contact route exposes the Google Form and fallback link', async ({ page }) => {
    await page.goto('/contact');
    await expect(page.locator('.form-embed iframe')).toHaveAttribute('title', 'Crest Automotive Care contact form');
    await expect(page.locator('.form-embed iframe')).toHaveAttribute('src', /docs\.google\.com\/forms/);
    await expect(page.getByRole('link', { name: /Open the form in a new tab/i })).toBeVisible();
    await expect(page).toHaveURL(/\/contact\/?$/);
  });

  test('back-to-top appears after scrolling and returns to the top', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => !document.documentElement.classList.contains('intro-lock'));
    await page.evaluate(() => window.scrollTo({ top: 1000, behavior: 'auto' }));
    await expect(page.locator('[data-back-to-top]')).toHaveClass(/is-visible/);
    await page.locator('[data-back-to-top]').click({ force: true });
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 3000 }).toBeLessThan(20);
  });
});
