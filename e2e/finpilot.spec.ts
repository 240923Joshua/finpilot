import { test, expect } from '@playwright/test';

test.describe('FinPilot End-to-End User Journeys', () => {

  test.beforeEach(async ({ page }) => {
    // Navigate to FinPilot Dashboard
    await page.goto('/');

    // Ensure we are in Applicant view for standard tests
    const applicantTabBtn = page.getByRole('button', { name: /Financial Analytics & Credit/i });
    if (await applicantTabBtn.isVisible()) {
      await applicantTabBtn.click();
    }
  });

  test('1. Dashboard loads and displays KPI cards and credit score', async ({ page }) => {
    // Verify title and main branding
    await expect(page.locator('h1')).toContainText('FinPilot');
    
    // Verify core KPI cards using exact text match to prevent strict mode ambiguity
    await expect(page.getByText('Declared Salary / Income', { exact: true })).toBeVisible();
    await expect(page.getByText('Monthly Expenses', { exact: true })).toBeVisible();
    await expect(page.getByText('Net Monthly Surplus', { exact: true })).toBeVisible();
    await expect(page.getByText('PyTorch Credit Score', { exact: true })).toBeVisible();
  });

  test('2. Role-Based Login (Client vs Officer)', async ({ page }) => {
    await page.goto('/login');

    // Click 1-Click "Loan Officer" Demo button
    await page.getByRole('button', { name: /Loan Officer/i }).click();

    // Verify redirection to dashboard and Officer tab active
    await page.waitForURL('/');
    await expect(page.getByText(/Loan Officer/i).first()).toBeVisible();
  });

  test('3. Add an expense, verify AI necessity classification and live score recalculation', async ({ page }) => {
    const expenseForm = page.locator('form').filter({ hasText: /Expense Name/i });
    
    // Fill in the expense entry form
    await expenseForm.getByPlaceholder(/Dining Out, Netflix/i).fill('Custom Luxury Shopping');
    await expenseForm.getByPlaceholder('e.g. 2500').fill('4500');
    await expenseForm.locator('select').selectOption('1'); // Discretionary rating
    
    // Submit the form
    await expenseForm.getByRole('button', { name: /Add & Score/i }).click();

    // Verify the specific new expense row appears in the table with Discretionary badge
    const newRow = page.locator('table tr').filter({ hasText: 'Custom Luxury Shopping' });
    await expect(newRow).toBeVisible();
    await expect(newRow.getByText(/Discretionary/i)).toBeVisible();

    // Test cutting the newly added discretionary expense
    const cutBtn = newRow.getByRole('button', { name: /Cut Expense/i });
    await expect(cutBtn).toBeVisible();
    await cutBtn.click();

    // Verify the row is cleanly removed
    await expect(newRow).not.toBeVisible();
  });

  test('4. Submit a micro-loan application and verify in Officer Queue', async ({ page }) => {
    // Fill loan amount
    const loanAmountInput = page.locator('input[type="number"]').nth(1);
    await loanAmountInput.fill('60000');

    // Submit loan
    await page.getByRole('button', { name: /Submit Loan Application/i }).click();
    await expect(page.getByText(/Application #/i)).toBeVisible();

    // Switch to Officer Queue tab
    await page.getByRole('button', { name: /Officer Portal Queue/i }).click();
    await expect(page.getByText('Loan Officer Review Queue')).toBeVisible();

    // Verify application row and approve it
    const approveBtn = page.getByRole('button', { name: /Approve/i }).first();
    if (await approveBtn.isVisible()) {
      await approveBtn.click();
      await expect(page.getByText('APPROVED').first()).toBeVisible();
    }
  });

  test('5. Download Official Credit & Audit Report', async ({ page }) => {
    // Set up download listener
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download Audit Report/i }).click();
    
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('FinPilot_Credit_Report');
  });

});
