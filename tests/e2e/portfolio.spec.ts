import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('shows the four cases and opens a case page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'View selected work' }).click();
  await expect(page).toHaveURL(/#cases$/);
  await expect(page.getByRole('article')).toHaveCount(4);
  await page
    .getByRole('link', { name: 'View project: Yezzz! Retail Telecom Brand' })
    .first()
    .click();
  await expect(page).toHaveURL(/\/cases\/yezzz$/);
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: /grocery perk into a mobile plan/,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth),
  );
});

test('the Yezzz! case tells the product story in order', async ({ page }) => {
  await page.goto('/cases/yezzz');
  const chapters = [
    'Users saw the offer, but rarely activated it.',
    'Understanding the drop-off before redesigning the flow.',
    'Based on analytics and user interviews, I generated 15 hypotheses.',
    'Seven decisions across the whole journey.',
    'From drop-off to activation, across the full journey.',
    'Shipped, and built to be measured.',
  ];
  const headings = await page
    .getByRole('heading', { level: 2 })
    .allTextContents();
  const order = chapters.map((title) => headings.indexOf(title));
  expect(order.every((index) => index >= 0)).toBe(true);
  expect([...order].sort((a, b) => a - b)).toEqual(order);

  // The funnel numbers from the research are on the page.
  await expect(page.getByText('138,482').first()).toBeVisible();
  await expect(page.getByText('2.35%').first()).toBeVisible();

  // ICE: the top five are marked, the backlog unfolds on demand, and each
  // score is Impact × Confidence × Ease.
  const table = page.getByRole('table', {
    name: 'Hypotheses ranked by ICE score',
  });
  await expect(table.locator('tbody tr')).toHaveCount(8);
  await expect(table.locator('tr[data-selected="true"]')).toHaveCount(5);
  await page.getByRole('button', { name: 'Show all 15' }).click();
  await expect(table.locator('tbody tr')).toHaveCount(15);
  const rows = await table
    .locator('tbody tr')
    .evaluateAll((trs) =>
      trs.map((tr) =>
        [...tr.querySelectorAll('td')]
          .slice(1)
          .map((td) => Number(td.textContent)),
      ),
    );
  for (const [i, c, e, score] of rows) expect(score).toBe(i * c * e);

  // Seven directions, each with its screens, and every screen loads.
  await expect(page.locator('.solution')).toHaveCount(7);
  const images = page.locator('.case-study img');
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  }

  // Back to all work lands on the cases section of the home page.
  await page.getByRole('link', { name: '← Back to all work' }).click();
  await expect(page).toHaveURL(/\/#cases$/);
  await expect(page.locator('#cases')).toBeInViewport();
});

test('hero greets by name and shows the four-step process', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: /right problems to solve/,
    }),
  ).toBeVisible();
  const steps = page
    .getByRole('list', { name: 'How I work' })
    .getByRole('listitem');
  await expect(steps).toHaveCount(4);
  await expect(steps.first()).toContainText('Ask what the real problem is.');
  await expect(page.locator('.picker-list [aria-current="step"]')).toHaveCount(
    1,
  );
});

for (const slug of ['yezzz', 'yo-esim', 'ad-management-app']) {
  test(`${slug} keeps case content readable on phones and tablets`, async ({
    page,
  }) => {
    await page.goto(`/cases/${slug}`);
    await expect(page.locator('#case-title')).toBeVisible();

    for (const width of [320, 390, 430, 768, 1024]) {
      await page.setViewportSize({ width, height: 844 });
      const layout = await page.evaluate(() => {
        const root = document.documentElement;
        const gallery = document.querySelector<HTMLElement>(
          '.case-flow .screen-strip-list',
        )!;
        const ice = document.querySelector<HTMLElement>('.ice');
        return {
          pageFits: root.scrollWidth <= root.clientWidth,
          galleryScrolls: gallery.scrollWidth > gallery.clientWidth,
          tableFits: !ice || ice.scrollWidth <= ice.clientWidth,
        };
      });
      expect(layout, `${width}px`).toEqual({
        pageFits: true,
        galleryScrolls: true,
        tableFits: true,
      });
    }

    await page.setViewportSize({ width: 320, height: 700 });
    const menu = page.getByRole('button', { name: 'Menu' });
    await menu.click();
    const casesLink = page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name: 'Cases' });
    await expect(casesLink).toBeFocused();
    await casesLink.press('Escape');
    await expect(menu).toBeFocused();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');

    await page
      .getByRole('navigation', { name: 'More work' })
      .getByRole('link', { name: /Next case/ })
      .click();
    await expect(page).not.toHaveURL(new RegExp(`/cases/${slug}$`));
    await expect(page.locator('#case-title')).toBeVisible();
  });
}

