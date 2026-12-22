// One step of scripts/demo-reset.sh, run with ../tools/pw (headless, signed in). STEP = remove | setup | slas | check
const A = '9c4d3b00-b07c-45c7-ae09-b188f42527d3/660d4df4-ccc4-40d3-9f86-5b99f7a52305';
const SETTINGS = '/jira/settings/apps/' + A, MACHINES = '/jira/servicedesk/projects/MCL/apps/' + A;
page.setDefaultTimeout(60000);
const btn = (name) => page.getByRole('button', { name, exact: true });
const say = (text) => page.getByText(text).first();
const skipTour = async () => { await page.waitForTimeout(2500); if (await btn('Skip').count()) { await btn('Skip').first().click(); await page.waitForTimeout(800); } };
const steps = {
  async remove() {
    await page.goto(site + SETTINGS); await say(/Example data|Set up Robot Log/).waitFor(); await skipTour();
    const tab = page.getByRole('tab', { name: 'Example data' });
    if (!(await tab.count())) return console.log('not set up: nothing to remove');
    await tab.click(); await say('Example robots').waitFor(); await page.waitForTimeout(1500);
    if (!(await btn('Remove example robots').count())) return console.log('no example robots');
    await btn('Remove example robots').click(); await say(/^Removed /).waitFor({ timeout: 90000 });
    console.log('example robots removed');
  },
  async setup() {
    await page.goto(site + SETTINGS); await btn('Set up Robot Log').click();
    await say('Change records open in').waitFor({ timeout: 150000 }); await skipTour(); console.log('set up');
    await page.getByRole('tab', { name: 'Example data' }).click(); await btn('Add example robots').click();
    await say('were added').waitFor({ timeout: 120000 }); console.log('Robot A and Robot B added');
  },
  async slas() {
    await page.goto(site + '/jira/servicedesk/projects/MCL/settings/sla'); await say('Time to resolution').waitFor(); await page.waitForTimeout(4000);
    const menus = page.locator('[data-testid*="summary-with-actions.dropdown"]');
    for (let i = 0; i < 2 && (await menus.count()); i++) {
      await menus.first().click(); await page.getByRole('menuitem', { name: 'Delete' }).click();
      await page.getByRole('dialog').filter({ hasText: 'Delete Metric' }).getByRole('button', { name: 'Confirm' }).click(); await page.waitForTimeout(6000);
    }
    console.log('SLAs left: ' + (await menus.count()));
  },
  async check() {
    await page.goto(site + MACHINES); await say('Last backup').waitFor(); await skipTour();
    if (!(await say('Both robots match their sign-off.').count())) throw Error('Machines does not say that both robots match');
    console.log('Machines: both robots match their sign-off');
  },
};
await steps[process.env.STEP]();
