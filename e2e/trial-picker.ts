import { type Page } from '@playwright/test';

export const trialPicker = (page: Page) => page.getByRole('button', { name: /^选择试转器型/ });
export const trialOptions = (page: Page) => page.getByRole('group', { name: '试转器型', exact: true });

export async function chooseTrialPuzzle(page: Page, name: string) {
  await trialPicker(page).click();
  await trialOptions(page).getByRole('button', { name, exact: true }).click();
}
