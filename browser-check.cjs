// Run with PLAYWRIGHT_MODULE pointing to an existing Playwright installation.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  for(const width of [1440,390]) {
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto(process.env.TEST_URL || pathToFileURL(path.resolve('dist/index.html')).href);
   await page.evaluate(()=>window.documentIdentity='original-document');
   const initialUrl=page.url();let requests=0,navigations=0;
   const tagline=await page.locator('.compact-intro>p:last-child').evaluate(p=>{
    const range=document.createRange();range.selectNodeContents(p);
    return {text:p.textContent,lines:range.getClientRects().length,size:getComputedStyle(p).fontSize};
   });
   assert.equal(tagline.text,'The world can wait, for dinner is served. Rambles of a peckish penguin in pursuit of a good bite.');
   assert.equal(tagline.size,'16px');
   if(width===1440) assert.equal(tagline.lines,1);
   else assert.ok(tagline.lines>1);
   page.on('request',()=>requests++);
   page.on('framenavigated',()=>navigations++);
   for(const id of ['us','europe','unspecified','china']) {
    await page.locator(`#tab-${id}`).click();
    assert.deepEqual(await page.locator('[role="tabpanel"]:visible').evaluateAll(nodes=>nodes.map(n=>n.id)),[id]);
    assert.equal(await page.locator(`#tab-${id}`).getAttribute('aria-selected'),'true');
    assert.equal(page.url(),initialUrl);
    assert.equal(await page.evaluate(()=>window.documentIdentity),'original-document');
   }
   await page.locator('#tab-china').focus();
   await page.keyboard.press('ArrowRight');
   assert.equal(await page.locator('#tab-us').getAttribute('aria-selected'),'true');
   await page.keyboard.press('Home');
   await page.waitForTimeout(100);
   assert.equal(requests,0);assert.equal(navigations,0);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   assert.equal(await page.locator('#china .card').count(),4);
   await page.locator('#tab-unspecified').click();
   await page.locator('a.card[href="reviews/unspecified/gentle-pasta.html"]').click();
   assert.equal(await page.locator('.square-placeholder').count(),3);
   for(const box of await page.locator('.square-placeholder').all()) {
    const r=await box.boundingBox();assert.ok(Math.abs(r.width-r.height)<1);
   }
   assert.ok((await page.locator('.prose').textContent()).includes('My belly didn’t like it as much as I liked the deal.'));
   assert.equal(await page.locator('.private').count(),0);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await page.goto(initialUrl);
   const mealCover=page.locator('a.card[href="reviews/china/onionio.html"] img');
   assert.ok(await mealCover.evaluate(i=>i.complete&&i.naturalWidth>0&&i.src.startsWith('data:image/jpeg;')));
   await page.locator('a.card[href="reviews/china/ten-steakhouse.html"]').click();
   assert.equal(await page.locator('h1').textContent(),'I came to TEN. Steakhouse for the Beef Wellington');
   assert.ok((await page.locator('.rating-row').first().textContent()).includes('Taste·4.8/5'));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   assert.equal(await page.locator('.photo-placeholder').count(),6);
   await page.goto(new URL('reviews/china/half-ton.html',initialUrl).href);
   assert.equal(await page.locator('h1').textContent(),'Brisket and a Pale Ale at Half-ton');
   assert.equal(await page.locator('.photo-placeholder').count(),2);
   for (const slug of ['half-ton','ten-steakhouse','itaru','onionio']) {
    await page.goto(new URL(`reviews/china/${slug}.html`,initialUrl).href);
    if(slug==='onionio') {
     const photos=page.locator('article img');
     assert.equal(await photos.count(),4);
     for(const photo of await photos.all()) {
      await photo.scrollIntoViewIfNeeded();
      await photo.evaluate(i=>i.decode());
      assert.ok(await photo.evaluate(i=>i.naturalWidth>0&&i.alt.length>15));
     }
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    }
    const layout=await page.evaluate(()=>{
     const c=document.querySelector('.review-ratings').getBoundingClientRect();
     const p=document.querySelector('.prose').getBoundingClientRect();
     return {card:c.x+c.width/2,parent:p.x+p.width/2,dots:[...document.querySelectorAll('.rating-row>span:nth-child(2)')].map(e=>{const r=e.getBoundingClientRect();return r.x+r.width/2})};
    });
    assert.ok(Math.abs(layout.card-layout.parent)<1);
    assert.equal(layout.dots.length,5);
    for(const x of layout.dots) assert.ok(Math.abs(x-layout.card)<1);
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   console.log(`PASS ${width}px: all tabs, keyboard, no requests/navigation, same document, no overflow`);
   await page.close();
  }
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
