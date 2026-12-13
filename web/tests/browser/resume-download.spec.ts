import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resumeFilename } from '../../lib/resume-filename';

// Drop into web/tests/browser/. Uses existing web/playwright.config.ts.
// On PATH: Poppler's pdfinfo and pdftotext (or set PDFINFO_BIN/PDFTOTEXT_BIN).
const baseURL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
const pdfRoute = process.env.RESUME_PDF_ROUTE || '/api/pdf';
const normalise = (s: string) => s.normalize('NFKC')
  .replace(/\u00ad/g, '')
  // Rejoin words hyphenated by PDF layout, e.g. execu-\n tion.
  .replace(/(\p{L})-\r?\n\s*(?=\p{Ll})/gu, '$1')
  .replace(/[\u2010-\u2015\u2212]/g, '-')
  .replace(/\s+/g, ' ').trim().toLowerCase();

function poppler(command: string, args: string[]) {
  try {
    return execFileSync(command, args, {
      encoding: 'utf8', timeout: 20_000, maxBuffer: 8 * 1024 * 1024,
    });
  } catch (error) {
    throw new Error(`PDF inspection failed (${command}); install Poppler or check PDF validity.`, {
      cause: error,
    });
  }
}

async function downloadResume(page: Page, info: TestInfo, route: string, button: string) {
  const navigation = await page.goto(new URL(route, baseURL).href);
  expect(navigation?.ok(), `Navigation: ${route}`).toBeTruthy();
  const control = page.getByRole('button', { name: button, exact: true });
  await expect(control).toBeVisible();

  // Subscribe before clicking so races do not hide a serverless API failure.
  const responsePromise = page.waitForResponse(
    response => new URL(response.url()).pathname === pdfRoute,
    { timeout: 30_000 },
  );
  const downloadPromise = page.waitForEvent('download', { timeout: 30_000 });
  const [response, download] = await Promise.all([
    responsePromise, downloadPromise, control.click(),
  ]);
  expect(response.status(), 'PDF API HTTP status').toBe(200);
  expect(response.headers()['content-type'] || '', 'PDF API MIME type')
    .toMatch(/^application\/pdf(?:;|$)/i);
  expect(await download.failure(), 'Browser download error').toBeNull();
  expect(response.headers()['content-disposition'] || '').toContain(resumeFilename());
  expect(download.suggestedFilename()).toBe(resumeFilename());
  const filename = info.outputPath(route === '/' ? 'home-resume.pdf' : 'resume.pdf');
  await download.saveAs(filename);
  const bytes = await readFile(filename);
  expect(bytes.length, 'Downloaded nonempty PDF').toBeGreaterThan(1024);
  expect(bytes.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  expect(bytes.subarray(-1024).toString('ascii')).toMatch(/%%EOF\s*$/);
  await expect(page.getByText('PDF ready. Check your browser’s downloads.', {
    exact: true,
  })).toBeVisible();

  const metadata = poppler(process.env.PDFINFO_BIN || 'pdfinfo', [filename]);
  const pages = Number(metadata.match(/^Pages:\s+(\d+)/m)?.[1]);
  expect(pages, 'Current approved two-page layout (update deliberately if changed)').toBe(2);
  expect(metadata).toMatch(/^Encrypted:\s+no\b/m);
  const raw = poppler(process.env.PDFTOTEXT_BIN || 'pdftotext', ['-enc', 'UTF-8', filename, '-']);
  const pageTexts = raw.split('\f').filter(p => p.trim());
  expect(pageTexts.length, 'All PDF pages contain extractable text').toBe(pages);
  for (const [i, text] of pageTexts.entries()) {
    expect(normalise(text).length, `Extractable text on page ${i + 1}`).toBeGreaterThan(100);
  }
  expect(raw).not.toMatch(/\ufffd|\(cid:\d+\)/);
  const elevarPage = pageTexts.find(p => normalise(p).includes('elevar'));
  expect(normalise(elevarPage || ''), 'Keep the Elevar block together').toContain('contributed to sprint planning and code reviews');
  const text = normalise(raw);
  const required = [
    'Muzammil Patel', 'Test Automation Engineer', 'Bengaluru',
    'muzammilp1162@gmail.com',
    'PROFESSIONAL SUMMARY', 'TECHNICAL SKILLS', 'PROFESSIONAL EXPERIENCE',
    'IGT Azurion', 'Philips', 'July 2025 - Present',
    'Elevar', 'GE HealthCare', 'May 2025 - August 2025',
    'CT-Incisive', 'April 2024 - March 2025',
    'C#', 'SpecFlow', 'FlaUI', 'Azure DevOps', 'Jenkins', 'OCR',
    'Java', 'Selenium WebDriver', 'GitHub Actions', 'Page Object Model',
    'Python', 'TestComplete', 'BDD', 'Gherkin', 'Postman', 'DICOM',
    'EDUCATION', 'Computer Science Engineering', 'Visvesvaraya Technological University',
    'CGPA: 7.99',
  ];
  for (const term of required) {
    expect.soft(text, `Missing PDF text: ${term}`).toContain(normalise(term));
  }
  const sections = ['PROFESSIONAL SUMMARY', 'TECHNICAL SKILLS', 'PROFESSIONAL EXPERIENCE', 'EDUCATION'];
  const positions = sections.map(section => text.indexOf(normalise(section)));
  expect(positions.every((pos, i) => pos >= 0 && (i === 0 || pos > positions[i - 1])),
    'ATS section reading order').toBe(true);

  // PDF and extracted contact data stay local; avoid attaching to public CI logs.
  return { text, filename };
}

test.describe('Production résumé regression (read-only)', () => {
  test.setTimeout(120_000);

  test('homepage and résumé page return readable, matching PDFs', async ({ page }, info) => {
    const home = await downloadResume(page, info, '/', 'Download PDF');
    const resume = await downloadResume(page, info, '/resume', 'Download latest PDF');
    expect(resume.text, 'Both entry points must serve the same current résumé').toBe(home.text);

    // Compare the actual HTML preview bullets against downloaded text.
    const bullets = await page.locator('main').getByRole('listitem').allTextContents();
    expect(bullets.length, 'Expected work-experience bullets in HTML preview').toBeGreaterThanOrEqual(14);
    for (const bullet of bullets) {
      const cleaned = normalise(bullet).replace(/^[•·]\s*/, '');
      if (cleaned) expect.soft(resume.text, `HTML preview bullet missing from PDF: ${cleaned}`).toContain(cleaned);
    }
  });

  test('résumé includes employer, tenure, quantified QA work and portfolio URL', async ({ page }, info) => {
    const { text } = await downloadResume(page, info, '/resume', 'Download latest PDF');
    // Keep the approved employer and quantified experience in every public release.
    expect.soft(text, 'Employer needs to be explicitly named').toMatch(/algo\s*shack technologies/);
    expect.soft(text, 'Overall employer tenure needs to be stated')
      .toMatch(/(?:april|apr) 2024\s*-\s*present/);
    expect.soft(text, 'Quantified automation experience needs to appear')
      .toMatch(/(?:approximately|around|about|~|roughly)\s*30\b|\b30\+?\s+(?:azurion\s+)?(?:test cases|tests)/);
    expect.soft(text, 'Portfolio URL needs to appear').toContain('muzammilpatel.com');
  });
});
