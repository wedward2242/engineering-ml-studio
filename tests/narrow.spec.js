// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 UK Research and Innovation (UKRI)
//
// Narrow-screen smoke test (audit coverage gap, 2026-11-29). The application is designed for desktop
// and laptop browsers; phones and tablets are best effort. This checks only that every mode loads
// without script errors and without the page scrolling sideways at phone and tablet widths.

const { test, expect } = require('@playwright/test');

for (const width of [390, 768]) {
  test(`at ${width} px wide, every mode loads without errors or sideways scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto('/?localOnly=1');
    await page.waitForFunction(() => !!(window.EMSModes && window.LocalRegressionApp));
    for (const mode of ['home', 'explore', 'learn', 'project', 'about']) {
      await page.evaluate(m => { location.hash = '#' + m; }, mode);
      await expect(page.locator(`#view-${mode === 'project' ? 'project' : mode}`).first()).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${mode} at ${width}px`).toBeLessThanOrEqual(1);
    }
    expect(errors).toEqual([]);
  });
}
