import { expect, type Page } from '@playwright/test';

export const practiceRange = (page: Page) => page.getByRole('button', { name: '练习范围', exact: true });

export async function openPracticeRange(page: Page) {
  const trigger = practiceRange(page);
  if (await trigger.getAttribute('aria-expanded') === 'false') await trigger.click();
}

export const practicePicker = (page: Page) => page.getByRole('button', { name: /^选择练习器型/ });
export const practicePuzzles = (page: Page) => page.getByRole('group', { name: '练习器型', exact: true });

export async function choosePracticePuzzle(page: Page, name: string) {
  await practicePicker(page).click();
  await practicePuzzles(page).getByRole('button', { name, exact: true }).click();
}

export async function expectPracticePuzzle(page: Page, name: string) {
  const picker = practicePicker(page);
  await expect(picker).toHaveAccessibleName(`选择练习器型：${name}`);
  await picker.click();
  await expect(practicePuzzles(page).getByRole('button', { pressed: true })).toHaveAccessibleName(name);
  await picker.click();
  await expect(picker).toHaveAttribute('aria-expanded', 'false');
}
