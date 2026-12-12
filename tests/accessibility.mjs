import AxeBuilder from '@axe-core/playwright';
import { chromium } from 'playwright';
import { navigationViews, openView, serveApp } from './browser-app.mjs';

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const { server, base } = await serveApp();
let critical = 0;
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(base);
  const views = await navigationViews(page);
  console.log(`axe at 390px: ${views.map((view) => '#' + view).join(', ')}`);
  console.log('| Rule ID | Impact | View | Count |\n| --- | --- | --- | ---: |');
  for (const view of views) {
    await openView(page, view);
    const { violations } = await new AxeBuilder({ page }).analyze();
    for (const { id, impact, nodes } of violations) {
      console.log(`| ${id} | ${impact} | #${view} | ${nodes.length} |`);
      if (impact === 'critical') critical += nodes.length;
    }
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`axe: ${critical} critical violation(s)`);
if (critical) process.exitCode = 1;