test('the animated character loads in the hero', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.hero-poster-art canvas')).toBeVisible({
    timeout: 20000,
  });
});
test('toolkit groups switch the active desk', async ({ page }) => {
  await page.goto('/');
  const design = page.getByRole('tab', { name: 'Design' });
  await design.click();
  await expect(design).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: 'AI' })).toHaveAttribute(
    'aria-selected',
    'false',
  );
});

test('reviews show all 13 LinkedIn recommendations and step through them', async ({
  page,
}) => {
  await page.goto('/');
  const reviews = page.locator('#reviews');
  await expect(reviews.locator('figure')).toHaveCount(13);
  await expect(reviews.getByText('1 / 13')).toBeVisible();
  await expect(reviews.getByText('Nick Pavlyuk')).toBeVisible();
  await reviews.getByRole('button', { name: 'Next review' }).click();
  await expect(reviews.getByText('2 / 13')).toBeVisible();
  await expect(reviews.getByText('Kateryna Medushyvska')).toBeVisible();
  await reviews.getByRole('button', { name: 'Previous review' }).click();
  await reviews.getByRole('button', { name: 'Previous review' }).click();
  await expect(reviews.getByText('13 / 13')).toBeVisible();
  await expect(reviews.getByText('Zheng Zhang')).toBeVisible();
});

test('layout adapts to a phone width', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const menu = page.getByRole('button', { name: 'Menu' });
  await expect(menu).toBeVisible();
  await expect(page.locator('#nav-menu')).toBeHidden();
  await menu.click();
  await expect(
    page.locator('#nav-menu').getByRole('link', { name: 'Cases' }),
  ).toBeVisible();

  const columns = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate(
        (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length,
      );
  expect(await columns('.hero-poster-stage')).toBe(1);
  expect(await columns('.case')).toBe(1);
  expect(await columns('.tool-desk')).toBe(1);
  expect(await columns('.triple')).toBe(1);

  // The animation boxes must keep a fixed, modest height once Rive is playing.
  await expect(page.locator('.hero-poster-art canvas')).toBeVisible({
    timeout: 20000,
  });
  for (const selector of ['.hero-poster-figure', '.tool-desk-figure']) {
    const box = await page.locator(selector).boundingBox();
    expect(box!.height).toBeLessThanOrEqual(420);
  }
  // The reviews slab must stay a sensible height for every recommendation.
  const tallest = await page.evaluate(async () => {
    const next = document.querySelector<HTMLButtonElement>(
      '[aria-label="Next review"]',
    )!;
    const slab = document.querySelector<HTMLElement>('.testimonial')!;
    let max = 0;
    for (let i = 0; i < 13; i += 1) {
      max = Math.max(max, slab.offsetHeight);
      next.click();
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    return max;
  });
  expect(tallest).toBeLessThan(820);

  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
});

test('theme toggle switches to dark, persists and follows the D key', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  if (!isMobile) {
    await page.keyboard.press('d');
    await expect(html).toHaveAttribute('data-theme', 'light');
  }
});

test('first visit follows the system dark preference', async ({ browser }) => {
  const context = await browser.newContext({ colorScheme: 'dark' });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4173/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await context.close();
});

