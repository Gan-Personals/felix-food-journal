import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('published routes omit draft banner; renderer retains draft default', async()=>{
 for(const route of ['index','china','us','europe','reviews/china/half-ton','reviews/china/ten-steakhouse','reviews/china/itaru','reviews/china/onionio']) {
  assert.ok(!(await readFile(`dist/${route}.html`,'utf8')).includes('PRIVATE DRAFT · UNPUBLISHED'));
  assert.ok(!(await readFile(`dist/${route}.html`,'utf8')).includes('Working title'));
 }
 const source=await readFile('build.mjs','utf8');
 const render=source.slice(source.indexOf('function page('),source.indexOf('// Region folders'));
 const page=new Function('escape','css',`${render}; return page;`)(s=>s,'');
 assert.ok(page('Draft','Body','index.html').includes('PRIVATE DRAFT · UNPUBLISHED'));
 assert.ok(page('Draft','Body','index.html').includes('Working title'));
 assert.ok(!page('Published','Body','index.html',false).includes('PRIVATE DRAFT · UNPUBLISHED'));
});

test('homepage has bio, region sections and both review cards', async()=>{
 const h=await readFile('dist/index.html','utf8');
 for(const text of ['The world can wait, for dinner is served. Rambles of a peckish penguin in pursuit of a good bite.','id="china"','href="us.html"','href="europe.html"','🇨🇳','🇺🇸','🇪🇺','Brisket and a Pale Ale at Half-ton','November 2026','Brewtown, Shenzhen, China','reviews/china/half-ton.html']) assert.ok(h.includes(text),text);
 assert.equal((h.match(/class="card"/g)||[]).length,7);
 assert.ok(h.includes('reviews/china/ten-steakhouse.html'));
 assert.ok(h.indexOf('The world can wait,')<h.indexOf('id="china"'));
 assert.ok(!/felix/i.test(h));
 assert.ok(h.includes('data:image/svg+xml;base64,'));
 assert.ok(!/https?:\/\//.test(h));
 assert.equal((h.match(/role="tabpanel"/g)||[]).length,4);
 assert.equal((h.match(/<button type="button" role="tab"/g)||[]).length,4);
});
test('LON Food has only approved ratings, unspecified location and index links', async()=>{
 const h=await readFile('dist/reviews/unspecified/lon-food.html','utf8');
 for(const text of ['LON Food','Brewtown, Shenzhen, China','December 9, 2026','2.5/5','High (¥158 for the pork hot pot alone)','<span>Bang for buck</span>','<span>Low</span>','Your body will thank you. Your taste buds will not.']) assert.ok(h.includes(text),text);
 assert.equal((h.match(/class="rating-row"/g)||[]).length,3);
 assert.ok(!h.includes('<span>Service</span>') && !h.includes('<span>Atmosphere</span>'));
 assert.equal((h.match(/class="photo-placeholder square-placeholder"/g)||[]).length,3);
 assert.ok(!h.includes('PRIVATE DRAFT · UNPUBLISHED'));
 for(const route of ['index','unspecified']) assert.ok((await readFile(`dist/${route}.html`,'utf8')).includes('href="reviews/unspecified/lon-food.html"'));
});
test('articles contain labeled placeholders and final ratings', async()=>{
 for(const [slug,labels] of [['half-ton',['Brisket plate','Quesadilla']],['ten-steakhouse',['Mushroom soup','Caesar salad','Whole Beef Wellington','Cut-open Wellington','Restaurant interior','Restaurant exterior']]]) {
  const h=await readFile(`dist/reviews/china/${slug}.html`,'utf8');
  assert.equal((h.match(/<figure class="photo-placeholder">/g)||[]).length,labels.length);
  for(const label of labels) assert.ok(h.includes(`Photo to come · ${label}`));
  assert.ok(h.lastIndexOf('<div class="review-ratings">')>h.lastIndexOf('<figure'));
  assert.ok(h.includes('<div class="ratings-header">Penguin Ratings</div>'));
 }
});
test('TEN review preserves the approved article and ratings', async()=>{
 const h=(await readFile('dist/reviews/china/ten-steakhouse.html','utf8')).replace(/<span[^>]*>|<\/span>/g,'').replace(/·/g,': ');
 for(const text of ['I came to TEN. Steakhouse for the Beef Wellington','Qianhai, Shenzhen, China','Glenfiddich 18','188 RMB','just under 300 RMB','50% more','Taste: 4.8/5','Atmosphere: 3.5/5','Service: 4.5/5','Price: Medium-high for the area','Bang for buck: High','no venue photograph supplied']) assert.ok(h.includes(text),text);
});
test('regions open separately rather than stacking sections', async()=>{
 for(const region of ['china','us','europe']) {
  const h=await readFile(`dist/${region}.html`,'utf8');
  assert.equal((h.match(/<section id=/g)||[]).length,1);
  assert.ok(h.includes(`id="${region}"`));
  assert.ok(h.includes(`href="${region}.html" aria-current="page"`));
 }
});
test('review retains original content, ratings and offline navigation', async()=>{
 const h=(await readFile('dist/reviews/china/half-ton.html','utf8')).replace(/<span[^>]*>|<\/span>/g,'').replace(/·/g,': ');
 for(const text of ['Taste: 3.5/5','Atmosphere: 4/5','Service: 4.5/5','Price: Medium','Bang for buck: Medium','might have been shrimp','they’d run out.','../../index.html']) assert.ok(h.includes(text),text);
 assert.ok(h.includes('noindex,nofollow,noarchive'));
});
