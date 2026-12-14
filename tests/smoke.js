// Browser smoke suite for index.html. Evaluate this file inside the app page
// (Browser pane / devtools), then:  await __runSmoke()  → {width, passed, failed:[...]}
// Viewport-specific tests declare {width:375|768|1280}; they only run when
// window.innerWidth matches that bucket (resize the viewport, then run again).
(function(){
  // ---------- mock Firebase RTDB + Chart ----------
  const TS_VALUE=9e12;
  let tree={};const listeners={};
  const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
  const resolveTs=v=>{if(v&&typeof v==='object'){if(v['.sv']==='timestamp')return TS_VALUE;const o=Array.isArray(v)?[]:{};for(const k in v)o[k]=resolveTs(v[k]);return o;}return v;};
  const norm=p=>String(p||'').split('/').filter(Boolean);
  const getP=p=>norm(p).reduce((o,k)=>o==null?undefined:o[k],tree);
  const setP=(p,v)=>{const ks=norm(p);if(!ks.length){tree=v||{};return;}let o=tree;ks.slice(0,-1).forEach(k=>{if(typeof o[k]!=='object'||o[k]===null)o[k]={};o=o[k];});if(v===null||v===undefined)delete o[ks[ks.length-1]];else o[ks[ks.length-1]]=v;};
  const snap=p=>({val:()=>{const v=getP(p);return v===undefined?null:clone(v);},key:norm(p).pop()||null});
  const fireAll=()=>Object.keys(listeners).forEach(p=>(listeners[p]||[]).slice().forEach(cb=>cb(snap(p))));
  function ref(p){p=norm(p).join('/');return{
    child:c=>ref(p+'/'+c),
    push:()=>({key:'k'+Math.random().toString(36).slice(2,10)}),
    on:(e,cb)=>{(listeners[p]=listeners[p]||[]).push(cb);cb(snap(p));return cb;},
    off:()=>{delete listeners[p];},
    once:()=>Promise.resolve(snap(p)),
    set:v=>{setP(p,resolveTs(clone(v)));return Promise.resolve();},
    update:v=>{Object.keys(v).forEach(k=>setP(p+'/'+k,resolveTs(clone(v[k]))));return Promise.resolve();},
    remove:()=>{setP(p,null);return Promise.resolve();},
    transaction:fn=>{const r=fn(snap(p).val());if(r===undefined)return Promise.resolve({committed:false,snapshot:snap(p)});setP(p,resolveTs(clone(r)));return Promise.resolve({committed:true,snapshot:snap(p)});}
  };}
  window.__installMockFirebase=function(){
    tree={};Object.keys(listeners).forEach(k=>delete listeners[k]);
    window.firebase={database:Object.assign(()=>({ref}),{ServerValue:{TIMESTAMP:{'.sv':'timestamp'}}}),initializeApp:()=>({}),auth:()=>({signOut(){},onAuthStateChanged(){}})};
    window._fbApp=window._fbApp||{};
    if(typeof window.Chart==='undefined'||window.Chart.__mock){
      const C=function(ctx,cfg){this.ctx=ctx;this.config=cfg;};C.prototype.destroy=function(){};C.__mock=true;window.Chart=C;
    }
  };
  window.__mockTree=()=>tree;
  window.__fireRemote=function(mutator){mutator(tree);fireAll();};

  // ---------- fixture ----------
  window.__fixture=function(){
    return {
      '2569-12':{name:'ธันวาคม 2569',updatedAt:1,days:{
        1:{incomeNai:1200,incomeJen:900,deducted:100,svTs:5,updatedAt:1,
           items:[{id:1,name:'ข้าวเที่ยง',nai:120,jen:80,cat:'อาหาร/เครื่องดื่ม'},{id:2,name:'น้ำมันรถ',nai:500,jen:0,cat:'ค่าน้ำมันรถยนต์'}],
           personalExpenses:[{id:1,name:'ครีม',person:'jen',amount:350}],
           scratchTopics:[{title:'โลตัส',nai:'50',jen:''}]},
        2:{incomeNai:800,incomeJen:800,deducted:0,svTs:5,updatedAt:1,
           items:[{id:1,name:'Shopee รายการยาวมาก '.repeat(6).slice(0,120),nai:0,jen:450,cat:'ช้อปปิ้ง/ออนไลน์'}]},
        5:{incomeNai:1500,incomeJen:1000,deducted:200,svTs:5,updatedAt:1,
           items:[{id:1,name:'อาหารแมว',nai:300,jen:123456,cat:'ของใช้สัตว์เลี้ยง'}]}
      }},
      '2569-11':{name:'พฤศจิกายน 2569',updatedAt:1,days:{3:{incomeNai:100,incomeJen:100,deducted:0,items:[],svTs:5,updatedAt:1}}}
    };
  };
  window.__boot=function(db){
    if(!document.getElementById('__smokeNoTransition')){const st=document.createElement('style');st.id='__smokeNoTransition';st.textContent='*,*::before,*::after{transition:none!important}';document.head.appendChild(st);}
    window.__installMockFirebase();
    db=db||window.__fixture();
    tree={lucky_uefa:clone(db)};
    document.querySelectorAll('.overlay.on').forEach(el=>el.classList.remove('on'));
    try{clearSel();}catch(e){}
    try{closeMoreMenu();}catch(e){}
    const si=document.getElementById('searchInp');if(si)si.value='';
    window._dataState='ok';
    try{initCats();}catch(e){}
    DB=clone(db);curMonth='2569-12';viewPerson='nai';
    document.getElementById('loginScreen').style.display='none';
    document.getElementById('mainApp').style.display='block';
    initFirebaseDB({});
    setView('nai');buildMonthSel();renderAll();
  };

  // ---------- helpers ----------
  window.__withDate=function(iso,fn){
    const Real=Date;const fixed=new Real(iso).getTime();
    function D(...a){return a.length?new Real(...a):new Real(fixed);}
    D.now=()=>fixed;D.UTC=Real.UTC;D.parse=Real.parse;D.prototype=Real.prototype;
    window.Date=D;try{return fn();}finally{window.Date=Real;}
  };
  const selTotal=()=>(window._selAmts||[]).reduce((s,x)=>s+x.val,0);
  const visible=el=>!!el&&getComputedStyle(el).display!=='none'&&el.getClientRects().length>0;
  const bucket=w=>w<=600?375:w<=900?768:1280;
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  function assert(c,msg){if(!c)throw new Error(msg||'assertion failed');}
  window.__h={selTotal,visible,assert,sleep};

  // ---------- registry ----------
  const tests=[];
  window.test=function(name,fn,opts){tests.push({name,fn,opts:opts||{}});};
  window.__runSmoke=async function(filter){
    const w=bucket(window.innerWidth);const failed=[];let passed=0,skipped=0;
    for(const t of tests){
      if(filter&&!t.name.includes(filter))continue;
      if(t.opts.width&&t.opts.width!==w){skipped++;continue;}
      try{window.__boot();await sleep(30);await t.fn();passed++;}
      catch(e){failed.push(t.name+': '+(e&&e.message));}
    }
    window.__boot();
    return {width:w,passed,skipped,failed};
  };

  // ================= TESTS =================
  // --- Task 1 baseline ---
  test('renders days',()=>{assert(document.querySelectorAll('[id^="dr-"]').length===3,'expected 3 day rows');});
  test('summary numbers',()=>{assert(document.getElementById('nai-cRem').textContent===fmt(getStats('nai').rem),'nai-cRem mismatch');});
  test('select sums',()=>{
    document.getElementById('amt-1-expTotal-nai').click();
    document.getElementById('amt-5-expTotal-nai').click();
    assert(selTotal()===620+300,'selection total '+selTotal());
  });
  test('add item modal',()=>{
    openAddItem(1);
    assert(document.getElementById('itemModal').classList.contains('on'),'modal not open');
    assert(document.getElementById('iCat').value!=='','category empty');
  });
  test('toggle day',()=>{toggleDay(1);assert(document.getElementById('ir-1').classList.contains('open'),'not open');});

  // --- Task 2: tokens + theme ---
  test('theme migration runs once',()=>{
    _lsSet('bh_theme','dark');_lsRemove('bh_theme_v3');
    _migrateThemeV3();applyTheme(_lsGet('bh_theme')||'light');
    assert(!document.body.classList.contains('dark-mode'),'should be light after migration');
    assert(_lsGet('bh_theme_v3')==='1','flag not set');
    applyTheme('dark');_migrateThemeV3();applyTheme(_lsGet('bh_theme'));
    assert(document.body.classList.contains('dark-mode'),'user dark choice not kept');
    applyTheme('light');
  });
  test('tokens applied',async()=>{
    applyTheme('light');await sleep(320);
    assert(getComputedStyle(document.body).backgroundColor==='rgb(246, 247, 251)','light bg '+getComputedStyle(document.body).backgroundColor);
    applyTheme('dark');await sleep(320);
    const dark=getComputedStyle(document.body).backgroundColor;
    applyTheme('light');
    assert(dark==='rgb(15, 17, 21)','dark bg '+dark);
  });
  test('chart theme follows',()=>{
    applyTheme('light');const a=getChartTheme().tickColor;
    applyTheme('dark');const b=getChartTheme().tickColor;
    applyTheme('light');
    assert(a!==b,'tick colour identical in both themes');
  });
  // --- Task 3: header + more menu ---
  test('header compact',()=>{
    const btns=[...document.querySelectorAll('#mainApp .header button')].filter(b=>!b.closest('#moreMenu')&&visible(b));
    assert(btns.length<=6,'visible header buttons '+btns.length+': '+btns.map(b=>b.textContent.trim()).join('|'));
  });
  test('more menu actions',()=>{
    toggleMoreMenu();
    const m=document.getElementById('moreMenu');
    assert(visible(m),'menu not visible');
    ['openAddMonthModal','deleteCurrentMonth','openCatsModal','openCsvModal','exportData','openFbModal','openSnapshots','toggleTheme','openChangelog','logout'].forEach(fn=>{
      assert(m.querySelector('button[onclick*="'+fn+'"]'),'missing '+fn);
    });
    assert(m.querySelector('input[type=file][onchange*=importData]'),'missing import');
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    assert(!visible(m),'Escape did not close');
  });
  test('more menu click-away',()=>{
    openMoreMenu();
    document.querySelector('.content').click();
    assert(!visible(document.getElementById('moreMenu')),'click-away did not close');
  });
  test('view toggle still works',()=>{document.getElementById('vt-jen').click();assert(viewPerson==='jen','viewPerson '+viewPerson);});
  // --- Task 4: navigation + quick add ---
  test('todayThai',()=>{
    const r=__withDate('2026-12-11T20:00:00Z',()=>_todayThai());
    assert(r.monthKey==='2569-12'&&r.day===12,'got '+JSON.stringify(r));
  });
  test('quickAdd existing day',()=>{
    __withDate('2026-12-05T05:00:00Z',()=>quickAdd());
    assert(document.getElementById('itemModal').classList.contains('on'),'item modal not open');
    assert(editItemCtx&&editItemCtx.dayNum===5,'ctx '+JSON.stringify(editItemCtx));
  });
  test('quickAdd new day',()=>{
    __withDate('2026-12-09T05:00:00Z',()=>quickAdd());
    assert(document.getElementById('addDayModal').classList.contains('on'),'add day modal not open');
    assert(document.getElementById('ndDay').value==='9','ndDay '+document.getElementById('ndDay').value);
  });
  test('quickAdd other month',()=>{
    curMonth='2569-11';renderAll();
    __withDate('2026-12-05T05:00:00Z',()=>quickAdd());
    assert(document.getElementById('addDayModal').classList.contains('on'),'add day modal not open');
    assert(document.getElementById('ndDay').value==='','ndDay '+document.getElementById('ndDay').value);
  });
  test('nav per width (phone)',()=>{
    assert(visible(document.getElementById('bottomNav')),'bottomNav hidden');
    assert(!visible(document.getElementById('sideNav')),'sideNav shown');
    assert(!visible(document.querySelector('.tabs')),'tabs shown');
    assert(visible(document.getElementById('fabAdd')),'fab hidden');
  },{width:375});
  test('nav per width (tablet)',()=>{
    assert(visible(document.querySelector('.tabs')),'tabs hidden');
    assert(!visible(document.getElementById('bottomNav')),'bottomNav shown');
    assert(!visible(document.getElementById('sideNav')),'sideNav shown');
    assert(visible(document.getElementById('fabAdd')),'fab hidden');
  },{width:768});
  test('nav per width (desktop)',()=>{
    assert(visible(document.getElementById('sideNav')),'sideNav hidden');
    assert(!visible(document.getElementById('bottomNav')),'bottomNav shown');
    assert(!visible(document.querySelector('.tabs')),'tabs shown');
  },{width:1280});
  test('switchTab via nav',()=>{
    document.querySelector('#bottomNav [data-tab=summary]').click();
    assert(document.getElementById('tab-summary').classList.contains('active'),'summary not active');
    assert([...document.querySelectorAll('[data-tab=summary]')].every(b=>b.classList.contains('active')),'nav state not synced');
    switchTab('dashboard');
  });
  test('no horizontal overflow',()=>{assert(document.documentElement.scrollWidth<=window.innerWidth+1,'scrollWidth '+document.documentElement.scrollWidth);});
  // --- Task 5: summary card ---
  test('one summary card',()=>{
    assert(document.querySelectorAll('#view-nai .sum-card').length===1,'sum-card count');
    const t=document.getElementById('nai-cSub').textContent;
    ['3 วัน','โดนบิด','ออกเอง'].forEach(s=>assert(t.includes(s),'sub missing '+s+': '+t));
    assert(document.getElementById('jen-cSub').textContent.includes(fmt(350)),'jen ออกเอง amount');
  });
  test('rem negative colour',()=>{
    DB['2569-12'].days[1].items.push({id:9,name:'ทีวี',nai:5000,jen:0,cat:'อื่นๆ'});
    renderCards();
    assert(document.getElementById('nai-cRem').classList.contains('neg'),'no neg class');
  });
  test('cmp ids present',()=>{
    setView('cmp');
    ['inc','exp','rem','ded'].forEach(k=>['nai','jen'].forEach(p=>{
      const el=document.getElementById('c-'+p+'-'+k);assert(el&&el.textContent.trim()!=='','empty c-'+p+'-'+k);
    }));
  });
  test('personal summary grid',()=>{
    const g=document.querySelector('#personalMonthSummary .personal-summary-grid');
    assert(g&&g.children.length===4,'4 cells');
    const cols=getComputedStyle(g).gridTemplateColumns.split(' ').length;
    assert(cols===(window.innerWidth<=600?2:4),'cols '+cols);
  });
  // --- Task 6: day cards ---
  test('day cards',()=>{
    assert(document.getElementById('tbody').tagName==='DIV','tbody is '+document.getElementById('tbody').tagName);
    assert(document.querySelectorAll('.day-card').length===3,'day-card count');
    assert(!document.querySelector('#tab-dashboard .table-card table'),'table still present');
    assert(document.getElementById('dr-1').textContent.includes('1 ธ.ค.'),'title: '+document.getElementById('dr-1').textContent.slice(0,40));
  });
  test('both persons on card',()=>{
    assert(document.getElementById('amt-1-expTotal-jen'),'jen amt in nai view');
    setView('jen');
    assert(document.getElementById('amt-1-expTotal-nai'),'nai amt in jen view');
    assert(document.getElementById('amt-1-rem-jen'),'rem badge for jen');
  });
  test('selection survives view switch',()=>{
    document.getElementById('amt-1-expTotal-nai').click();
    document.getElementById('amt-5-expTotal-jen').click();
    const t=selTotal();
    setView('jen');setView('cmp');
    assert(selTotal()===t,'total changed '+selTotal()+' vs '+t);
    assert(document.getElementById('amt-1-expTotal-nai').classList.contains('sel'),'nai lost sel');
    assert(document.getElementById('amt-5-expTotal-jen').classList.contains('sel'),'jen lost sel');
  });
  test('selection kept while searching',()=>{
    document.getElementById('amt-2-expTotal-jen').click();
    const n=_selAmts.length;
    document.getElementById('searchInp').value='อาหารแมว';renderTable();
    assert(_selAmts.length===n,'selection dropped while searching');
    assert(!document.getElementById('dr-2'),'day 2 should be filtered');
    document.getElementById('searchInp').value='';renderTable();
    assert(document.getElementById('amt-2-expTotal-jen').classList.contains('sel'),'sel not restored');
  });
  test('one-tap add past day',()=>{
    document.querySelector('#dr-2 .day-add').click();
    assert(document.getElementById('itemModal').classList.contains('on'),'modal not open');
    assert(editItemCtx.dayNum===2,'ctx day '+editItemCtx.dayNum);
    assert(!document.getElementById('ir-2').classList.contains('open'),'day toggled');
  });
  test('detail toolbar',()=>{
    expandDay(1);
    const ir=document.getElementById('ir-1');
    assert(ir.classList.contains('day-detail'),'class');
    ['openEditIncome(1)','deleteDay(1)','openAddItem(1)','openMultiAdd(1)','openAddPersonalExpense(1)','addScratchTopic(1)'].forEach(s=>assert(ir.querySelector('[onclick*="'+s+'"]'),'missing '+s));
    assert(document.getElementById('amt-1-1-nai')&&document.getElementById('amt-1-1-jen'),'item amounts');
  });
  test('scratch focus survives sync',async()=>{
    expandDay(1);await sleep(80);
    const ta=document.querySelector('#scratch-topics-1 .scratch-ta');assert(ta,'no scratch textarea');
    ta.focus();ta.value+='abc';ta.dispatchEvent(new Event('input',{bubbles:true}));
    __fireRemote(t=>{t.lucky_uefa['2569-12'].days['2'].incomeNai=999;t.lucky_uefa['2569-12'].days['2'].svTs=TS_VALUE+1;});
    await sleep(80);
    assert(document.activeElement===ta,'focus lost');
    assert(ta.value.endsWith('abc'),'value '+ta.value);
    ta.blur();
  });
  test('no horizontal overflow expanded',async()=>{
    expandDay(2);expandDay(5);await sleep(60);
    assert(document.documentElement.scrollWidth<=window.innerWidth+1,'scrollWidth '+document.documentElement.scrollWidth);
  });
  test('empty month state',()=>{
    DB['2569-12'].days={};renderTable();
    assert(document.querySelector('#tbody .day-empty'),'no empty state');
  });
  test('last card clears quick notes',()=>{
    window.scrollTo(0,document.documentElement.scrollHeight);
    const cards=document.querySelectorAll('.day-card');const last=cards[cards.length-1].getBoundingClientRect();
    const fab=document.getElementById('qnFab');fab.style.display='block';
    const f=fab.getBoundingClientRect();fab.style.display='none';window.scrollTo(0,0);
    assert(last.bottom<=f.top+1,'last card bottom '+last.bottom+' fab top '+f.top);
  },{width:375});
  // --- Task 7: other tabs, modals ---
  test('summary no hex',()=>{
    switchTab('summary');
    const bad=[...document.querySelectorAll('#tab-summary [style]')].filter(e=>!e.closest('.cat-bar-row')&&e.getAttribute('style').includes('#'));
    switchTab('dashboard');
    assert(!bad.length,bad.length+' inline hex, e.g. '+(bad[0]&&bad[0].getAttribute('style')));
  });
  test('diff hidden on phone',()=>{
    switchTab('summary');const c=document.querySelector('#tab-summary .col-diff');
    const d=c&&getComputedStyle(c).display;switchTab('dashboard');
    assert(c,'no .col-diff');assert(d==='none','display '+d);
  },{width:375});
  test('diff shown on desktop',()=>{
    switchTab('summary');const c=document.querySelector('#tab-summary .col-diff');
    const d=c&&getComputedStyle(c).display;switchTab('dashboard');
    assert(c&&d!=='none','display '+d);
  },{width:1280});
  test('modal sheet on phone',()=>{
    openAddItem(1);const w=document.querySelector('#itemModal .modal').getBoundingClientRect().width;
    assert(w>=370,'width '+w);
  },{width:375});
  test('other tabs render',()=>{
    ['budget','trends','summary'].forEach(t=>{switchTab(t);assert(document.getElementById('tab-'+t).classList.contains('active'),t);});
    switchTab('dashboard');
  });
  test('modal above nav',()=>{
    openAddItem(1);
    const el=document.elementFromPoint(window.innerWidth/2,window.innerHeight-20);
    assert(el&&el.closest('#itemModal'),'covered by '+(el&&(el.id||el.className)));
  },{width:375});
  // --- Final review fixes ---
  test('menu closes on click inside day detail',()=>{
    expandDay(1);openMoreMenu();
    document.querySelector('#ir-1 .dd-toolbar').click();
    assert(!document.getElementById('moreMenu').classList.contains('on'),'menu still open');
  });
  test('menu dimmed area is a backdrop',()=>{
    document.getElementById('amt-5-expTotal-jen').scrollIntoView({block:'center'});
    expandDay(5);openMoreMenu();
    const n=_selAmts.length;
    const el=document.elementFromPoint(window.innerWidth/2,30);
    assert(el&&el.id==='moreBackdrop','dimmed area hits '+(el&&(el.id||el.className)));
    el.click();
    assert(!document.getElementById('moreMenu').classList.contains('on'),'menu still open');
    assert(_selAmts.length===n,'selection changed');
  },{width:375});
  test('backup error visible on phone',()=>{
    _bkSetStatus('err','x');
    const ok=visible(document.getElementById('bkStatus'));
    _bkSetStatus('ok');
    assert(ok,'error hidden');
  });
  // --- v3.0.1 polish ---
  test('empty state after deleting last month',()=>{
    const tb=document.getElementById('tbody');
    DB={};curMonth='';buildMonthSel();renderAll();
    const el=tb.querySelector('.day-empty');
    assert(el,'no .day-empty: '+tb.innerHTML.slice(0,80));
  });
  test('sync button never blank',()=>{
    updateSyncBadge('off');
    const t=document.getElementById('fbStatus').textContent.trim();
    updateSyncBadge('ok');
    assert(t!=='','blank when off');
  });
  test('selection bar does not cover quick notes',()=>{
    const fab=document.getElementById('qnFab');fab.style.display='block';
    document.getElementById('amt-1-expTotal-nai').click();
    const bar=document.getElementById('selBar').getBoundingClientRect();
    const f=fab.getBoundingClientRect();const shown=visible(fab);
    fab.style.display='none';
    assert(!shown||f.bottom<=bar.top+1||f.top>=bar.bottom-1,'fab '+f.top+'-'+f.bottom+' bar '+bar.top+'-'+bar.bottom);
  },{width:375});
  test('theme init: dark before v3 → light once, then user choice kept',()=>{
    _lsSet('bh_theme','dark');_lsRemove('bh_theme_v3');
    _initTheme();
    assert(!document.body.classList.contains('dark-mode'),'first load not light');
    toggleTheme();
    _initTheme();
    assert(document.body.classList.contains('dark-mode'),'dark not kept on next load');
    _initTheme();
    assert(document.body.classList.contains('dark-mode'),'dark not kept on 3rd load');
    applyTheme('light');
  });
  // --- v3.0.1 contrast + motion ---
  const _rgb=s=>{const m=String(s).match(/[\d.]+/g)||[];return m.map(Number);};
  const _lum=([r,g,b])=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);};return .2126*f(r)+.7152*f(g)+.0722*f(b);};
  const _bgOf=el=>{for(let e=el;e;e=e.parentElement){const c=_rgb(getComputedStyle(e).backgroundColor);if(c.length>=3&&(c.length<4||c[3]>0.9))return c;}return _rgb(getComputedStyle(document.body).backgroundColor);};
  const _ratio=el=>{const a=_lum(_rgb(getComputedStyle(el).color)),b=_lum(_bgOf(el));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);};
  window.__contrastAudit=function(){
    expandDay(1);openMoreMenu();
    const sel=['.sum-lbl','.sum-sub','.sum-val.income','.sum-val.expense','.sum-val.pos','.dc-k','.dc-dow','.c-income','.c-ded','.c-nai','.c-jen','.faint','.header-date-row .last-upd','.mm-lbl','.mm-item','.bn-item','.items-meta','.dd-tot','.personal-summary-label','.personal-summary-caption','.empty-items','.cat','.card-sub','.search-inp','.vt-btn','.month-select','.scratch-col-lbl','.scratch-day-total','.badge-zero'];
    const bad=[];
    sel.forEach(s=>document.querySelectorAll(s).forEach(el=>{if(!el.getClientRects().length||!el.textContent.trim())return;const r=_ratio(el);if(r<4.5)bad.push(s+' '+r.toFixed(2));}));
    closeMoreMenu();
    return [...new Set(bad)];
  };
  test('text contrast light ≥4.5',async()=>{applyTheme('light');await sleep(320);const b=__contrastAudit();assert(!b.length,b.slice(0,6).join(', '));});
  test('text contrast dark ≥4.5',async()=>{applyTheme('dark');await sleep(320);const b=__contrastAudit();applyTheme('light');assert(!b.length,b.slice(0,6).join(', '));});
  test('modal animates in',()=>{openAddItem(1);const a=getComputedStyle(document.querySelector('#itemModal .modal')).animationName;assert(a&&a!=='none','animation '+a);});
  test('menu and detail animate',()=>{
    openMoreMenu();const m=getComputedStyle(document.getElementById('moreMenu')).animationName;closeMoreMenu();
    toggleDay(1);const d=getComputedStyle(document.getElementById('ir-1')).animationName;
    assert(m!=='none'&&d!=='none','menu '+m+' detail '+d);
  });
  test('reduced motion respected',()=>{
    const css=[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules];}catch(e){return [];}});
    assert(css.some(r=>r.media&&/prefers-reduced-motion/.test(r.media.mediaText)),'no prefers-reduced-motion rule');
  });
  // --- v3.0.2 label colours + enter motion ---
  test('labels coloured by meaning',()=>{
    const col=s=>getComputedStyle(document.querySelector(s)).color;
    const ref=c=>{const e=document.createElement('span');e.className=c;document.body.appendChild(e);const v=getComputedStyle(e).color;e.remove();return v;};
    const want={'#dr-1 .dc-inc .dc-k':'c-income','#dr-1 .dc-ded .dc-k':'c-ded','#dr-1 .dc-nai .dc-k':'c-nai','#dr-1 .dc-jen .dc-k':'c-jen','#dr-1 .dc-own.dc-nai .dc-k':'c-nai','#dr-1 .dc-own.dc-jen .dc-k':'c-jen','#view-nai .sum-cell:nth-child(1) .sum-lbl':'c-income','#view-nai .sum-cell:nth-child(2) .sum-lbl':'c-expense'};
    Object.entries(want).forEach(([s,c])=>{const el=document.querySelector(s);assert(el,'missing '+s);assert(col(s)===ref(c),s+' '+col(s)+' != '+c+' '+ref(c));});
  });
  test('cards float in on tab switch',()=>{
    switchTab('summary');switchTab('dashboard');
    const c=document.querySelector('#tab-dashboard .day-card');
    assert(c.classList.contains('lu-enter'),'no lu-enter class');
    assert(getComputedStyle(c).animationName==='lu-rise','animation '+getComputedStyle(c).animationName);
  });
  test('cards float in on month switch',()=>{
    document.getElementById('monthSel').value='2569-11';switchMonth();
    assert(document.querySelector('#tab-dashboard .day-card.lu-enter'),'no enter after month switch');
    assert(document.querySelector('#view-nai .sum-card.lu-enter'),'summary card not animated');
  });
  test('no float-in on sync re-render',()=>{
    __fireRemote(t=>{t.lucky_uefa['2569-12'].days['2'].incomeNai=777;t.lucky_uefa['2569-12'].days['2'].svTs=TS_VALUE+5;});
    renderAll();
    assert(!document.querySelector('#tab-dashboard .day-card.lu-enter'),'cards animated on sync');
  });
  // --- v3.0.3 ambient glow ---
  test('sync light pulses on its own when connected',()=>{
    updateSyncBadge('ok');
    const cs=getComputedStyle(document.getElementById('fbBtn'),'::after');
    assert(cs.animationName==='lu-ping','sync ring '+cs.animationName);
    assert(cs.animationIterationCount==='infinite','not looping '+cs.animationIterationCount);
    updateSyncBadge('off');
    assert(getComputedStyle(document.getElementById('fbBtn'),'::after').animationName==='none','pulses while off');
  });
  test('add buttons glow on their own',()=>{
    ['#fabAdd','.sn-add'].forEach(s=>{const cs=getComputedStyle(document.querySelector(s));
      assert(cs.animationName==='lu-glow',s+' '+cs.animationName);
      assert(cs.animationIterationCount==='infinite',s+' not looping');});
  });
  // --- v3.0.4 selected badge size + today card ---
  test('selected day balance stays badge-sized',()=>{
    const b=document.querySelector('#dr-1 .dc-rem');const w0=b.getBoundingClientRect().width;
    b.click();
    const w1=b.getBoundingClientRect().width,tw=document.querySelector('#dr-1 .dc-title').getBoundingClientRect().width;
    clearSel();
    assert(Math.abs(w1-w0)<4,'badge grew '+w0+' -> '+w1);
    assert(tw>60,'title squeezed '+tw);
  });
  test('today card glows on its own',()=>{
    const orig=_todayThai;
    _todayThai=()=>({monthKey:curMonth,day:2});
    try{renderAll();
      const c=document.getElementById('dr-2');
      assert(c.classList.contains('dc-today'),'no dc-today');
      assert(!document.getElementById('dr-1').classList.contains('dc-today'),'wrong day marked');
      const cs=getComputedStyle(c);
      assert(cs.animationName.split(',').map(s=>s.trim()).includes('lu-today'),'anim '+cs.animationName);
    }finally{_todayThai=orig;renderAll();}
  });
  // --- v3.0.6 segmented PIN login ---
  const withLogin=async(fn)=>{
    const ls=document.getElementById("loginScreen"),ma=document.getElementById("mainApp");
    const prev=window._fbAuth;const calls=[];let settle=null;
    window._fbAuth={signInWithEmailAndPassword:(e,p)=>{calls.push(p);return new Promise((res,rej)=>{settle={res,rej};});}};
    ls.style.display="flex";ma.style.display="none";pinClear();
    try{await fn({calls,settle:()=>settle});}
    finally{window._fbAuth=prev;try{_loginBusy=false;_pinBusy(false);}catch(e){}pinClear(false);
      document.getElementById("pinRow").classList.remove("pin-err","pin-show");document.getElementById("loginErr").style.display="none";
      ls.style.display="none";ma.style.display="block";}
  };
  const boxes=()=>Array.from(document.querySelectorAll("#pinRow .pin-box"));
  const typeKey=ch=>{const b=document.activeElement;b.value=b.value+ch;b.dispatchEvent(new InputEvent("input",{bubbles:true,inputType:"insertText",data:ch}));};
  test("pin login has 6 numeric boxes and no unlock button",()=>withLogin(async()=>{
    const bs=boxes();assert(bs.length===6,"boxes "+bs.length);
    bs.forEach(b=>assert(b.getAttribute("inputmode")==="numeric","not numeric"));
    assert(!document.getElementById("loginBtn"),"old unlock button still there");
    assert(document.activeElement===bs[0],"first box not focused");
    assert(document.querySelector("#pwdEye svg"),"eye is not an svg icon");
  }));
  test("pin typing advances, filters, and auto-submits",()=>withLogin(async({calls})=>{
    const bs=boxes();
    typeKey("1");assert(document.activeElement===bs[1],"no advance");
    typeKey("x");assert(bs[1].value===""&&document.activeElement===bs[1],"non-digit kept");
    "23456".split("").forEach((c,i)=>{if(i<4)assert(calls.length===0,"early submit");typeKey(c);});
    assert(calls.length===1&&calls[0]==="123456","calls "+JSON.stringify(calls));
    assert(bs.every(b=>b.disabled),"boxes not locked while checking");
    const st=document.getElementById("loginStatus");
    assert(__h.visible(st)&&/กำลังเข้าสู่ระบบ/.test(st.textContent),"no checking status");
    assert(st.querySelector(".pin-spin"),"no spinner");
  }));
  test("pin backspace moves back",()=>withLogin(async()=>{
    const bs=boxes();typeKey("1");typeKey("2");typeKey("3");
    bs[3].dispatchEvent(new KeyboardEvent("keydown",{key:"Backspace",bubbles:true,cancelable:true}));
    assert(bs[2].value===""&&document.activeElement===bs[2],"backspace did not go back");
    assert(bs[0].value==="1"&&bs[1].value==="2","earlier digits lost");
  }));
  test("pin paste fills all six",()=>withLogin(async({calls})=>{
    const dt=new DataTransfer();dt.setData("text/plain","65-43 21");
    boxes()[0].dispatchEvent(new ClipboardEvent("paste",{clipboardData:dt,bubbles:true,cancelable:true}));
    assert(calls.length===1&&calls[0]==="654321","calls "+JSON.stringify(calls));
  }));
  test("pin wrong code shakes, clears, refocuses",()=>withLogin(async({calls,settle})=>{
    "999999".split("").forEach(typeKey);assert(calls.length===1,"not submitted");
    settle().rej({code:"auth/wrong-password"});await sleep(20);
    const row=document.getElementById("pinRow");
    assert(row.classList.contains("pin-err"),"no error state");
    assert(getComputedStyle(row).animationName==="lu-shake","anim "+getComputedStyle(row).animationName);
    assert(__h.visible(document.getElementById("loginErr")),"no error text");
    await sleep(700);
    const bs=boxes();
    assert(bs.every(b=>b.value===""&&!b.disabled),"not cleared/unlocked");
    assert(document.activeElement===bs[0],"first box not refocused");
    assert(!row.classList.contains("pin-err"),"error state stuck");
  }));
  test("pin show/hide toggle",()=>withLogin(async()=>{
    const eye=document.getElementById("pwdEye"),row=document.getElementById("pinRow");
    eye.click();assert(row.classList.contains("pin-show")&&eye.getAttribute("aria-pressed")==="true","not shown");
    eye.click();assert(!row.classList.contains("pin-show")&&eye.getAttribute("aria-pressed")==="false","not hidden");
  }));
})();
