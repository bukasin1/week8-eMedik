/**
 * Captures the README screenshots against a running, seeded dev stack:
 *   pnpm dev & pnpm --filter @emedik/web exec tsx e2e/screenshots.ts
 */
import { chromium, type Page } from '@playwright/test';
import path from 'node:path';

const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:5173';
const out = path.resolve(import.meta.dirname, '../../../docs/screenshots');

async function login(page: Page, account: 'Demo patient' | 'Demo hospital') {
  await page.goto(`${baseURL}/login`);
  await page.getByRole('button', { name: account }).click();
  await page.waitForURL(/\/app\/dashboard/);
  await page.waitForLoadState('networkidle');
}

const shot = (page: Page, name: string) => page.screenshot({ path: path.join(out, `${name}.png`) });

const browser = await chromium.launch();
const desktop = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };

const pub = await browser.newPage(desktop);
await pub.goto(baseURL);
await pub.screenshot({ path: path.join(out, 'landing.png'), fullPage: true });
await pub.goto(`${baseURL}/login`);
await shot(pub, 'login');

const hospital = await browser.newPage(desktop);
await login(hospital, 'Demo hospital');
await shot(hospital, 'hospital-dashboard');
await hospital.getByRole('link', { name: 'Patients' }).click();
await hospital.getByRole('link', { name: /Chinedu Okeke/ }).click();
await hospital.waitForURL(/\/app\/patients\/.+/);
await hospital.getByTestId('report-card').first().waitFor();
await shot(hospital, 'hospital-patient-detail');

const patient = await browser.newPage(desktop);
await login(patient, 'Demo patient');
await shot(patient, 'patient-dashboard');
await patient.getByRole('link', { name: 'Messages' }).click();
await patient.getByTestId('conversation-link').first().click();
await patient.waitForURL(/\/app\/messages\/.+/);
await patient.getByTestId('chat-message').last().waitFor();
await shot(patient, 'messages');

const mobile = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
});
await login(mobile, 'Demo patient');
await shot(mobile, 'mobile-dashboard');

await browser.close();
