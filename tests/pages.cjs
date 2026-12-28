// Build dist/ before running this Chrome integration test.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');

const dist=path.resolve(__dirname,'../dist');
const mounts=['/dice-quest/','/other-quest/'];
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp'};
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  const mount=mounts.find(prefix=>url.pathname.startsWith(prefix));
  const relative=mount && (url.pathname.slice(mount.length)||'index.html');
  const type=relative && types[path.extname(relative)];
  if (!type || !/^[a-zA-Z0-9/.-]+$/.test(relative)) {res.writeHead(404).end(); return;}
  try {
    const body=await fs.readFile(path.join(dist,relative));
    res.writeHead(200,{'Content-Type':type}).end(body);
  } catch {res.writeHead(404).end();}
});

async function main() {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  const url=origin+mounts[0];
  let browser;
  try {
    browser=await chromium.launch({channel:'chrome',headless:true});
    const context=await browser.newContext({viewport:{width:1920,height:1080}});
    const page=await context.newPage();
    await page.addInitScript(()=>{
      const key='dice-quest-v03:'+new URL('.',location.href).pathname;
      if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({requiredTutorialV1:'complete'}));
    });
    page.setDefaultTimeout(5000);
    const errors=[];
    const loaded=new Set();
    page.on('pageerror',error=>errors.push(error.message));
    page.on('requestfailed',request=>errors.push(request.url()));
    page.on('response',response=>{
      if (!response.ok() || !response.url().startsWith(url)) errors.push(response.url());
      loaded.add(new URL(response.url()).pathname.slice(mounts[0].length));
    });
    const act=id=>page.locator(`[data-act="${id}"]:visible`).first();
    const pref=id=>page.locator(`[data-pref="${id}"]`);
    await page.goto(url);
    assert.equal(await page.evaluate(()=>typeof DQ.debug),'undefined');
    await act('settings').click();
    await pref('combatSpeed').selectOption('0');
    await pref('travelSpeed').selectOption('0');

    await page.goto(url+'index.html?debug=1');
    await act('settings').click();
    assert.equal(await pref('combatSpeed').inputValue(),'0');
    assert.equal(await pref('travelSpeed').inputValue(),'0');
    await act('resume').click();

    await act('tutorial').click();
    await page.locator('#lesson-shade.explanation').waitFor();
    await page.mouse.click(14,170);
    await page.locator('.lesson-target[data-act=pick]').waitFor();
    await act('lesson-exit').click();
    await page.evaluate(()=>{Math.random=()=>0.9;});
    await act('adventure').click();
    await page.locator('[data-act=region-pick][data-id=road]').click();
    assert.equal(await page.locator('[data-act=explore-debug]').count(),0);
    await act('region-enter').click();
    const move=id=>page.locator(`[data-act=map-move][data-id="${id}"]`).click();
    await move('s1a');
    await page.getByRole('heading',{name:'버려진 보물 상자'}).waitFor();
    await page.locator('.site-back').evaluate(async el=>{const url=getComputedStyle(el).backgroundImage.match(/url\("?([^")]+)"?\)/)?.[1];if(!url)throw Error('Missing event art');const img=new Image();img.src=url;await img.decode()});
    assert.equal(await page.locator('#resource-gold strong').textContent(),'30');
    await page.locator('[data-act=site-choice][data-id=open]').click();
    assert.match(await page.locator('[data-reward=gold]').innerText(),/\+20 G[\s\S]*30 → 50 G/);
    assert.equal(await page.locator('#resource-gold strong').textContent(),'50');
    await act('site-continue').click();
    await move('s2a');
    await page.getByRole('heading',{name:'여행 상점'}).waitFor();
    await act('site-leave').click();
    await move('s3a');
    await page.locator('.skill:enabled').first().waitFor();
    assert.equal(await page.locator('#lesson').isVisible(),false);
    assert.equal(await page.locator('#turn time').count(),0);
    assert.equal(await page.locator('#resource-gold strong').textContent(),'50');
    assert.equal(await page.locator('#potions .empty').count(),3);
    assert.equal(await page.locator('[data-act=debug],[data-act=explore-debug]').count(),0);
    await act('toggle').click();
    await act('roll').click();
    assert.equal(await act('toggle').getAttribute('aria-pressed'),'true');
    await page.locator('.skill[data-id=slash]').click();
    await page.waitForFunction(()=>document.querySelector('#turn strong').textContent.includes('2'));
    await act('log').click();
    await page.locator('#drawer').getByText('베기',{exact:false}).last().waitFor();

    for (const resource of ['ui/game.css','ui/battle.css','ui/expedition.css','ui/adventure.css',
      'assets/ui-v2/popups/popups.css','assets/ui-v2/skills/slash.png','ui/game.js','data/balance.js','assets/title.png','assets/valley.png','assets/training.png',
      'assets/ui-v2/adventure/cacheRoad.webp','assets/ui-v2/adventure/entry.png','assets/ui-v2/adventure/play.png','assets/dummy.png','assets/route-0.png','assets/route-2.png','assets/shop.png','assets/actors.png']) {
      assert.ok(loaded.has(resource),`Missing browser request for ${resource}`);
    }
    assert.ok(!loaded.has('core/debug.js'));
    assert.deepEqual(errors,[]);

    await page.goto(url);
    await act('settings').click();await act('tutorial-test').click();
    await act('tutorial-progress-reset').click();
    await page.locator('#lesson-shade.explanation').waitFor();
    assert.equal(await page.evaluate(()=>DQ.loadSettings().requiredTutorialV1),'battle');
    assert.equal(await page.locator('[data-act=lesson-exit]:visible').count(),0);

    const assertFresh=async(target,address)=>{
      await target.goto(address);
      await target.locator('#home').waitFor();
      const {requiredTutorialV1,combatSpeed,travelSpeed}=await target.evaluate(()=>DQ.loadSettings());
      assert.deepEqual([requiredTutorialV1,combatSpeed,travelSpeed],['battle',1,1]);
      await target.locator('[data-act=adventure]').click();
      await target.locator('#lesson-shade.explanation').waitFor();
    };
    await assertFresh(await context.newPage(),origin+mounts[1]);
    await assertFresh(await browser.newPage(),url);
    console.log('Pages browser: relative assets, tutorial, route, event, shop, combat, logs, and storage isolation passed.');
  } finally {
    await browser?.close();
    server.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
