import type { Page } from '@playwright/test';

export const practiceRange = (page: Page) => page.getByRole('button', { name: '练习范围', exact: true });

export async function openPracticeRange(page: Page) {
  const trigger = practiceRange(page);
  if (await trigger.getAttribute('aria-expanded') === 'false') await trigger.click();
}
