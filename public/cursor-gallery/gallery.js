/* Offline cursor gallery. Assets and native timing come from catalog.js. */
(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const catalog=window.CURSOR_CATALOG;
  const core=window.GalleryCore;
  const i18n=window.CursorGalleryI18n;
  if(!i18n)return;
  const key='cursor-gallery-v1';
  function readPreferences(){try{return JSON.parse(localStorage.getItem(key)||'{}');}catch{return{};}}
  const stored=readPreferences();
  let clickEffects=stored?.clickEffects!==false,clearCursorBursts;
  const clickEffectsInput=$('cursorBurstsEnabled');
  function applyClickEffects(enabled){
    clickEffects=enabled;
    if(clickEffectsInput)clickEffectsInput.checked=enabled;
    if(!enabled)clearCursorBursts?.();
  }
  const languages=i18n.locales.map(option=>option.id);
  function languageChoice(settings){
    const saved=settings?.languagePreference??settings?.locale;
    return languages.includes(saved)?saved:'system';
  }
  const browserLanguages=()=>navigator.languages?.length?navigator.languages:[navigator.language];
  function entryLanguage(settings){const requested=new URLSearchParams(location.search).get('lang');return requested==='system'||languages.includes(requested)?requested:languageChoice(settings);}
  let languagePreference=entryLanguage(stored);
  let locale=effectiveLanguage();
  const msg=(key,params)=>i18n.t(locale,key,params);
  const themeCopy=theme=>i18n.theme(locale,theme);
  const roleLabel=role=>i18n.role(locale,role);
  const tagLabel=id=>i18n.tag(locale,id);
  function showEnglishName(element, copy){
    const subtitle=copy.englishName!==copy.name?copy.englishName:'';
    element.textContent=subtitle;
    element.hidden=!subtitle;
  }
  const appearanceModes=['auto','light','dark','theme'];
  const pickers=new Map();
  let activePicker=null;
  function effectiveLanguage(){
    return i18n.resolveLocale(languagePreference==='system'?browserLanguages():[languagePreference]);
  }
  function persistPreferences(settings){
    try{localStorage.setItem(key,JSON.stringify({...settings,languagePreference,appearance:$('appearance').value,clickEffects}));}catch{}
  }
  function translatePage(){
    document.documentElement.lang=locale;
    document.title=msg('brand');
    for(const e of document.querySelectorAll('[data-i18n]'))e.textContent=msg(e.dataset.i18n);
    for(const attr of ['aria-label','placeholder','title']){
      for(const e of document.querySelectorAll('[data-i18n-'+attr+']'))e.setAttribute(attr,msg(e.getAttribute('data-i18n-'+attr)));
    }
    for(const e of document.querySelectorAll('[data-role-label]'))e.textContent=roleLabel(e.dataset.roleLabel);
    const system=$('language').querySelector('option[value="system"]');
    if(system)system.textContent=msg('languageSystem');
    refreshPickers();
  }
  function closePicker(restoreFocus=false){
    if(!activePicker)return;
    const {toggle,menu}=activePicker;
    activePicker=null;
    menu.hidden=true;toggle.setAttribute('aria-expanded','false');
    if(restoreFocus)toggle.focus({preventScroll:true});
  }
  function openPicker(picker){
    closePicker();
    const {select,toggle,menu}=picker;
    const options=[...select.options].filter(option=>!option.disabled);
    const items=options.map(option=>{
      const item=el('button','setting-option',option.label);item.type='button';item.tabIndex=-1;
      item.dataset.optionValue=option.value;item.setAttribute('role','option');
      item.setAttribute('aria-selected',String(option.selected));
      item.onclick=()=>{
        closePicker(true);
        if(select.value===option.value)return;
        select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));
      };
      return item;
    });
    if(!items.length)return;
    menu.replaceChildren(...items);menu.hidden=false;toggle.setAttribute('aria-expanded','true');
    menu.style.maxHeight='';menu.style.transform='';
    const anchor=toggle.getBoundingClientRect(),bounds=menu.getBoundingClientRect();
    const below=innerHeight-anchor.bottom-15,above=anchor.top-15;
    const opensUp=bounds.height>below&&above>below;
    menu.classList.toggle('opens-up',opensUp);
    menu.style.maxHeight=Math.min(bounds.height,Math.max(44,opensUp?above:below))+'px';
    const offset=bounds.right>innerWidth-8?innerWidth-8-bounds.right:Math.max(0,8-bounds.left);
    if(offset)menu.style.transform='translateX('+offset+'px)';
    activePicker=picker;
    (items.find(item=>item.dataset.optionValue===select.value)||items[0]).focus();
  }
  function refreshPickers(){
    for(const {select,toggle,menu,label,value} of pickers.values()){
      const name=label?.textContent.trim()||toggle.getAttribute('aria-label')||'';
      const selected=select.selectedOptions[0]?.label||'';
      if(value){
        value.textContent=selected;
        toggle.setAttribute('aria-label',[name,value.textContent].filter(Boolean).join(' · '));
        menu.setAttribute('aria-label',name);
      }else toggle.title=[name,selected].filter(Boolean).join(' · ');
      toggle.disabled=select.disabled;
    }
  }
  function installPickers(){
    for(const select of document.querySelectorAll('select[id]')){
      let toggle=$(select.id+'Toggle'),menu=$(select.id+'Menu'),value=null,label=select.labels?.[0];
      if(!toggle||!menu){
        const wrapper=el('div','select-picker');
        toggle=el('button','picker-toggle');toggle.type='button';toggle.id=select.id+'Toggle';
        menu=el('div','picker-menu');menu.id=select.id+'Menu';menu.hidden=true;menu.setAttribute('role','listbox');
        value=el('span','picker-value');
        const arrow=el('span','picker-chevron');arrow.setAttribute('aria-hidden','true');
        toggle.append(value,arrow);wrapper.append(toggle,menu);select.after(wrapper);
        if(label)label.htmlFor=toggle.id;
      }
      toggle.setAttribute('aria-haspopup','listbox');
      toggle.setAttribute('aria-expanded','false');
      toggle.setAttribute('aria-controls',menu.id);
      select.hidden=true;toggle.hidden=false;
      const picker={select,toggle,menu,label,value};pickers.set(select.id,picker);
      toggle.onclick=e=>{e.preventDefault();if(activePicker===picker)closePicker();else openPicker(picker);};
      toggle.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();openPicker(picker);}};
      menu.onkeydown=e=>{
        const items=[...menu.children],index=items.indexOf(document.activeElement);
        if(e.key==='Escape'){e.preventDefault();closePicker(true);return;}
        if(e.key==='Tab'){closePicker(true);return;}
        const next={ArrowDown:(index+1)%items.length,ArrowUp:(index+items.length-1)%items.length,Home:0,End:items.length-1}[e.key];
        if(next!==undefined){e.preventDefault();items[next].focus();return;}
        if(e.key.length===1&&e.key!==' '&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
          const ordered=[...items.slice(index+1),...items.slice(0,index+1)];
          const match=ordered.find(item=>item.textContent.toLocaleLowerCase(locale).startsWith(e.key.toLocaleLowerCase(locale)));
          if(match){e.preventDefault();match.focus();}
        }
      };
      select.addEventListener('change',refreshPickers);
    }
    for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{
      if(activePicker&&!activePicker.toggle.contains(e.target)&&!activePicker.menu.contains(e.target))closePicker();
    });
    refreshPickers();
  }
  $('language').replaceChildren(new Option('', 'system'),...i18n.locales.map(({id,label})=>new Option(label,id)));
  $('language').value=languagePreference;
  const defaultAppearance='dark';
  document.documentElement.dataset.appearance=$('appearance').value=appearanceModes.includes(stored?.appearance)?stored.appearance:defaultAppearance;
  translatePage();
  installPickers();
  applyClickEffects(clickEffects);
  if(clickEffectsInput)clickEffectsInput.onchange=()=>{
    applyClickEffects(clickEffectsInput.checked);
    persistPreferences(readPreferences());
  };
  const themes=catalog?.themes||[],roles=catalog?.roles||[];
  const legacyRoute={'#collection':'collection','#studio':'theme','#install':'guide'}[location.hash];
  if(core&&!location.search&&legacyRoute&&(legacyRoute!=='theme'||themes.length)){
    const themeId=legacyRoute==='theme'?core.safeSettings(stored,themes).themeId:undefined;
    history.replaceState(null,'',core.galleryHref(legacyRoute,{themeId}));
  }
  const route=core?.galleryRoute(location.search,themes)||{view:'home'};
  const view=route.view;
  const guideTheme=view==='guide'&&route.themeId?themes.find(theme=>theme.id===route.themeId):null;
  function renderGuideTheme(){
    if(!guideTheme)return;
    $('guideThemeName').textContent=themeCopy(guideTheme).name;
    const version=$('guideThemeVersion');
    version.hidden=!guideTheme.version;
    if(guideTheme.version)version.textContent=msg('version',{version:guideTheme.version});
  }
  if(view==='guide'){
    const guideCursor=$('guideCursor');
    const featured=guideTheme?.thumbnail?guideTheme:themes.find(theme=>theme.id==='neon-flux'&&theme.thumbnail)||themes.find(theme=>theme.thumbnail);
    if(featured){
      guideCursor.src=featured.thumbnail;
      guideCursor.classList.toggle('pixel-art',featured.pixelArt);
      guideCursor.hidden=false;
    }
    if(guideTheme){
      renderGuideTheme();
      setDownload('guideDownload',guideTheme);
      $('guideThemeReturn').href=core.galleryHref('theme',{themeId:guideTheme.id});
      $('guideChooseTheme').hidden=true;
      $('guideThemeSelection').hidden=false;
    }
    const blogReturn=$('blogReturn');
    const address=blogReturn.dataset.blogUrl.trim();
    if(address){
      try{
        const url=new URL(address);
        if(url.protocol==='https:'||url.protocol==='http:'){
          blogReturn.href=url.href;
          blogReturn.hidden=false;
        }
      }catch{}
    }
  }
  document.documentElement.dataset.view=view;
  document.body.dataset.view=view;
  for(const panel of document.querySelectorAll('[data-view-panel]'))panel.hidden=panel.dataset.viewPanel!==view;
  for(const link of document.querySelectorAll('.site-nav [data-route]')){
    if(link.dataset.route===view)link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  if(!catalog?.themes?.length||!core){
    $('studio').hidden=true;
    $('heroLab').hidden=true;
    const renderEmpty=()=>{
      translatePage();
      $('themeList').replaceChildren(Object.assign(document.createElement('p'),{className:'empty-state',textContent:msg('emptyCatalog')}));
      $('loadStatus').textContent=msg('emptyCatalog');
      $('loadStatus').hidden=false;
      $('homeFeatured').hidden=true;
    };
    const updateLanguage=()=>{locale=effectiveLanguage();renderEmpty();};
    $('language').onchange=e=>{languagePreference=e.target.value;updateLanguage();persistPreferences(stored);};
    window.addEventListener('languagechange',()=>{if(languagePreference==='system')updateLanguage();});
    $('appearance').onchange=e=>{document.documentElement.dataset.appearance=e.target.value;persistPreferences(stored);};
    for(const id of ['search','category','favoriteFilter'])$(id).disabled=true;
    refreshPickers();renderEmpty();
    return;
  }
  const byId=new Map(themes.map(t=>[t.id,t]));
  const trialKey='cursor-gallery-site-trial';
  function readSiteTrial(){
    try{
      const trial=JSON.parse(sessionStorage.getItem(trialKey));
      if(trial&&Object.hasOwn(byId.get(trial.themeId)?.roles||{},trial.role)&&typeof trial.auto==='boolean')return trial;
    }catch{}
    return null;
  }
  let siteTrial=readSiteTrial(),trialStart=performance.now(),standaloneFrame=0;
  const rolesById=new Map(roles.map(role=>[role.id,role]));
  const facetNames=['style','subject'];
  const hero={role:'Arrow'};
  const state={...core.safeSettings(stored,themes),liveCursor:!!siteTrial,role:'Arrow',tab:'library',playing:!matchMedia('(prefers-reduced-motion: reduce)').matches,
    elapsedMs:0,query:route.query||'',category:route.category||'all',favoritesOnly:route.favoritesOnly||false,
    style:route.style||'',subject:route.subject||'',roleGroup:'',roleTag:'',compareA:null,compareB:null};
  if(view==='theme'&&route.themeId){
    state.themeId=route.themeId;
    if(new URLSearchParams(location.search).get('theme')!==route.themeId)
      history.replaceState(history.state,'',core.galleryHref('theme',route));
    if(siteTrial?.themeId===route.themeId){
      state.role=siteTrial.role;
      state.autoRole=siteTrial.auto;
    }
  }
  const homeThemes=[byId.get('neon-flux'),...themes.filter(theme=>theme.id!=='neon-flux')].filter(Boolean);
  const homeRoles=['Arrow','Hand','IBeam','Crosshair','Wait'];
  const returning=performance.getEntriesByType('navigation')[0]?.type==='back_forward';
  const homeSelection=siteTrial||(returning?history.state?.homeSelection:null);
  const home={index:Math.max(0,homeThemes.findIndex(theme=>theme.id===homeSelection?.themeId)),
    role:homeRoles.includes(homeSelection?.role)?homeSelection.role:'Arrow',playing:state.playing,elapsed:0,lastFrame:'',fullscreen:false};
  state.compareA=state.themeId;state.compareB=themes.find(t=>t.id!==state.themeId)?.id||state.themeId;
  const pointer={x:0,y:0,inside:false,visible:false,role:'Arrow',scope:null,themeId:state.themeId,left:0,top:0};
  const cache=new Map();let targets=[],detailTarget=null,last=performance.now(),lastPaint='',returnFocus=null,toastTimer;
  let spotlightVisible=true,spotlightFrame='',status='',collectionPage=route.page||1;
  let trialReturn=null,trialSampleRole='Arrow';
  const pointerCanvas=$('livePointer');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let follow=null;
  const finePointer=()=>!matchMedia('(pointer: coarse)').matches;
  const compactTrialBar=matchMedia('(max-width: 720px)');
  let resolveReady;const ready=new Promise(resolve=>resolveReady=resolve);

  function save(){persistPreferences(state);}
  // The highlight follows the selected button. The hit areas and focus order stay fixed.
  function syncSegment(group){
    const active=group.querySelector('[aria-pressed="true"],[aria-selected="true"]');
    if(!active||!active.offsetWidth)return;
    group.style.setProperty('--segment-x',active.offsetLeft+'px');
    group.style.setProperty('--segment-y',active.offsetTop+'px');
    group.style.setProperty('--segment-width',active.offsetWidth+'px');
    group.style.setProperty('--segment-height',active.offsetHeight+'px');
  }
  function setupSegments(){
    const group=document.querySelector('[data-view-panel]:not([hidden]) .segment-group');
    if(!group)return;
    syncSegment(group);
    new ResizeObserver(()=>syncSegment(group)).observe(group);
  }
  function setupControlLight(){
    const selector='.stage-try,.button-primary,.stage-role,.stage-tools button,.icon-button,#homeFavorite,.setting-icon,.theme-item,.role-card';
    let active=null,frame=0,x=0,y=0;
    function clear(){
      if(!active)return;
      cancelAnimationFrame(frame);frame=0;
      active.removeEventListener('pointermove',track);
      active.removeEventListener('pointerleave',clear);
      for(const key of ['--light-x','--light-y','--tilt-x','--tilt-y'])active.style.removeProperty(key);
      active=null;
    }
    function paint(){
      frame=0;
      if(!active?.isConnected){clear();return;}
      const box=active.getBoundingClientRect();
      if(!box.width||!box.height){clear();return;}
      const u=(x-box.left)/box.width,v=(y-box.top)/box.height;
      active.style.setProperty('--light-x',(u*100).toFixed(1)+'%');
      active.style.setProperty('--light-y',(v*100).toFixed(1)+'%');
      active.style.setProperty('--tilt-x',((u-.5)*6).toFixed(1)+'px');
      active.style.setProperty('--tilt-y',((v-.5)*6).toFixed(1)+'px');
    }
    function track(e){
      x=e.clientX;y=e.clientY;
      if(!frame)frame=requestAnimationFrame(paint);
    }
    document.addEventListener('pointerover',e=>{
      if(e.pointerType!=='mouse'||reducedMotion.matches)return;
      const target=e.target.closest(selector);
      if(target===active)return;
      clear();
      if(!target)return;
      active=target;
      active.addEventListener('pointermove',track,{passive:true});
      active.addEventListener('pointerleave',clear);
      track(e);
    });
    reducedMotion.addEventListener('change',clear);
    window.addEventListener('blur',clear);
    window.addEventListener('pagehide',clear);
  }
  function toast(message){const e=$('toast');if(!e)return;e.textContent=message;e.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.hidden=true,2400);}
  function current(){return byId.get(state.themeId);}
  function tryingCurrent(){return siteTrial?.themeId===state.themeId;}
  function paintStandalonePointer(){
    standaloneFrame=0;
    if(!siteTrial||!finePointer())return;
    drawPointer();
    standaloneFrame=requestAnimationFrame(paintStandalonePointer);
  }
  function placeTrialBar(){
    const bar=$('siteTrialBar'),dialog=$('roleDialog');
    if(!compactTrialBar.matches){
      const parent=dialog.open?dialog:document.body;
      if(bar.parentElement!==parent)parent.append(bar);
      return;
    }
    let anchor;
    if(dialog.open)anchor=$('detailName');
    else if(view==='home')anchor=$('homeStage').querySelector('.stage-actions');
    else if(view==='collection')anchor=$('collection').querySelector('.section-heading');
    else if(view==='guide')anchor=$('install').querySelector('.guide-hero');
    else if(state.tab==='playground')anchor=$('playgroundPanel').querySelector('.trial-preview');
    else if(state.tab==='compare')anchor=$('comparePanel').querySelector('.compare-controls');
    else anchor=$('previewControls');
    if(anchor.previousElementSibling!==bar)anchor.before(bar);
  }
  function syncSiteTrial(){
    state.liveCursor=!!siteTrial;
    $('liveCursor').checked=tryingCurrent();
    const bar=$('siteTrialBar');
    bar.hidden=!siteTrial;
    placeTrialBar();
    $('siteTrialTitle').textContent=msg(finePointer()?'siteTrialTitle':'siteTrialPreview');
    if(siteTrial){
      const mode=siteTrial.auto?msg('siteTrialAuto'):roleLabel(siteTrial.role);
      $('siteTrialStatus').textContent=themeCopy(byId.get(siteTrial.themeId)).name+' · '+mode;
      if(finePointer()&&(view==='collection'||view==='guide')){
        if(!standaloneFrame)standaloneFrame=requestAnimationFrame(paintStandalonePointer);
      }
    }else if(standaloneFrame){
      cancelAnimationFrame(standaloneFrame);standaloneFrame=0;
    }
    if(view==='home')syncHome();
    if(view==='theme'){
      if(tryingCurrent()&&!siteTrial.auto)setHeroRole(siteTrial.role);
      updateSpotlight();updateTrials();
    }
    drawPointer();
  }
  function setSiteTrial(trial){
    siteTrial=trial;
    trialStart=performance.now();
    if(trial)$('toast').hidden=true;
    try{
      if(trial)sessionStorage.setItem(trialKey,JSON.stringify(trial));
      else sessionStorage.removeItem(trialKey);
    }catch{}
    syncSiteTrial();
  }
  function stopSiteTrial(){
    hidePointer(false);
    setSiteTrial(null);
    toast(msg('escapeRestored'));
  }
  $('stopSiteTrial').onclick=()=>{
    stopSiteTrial();
    const control=$('roleDialog').open?$('closeDialog')
      :view==='home'?(finePointer()?$('homeTry'):$('homeOpenTrial'))
      :view==='theme'?(state.tab==='playground'?$('playgroundTitle'):$('tryTheme')):$('mainContent');
    control.focus({preventScroll:true});
  };
  matchMedia('(pointer: coarse)').addEventListener('change',syncSiteTrial);
  compactTrialBar.addEventListener('change',placeTrialBar);
  function themeHref(themeId){return core.galleryHref('theme',{themeId});}
  function collectionHref(page){
    const {query,category,favoritesOnly,style,subject}=state;
    return core.galleryHref('collection',{page,query,category,favoritesOnly,style,subject});
  }
  function updatePageTitle(){
    const name=view==='theme'?themeCopy(current()).name:msg(view==='collection'?'navCollection':'navAbout');
    document.title=view==='home'?msg('brand'):name+' · '+msg('brand');
  }
  function el(tag,className,text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;}
  function svgPart(name,attributes){
    const node=document.createElementNS('http://www.w3.org/2000/svg',name);
    for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
    return node;
  }
  const icons={
    Arrow:'M4 3 21 14l-8 1-4 6ZM13 15l3.5 6',
    Hand:'M8 11V4.5a1.7 1.7 0 0 1 3.4 0V11m0-1a1.7 1.7 0 0 1 3.4 0v2m0-1a1.7 1.7 0 0 1 3.4 0v2m0-1a1.6 1.6 0 0 1 3.2 0v3.5c0 4-2.8 6-6.6 6h-2C10 21.5 8 20 6 17l-3-4a1.8 1.8 0 0 1 2.5-2.5L8 13Z',
    IBeam:'M7 3h2a3 3 0 0 1 3 3 3 3 0 0 1 3-3h2M7 21h2a3 3 0 0 0 3-3 3 3 0 0 0 3 3h2M12 6v12M9 12h6',
    Crosshair:'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM12 2v6m0 8v6M2 12h6m8 0h6',
    Wait:'M5 3h14M5 21h14M7 3v3q0 3 5 6 5 3 5 6v3M17 3v3q0 3-5 6-5 3-5 6v3M8 7h8',
    forward:'M4 12h16m-7-7 7 7-7 7',
  };
  function icon(name){
    const graphic=svgPart('svg',{class:'control-icon',viewBox:'0 0 24 24','aria-hidden':true});
    graphic.append(svgPart('path',{d:icons[name]}));
    return graphic;
  }
  function roleInfo(theme,role){return theme.roles[role]||theme.roles.Arrow;}
  function setDownload(id,theme){
    const a=$(id),url=theme.download?.zip;
    a.hidden=!url;
    if(url){a.href=url;a.download=theme.download.filename||'';}
    else a.removeAttribute('href');
  }
  function fileKinds(info){
    return [['ANI','kindAnimated',info.animated],['CUR','kindStatic',info.static]].filter(([, ,file])=>file).map(([ext,label])=>{
      const badge=el('span','file-kind',ext);badge.title=msg(label);badge.setAttribute('aria-label',msg(label)+' '+ext);return badge;
    });
  }
  function makeTag(id,action){
    const chip=el(typeof action==='function'?'button':action?'a':'span','tag-chip',tagLabel(id));
    chip.dataset.tag=id;
    if(typeof action==='function'){
      chip.type='button';chip.onclick=action;
      chip.setAttribute('aria-label',msg('filterRoleTag',{tag:chip.textContent}));
      chip.setAttribute('aria-pressed',String(state.roleTag===id));
    }else if(action){
      chip.href=action;
      chip.setAttribute('aria-label',msg('browseTag',{tag:chip.textContent}));
    }
    return chip;
  }
  function themeTags(theme,linked=false){
    return facetNames.flatMap(name=>(theme.facets?.[name]||[]).map(id=>{
      const chip=makeTag(id,linked?core.galleryHref('collection',{[name]:id}):null);
      chip.dataset.facet=name;
      return chip;
    }));
  }
  function setTags(container,tags){
    container.replaceChildren(...tags);
    container.hidden=!tags.length;
  }
  function setTagOptions(select,ids,selected){
    const options=[...new Set(ids)].map(id=>new Option(tagLabel(id),id));
    options.sort((a,b)=>a.text.localeCompare(b.text,locale));
    select.replaceChildren(select.options[0],...options);
    select.value=selected;
  }
  function renderTagFilters(){
    let available=false;
    for(const name of facetNames){
      const select=$(name+'Filter');
      const ids=themes.flatMap(theme=>theme.facets?.[name]||[]);
      setTagOptions(select,ids,state[name]);
      select.disabled=!ids.length;
      available=available||ids.length>0;
    }
    $('tagFilters').hidden=!available;
    syncTagFilters();
  }
  function syncTagFilters(){
    for(const name of facetNames){
      $(name+'Filter').value=state[name];
      $(name+'FilterToggle').toggleAttribute('data-filtered',!!state[name]);
    }
    $('clearTagFilters').hidden=!state.style&&!state.subject;
    refreshPickers();
  }

  function imageFor(url){
    if(cache.has(url)){const entry=cache.get(url);cache.delete(url);cache.set(url,entry);return entry;}
    const image=new Image();const record={image,loaded:false,error:false,promise:null};
    record.promise=new Promise(resolve=>{
      image.onload=()=>{record.loaded=true;lastPaint='';resolve(record);};
      image.onerror=()=>{record.error=true;resolve(record);status='error';updateStatus();};
    });
    image.src=url;cache.set(url,record);
    while(cache.size>48)cache.delete(cache.keys().next().value);
    return record;
  }
  function prepareTheme(theme){return Promise.all(roles.map(r=>imageFor(roleInfo(theme,r.id).atlas).promise));}

  function canvasPixels(size){return Math.round(size*Math.min(devicePixelRatio||1,2));}
  function prepareCanvas(canvas,size){
    const n=canvasPixels(size),dpr=n/size;
    if(canvas.width!==n||canvas.height!==n){canvas.width=n;canvas.height=n;canvas.style.width=size+'px';canvas.style.height=size+'px';}
    const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,size,size);
    return ctx;
  }
  function paintCells(canvas,image,size,frame,fs,columns,pixelArt,top=0){
    const ctx=prepareCanvas(canvas,size);ctx.imageSmoothingEnabled=!pixelArt;
    ctx.imageSmoothingQuality='high';
    canvas.classList.toggle('pixel-art',pixelArt);
    ctx.drawImage(image,frame%columns*fs,top+Math.floor(frame/columns)*fs,fs,fs,0,0,size,size);
    return ctx;
  }
  function paintAtlas(canvas,image,theme,role,size,frame,hotspot){
    const info=roleInfo(theme,role),grid=info.nativeGrids?.[canvasPixels(size)]||core.roleLayout(theme,role);
    const fs=grid.frameSize||128,columns=grid.columns||10;
    const ctx=paintCells(canvas,image,size,frame,fs,columns,theme.pixelArt,grid.top);
    if(hotspot){const p=grid.hotspot||info.hotspot;const x=p[0]*size/fs,y=p[1]*size/fs;ctx.beginPath();ctx.arc(x,y,3.5,0,Math.PI*2);ctx.strokeStyle='#d64939';ctx.lineWidth=1.5;ctx.stroke();ctx.beginPath();ctx.moveTo(x-6,y);ctx.lineTo(x+6,y);ctx.moveTo(x,y-6);ctx.lineTo(x,y+6);ctx.stroke();}
  }
  function draw(canvas,theme,role,size,frame,hotspot=state.showHotspot){
    const record=imageFor(roleInfo(theme,role).atlas);if(!record.loaded||record.error)return false;
    paintAtlas(canvas,record.image,theme,role,size,frame,hotspot);
    return true;
  }

  // The same strip serves the dock, click effects and collection. A card never loads the full atlas.
  function animateThumbnail(link,img,durations){
    if(!img.animate||!durations||durations.length<2)return;
    let animation;
    function stop(){
      animation?.cancel();
      animation=null;
    }
    function play(){
      if(animation?.playState==='running'||reducedMotion.matches)return;
      const duration=durations.reduce((sum,time)=>sum+time,0);
      let elapsed=0;
      const keys=durations.map((time,index)=>{
        const offset=elapsed/duration;
        elapsed+=time;
        return {offset,objectPosition:(100*index/(durations.length-1))+'% center',easing:'steps(1,end)'};
      });
      keys.push({offset:1,objectPosition:'100% center'});
      animation=img.animate(keys,{duration,iterations:Infinity});
    }
    link.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')play();});
    link.addEventListener('focus',()=>{if(link.matches(':focus-visible'))play();});
    link.addEventListener('blur',stop);
    link.addEventListener('pointerleave',stop);
  }
  function themeCard(theme){
    const local=themeCopy(theme),saved=state.favorites.includes(theme.id);
    const link=el('a','theme-item');link.href=themeHref(theme.id);link.dataset.themeId=theme.id;
    const sample=el('span','theme-sample');
    sample.setAttribute('aria-hidden','true');
    sample.style.setProperty('--item-color',theme.accent||'#7855ff');
    if(theme.thumbnail){
      const img=el('img','theme-thumb');img.src=theme.thumbnail;img.alt='';img.width=92;img.height=92;
      img.classList.toggle('pixel-art',theme.pixelArt);
      img.decoding='async';sample.append(img);
      animateThumbnail(link,img,theme.thumbnailDurationsMs);
    }
    sample.append(el('span','theme-tags',local.group));
    if(saved)sample.append(el('span','theme-star','★'));
    const copy=el('span','theme-copy'),english=el('small','theme-english');
    english.lang='en';
    showEnglishName(english,local);
    copy.append(el('strong',null,local.name),english);
    const tags=el('span','tag-list');
    setTags(tags,themeTags(theme));
    const action=el('span','theme-open-label');
    action.append(icon('forward'));
    copy.append(tags,action);
    link.append(sample,copy);
    link.setAttribute('aria-label',msg('openTheme')+' · '+(saved?msg('favoriteName',{name:local.name}):local.name));
    return link;
  }
  function homeTheme(){return homeThemes[home.index];}
  // Some legacy themes share a fallback accent. Use their style for the light,
  // keeping the cursor pixels and the rendering of the native atlas untouched.
  function stageLight(theme){
    const palettes={
      neon:['#8254ff','#42d9ff','#fa43ec'],cute:['#ca6bf0','#7ed8ff','#ff8baf'],
      minimal:['#788fcf','#95ddf2','#adadfb'],futuristic:['#5473ff','#4fe9ff','#bd6aff'],
      pixel:['#f87747','#ffdc56','#f657a7'],mechanical:['#bd754a','#ffce7e','#76b9ff'],
      organic:['#31ae94','#b5ed90','#72ddf8'],retro:['#cf5c8a','#ffca67','#9574ff'],
      industrial:['#516bbc','#92d1dd','#e68b6c'],handcrafted:['#b8885e','#76d7cb','#f39082'],
      surreal:['#a767ff','#7189ff','#ff6fa4'],translucent:['#71b5e8','#8bfbe2','#c28bff']
    };
    if(theme.id==='koi'||theme.id==='moon')return [theme.accent,'#65ccff','#fcbf7d'];
    const choice=theme.facets?.style?.find(id=>Object.hasOwn(palettes,id));
    return palettes[choice]||[theme.accent||'#8a64ff','#68caff','#ae79ff'];
  }
  function syncHome(announce=false,reveal=false){
    const featured=homeTheme(),copy=themeCopy(featured),link=$('homeFeatured');
    const accent=featured.accent||'#7855ff';
    link.href=themeHref(featured.id);link.dataset.themeId=featured.id;
    const trialLink=$('homeOpenTrial');
    trialLink.href=core.galleryHref('theme',{themeId:featured.id,tryRole:home.role});
    trialLink.hidden=false;
    const [main,cool,warm]=stageLight(featured);
    const style=$('homeStage').style;
    style.setProperty('--sky-main',main);
    style.setProperty('--sky-cool',cool);
    style.setProperty('--sky-warm',warm);
    $('homeStage').classList.toggle('is-paused',!home.playing);
    document.documentElement.style.setProperty('--theme-accent',accent);
    $('homeFeaturedName').textContent=copy.name;
    link.classList.toggle('long-name',[...copy.name].length>5);
    if($('homeTags').dataset.themeId!==featured.id||$('homeTags').lang!==locale){
      $('homeTags').dataset.themeId=featured.id;
      $('homeTags').lang=locale;
      setTags($('homeTags'),themeTags(featured,true));
    }
    updateFavorite();
    showEnglishName($('homeFeaturedEnglish'),copy);
    $('homeFeaturedGroup').textContent=copy.group;
    $('homeRoleName').textContent=roleLabel(home.role);
    const index=$('homeIndex');
    index.replaceChildren(el('b',null,String(home.index+1).padStart(2,'0')),' / '+String(homeThemes.length).padStart(2,'0'));
    for(const thumbnail of $('homeCards').children){
      const selected=thumbnail.dataset.themeId===featured.id;
      thumbnail.setAttribute('aria-pressed',String(selected));
      thumbnail.tabIndex=selected?0:-1;
      if(selected&&reveal){
        const rail=$('homeCards'),viewport=rail.getBoundingClientRect(),item=thumbnail.getBoundingClientRect();
        if(item.left<viewport.left)rail.scrollLeft-=viewport.left-item.left;
        if(item.right>viewport.right)rail.scrollLeft+=item.right-viewport.right;
      }
    }
    for(const option of $('homeRoleOptions').children){
      const selected=option.dataset.cursor===home.role;
      option.setAttribute('aria-pressed',String(selected));
      option.tabIndex=selected?0:-1;
    }
    syncSegment($('homeRoleOptions'));
    for(const [id,pressed,key] of [
      ['homePause',!home.playing,home.playing?'homePause':'homePlay'],
      ['homeFullscreen',home.fullscreen,home.fullscreen?'homeExitFullscreen':'homeFullscreen'],
      ['homeTry',!!siteTrial,siteTrial?'homeStopTrial':'homeTry'],
    ]){
      const button=$(id);
      button.setAttribute('aria-pressed',String(pressed));button.setAttribute('aria-label',msg(key));button.title=msg(key);
    }
    $('homeTry').hidden=!finePointer();
    const trialText=$('homeTry').querySelector('[data-i18n]');
    if(trialText)trialText.textContent=msg(siteTrial?'homeStopTrial':'homeTry');
    const bounds=roleInfo(featured,home.role).previewBounds;
    const size=core.roleLayout(featured,home.role).frameSize;
    $('homeCanvas').style.transform=bounds
      ? 'translate('+(50-50*(bounds[0]+bounds[2])/size)+'%, '+(50-50*(bounds[1]+bounds[3])/size)+'%)'
      : '';
    if(announce)$('homeStatus').textContent=msg('homeSelection',{theme:copy.name,role:roleLabel(home.role)});
  }
  function renderHome(){
    $('homeCards').replaceChildren(...homeThemes.map((theme,index)=>{
      const name=themeCopy(theme).name,button=el('button','stage-thumbnail');button.type='button';
      button.dataset.themeId=theme.id;button.title=name;button.setAttribute('aria-label',name);
      button.style.setProperty('--item-color',theme.accent||'#7855ff');
      const thumb=el('img');thumb.src=theme.thumbnail;thumb.alt='';thumb.width=48;thumb.height=48;
      thumb.classList.toggle('pixel-art',theme.pixelArt);
      const tile=el('span','stage-dock-item');tile.append(thumb);
      button.append(tile);button.onclick=()=>chooseHome(index,home.role);
      return button;
    }));
    $('homeRoleOptions').replaceChildren(...homeRoles.map(role=>{
      const label=roleLabel(role),button=el('button','stage-role');button.type='button';
      button.title=label;button.setAttribute('aria-label',label);
      button.append(icon(role),el('span','sr-only',label));
      button.dataset.cursor=role;button.onclick=()=>chooseHome(home.index,role);
      return button;
    }));
    syncHome(false,true);
  }
  function chooseHome(index,role){
    const next=(index+homeThemes.length)%homeThemes.length;
    if(next===home.index&&role===home.role)return;
    home.index=next;home.role=role;home.elapsed=0;home.lastFrame='';
    // Returning from details should restore this entry, without adding a history step per arrow key.
    try{
      history.replaceState({...history.state,homeSelection:{themeId:homeTheme().id,role}},'');
    }catch{}
    const canvas=$('homeCanvas');
    canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
    syncHome(true,true);
    if(siteTrial)setSiteTrial({themeId:homeTheme().id,role:home.role,auto:false});
    paintHome();
  }
  function paintHome(){
    const theme=homeTheme(),role=home.role;
    const frame=core.frameAt(core.roleTiming(theme,role),home.elapsed);
    const signature=theme.id+'|'+role+'|'+frame;
    if(signature!==home.lastFrame&&draw($('homeCanvas'),theme,role,360,frame,false))home.lastFrame=signature;
    drawPointer();
  }
  function animateHome(){
    let previous=performance.now();
    function tick(now){
      if(home.playing&&!document.hidden)home.elapsed+=Math.min(100,now-previous);
      previous=now;paintHome();requestAnimationFrame(tick);
    }
    imageFor(roleInfo(homeTheme(),home.role).atlas).promise.then(()=>{paintHome();resolveReady();});
    requestAnimationFrame(tick);
  }
  function setupHomeAtmosphere(){
    const layer=$('homeAtmosphere');
    // Static SVG geometry. Only the composited layers move with the mouse.
    const stars=layer.querySelector('.star-field'),waves=layer.querySelector('.stage-waves g');
    let seed=42;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    for(let i=0;i<340;i++){
      const x=Math.floor(random()*1600),y=Math.floor(random()*950);
      const shape=i%31===0
        ?svgPart('path',{d:'M-6 0Q0 0 0-7Q0 0 6 0Q0 0 0 7Q0 0-6 0',transform:'translate('+x+','+y+')'})
        :svgPart('circle',{cx:x,cy:y,r:(.4+1.2*random()**3).toFixed(1)});
      shape.setAttribute('fill','currentColor');
      shape.setAttribute('opacity',(.15+random()*.72).toFixed(2));
      stars.append(shape);
    }
    for(let i=0;i<35;i++){
      const d='M-20 '+(136+i*6)+' C420 '+(524-i*5)+' 690 '+(40+i*10)+' 1110 '+(206+i*3)+' S1550 '+(76+i*6)+' 1630 '+(86+i*2);
      waves.append(svgPart('path',{d,opacity:(.36-i*.009).toFixed(3),'stroke-width':.9}));
    }
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let pending=0,lastX=0,lastY=0;
    function paint(){
      pending=0;
      const stage=$('homeStage').getBoundingClientRect();
      if(lastX<stage.left||lastX>stage.right||lastY<stage.top||lastY>stage.bottom){
        reset();return;
      }
      const x=(lastX-stage.left)/stage.width-.5;
      const y=(lastY-stage.top)/stage.height-.5;
      layer.style.setProperty('--atmosphere-x',(x*380).toFixed(1)+'px');
      layer.style.setProperty('--atmosphere-y',(y*280).toFixed(1)+'px');
    }
    function reset(){
      cancelAnimationFrame(pending);pending=0;
      layer.style.removeProperty('--atmosphere-x');
      layer.style.removeProperty('--atmosphere-y');
    }
    document.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse'||motion.matches)return;
      lastX=e.clientX;lastY=e.clientY;
      if(!pending)pending=requestAnimationFrame(paint);
    },{passive:true});
    document.addEventListener('pointerleave',reset);
    window.addEventListener('blur',reset);
    motion.addEventListener('change',reset);
    document.addEventListener('visibilitychange',()=>{
      layer.toggleAttribute('data-paused',document.hidden);
      if(document.hidden)reset();
    });
  }
  function setupCursorBursts(){
    const stage=$('homeStage'),surface=$('homeGesture');
    const bursts=$('cursorBursts'),dock=$('homeCards');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const sprites=[];
    const life=1.22,size=64,tau=Math.PI*2;
    let raf=0,press=null,lastChoice='';

    function schedule(){
      if(!raf)raf=requestAnimationFrame(paint);
    }
    function reset(){
      cancelAnimationFrame(raf);raf=0;
      sprites.length=0;press=null;
      bursts.replaceChildren();
    }
    function chooseSprite(){
      // Dock images contain sampled Arrow frames; only read assets the page already holds.
      const choices=[];
      for(const item of dock.children){
        const theme=byId.get(item.dataset.themeId),thumb=item.querySelector('img');
        for(const [role,info] of Object.entries(theme.roles)){
          const record=cache.get(info.atlas);
          const atlas=record?.loaded&&!record.error;
          const image=atlas?record.image:role==='Arrow'&&thumb?.complete&&thumb.naturalWidth?thumb:null;
          if(image)choices.push({theme,role,image,atlas,key:theme.id+'|'+role});
        }
      }
      const fresh=choices.filter(choice=>choice.key!==lastChoice);
      const pool=fresh.length?fresh:choices;
      const selected=pool[Math.floor(Math.random()*pool.length)];
      if(selected)lastChoice=selected.key;
      return selected;
    }
    function paint(now){
      raf=0;
      for(let index=sprites.length-1;index>=0;index--){
        const sprite=sprites[index],seconds=Math.max(0,now-sprite.start)/1000;
        if(seconds>=life){
          sprite.element.remove();sprites.splice(index,1);continue;
        }
        if(sprite.canvas){
          const {canvas,source}=sprite;
          const frame=core.frameAt(sprite.timing,seconds*1000);
          if(sprite.frame!==frame){
            if(source.atlas)paintAtlas(canvas,source.image,source.theme,source.role,size,frame,false);
            else{
              const cell=source.image.naturalHeight;
              paintCells(canvas,source.image,size,frame,cell,source.image.naturalWidth/cell,source.theme.pixelArt);
            }
            sprite.frame=frame;sprite.element.dataset.ready='';
          }
          const [x,y]=sprite.flight(seconds),progress=seconds/life;
          const pop=1-Math.exp(-seconds*41);
          canvas.style.transform=`translate3d(${x}px,${y}px,0) rotate(${sprite.spin*progress}deg) scale(${.46+.54*pop-.21*progress})`;
          canvas.style.opacity=(.8+.2*pop)*(1-progress)**1.12;
        }
        for(const spark of sprite.sparks){
          const age=seconds-spark.delay;
          if(age<0||age>=spark.life){spark.element.style.opacity=0;continue;}
          const energy=1-age/spark.life;
          const x=spark.x+spark.vx*age,y=spark.y+spark.vy*age+74*age*age;
          const angle=Math.atan2(spark.vy+148*age,spark.vx);
          spark.element.style.transform=`translate3d(${x}px,${y}px,0) rotate(${angle}rad) scale(${.4+.6*energy})`;
          spark.element.style.opacity=.95*energy**1.2;
        }
      }
      if(sprites.length)schedule();
    }
    function scatter(x,y){
      const width=bursts.clientWidth,height=bursts.clientHeight;
      const span=Math.min(width,height),margin=size/2;
      const speed=Math.min(395,span*.54)*(.84+Math.random()*.26),angle=Math.random()*tau;
      const drag=t=>-Math.expm1(-2.2*t)/2.2;
      const gravity=Math.min(85,span*.19),travel=drag(life);
      // Aim inward near edges. The entire flight then uses one curve, with no keyframe handoff.
      function fit(velocity,origin,edge,fall=0){
        const low=Math.min(origin,margin),high=Math.max(origin,edge-margin);
        const end=v=>origin+v*travel+fall;
        if(end(velocity)<low||end(velocity)>high)velocity=-velocity;
        return (Math.max(low,Math.min(high,end(velocity)))-origin-fall)/travel;
      }
      const vx=fit(Math.cos(angle)*speed,x,width),vy=fit(Math.sin(angle)*speed,y,height,gravity*life*life);
      return t=>[vx*drag(t),vy*drag(t)+gravity*t*t];
    }
    function popCursor(e){
      const start=performance.now(),x=e.clientX,y=e.clientY;
      const source=chooseSprite(),flight=scatter(x,y),spin=(Math.random()-.5)*76;
      const element=el('div','cursor-burst');
      element.style.left=x+'px';element.style.top=y+'px';
      element.style.setProperty('--burst-color',(source?.theme||homeTheme()).accent||'#7855ff');
      const sparks=Array.from({length:10},(_,index)=>{
        const trail=index<6,delay=trail ? .04+index*.091 : Math.random()*.05;
        const [sparkX,sparkY]=flight(trail?delay:0),angle=Math.random()*tau;
        const speed=(trail?14:46)+Math.random()*(trail?19:57);
        const spark=el('span','burst-spark');
        spark.style.setProperty('--spark-size',(index%3===0?4.5:3)+'px');
        element.append(spark);
        return {element:spark,x:sparkX,y:sparkY,delay,life:.32+Math.random()*.15,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed};
      });
      let canvas=null,timing=null;
      if(source){
        const {theme,role,atlas}=source;
        element.dataset.themeId=theme.id;element.dataset.role=role;
        canvas=el('canvas');element.append(canvas);
        timing=atlas?core.roleTiming(theme,role):{durationsMs:theme.thumbnailDurationsMs};
      }
      if(sprites.length===4)sprites.shift().element.remove();
      bursts.append(element);
      sprites.push({element,canvas,source,timing,flight,spin,sparks,frame:-1,start});
      schedule();
    }
    const inExhibit=target=>target===stage||surface.contains(target)||
      target.matches('.stage-information,.stage-caption,.stage-actions,#homeTags');
    stage.addEventListener('pointerdown',e=>{
      if(!clickEffects||reduced.matches||!e.isPrimary||e.button!==0||!inExhibit(e.target))return;
      if(e.pointerType==='mouse')popCursor(e);
      else press={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    const moved=(e,start)=>Math.hypot(e.clientX-start.x,e.clientY-start.y)>8;
    stage.addEventListener('pointermove',e=>{
      if(press?.id===e.pointerId&&moved(e,press))press=null;
    },{passive:true});
    stage.addEventListener('pointercancel',e=>{if(press?.id===e.pointerId)press=null;});
    stage.addEventListener('pointerup',e=>{
      const start=press;
      if(start?.id!==e.pointerId)return;
      press=null;
      if(clickEffects&&!reduced.matches&&inExhibit(e.target)&&!moved(e,start))popCursor(e);
    });
    reduced.addEventListener('change',reset);
    window.addEventListener('blur',reset);
    window.addEventListener('pagehide',reset);
    window.addEventListener('resize',reset);
    return reset;
  }
  function setupHomeDock(){
    const rail=$('homeCards');
    const motion=matchMedia('(prefers-reduced-motion: no-preference) and (any-hover: hover)');
    // Fit whole hit areas in the strip. Move only the artwork as the edge tiles grow.
    new ResizeObserver(([entry])=>{
      const width=entry.contentRect.width;
      if(!width)return;
      const step=innerWidth<=720?55:Math.max(62,Math.min(84,innerWidth*.0515));
      const count=Math.max(1,Math.round(width/step));
      rail.style.gridAutoColumns=(100/count)+'%';
      syncHome(false,true);
    }).observe(rail);
    rail.addEventListener('wheel',e=>{
      if(e.defaultPrevented||!e.cancelable||e.ctrlKey||e.metaKey||e.shiftKey)return;
      const mode=e.deltaMode;
      if(Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;
      const unit=mode===WheelEvent.DOM_DELTA_PAGE?rail.clientWidth:mode===WheelEvent.DOM_DELTA_LINE?16:1;
      const start=rail.scrollLeft;
      const limit=rail.scrollWidth-rail.clientWidth;
      rail.scrollLeft=Math.min(limit,Math.max(0,start+e.deltaY*unit));
      if(rail.scrollLeft!==start)e.preventDefault();
    },{passive:false});
    let magnified=new Set();
    function clearScale(button){
      button.style.removeProperty('--dock-scale');
      button.style.removeProperty('--dock-shift');
    }
    function clearDock(){
      for(const button of magnified)clearScale(button);
      magnified.clear();
    }
    rail.addEventListener('pointermove',e=>{
      if(!motion.matches||e.pointerType!=='mouse')return;
      const first=rail.firstElementChild;
      if(!first)return;
      const step=first.getBoundingClientRect().width;
      const {left,width}=rail.getBoundingClientRect(),scroll=rail.scrollLeft;
      const center=(e.clientX-left+scroll)/step-.5;
      const radius=first.firstElementChild.offsetWidth/2;
      const next=new Set();
      for(let index=Math.max(0,Math.floor(center)-1);index<=Math.ceil(center)+1;index++){
        const button=rail.children[index];
        const proximity=1-Math.abs(center-index)/1.8;
        if(!button||proximity<=0)continue;
        const scale=1+.64*proximity**2,margin=radius*scale+1;
        const x=(index+.5)*step-scroll;
        if(x<0||x>width)continue;
        const shift=Math.min(width-margin,Math.max(margin,x))-x;
        button.style.setProperty('--dock-scale',scale.toFixed(3));
        button.style.setProperty('--dock-shift',shift.toFixed(1)+'px');
        next.add(button);
      }
      for(const button of magnified)if(!next.has(button))clearScale(button);
      magnified=next;
    },{passive:true});
    for(const event of ['pointerleave','pointercancel','scroll'])rail.addEventListener(event,clearDock,{passive:true});
    window.addEventListener('blur',clearDock);
    motion.addEventListener('change',clearDock);
  }
  function setupHome(){
    const stage=$('homeStage'),gesture=$('homeGesture'),rail=$('homeCards');
    const step=direction=>chooseHome(home.index+direction,home.role);
    $('homePrevious').onclick=()=>step(-1);$('homeNext').onclick=()=>step(1);
    setupHomeDock();
    $('homePause').onclick=()=>{home.playing=!home.playing;syncHome();};
    $('homeTry').onclick=()=>siteTrial?stopSiteTrial():setSiteTrial({themeId:homeTheme().id,role:home.role,auto:false});
    $('homeFullscreen').onclick=async()=>{
      try{
        if(document.fullscreenElement)await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      }catch{toast(msg('homeFullscreenUnavailable'));}
    };
    document.addEventListener('fullscreenchange',()=>{
      const previous=home.fullscreen;
      home.fullscreen=Boolean(document.fullscreenElement);
      if(previous&&!home.fullscreen&&siteTrial)stopSiteTrial();
      else syncHome();
    });
    stage.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
      const direction={ArrowLeft:-1,ArrowRight:1}[e.key];
      if(e.target===gesture&&direction){e.preventDefault();step(direction);return;}
      if($('homeRoleOptions').contains(e.target)){
        const next=e.key==='Home'?0:e.key==='End'?homeRoles.length-1:
          direction?(homeRoles.indexOf(home.role)+direction+homeRoles.length)%homeRoles.length:null;
        if(next===null)return;
        e.preventDefault();chooseHome(home.index,homeRoles[next]);
        $('homeRoleOptions').children[next].focus({preventScroll:true});
        return;
      }
      if(!rail.contains(e.target))return;
      const focused=e.target.closest('.stage-thumbnail');
      if(!focused)return;
      let next;
      if(e.key==='Home')next=0;
      else if(e.key==='End')next=homeThemes.length-1;
      else if(direction)next=homeThemes.findIndex(theme=>theme.id===focused.dataset.themeId)+direction;
      else return;
      e.preventDefault();
      chooseHome(next,home.role);
      const selected=rail.children[home.index];
      selected.focus({preventScroll:true});
      selected.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    });
    let swipe;
    gesture.addEventListener('pointerdown',e=>{
      if(e.pointerType==='touch'&&e.isPrimary)swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    gesture.addEventListener('pointerup',e=>{
      if(swipe?.id!==e.pointerId)return;
      const x=e.clientX-swipe.x,y=e.clientY-swipe.y;
      swipe=null;
      if(Math.abs(x)>=45&&Math.abs(x)>Math.abs(y)*1.4)step(x<0?1:-1);
    });
    gesture.addEventListener('pointercancel',()=>{swipe=null;});
  }
  function setupCategorySegments(){
    const group=$('categorySegments'),select=$('category');
    for(const option of select.options){
      const button=el('button',null,option.label);
      button.type='button';
      button.dataset.value=option.value;
      button.dataset.i18n=option.dataset.i18n;
      button.onclick=()=>{
        if(select.value===option.value)return;
        select.value=option.value;
        select.dispatchEvent(new Event('change',{bubbles:true}));
      };
      group.append(button);
    }
    const wide=matchMedia('(min-width:1100px)');
    const adapt=()=>{
      const picker=pickers.get('category');
      const hadFocus=group.contains(document.activeElement)||picker.toggle.parentNode.contains(document.activeElement);
      if(activePicker===picker)closePicker();
      group.hidden=!wide.matches;
      picker.toggle.parentNode.hidden=wide.matches;
      if(hadFocus)(wide.matches?group.children[select.selectedIndex]:picker.toggle).focus({preventScroll:true});
    };
    wide.addEventListener('change',adapt);
    adapt();
  }
  function renderThemeList(){
    for(const button of $('categorySegments').children)
      button.setAttribute('aria-pressed',String(button.dataset.value===state.category));
    syncSegment($('categorySegments'));
    const focusedTheme=document.activeElement?.closest?.('.theme-item')?.dataset.themeId;
    const query=state.query.trim().toLocaleLowerCase(locale);
    const result=core.filterThemes(themes,'',state.category,state.favoritesOnly,state.favorites,state).filter(theme=>{
      const local=themeCopy(theme);
      const ids=facetNames.flatMap(name=>theme.facets?.[name]||[]);
      return !query||[theme.id,theme.name,theme.description,...(theme.tags||[]),local.name,local.englishName,local.description,local.group,...(local.tags||[]),...ids,...ids.map(tagLabel)]
        .join(' ').toLocaleLowerCase(locale).includes(query);
    });
    const list=$('themeList');list.replaceChildren();
    $('themeCount').textContent=msg('themeTotal',{count:result.length});
    const page=core.themePage(result,collectionPage);
    collectionPage=page.page;
    renderPagination(page,result.length);
    const canonical=new URL(collectionHref(collectionPage),location.href);
    if(canonical.search!==location.search)history.replaceState(null,'',canonical);
    if(!result.length){
      const empty=el('div','empty-state');
      const clear=el('button','clear-search',msg('clearFilters'));clear.type='button';
      clear.onclick=()=>{
        Object.assign(state,{query:'',category:'all',favoritesOnly:false,style:'',subject:''});
        $('search').value='';$('category').value='all';
        updateFavoriteFilter();syncTagFilters();resetCollectionPage();$('search').focus();
      };
      empty.append(el('p',null,msg('emptyResults')),clear);list.append(empty);return;
    }
    list.replaceChildren(...page.items.map(themeCard));
    if(focusedTheme){const replacement=[...list.children].find(b=>b.dataset.themeId===focusedTheme);replacement?.focus({preventScroll:true});}
  }
  function resetCollectionPage(){collectionPage=1;renderThemeList();}
  function renderPagination(page,total){
    $('pagination').hidden=page.pages<=1;
    $('pageLabel').textContent=msg('pageRange',{start:page.start,end:page.end,total});
    for(const [id,number] of [['pagePrev',page.page-1],['pageNext',page.page+1]]){
      const link=$(id),enabled=number>=1&&number<=page.pages;
      link.setAttribute('aria-disabled',String(!enabled));
      if(enabled)link.href=collectionHref(number);
      else link.removeAttribute('href');
    }
    $('pageNumbers').replaceChildren(...Array.from({length:page.pages},(_,index)=>{
      const number=index+1,b=el('a','page-number',number.toLocaleString(locale));b.href=collectionHref(number);
      b.setAttribute('aria-label',msg('pageNumber',{page:number}));
      if(number===page.page)b.setAttribute('aria-current','page');
      return b;
    }));
  }
  function updateFavoriteFilter(){const b=$('favoriteFilter');b.setAttribute('aria-pressed',String(state.favoritesOnly));b.classList.toggle('selected',state.favoritesOnly);}
  function updateFavorite(){
    const button=$(view==='home'?'homeFavorite':'favoriteTheme');
    const on=state.favorites.includes(view==='home'?homeTheme().id:state.themeId);
    button.setAttribute('aria-pressed',String(on));
    button.title=msg(on?'favorited':'favorite');
  }
  function header(){
    const t=current(),copy=themeCopy(t),timing=core.roleTiming(t,state.role);
    $('themeName').textContent=copy.name;
    showEnglishName($('themeEnglish'),copy);
    $('themeDescription').textContent=copy.description||copy.group;
    $('themeMeta').textContent=msg('timing',{count:roles.length,role:roleLabel(state.role),seconds:(timing.cycleMs/1000).toLocaleString(locale,{maximumFractionDigits:2}),frames:timing.frames});
    $('themeVersion').hidden=!t.version;
    if(t.version)$('themeVersion').textContent=msg('version',{version:t.version});
    document.documentElement.style.setProperty('--theme-accent',t.accent||'#7855ff');
    setDownload('downloadTheme',t);
    const installLink=$('installTheme');
    installLink.href=core.galleryHref('guide',{themeId:t.id});
    installLink.hidden=!t.download?.zip;
    updateFavorite();$('timeline').max=timing.frames-1;
  }
  function renderThemeTags(){setTags($('themeTags'),themeTags(current(),true));}
  function renderDetailTags(theme,role){
    setTags($('detailTags'),[...(rolesById.get(role)?.tags||[]).map(id=>makeTag(id)),...themeTags(theme,true)]);
  }
  function makeRoleCard(theme,r){
    const article=el('article','role-card');article.dataset.role=r.id;article.classList.toggle('selected',state.role===r.id);
    const label=roleLabel(r.id),english=i18n.role('en',r.id);
    const open=el('button','role-open');open.type='button';open.setAttribute('aria-label',msg('viewDetails',{role:label}));
    const stage=el('span','stage');const c=el('canvas');c.setAttribute('aria-hidden','true');stage.append(c);
    const title=el('span','role-title',label),englishTitle=el('small',null,english);englishTitle.lang='en';englishTitle.hidden=english===label;
    open.append(stage,title,englishTitle);open.onclick=()=>openDetail(r.id,open);
    const actions=el('div','role-actions');const info=roleInfo(theme,r.id);actions.append(...fileKinds(info));
    const tryButton=el('button','try-role');tryButton.append(icon('Arrow'),msg('tryShort'));tryButton.type='button';tryButton.dataset.cursor=r.id;tryButton.title=msg('tryRole',{role:label});tryButton.setAttribute('aria-label',tryButton.title);tryButton.setAttribute('aria-controls','playgroundPanel');
    tryButton.onclick=()=>enterTrial(r.id,roleReturn(r.id,'.try-role'));actions.append(tryButton);article.append(open,actions);
    const tags=el('div','tag-list role-tags');
    setTags(tags,(r.tags||[]).map(id=>makeTag(id,()=>{
      state.roleTag=state.roleTag===id?'':id;
      renderLibrary();
      $('roleTagFilterToggle').focus();
    })));
    article.insertBefore(tags,actions);
    targets.push({canvas:c,theme,role:r.id,size:()=>state.size});return article;
  }
  function renderLibrary(){
    const group=roles.filter(role=>!state.roleGroup||role.groupId===state.roleGroup);
    const ids=group.flatMap(role=>role.tags||[]);
    if(!ids.includes(state.roleTag))state.roleTag='';
    setTagOptions($('roleTagFilter'),ids,state.roleTag);
    refreshPickers();
    const matching=group.filter(role=>!state.roleTag||role.tags.includes(state.roleTag));
    targets=[];
    $('roleGrid').replaceChildren(...matching.map(role=>makeRoleCard(current(),role)));
    $('roleGridCount').textContent=msg('roleGridTotal',{count:matching.length});
    prepareTheme(current());lastPaint='';
  }
  function compareOptions(){for(const id of ['compareA','compareB']){const s=$(id);s.replaceChildren(...themes.map(t=>new Option(themeCopy(t).name,t.id)));} $('compareA').value=state.compareA;$('compareB').value=state.compareB;refreshPickers();}
  function renderCompare(){
    targets=[];const grid=$('compareGrid'),a=byId.get(state.compareA),b=byId.get(state.compareB);grid.replaceChildren();
    for(const r of roles){const row=el('div','compare-row');row.append(el('div','compare-role',roleLabel(r.id)));for(const t of [a,b]){const cell=el('div','compare-cell');const stage=el('div','stage');const c=el('canvas');c.setAttribute('aria-label',msg('comparisonPreview',{theme:themeCopy(t).name,role:roleLabel(r.id)}));stage.append(c);const links=el('div','compare-links');links.append(...fileKinds(roleInfo(t,r.id)));cell.append(stage,links);row.append(cell);targets.push({canvas:c,theme:t,role:r.id,size:()=>state.size});}grid.append(row);}
    prepareTheme(a);prepareTheme(b);lastPaint='';
  }
  function setTab(tab){
    if(tab!=='playground')trialReturn=null;
    else if(state.tab!==tab)trialReturn={tab:state.tab,selector:state.tab==='compare'?'#tabCompare':'#tabLibrary'};
    state.tab=tab;for(const t of ['library','compare','playground']){$(t+'Panel').hidden=tab!==t;const button=$('tab'+t[0].toUpperCase()+t.slice(1));button.classList.toggle('selected',tab===t);button.setAttribute('aria-selected',String(tab===t));button.tabIndex=tab===t?0:-1;}
    $('compareToggle').setAttribute('aria-pressed',String(tab==='compare'));
    syncSegment($('studio').querySelector('.view-tabs'));
    if(tab==='library')renderLibrary();else if(tab==='compare')renderCompare();else targets=[];lastPaint='';
    placeTrialBar();
  }
  function selectTheme(id){
    if(view!=='theme'||!byId.has(id))return;hidePointer(false);state.themeId=id;state.role='Arrow';state.elapsedMs=0;pointer.role='Arrow';pointer.themeId=id;state.compareA=id;$('compareA').value=id;
    if(state.compareB===id){state.compareB=themes.find(t=>t.id!==id)?.id||id;$('compareB').value=state.compareB;}
    trialSampleRole='Arrow';
    if(siteTrial)setSiteTrial({themeId:id,role:state.role,auto:state.autoRole});
    header();renderThemeTags();updatePageTitle();updateSpotlight();refreshPickers();if(state.tab==='compare')renderCompare();else if(state.tab==='library')renderLibrary();prepareTheme(current());save();
  }
  function setRole(role){if(!current().roles[role])return;state.role=role;pointer.role=role;document.querySelectorAll('.role-card').forEach(c=>c.classList.toggle('selected',c.dataset.role===role));header();updateTrials();lastPaint='';}
  function updateTrials(){
    const active=tryingCurrent();
    for(const button of $('roleTrials').children)button.setAttribute('aria-pressed',String(active&&!siteTrial.auto&&siteTrial.role===button.dataset.cursor));
    $('trialAuto').setAttribute('aria-pressed',String(active&&siteTrial.auto));
    $('trialAutoLabel').textContent=msg(active?'trialAuto':'heroTry');
    const status=active?msg(siteTrial.auto?'activeRole':'lockedRole',{role:roleLabel(trialRole())}):msg('trialOff');
    if($('trialRoleStatus').textContent!==status)$('trialRoleStatus').textContent=status;
  }
  function lockRole(role){
    state.autoRole=$('autoRole').checked=false;
    setRole(role);
    setSiteTrial({themeId:state.themeId,role,auto:false});
    save();
  }

  function trialRole(){return tryingCurrent()?(siteTrial.auto?trialSampleRole:siteTrial.role):state.role;}
  function enableAutomaticTrial(){
    state.autoRole=$('autoRole').checked=true;
    setSiteTrial({themeId:state.themeId,role:state.role,auto:true});
    save();
  }
  function roleReturn(role,action){return '#roleGrid [data-role="'+CSS.escape(role)+'"] '+action;}
  function enterTrial(role,selector){
    const previousTab=state.tab==='playground'?'library':state.tab;
    trialSampleRole=role||state.role;
    if(role)lockRole(role);else enableAutomaticTrial();
    revealPlayground(previousTab,selector);
  }
  function revealPlayground(previousTab,selector){
    setTab('playground');
    trialReturn={tab:previousTab,selector};
    hidePointer();
    $('playgroundTitle').focus({preventScroll:true});
    $('playgroundPanel').scrollIntoView({block:'start',behavior:'instant'});
  }

  function openDetail(role,focus){
    returnFocus=focus;const t=current(),info=t.roles[role];setRole(role);$('detailName').textContent=themeCopy(t).name+' · '+roleLabel(role);
    const [x,y]=info.hotspot;$('detailInfo').textContent=msg('detailHotspot',{x,y});
    updateDetailTrialLabel(role);
    renderDetailTags(t,role);
    for(const [id,file] of [['Animated',info.animated],['Static',info.static]]){$('detail'+id).hidden=!file;$('detail'+id).querySelector('dd').textContent=file?.split('/').at(-1)||'';}
    setDownload('downloadDetail',t);
    detailTarget={canvas:$('detailCanvas'),theme:t,role,size:()=>Math.min(state.size*2,256)};
    const dialog=$('roleDialog');
    if(siteTrial)dialog.append(pointerCanvas);
    dialog.showModal();placeTrialBar();$('closeDialog').focus();lastPaint='';
  }
  function updateDetailTrialLabel(role){$('tryDetailLabel').textContent=msg('tryRole',{role:roleLabel(role)});}
  function restoreTrialOverlay(){
    if(pointerCanvas.parentElement!==document.body)document.body.append(pointerCanvas);
    placeTrialBar();
  }
  function closeDetail(){
    const dialog=$('roleDialog');
    if(!dialog.open)return;
    dialog.close();
    restoreTrialOverlay();
  }
  $('closeDialog').onclick=closeDetail;
  $('tryDetail').onclick=()=>{
    if(!detailTarget)return;
    const role=detailTarget.role;
    returnFocus=null;
    closeDetail();
    enterTrial(role,roleReturn(role,'.role-open'));
  };
  $('roleDialog').addEventListener('close',()=>{
    restoreTrialOverlay();
    detailTarget=null;returnFocus?.focus();returnFocus=null;
  });
  $('roleDialog').addEventListener('click',e=>{if(e.target===$('roleDialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDetail();}});

  function hidePointer(clearInside=true){
    resetFollow();
    if(pointer.visible){
      pointer.visible=false;pointerCanvas.hidden=true;
      document.documentElement.classList.remove('site-cursor-active','custom-cursor-active','hero-cursor-active','home-cursor-active');
    }
    if(clearInside){pointer.inside=false;pointer.scope=null;}
  }
  function resolveRole(target){
    if(!(target instanceof Element))return'Arrow';
    const explicit=target.closest('[data-cursor]');if(explicit&&rolesById.has(explicit.dataset.cursor))return explicit.dataset.cursor;
    if(target.closest(':disabled,[aria-disabled="true"]'))return'No';
    if(target.closest('textarea,input:not([type=button]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=submit]),[contenteditable="true"]'))return'IBeam';
    if(target.closest('a,button,select,label,input[type=checkbox],input[type=range]'))return'Hand';
    return'Arrow';
  }
  function liveRole(){
    return siteTrial?(siteTrial.auto?pointer.role:siteTrial.role):state.role;
  }
  function resetFollow(){
    if(!follow)return;
    follow=null;
    pointerCanvas.style.transform='';
    pointerCanvas.style.transformOrigin='';
  }
  // The decoded ANI clock runs independently. Pivot only the live trial at
  // its exact click point so quick turns tug the artwork behind the pointer.
  function followMouse(theme,role,position){
    const playing=view==='home'?home.playing:state.playing;
    if((!Number.isInteger(theme.pressStep)&&!theme.tags?.includes('拟态可爱动物'))||reducedMotion.matches||!playing){
      resetFollow();
      return;
    }
    const now=performance.now();
    if(!follow||follow.theme!==theme||follow.role!==role){
      resetFollow();
      follow={theme,role,x:pointer.x,y:pointer.y,last:now,press:0,down:false};
    }
    const lag=Math.exp(-(now-follow.last)/85);
    follow.last=now;
    follow.x=pointer.x+(follow.x-pointer.x)*lag;
    follow.y=pointer.y+(follow.y-pointer.y)*lag;
    const drag=(follow.y-pointer.y)-(follow.x-pointer.x);
    const swivel=['Arrow','Help','Person','AppStarting','Hand','NWPen'].includes(role);
    let angle=swivel?Math.tanh(drag/65)*14:0;
    const dt=now-follow.press;
    let squeeze=0;
    if(follow.down)squeeze=0.15;
    else if(follow.press&&dt<430)squeeze=0.15*Math.cos(dt*.024)*Math.exp(-dt/118);
    // A held Festival pointer can be wound further by pulling it sideways.
    // Keep precision handles upright and never move the native contact point.
    if(follow.pull&&swivel){
      if(follow.down){
        const dx=pointer.x-follow.pull.x,dy=pointer.y-follow.pull.y;
        const distance=Math.hypot(dx,dy);
        follow.pull.bend=18*Math.tanh((dx-dy)/106);
        follow.pull.load=.12*Math.tanh(distance/110);
        // Full reach at 180 CSS pixels. Ignore natural mouse jitter near the click.
        follow.pull.travel=Math.max(0,Math.min(1,(distance-4)/176));
      }
      const spring=follow.down?1:Math.cos(dt*.025)*Math.exp(-dt/115);
      angle+=follow.pull.bend*spring;
      squeeze+=follow.pull.load*spring;
      if(!follow.down&&dt>640)follow.pull=null;
    }
    pointerCanvas.style.transformOrigin=(pointer.x-position.left)+'px '+(pointer.y-position.top)+'px';
    pointerCanvas.style.transform='rotate('+angle+'deg) scale('+(1+squeeze*.45)+','+(1-squeeze)+')';
  }
  function drawPointer(){
    if(!siteTrial||!pointer.inside||!finePointer()||document.visibilityState!=='visible'||!document.hasFocus()){hidePointer(false);return;}
    const t=byId.get(siteTrial.themeId),role=liveRole(),info=roleInfo(t,role),record=imageFor(info.atlas);
    if(!record.loaded||record.error){hidePointer(false);return;}
    const size=state.cursorSize,grid=info.nativeGrids?.[canvasPixels(size)];
    const p=core.cursorPosition(pointer.x,pointer.y,grid?.hotspot||info.hotspot,size,grid?.frameSize);
    const elapsed=view==='theme'&&t===current()?state.elapsedMs
      :view==='home'&&t===homeTheme()?home.elapsed
      :state.playing?(performance.now()-trialStart)*state.speed:0;
    followMouse(t,role,p);
    const timing=core.roleTiming(t,role);
    // Only the trial holds a wind-up pose. Preserve the decoded frame order,
    // per-step delays and playback speed when the user releases the button.
    if(follow&&Number.isInteger(t.pressStep)&&t.pressStep<timing.frames&&
       (follow.down||follow.launch)){
      // Some scenes have a second pose at peak extension. Scrub by distance
      // while held, then continue precisely from the last pose on release.
      const step=Number.isInteger(t.dragStep)&&t.dragStep<timing.frames
        ?t.pressStep+Math.round((t.dragStep-t.pressStep)*(follow.pull?.travel||0))
        :t.pressStep;
      const start=timing.durationsMs.slice(0,step).reduce((sum,ms)=>sum+ms,0);
      follow.offset=start-elapsed+1e-6;
      follow.launch=false;
    }
    const frame=core.frameAt(timing,elapsed+(follow?.offset||0));
    try{if(!draw(pointerCanvas,t,role,size,frame,false)){hidePointer(false);return;}}catch{hidePointer(false);return;}
    pointer.frame=frame;
    pointerCanvas.style.left=p.left+'px';pointerCanvas.style.top=p.top+'px';pointerCanvas.hidden=false;pointer.visible=true;pointer.themeId=t.id;pointer.left=p.left;pointer.top=p.top;
    document.documentElement.classList.add('site-cursor-active');
    document.documentElement.classList.toggle('custom-cursor-active',pointer.scope==='studio');
    document.documentElement.classList.toggle('hero-cursor-active',pointer.scope==='hero');
    document.documentElement.classList.toggle('home-cursor-active',pointer.scope==='home');
  }
  function updatePointerTarget(target){
    if(!target||!document.body.contains(target)&&target!==document.documentElement){hidePointer();return;}
    const scope=view==='home'?($('homeGesture').contains(target)?'home':null)
      :$('heroLab').contains(target)?'hero':$('studio').contains(target)?'studio':null;
    pointer.inside=true;pointer.scope=scope||'site';pointer.role=resolveRole(target);
    if(scope==='hero'&&tryingCurrent()&&siteTrial.auto)setHeroRole(pointer.role);
    drawPointer();
  }
  document.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'){hidePointer();return;}
    pointer.x=e.clientX;pointer.y=e.clientY;
    updatePointerTarget(e.target);
  },{passive:true});
  document.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'){hidePointer();return;}
    if(follow&&e.button===0){
      follow.down=true;
      if(follow.theme.tags?.includes('互动乐园')){
        follow.pull={x:e.clientX,y:e.clientY,bend:0,load:0};
      }
    }
  },{passive:true});
  function releasePress(e){
    if(!follow?.down||e.pointerType!=='mouse'||(e.type==='pointerup'&&e.button!==0))return;
    follow.down=false;
    follow.press=performance.now();
    follow.launch=e.type==='pointerup';
  }
  window.addEventListener('pointerup',releasePress,{passive:true});
  window.addEventListener('pointercancel',releasePress,{passive:true});
  document.addEventListener('pointerout',e=>{if(e.relatedTarget===null)hidePointer();});
  document.addEventListener('mouseleave',()=>hidePointer());
  document.addEventListener('pointerleave',()=>hidePointer());
  window.addEventListener('blur',()=>hidePointer());
  document.addEventListener('scroll',()=>{
    if(pointer.inside)updatePointerTarget(document.elementFromPoint(pointer.x,pointer.y));
  },{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden)hidePointer();});
  window.addEventListener('pagehide',()=>hidePointer());
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if($('roleDialog').open){e.preventDefault();closeDetail();}
      if(siteTrial)stopSiteTrial();
      if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
      return;
    }
    if(view!=='theme')return;
    if(e.code==='Space'&&(e.target===document.body||e.target===document.documentElement)){e.preventDefault();togglePlay();}
  });

  function updatePlayback(){
    const button=$('playPause'),action=msg(state.playing?'pauseAnimation':'playAnimation');
    button.setAttribute('aria-label',action);
    button.title=action;
    button.setAttribute('aria-pressed',String(!state.playing));
  }
  function togglePlay(){state.playing=!state.playing;last=performance.now();updatePlayback();}
  function seek(index){const t=core.roleTiming(current(),state.role),i=Math.max(0,Math.min(t.frames-1,Math.round(index)));state.elapsedMs=t.durationsMs.slice(0,i).reduce((a,b)=>a+b,0)+1e-6;state.playing=false;updatePlayback();lastPaint='';}
  function applyAppearance(){document.body.dataset.background=state.background;document.documentElement.style.setProperty('--custom-background',state.customColor);$('customColor').hidden=state.background!=='custom';lastPaint='';}
  function restoreControls(){for(const id of ['size','background','speed','cursorSize'])$(id).value=String(state[id]);for(const id of ['showHotspot','liveCursor','autoRole'])$(id).checked=state[id];$('customColor').value=state.customColor;refreshPickers();applyAppearance();updatePlayback();}
  $('search').addEventListener('input',e=>{state.query=e.target.value;resetCollectionPage();});
  $('appearance').onchange=e=>{document.documentElement.dataset.appearance=e.target.value;save();};
  function updateLanguage(){
    locale=effectiveLanguage();translatePage();updatePageTitle();updateStatus();
    if(view==='guide')renderGuideTheme();
    if(view==='home')renderHome();
    if(view==='collection'){renderTagFilters();renderThemeList();}
    if(view==='theme'){
      header();renderThemeTags();compareOptions();setTab(state.tab);renderTrials();
      if(detailTarget){
        renderDetailTags(detailTarget.theme,detailTarget.role);
        updateDetailTrialLabel(detailTarget.role);
      }
      updatePlayback();updateSpotlight();$('toast').hidden=true;
    }
    syncSiteTrial();
  }
  $('language').onchange=e=>{languagePreference=e.target.value;updateLanguage();save();};
  window.addEventListener('languagechange',()=>{if(languagePreference==='system')updateLanguage();});
  window.addEventListener('pageshow',e=>{
    if(!e.persisted)return;
    siteTrial=readSiteTrial();
    if(view==='theme'&&tryingCurrent()){
      state.autoRole=$('autoRole').checked=siteTrial.auto;
      setRole(siteTrial.role);
    }
    const shared=readPreferences();
    applyClickEffects(shared?.clickEffects!==false);
    state.favorites=core.safeSettings(shared,themes).favorites;
    languagePreference=$('language').value=entryLanguage(shared);
    const appearance=appearanceModes.includes(shared?.appearance)?shared.appearance:defaultAppearance;
    document.documentElement.dataset.appearance=$('appearance').value=appearance;
    if(effectiveLanguage()!==locale)updateLanguage();
    else {
      refreshPickers();
      if(view==='home')renderHome();
      if(view==='collection')renderThemeList();
      if(view==='theme')updateFavorite();
    }
    syncSiteTrial();
  });
  $('category').onchange=e=>{state.category=e.target.value;resetCollectionPage();};
  for(const name of facetNames)$(name+'Filter').onchange=e=>{
    state[name]=e.target.value;syncTagFilters();resetCollectionPage();
  };
  $('clearTagFilters').onclick=()=>{
    state.style='';state.subject='';
    syncTagFilters();resetCollectionPage();$('styleFilterToggle').focus();
  };
  $('roleGroupFilter').onchange=e=>{state.roleGroup=e.target.value;renderLibrary();};
  $('roleTagFilter').onchange=e=>{state.roleTag=e.target.value;renderLibrary();};
  $('favoriteFilter').onclick=()=>{state.favoritesOnly=!state.favoritesOnly;updateFavoriteFilter();resetCollectionPage();};
  $('favoriteTheme').onclick=$('homeFavorite').onclick=()=>{
    const id=view==='home'?homeTheme().id:state.themeId;
    const i=state.favorites.indexOf(id);
    if(i===-1)state.favorites.push(id);else state.favorites.splice(i,1);
    save();updateFavorite();
  };
  for(const id of ['size','speed','cursorSize'])$(id).onchange=e=>{state[id]=+e.target.value;save();lastPaint='';};
  $('background').onchange=e=>{state.background=e.target.value;applyAppearance();save();};
  $('customColor').oninput=e=>{state.customColor=e.target.value;applyAppearance();save();};
  $('showHotspot').onchange=e=>{state.showHotspot=e.target.checked;save();lastPaint='';};
  $('liveCursor').onchange=e=>{
    if(e.target.checked)setSiteTrial({themeId:state.themeId,role:state.role,auto:state.autoRole});
    else stopSiteTrial();
  };
  $('autoRole').onchange=e=>{
    state.autoRole=e.target.checked;
    if(tryingCurrent())setSiteTrial({themeId:state.themeId,role:state.role,auto:state.autoRole});
    else updateTrials();
    save();lastPaint='';
  };
  $('playPause').onclick=togglePlay;$('timeline').oninput=e=>seek(+e.target.value);
  $('stepBack').onclick=()=>{const t=core.roleTiming(current(),state.role);seek((core.frameAt(t,state.elapsedMs)-1+t.frames)%t.frames);};
  $('stepNext').onclick=()=>{const t=core.roleTiming(current(),state.role);seek((core.frameAt(t,state.elapsedMs)+1)%t.frames);};
  const tabs=['library','compare','playground'];
  for(const tab of tabs){
    const b=$('tab'+tab[0].toUpperCase()+tab.slice(1));
    b.onclick=()=>setTab(tab);
    b.onkeydown=e=>{
      const i=tabs.indexOf(tab);
      const next={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
      if(next===undefined)return;
      e.preventDefault();setTab(tabs[next]);document.querySelector('[role=tab][aria-selected=true]').focus();
    };
  }
  $('compareToggle').onclick=()=>{
    if(state.tab==='compare'){setTab('library');return;}
    setTab('compare');
    $('compareTitle').focus({preventScroll:true});
    $('comparePanel').scrollIntoView({block:'start',behavior:'instant'});
  };
  function swapComparison(){
    [state.compareA,state.compareB]=[state.compareB,state.compareA];
    $('compareA').value=state.compareA;$('compareB').value=state.compareB;
    refreshPickers();renderCompare();
  }
  for(const id of ['compareA','compareB'])$(id).onchange=e=>{
    const other=id==='compareA'?'compareB':'compareA';
    if(e.target.value===state[other])return swapComparison();
    state[id]=e.target.value;renderCompare();
  };
  $('swapCompare').onclick=swapComparison;
  $('resetPreferences').onclick=()=>{
    trialSampleRole='Arrow';
    Object.assign(state,core.safeSettings({themeId:state.themeId,favorites:state.favorites},themes));setRole('Arrow');state.elapsedMs=0;
    state.playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;hidePointer(false);
    document.documentElement.dataset.appearance=$('appearance').value=defaultAppearance;
    setSiteTrial(null);restoreControls();save();toast(msg('resetDone'));
  };

  function renderTrials(){
    $('roleTrials').replaceChildren(...roles.map(r=>{
      const b=el('button','role-trial',roleLabel(r.id));b.type='button';b.dataset.cursor=r.id;
      b.onclick=()=>{
        lockRole(r.id);
        if(finePointer())toast(msg('activeRole',{role:roleLabel(r.id)}));
        else{
          const preview=$('trialCanvas').closest('.trial-preview');
          const bounds=preview.getBoundingClientRect();
          if(bounds.top<0||bounds.bottom>innerHeight){
            $('playgroundTitle').focus({preventScroll:true});
            $('playgroundPanel').scrollIntoView({block:'start',behavior:'instant'});
          }
        }
      };
      return b;
    }));
    updateTrials();
  }
  function updateStatus(){
    const notice=$('loadStatus');
    notice.hidden=status!=='error';
    notice.textContent=notice.hidden?'':msg('loadingError');
  }
  function setHeroRole(role){
    if(hero.role===role)return;
    hero.role=role;
    $('heroRole').textContent=roleLabel(role);
    $('heroLab').dataset.role=role;
  }
  function updateSpotlight(){
    $('heroTheme').textContent=themeCopy(current()).name;
    $('heroLab').style.setProperty('--lab-accent',stageLight(current())[0]);
    $('heroRole').textContent=roleLabel(hero.role);
    const toggle=$('heroTryToggle');
    const active=tryingCurrent();
    toggle.setAttribute('aria-pressed',String(active));
    toggle.querySelector('[data-i18n]').textContent=msg(active?'heroStop':'heroTry');
    $('heroStatus').textContent=active&&!siteTrial.auto
      ? msg('lockedRole',{role:roleLabel(siteTrial.role)})
      : msg(finePointer()?(active?'heroActive':'heroIdle'):'heroTouch');
  }
  function setupHero(){
    $('heroTryToggle').onclick=()=>{
      if(tryingCurrent()){stopSiteTrial();return;}
      if(pointer.scope==='hero')setHeroRole(pointer.role);
      enableAutomaticTrial();
    };
    for(const id of ['heroInput','heroLink','heroPrecision']){
      const sample=$(id);
      sample.dataset.heroRole=sample.dataset.cursor;
      const showSample=()=>setHeroRole(sample.dataset.heroRole);
      sample.addEventListener('focus',showSample);
      sample.addEventListener('click',showSample);
    }
  }

  function setupSampleDrag(target,read,apply,grip=target){
    let start=null;
    target.setAttribute('aria-keyshortcuts','ArrowUp ArrowRight ArrowDown ArrowLeft');
    target.addEventListener('pointerdown',e=>{
      if(start||e.button!==0||!e.isPrimary)return;
      // Keep the rest of the resize sample available for touch scrolling.
      if(e.pointerType!=='mouse'&&!grip.contains(e.target))return;
      const {x,y}=read();
      start={id:e.pointerId,x:x-e.clientX,y:y-e.clientY};
      target.setPointerCapture(e.pointerId);
      target.classList.add('dragging');
      target.focus({preventScroll:true});
      e.preventDefault();
    });
    target.addEventListener('pointermove',e=>{
      if(start?.id===e.pointerId)apply(start.x+e.clientX,start.y+e.clientY);
    });
    function end(e){
      if(!start||(e.pointerId!==undefined&&e.pointerId!==start.id))return;
      const {id}=start;
      start=null;
      target.classList.remove('dragging');
      if(target.hasPointerCapture(id))target.releasePointerCapture(id);
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'])target.addEventListener(event,end);
    window.addEventListener('blur',end);
    target.addEventListener('keydown',e=>{
      if(e.key==='Escape')end(e);
      if(start||e.ctrlKey||e.altKey||e.metaKey)return;
      const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(!delta)return;
      e.preventDefault();
      const {x,y}=read(),step=e.shiftKey?1:8;
      apply(x+step*delta[0],y+step*delta[1]);
    });
  }

  function setupPlayground(){
    $('tryTheme').onclick=()=>enterTrial(null,'#tryTheme');
    $('returnFromTrial').onclick=()=>{
      const {tab,selector}=trialReturn||{tab:'library',selector:'#tabLibrary'};
      setTab(tab);
      const target=document.querySelector(selector)||$('tabLibrary');
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'nearest',behavior:'instant'});
    };
    $('trialAuto').onclick=()=>{
      if(tryingCurrent()&&siteTrial.auto)lockRole(trialSampleRole);
      else enableAutomaticTrial();
    };
    const samples=$('playgroundSamples');
    const sampleRole=e=>{
      const role=resolveRole(e.target);
      if(role===trialSampleRole)return;
      trialSampleRole=role;
      if(siteTrial?.auto)updateTrials();
    };
    for(const event of ['pointermove','pointerdown','focusin'])samples.addEventListener(event,sampleRole,{passive:true});
    $('demoLink').onclick=()=>toast(msg('linkResponded'));
    const board=$('precisionBoard');board.addEventListener('click',e=>{const r=board.getBoundingClientRect(),m=$('precisionMarker');m.style.left=(e.detail?e.clientX-r.left:r.width/2)+'px';m.style.top=(e.detail?e.clientY-r.top:r.height/2)+'px';m.hidden=false;});
    const drag=$('dragTarget'),room=drag.parentElement,hint=room.querySelector('p');
    const offset={x:0,y:0};
    function moveBlock(x,y){
      if(!room.clientWidth)return;
      offset.x=Math.max(0,Math.min(x,room.clientWidth-drag.offsetWidth-2*drag.offsetLeft));
      offset.y=Math.max(0,Math.min(y,hint.offsetTop-drag.offsetTop-drag.offsetHeight-8));
      drag.style.transform=`translate(${offset.x}px,${offset.y}px)`;
    }
    setupSampleDrag(drag,()=>offset,moveBlock);
    const bounds=new ResizeObserver(()=>moveBlock(offset.x,offset.y));
    for(const element of [room,drag,hint])bounds.observe(element);

    const box=samples.querySelector('.resize-demo'),grip=el('span','resize-grip');
    grip.setAttribute('aria-hidden','true');
    box.append(grip);
    setupSampleDrag(box,()=>{
      const {width,height}=box.getBoundingClientRect();
      return {x:width,y:height};
    },(x,y)=>{
      box.style.width=Math.max(0,x)+'px';
      box.style.height=Math.max(0,y)+'px';
    },grip);
    renderTrials();
  }

  function animate(now){
    const dt=Math.min(120,Math.max(0,now-last));last=now;if(state.playing&&!document.hidden)state.elapsedMs+=dt*state.speed;
    const t=current(),timing=core.roleTiming(t,state.role),frame=core.frameAt(timing,state.elapsedMs);
    const targetFrames=targets.map(target=>core.frameAt(core.roleTiming(target.theme,target.role),state.elapsedMs));
    const detailFrame=detailTarget?core.frameAt(core.roleTiming(detailTarget.theme,detailTarget.role),state.elapsedMs):null;
    const sampleRole=state.tab==='playground'?trialRole():null;
    const trialTheme=t;
    const trialFrame=sampleRole?core.frameAt(core.roleTiming(trialTheme,sampleRole),state.elapsedMs):null;
    const signature=[state.tab,state.themeId,state.role,frame,state.size,state.showHotspot,state.background,state.compareA,state.compareB,detailTarget?.role,detailFrame,trialTheme.id,sampleRole,trialFrame,...targetFrames].join('|');
    if(signature!==lastPaint){
      targets.forEach((target,i)=>draw(target.canvas,target.theme,target.role,target.size(),targetFrames[i]));
      if(detailTarget)draw(detailTarget.canvas,detailTarget.theme,detailTarget.role,detailTarget.size(),detailFrame);
      if(sampleRole)draw($('trialCanvas'),trialTheme,sampleRole,64,trialFrame);
      $('timeline').value=frame;$('frameLabel').textContent=`${String(frame+1).padStart(2,'0')} / ${timing.frames}`;lastPaint=signature;
    }
    if(spotlightVisible){
      const frame=core.frameAt(core.roleTiming(t,hero.role),state.elapsedMs);
      const heroSignature=t.id+'|'+hero.role+'|'+frame;
      if(heroSignature!==spotlightFrame&&draw($('spotlightCanvas'),t,hero.role,236,frame,false))spotlightFrame=heroSignature;
    }
    drawPointer();
    const studioRole=liveRole();
    const pointerText=state.liveCursor?(finePointer()?msg('pointerActive',{role:roleLabel(studioRole)}):msg('pointerTouch')):msg('pointerNative');
    if($('pointerStatusText').textContent!==pointerText)$('pointerStatusText').textContent=pointerText;
    requestAnimationFrame(animate);
  }
  window.cursorGallery={get state(){return state;},ready,selectTheme,setRole,snapshot(){return{view,themeId:state.themeId,role:pointer.visible&&pointer.scope==='studio'&&siteTrial?.auto?pointer.role:state.role,frame:core.frameAt(core.roleTiming(current(),state.role),state.elapsedMs),playing:state.playing,size:state.size,speed:state.speed,liveCursor:state.liveCursor,cursorSize:state.cursorSize,autoRole:state.autoRole,tab:state.tab,siteTrial:siteTrial&&{...siteTrial},pointer:{...pointer,hoverRole:pointer.role,role:liveRole()},exhibit:{themeId:homeTheme().id,role:home.role,playing:home.playing,trial:!!siteTrial,fullscreen:home.fullscreen}};}};
  updatePageTitle();updateStatus();
  document.documentElement.style.setProperty('--theme-accent',(guideTheme||current()).accent||'#7855ff');
  if(view==='home'){
    renderHome();setupHome();setupHomeAtmosphere();clearCursorBursts=setupCursorBursts();animateHome();
  }else if(view==='collection'){
    setupCategorySegments();
    reducedMotion.addEventListener('change',()=>{
      if(reducedMotion.matches)for(const img of $('themeList').querySelectorAll('.theme-thumb'))
        for(const animation of img.getAnimations())animation.cancel();
    });
    $('search').value=state.query;$('category').value=state.category;
    updateFavoriteFilter();renderTagFilters();renderThemeList();resolveReady();
  }else if(view==='theme'){
    $('roleFilters').hidden=!roles.some(role=>role.groupId);
    compareOptions();restoreControls();header();renderThemeTags();setupPlayground();setupHero();
    updateSpotlight();save();
    const spotlight=$('spotlight');
    spotlight.disabled=false;spotlight.onclick=()=>{
      const controls=$('previewControls');controls.focus({preventScroll:true});controls.scrollIntoView({block:'start'});
    };
    const observer=new IntersectionObserver(([entry])=>{spotlightVisible=entry.isIntersecting;});
    observer.observe(spotlight);
    if(route.tryRole&&!history.state?.enteredTrial){
      history.replaceState({...history.state,enteredTrial:true},'');
      enterTrial(route.tryRole,'#tryTheme');
    }else if(route.tryRole&&siteTrial?.themeId===state.themeId){
      trialSampleRole=siteTrial.role;
      revealPlayground('library','#tryTheme');
    }else{
      setTab('library');
    }
    // A direct trial needs its selected role and the studio spotlight first.
    // Opening the role library or comparison still prepares its full set.
    const initialAssets=state.tab==='playground'
      ? Promise.all([...new Set([trialRole(),'Arrow'])].map(role=>imageFor(roleInfo(current(),role).atlas).promise))
      : prepareTheme(current());
    initialAssets.then(()=>resolveReady());
    requestAnimationFrame(animate);
  }else resolveReady();
  syncSiteTrial();
  setupSegments();
  setupControlLight();
})();
