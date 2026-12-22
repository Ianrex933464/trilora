import { chromium } from 'playwright';
const [,, name, url] = process.argv;
const browser = await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
const page = await browser.newPage({viewport:{width:1280,height:900}});
try {
  await page.goto(url, {waitUntil:'domcontentloaded', timeout:60000});
  await page.waitForTimeout(9000);
  await page.screenshot({path:`shots/${name}.png`, fullPage:false});
  console.log('TITLE:', await page.title());
  console.log('URL:', page.url());
} catch(e) { console.log('ERR', e.message.split('\n')[0]); }
await browser.close();
