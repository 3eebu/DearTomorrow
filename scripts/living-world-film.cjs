/* Record a real, fictional room visit in the local development preview. */
const {chromium} = require(process.env.ROOM_PLAYWRIGHT || 'playwright');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.ROOM_BROWSER});
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'reading-room-film-'));
  try {
    const context=await browser.newContext({viewport:{width:1200,height:900},recordVideo:{dir:directory,size:{width:1200,height:900}}});
    const page=await context.newPage();
    await page.goto('http://127.0.0.1:3174/lab/living-world',{waitUntil:'networkidle'});
    const click=name=>page.getByRole('button',{name,exact:true}).click();
    await page.waitForTimeout(600);
    await click('Room Studio');await click('Remove chair');await page.waitForTimeout(1050);
    await click('Restore chair');await page.waitForTimeout(750);
    await click('celadon');await page.waitForTimeout(950);await click('lavender');await page.waitForTimeout(950);
    await click('Open drawer');await page.waitForTimeout(1100);await click('Close drawer');await page.waitForTimeout(850);
    await click('Close Studio');await click('↶ Full room');await page.waitForTimeout(900);
    await click('Explore Hearth cat');await page.waitForTimeout(1200);await click('↶ Full room');await page.waitForTimeout(1100);
    const video=page.video();await context.close();
    await video.saveAs('docs/living-world/evidence/room-walkthrough.webm');
    await video.delete();
  } finally {await browser.close();await fs.rmdir(directory).catch(()=>{})}
})().catch(error=>{console.error(error);process.exitCode=1});
