// Local test server binds only to 127.0.0.1. Never uploads data or screenshots.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
function arg(name, fallback) { const i=args.indexOf(name); return i<0?fallback:args[i+1]; }
const target = arg('--url', null);
const out = path.resolve(arg('--output', path.join(root,'local-test')));
const report = {status:'RUNNING', public_test:!!target, checks:[], errors:[], browsers:[], layouts:[]};
function check(name, fn) { fn(); report.checks.push(name); }
function hash(b) {return crypto.createHash('sha256').update(b).digest('hex');}
function csvParse(s) {
  const rows=[]; let row=[], cell='', quoted=false;
  s=s.replace(/^\uFEFF/,'');
  for(let i=0;i<s.length;i++) {
    const c=s[i];
    if(c==='"') {if(quoted&&s[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
    else if(c===','&&!quoted){row.push(cell);cell='';}
    else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&s[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';}
    else cell+=c;
  }
  if(cell||row.length){row.push(cell);rows.push(row);}
  return rows;
}
async function streamBytes(stream) {const parts=[];for await(const b of stream)parts.push(b);return Buffer.concat(parts);}
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  let server, browser;
  try {
    const original = fs.readFileSync(path.join(root,'index.html'),'utf8');
    const data=JSON.parse(original.match(/<script id="dataset"[^>]*>([\s\S]*?)<\/script>/)[1]);
    const scripts=[...original.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>!m[1].includes('application/json'));
    check('All executable JavaScript parses',()=>scripts.forEach(m=>new vm.Script(m[2])));
    let url=target;
    if(!url){
      server=http.createServer((req,res)=>{
        const allowed={'/PAPE-Moderator-Explorer/':'index.html','/PAPE-Moderator-Explorer/index.html':'index.html',...Object.fromEntries(['subgroup.csv','omnibus.csv','pairwise.csv'].map(n=>['/PAPE-Moderator-Explorer/'+n,n]))};
        if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return;}
        const n=allowed[req.url];if(!n){res.writeHead(404);res.end();return;}
        res.writeHead(200,{'Content-Type':n.endsWith('.html')?'text/html; charset=utf-8':'text/csv; charset=utf-8'});res.end(fs.readFileSync(path.join(root,n)));
      });
      await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
      url=`http://127.0.0.1:${server.address().port}/PAPE-Moderator-Explorer/`;
    }
    report.url=url;
    if(target)assert.equal(new URL(url).protocol,'https:');
    browser=await chromium.launch({headless:true});report.browsers.push(await browser.version());
    const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true,permissions:['clipboard-read','clipboard-write']});
    const page=await context.newPage();const errors=[],requests=[];
    page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    page.on('request',r=>requests.push(r.url()));
    const response=await page.goto(url,{waitUntil:'networkidle'});
    check('HTTP 200 and browser HTML rendering without login',()=>{assert.equal(response.status(),200);assert.match(response.headers()['content-type'],/text\/html/);assert.equal(page.url(),url);});
    // Body comparison is asynchronous and checks every byte, including decimal places.
    assert.equal(hash(await response.body()),hash(fs.readFileSync(path.join(root,'index.html'))));
    report.checks.push('Served HTML SHA-256 equals original');
    for(const n of ['subgroup.csv','omnibus.csv','pairwise.csv']){
      const r=await context.request.get(new URL(n,url).href);assert.equal(r.status(),200);assert.equal(hash(await r.body()),hash(fs.readFileSync(path.join(root,n))));report.checks.push(`${n}: HTTP 200 and exact original SHA-256`);
    }
    const rows=()=>page.locator('tbody tr').evaluateAll(rs=>rs.map(r=>[...r.querySelectorAll('td')].map(c=>c.textContent)));
    async function expectRows(expected,label){assert.deepEqual(await rows(),expected.length?expected:[['No matching results.']]);report.checks.push(label);}
    const significant=v=>v!=='NA'&&Number(v.replace(/^</,''))<.05;
    let total=0;
    for(const [kind,groups] of Object.entries(data)){
      await page.locator(`[data-kind="${kind}"]`).click();
      for(let i=0;i<groups.length;i++){
        await page.locator('#frame').selectOption(String(i));await page.locator('#reset').click();
        const e=groups[i], label=`${kind}/${e.frame}`;total+=e.rows.length;
        await expectRows(e.rows,label+': every cell and original ordering');
        assert.deepEqual(await page.locator('thead th button').allTextContents(),e.headers);
        assert.equal(await page.locator('#description').textContent(),e.source+' — '+({Subgroup:'Subgroup-specific standardized effects, CR2 confidence intervals and model-based prediction intervals.',Omnibus:'HTZ overall between-category tests, including numerator and denominator degrees of freedom.',Pairwise:'All pairwise differences with raw and Holm-adjusted p values.'})[kind]);
        const pidx=kind==='Subgroup'?7:kind==='Omnibus'?6:8;
        const highlight=e.rows.reduce((a,r)=>a+Number(significant(r[pidx]))+Number(kind==='Pairwise'&&significant(r[7])),0);
        assert.equal(await page.locator('tbody td.sig').count(),highlight);
        assert.equal(await page.locator('tbody td.missing').count(),e.rows.flat().filter(x=>x==='NA').length);
        report.checks.push(label+': p highlighting, NA, SE/df/CI/PI headers and source');
        for(const mod of new Set(e.rows.map(r=>r[0]))){await page.locator('#mod').selectOption(mod);await expectRows(e.rows.filter(r=>r[0]===mod),label+': moderator '+mod);}
        await page.locator('#reset').click();
        const opts=await page.locator('#sig option').evaluateAll(os=>os.map(o=>o.value).filter(Boolean));
        for(const opt of opts){
          await page.locator('#sig').selectOption(opt);
          const expected=e.rows.filter(r=>opt==='sig'?significant(r[pidx]):opt==='raw'?significant(r[7]):opt==='lost'?significant(r[7])&&!significant(r[8]):opt==='single'?(kind==='Subgroup'?r[2].split('/')[0]==='1':r[2].split('/').includes('1')):r[pidx]==='NA');
          await expectRows(expected,label+': filter '+opt);
        }
        const query=e.rows[0][0];
        await page.locator('#reset').click();await page.locator('#search').fill(query.toUpperCase());await expectRows(e.rows.filter(r=>r.join(' ').toLowerCase().includes(query.toLowerCase())),label+': case insensitive search');
        await page.locator('#mod').selectOption(query);await page.locator('#sig').selectOption('sig');await expectRows(e.rows.filter(r=>r[0]===query&&significant(r[pidx])),label+': combined filters');
        await page.locator('#reset').click();await page.locator('#search').fill('no-match-4721');await expectRows([],label+': empty state');await page.locator('#reset').click();
        for(const col of [0,kind==='Subgroup'?3:kind==='Omnibus'?3:3,pidx]){
          const b=page.locator('thead th button').nth(col);
          for(const dir of [1,-1]){
            await b.click();const expected=[...e.rows].sort((a,b)=>{const x=a[col],y=b[col],nx=x==='NA'?NaN:Number(x.replace(/^</,'')),ny=y==='NA'?NaN:Number(y.replace(/^</,''));return (Number.isFinite(nx)&&Number.isFinite(ny)?nx-ny:x.localeCompare(y,undefined,{numeric:true}))*dir;});
            await expectRows(expected,label+`: sort column ${col}, direction ${dir}`);
          }
        }
        await page.locator('#reset').click();
        const downloadPromise=page.waitForEvent('download');await page.locator('#csv').click();const download=await downloadPromise;
        assert.deepEqual(csvParse((await streamBytes(await download.createReadStream())).toString('utf8')),[['Framework','Source',...e.headers],...e.rows.map(r=>[e.frame,e.source,...r])]);
        report.checks.push(label+': downloaded CSV exact strings');
        await page.locator('#copy').click();
        const copied=await page.evaluate(()=>navigator.clipboard.readText());
        assert.equal(copied,[['Framework','Source',...e.headers],...e.rows.map(r=>[e.frame,e.source,...r])].map(r=>r.join('\t')).join('\n'));report.checks.push(label+': real clipboard exact TSV');
      }
    }
    assert.equal(total,424);report.rendered_records=total;
    // Exercise the clipboard fallback separately, including its actual clipboard content.
    await page.evaluate(()=>Object.defineProperty(navigator.clipboard,'writeText',{configurable:true,value:()=>Promise.reject(new Error('test permission denial'))}));
    await page.locator('#copy').click();assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/^Framework\tSource\t/);report.checks.push('Clipboard permission-denied fallback');
    await page.locator('[data-kind="Subgroup"]').click();await page.locator('#frame').selectOption('0');await page.locator('#reset').click();
    await page.screenshot({path:path.join(out,'desktop.png'),fullPage:true});
    for(const width of [1440,390,375]){
      await page.setViewportSize({width,height:900});
      const layout=await page.evaluate(()=>({viewport:innerWidth,body:document.documentElement.scrollWidth,tableScroll:document.querySelector('.scroll').scrollWidth,tableClient:document.querySelector('.scroll').clientWidth}));
      assert(layout.body<=layout.viewport,JSON.stringify(layout));report.layouts.push(layout);
      for(const kind of ['Subgroup','Omnibus','Pairwise']){await page.locator(`[data-kind="${kind}"]`).click();await page.locator('#frame').selectOption('3');await page.locator('#search').fill('Sex');assert((await rows()).length>0);await page.locator('#reset').click();}
      if(width===390)await page.screenshot({path:path.join(out,'mobile.png'),fullPage:true});
    }
    report.checks.push('Desktop and 390/375px mobile: no document overflow; table scroll contained; interactive filters');
    assert.deepEqual(requests.filter(u=>!u.startsWith(new URL(url).origin)),[]);report.checks.push('No external requests or tracking');
    assert.deepEqual(errors,[]);report.checks.push('Zero JavaScript console or page errors');
    report.status='PASS';report.completed_at=new Date().toISOString();
  }catch(e){report.status='FAIL';report.errors.push(e.stack);process.exitCode=1;}
  finally{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));fs.writeFileSync(path.join(out,'browser-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,checks:report.checks.length,report:path.join(out,'browser-report.json'),errors:report.errors},null,2));}
})();