test('contact form validates, then posts the message to the endpoint', async ({
  page,
}) => {
  // The form posts to the configured endpoint (Formspree). The request is
  // intercepted so tests never send real mail.
  let sent: Record<string, unknown> | null = null;
  await page.route('**/formspree.io/**', async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: '{"ok":true}',
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Get in touch' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Get in touch' });
  await expect(dialog).toBeVisible();

  await dialog.getByRole('button', { name: 'Send message' }).click();
  await expect(dialog.getByText('Please tell me your name.')).toBeVisible();
  await expect(
    dialog.getByText('Please add an email so I can reply.'),
  ).toBeVisible();

  await dialog.getByLabel('Name').fill('Jane Smith');
  await dialog.getByLabel('Email').fill('jane@company.com');
  await dialog
    .getByLabel('Message')
    .fill('We need help with our onboarding flow.');
  await dialog.getByRole('button', { name: 'Send message' }).click();

  await expect(dialog.getByRole('status')).toContainText('Message sent');
  expect(sent).toMatchObject({
    name: 'Jane Smith',
    email: 'jane@company.com',
    message: 'We need help with our onboarding flow.',
  });
  await expect(page).toHaveURL('/');

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('a filled honeypot field silently drops the message', async ({ page }) => {
  let requested = false;
  await page.route('**/formspree.io/**', (route) => {
    requested = true;
    return route.fulfill({ status: 200, body: '{"ok":true}' });
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Get in touch' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Get in touch' });
  await dialog.getByLabel('Name').fill('Bot');
  await dialog.getByLabel('Email').fill('bot@spam.dev');
  await dialog.getByLabel('Message').fill('Buy my crypto now please.');
  // A bot filling the hidden field trips the honeypot.
  await page.locator('#cf-gotcha').evaluate((el: HTMLInputElement) => {
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value',
    )!.set!;
    setter.call(el, 'spam');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await dialog.getByRole('button', { name: 'Send message' }).click();

  await expect(dialog.getByRole('status')).toContainText('Message sent');
  expect(requested).toBe(false);
});

test('C key opens the contact form', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Keyboard shortcuts are for desktop');
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('c');
  await expect(
    page.getByRole('dialog', { name: 'Get in touch' }),
  ).toBeVisible();
});

test('activates the skip link from the keyboard', async ({
  browserName,
  page,
}) => {
  await page.goto('/');
  const skipLink = page.getByRole('link', { name: 'Skip to content' });
  await expect(skipLink).toBeAttached();
  if (browserName === 'webkit') {
    // Default WebKit tab navigation can skip links, depending on platform preferences.
    await skipLink.focus();
  } else {
    await page.keyboard.press('Tab');
  }
  await expect(skipLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('passes automated WCAG 2.2 AA checks on the home page', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});

test('passes automated WCAG 2.2 AA checks in the dark theme', async ({
  page,
}) => {
  // Reduced motion removes colour transitions, so axe never measures a
  // half-faded colour right after the switch.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});

test('passes automated WCAG 2.2 AA checks on the Yezzz! case study', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/cases/yezzz');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Show all 15' }).click();
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});

test('passes automated WCAG 2.2 AA checks on a case page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/cases/yo-esim');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});

test('the FinTech case shows desktop screens without a logo or sideways scroll', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('link', { name: 'View project: FinTech Trading Platform' })
    .first()
    .click();
  await expect(page).toHaveURL(/\/cases\/fintech$/);
  await expect(
    page.getByRole('heading', { level: 1, name: /trader’s money in view/ }),
  ).toBeVisible();
  const chapters = [
    'Money moves both ways, and each move can go wrong.',
    'Thirty hypotheses, seven key ones, two taken to design.',
    'Two hypotheses, designed end to end.',
    'One shell around the money.',
    'What success looks like, and how it is checked.',
  ];
  const headings = await page
    .getByRole('heading', { level: 2 })
    .allTextContents();
  const order = chapters.map((title) => headings.indexOf(title));
  expect(order.every((index) => index >= 0)).toBe(true);
  expect(order).toEqual([...order].sort((a, b) => a - b));
  // Desktop screens open full size and never scroll the page sideways.
  await expect(
    page.getByRole('link', { name: /^Open full size: / }).first(),
  ).toHaveAttribute('href', /cases\/fintech\/.+\.webp$/);
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
      `${width}px`,
    ).toBe(true);
  }
});

test('passes automated WCAG 2.2 AA checks on the FinTech case', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/cases/fintech');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});
