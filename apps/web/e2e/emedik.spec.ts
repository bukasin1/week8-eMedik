import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'Password123';
const unique = Date.now();

async function signOut(page: Page) {
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
}

test('hospital and patient full journey', async ({ page, browser }) => {
  const hospitalName = `Unity Hospital ${unique}`;
  const hospitalEmail = `unity${unique}@example.com`;
  const patientEmail = `funmi${unique}@example.com`;

  await test.step('hospital registers', async () => {
    await page.goto('/register/hospital');
    await page.getByLabel('Hospital name').fill(hospitalName);
    await page.getByLabel('Registration number').fill(`UH-${unique}`);
    await page.getByLabel('Phone').fill('+234 800 123 4567');
    await page.getByLabel('Address').fill('7 Marina Road, Lagos');
    await page.getByLabel('Email').fill(hospitalEmail);
    await page.getByLabel('Password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Register hospital' }).click();
    await expect(page.getByText(hospitalName).first()).toBeVisible();
    await signOut(page);
  });

  await test.step('patient registers with that hospital', async () => {
    await page.goto('/register/patient');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('Full name is required')).toBeVisible();

    await page.getByLabel('Full name').fill('Funmi Adeyemi');
    await page.getByLabel('Email').fill(patientEmail);
    await page.getByLabel('Date of birth').fill('1995-06-15');
    await page.getByLabel('Gender').selectOption('FEMALE');
    await page.getByLabel('Phone').fill('+234 800 765 4321');
    await page.getByLabel('Hospital').selectOption({ label: hospitalName });
    await page.getByLabel('Password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('heading', { name: /Funmi/ })).toBeVisible();
  });

  await test.step('patient books an appointment', async () => {
    await page.getByRole('button', { name: 'Book appointment' }).click();
    const dialog = page.getByRole('dialog');
    const tomorrow = new Date(Date.now() + 24 * 3600_000).toISOString().slice(0, 10);
    await dialog.getByLabel('Reason for visit').fill('Recurring migraines');
    await dialog.getByLabel('Date').fill(tomorrow);
    await dialog.getByLabel('Time').fill('10:00');
    await dialog.getByRole('button', { name: 'Request appointment' }).click();
    await expect(dialog).toBeHidden();
    const row = page.getByTestId('appointment-row').filter({ hasText: 'Recurring migraines' });
    await expect(row.getByText('Pending')).toBeVisible();
  });

  const hospitalContext = await browser.newContext();
  const hospital = await hospitalContext.newPage();

  await test.step('hospital confirms and records care', async () => {
    await hospital.goto('/login');
    await hospital.getByLabel('Email').fill(hospitalEmail);
    await hospital.getByLabel('Password').fill(PASSWORD);
    await hospital.getByRole('button', { name: 'Sign in' }).click();

    const request = hospital
      .getByTestId('appointment-row')
      .filter({ hasText: 'Recurring migraines' });
    await request.getByRole('button', { name: 'Confirm' }).click();
    await expect(hospital.getByText('Appointment confirmed')).toBeVisible();

    await hospital.getByRole('link', { name: 'Patients' }).click();
    await hospital.getByRole('link', { name: /Funmi Adeyemi/ }).click();

    await hospital.getByRole('button', { name: 'Add report' }).click();
    const report = hospital.getByRole('dialog');
    await report.getByLabel('Weight (kg)').fill('64');
    await report.getByLabel('Height (cm)').fill('168');
    await report.getByLabel('Blood group').selectOption('B+');
    await report.getByLabel('Genotype').selectOption('AS');
    await report.getByLabel('Blood pressure').fill('high');
    await report.getByRole('button', { name: 'Save report' }).click();
    await expect(report.getByText(/systolic\/diastolic/)).toBeVisible();
    await report.getByLabel('Blood pressure').fill('118/76');
    await report.getByLabel('Clinical notes').fill('Prescribed analgesics; review in two weeks.');
    await report.getByRole('button', { name: 'Save report' }).click();
    await expect(report).toBeHidden();
    await expect(hospital.getByTestId('report-card')).toContainText('118/76');

    await hospital.getByRole('button', { name: 'Prescribe' }).click();
    const rx = hospital.getByRole('dialog');
    await rx.getByLabel('Drug').fill('Ibuprofen 400mg');
    await rx.getByLabel('Dosage').fill('1 tablet every 8 hours');
    await rx.getByRole('button', { name: 'Send prescription' }).click();
    await expect(hospital.getByTestId('prescription-row')).toContainText('Ibuprofen 400mg');
  });

  await test.step('patient sees the confirmed appointment, report and prescription', async () => {
    await page.reload();
    const row = page.getByTestId('appointment-row').filter({ hasText: 'Recurring migraines' });
    await expect(row.getByText('Confirmed')).toBeVisible();
    await expect(page.getByTestId('prescription-row')).toContainText('Ibuprofen 400mg');
    await expect(page.getByTestId('report-card')).toContainText('B+');
  });

  await test.step('patient and hospital chat in real time', async () => {
    await page.getByRole('link', { name: 'Messages' }).click();
    await page
      .getByRole('button', { name: `Message ${hospitalName}` })
      .first()
      .click();
    await expect(page).toHaveURL(/\/app\/messages\/.+/);
    const conversationUrl = page.url().replace(/^https?:\/\/[^/]+/, '');

    await hospital.goto(conversationUrl);
    await expect(hospital.getByText(/^No messages yet. Say hello/)).toBeVisible();

    await page.getByLabel('Message', { exact: true }).fill('Hello, is the 10am slot still fine?');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(hospital.getByTestId('chat-message')).toContainText(
      'Hello, is the 10am slot still fine?',
    );

    await hospital.getByLabel('Message', { exact: true }).fill('Yes, see you tomorrow.');
    await hospital.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByTestId('chat-message').last()).toContainText('Yes, see you tomorrow.');
  });

  await hospitalContext.close();
});

test('protects authenticated routes', async ({ page }) => {
  await page.goto('/app/patients');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole('button', { name: 'Demo patient' }).click();
  await expect(page).toHaveURL(/\/app\/patients$|\/app\/dashboard$/);
  await page.goto('/app/patients');
  await expect(page).toHaveURL(/\/app\/dashboard$/);
});
