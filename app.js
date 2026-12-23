(function(){
  "use strict";
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector));
  const views = ["home","practices","help"];

  function readJSON(key, fallback){
    try{
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    }catch(error){ return fallback; }
  }
  function writeJSON(key, value){
    try{ localStorage.setItem(key, JSON.stringify(value)); }
    catch(error){}
  }

  function showView(name){
    if(!views.includes(name)) return;
    views.forEach(view=>{
      const section=$("#view-"+view);
      if(!section) return;
      const active=view===name;
      section.hidden=!active;
      section.classList.toggle("active",active);
    });
    $$("[data-nav]").forEach(button=>{
      const active=button.dataset.nav===name;
      button.classList.toggle("active",active);
      if(active) button.setAttribute("aria-current","page");
      else button.removeAttribute("aria-current");
    });
    window.scrollTo({top:0,behavior:"smooth"});
  }
  $$("[data-nav]").forEach(button=>button.addEventListener("click",()=>showView(button.dataset.nav)));
  $$("[data-go]").forEach(button=>button.addEventListener("click",event=>{
    if(button.tagName==="A") event.preventDefault();
    showView(button.dataset.go);
  }));

  let toastTimer;
  function toast(message){
    const element=$("#toast");
    element.textContent=message;
    element.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer=window.setTimeout(()=>element.classList.remove("show"),2200);
  }
  $$("[data-toast]").forEach(button=>button.addEventListener("click",()=>toast(button.dataset.toast)));

  function copyText(text, successMsg){
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(()=>toast(successMsg)).catch(()=>fallbackCopy(text,successMsg));
    }else{
      fallbackCopy(text,successMsg);
    }
  }
  function fallbackCopy(text, successMsg){
    const area=document.createElement("textarea");
    area.value=text;
    area.style.position="fixed";
    area.style.opacity="0";
    document.body.appendChild(area);
    area.select();
    try{document.execCommand("copy");toast(successMsg);}
    catch(error){toast("Не удалось скопировать");}
    area.remove();
  }

  // ===== Library: Favorites & Recent (program-21 strictly excluded) =====
  const NON_COLLECTIBLE_IDS = new Set(["program-21"]);
  const practiceCatalog={
    "program-21":{title:"21 день вместе",type:"Программа",dialog:"program-dialog"},
    "habit-rituals":{title:"Маленькие ритуалы",type:"Привычки",dialog:"habits-dialog"},
    "habit-tea":{title:"Чай или завтрак вместе",type:"Привычки",dialog:"habits-dialog"},
    "habit-walk":{title:"Короткая прогулка вдвоём",type:"Привычки",dialog:"habits-dialog"},
    "habit-talk":{title:"Разговор о хорошем",type:"Привычки",dialog:"habits-dialog"},
    "habit-weekend":{title:"Общий план на выходные",type:"Привычки",dialog:"habits-dialog"},
    "exercise-listening":{title:"Услышать и понять",type:"Упражнение",dialog:"exercise-dialog"},
    "quiz-communication":{title:"Как нам удобнее договариваться?",type:"Мини-тест",dialog:"quiz-dialog",quiz:"communication"},
    "quiz-support":{title:"Что для нас значит поддержка?",type:"Мини-тест",dialog:"quiz-dialog",quiz:"support"},
    "card-deck":{title:"Карточки и вопросы",type:"Карточки",dialog:"card-deck-dialog"},
    "short-materials":{title:"Короткие материалы",type:"Материалы",dialog:"material-dialog"},
    "daily-question":{title:"Вопрос дня",type:"Вопрос дня",dialog:"question-dialog"}
  };
  function isCollectible(id){
    return Boolean(practiceCatalog[id]) && !NON_COLLECTIBLE_IDS.has(id);
  }
  let favoriteIds=Array.from(new Set((readJSON("vmeste:favorites",[])||[]).filter(id=>typeof id==="string" && isCollectible(id))));
  let recentIds=Array.from(new Set((readJSON("vmeste:recent",[])||[]).filter(id=>typeof id==="string" && isCollectible(id))));
  writeJSON("vmeste:favorites",favoriteIds);
  writeJSON("vmeste:recent",recentIds);
  let collectionTab="favorites";

  function syncFavoriteButtons(){
    $$("[data-favorite-item]").forEach(button=>{
      const id=button.dataset.favoriteItem;
      if(!isCollectible(id)) return;
      const saved=favoriteIds.includes(id);
      button.setAttribute("aria-pressed",saved?"true":"false");
      button.classList.toggle("is-saved",saved);
      const icon=button.querySelector(".i");
      if(icon) icon.textContent=saved?"bookmark_added":"bookmark_add";
      button.setAttribute("aria-label",saved?"Убрать из подборки":"Добавить в подборку");
    });
    const count=$("#favorites-total");
    if(count) count.textContent=String(favoriteIds.length);
    [
      {el:$("#deck-save-card"),id:"card-deck"},
      {el:$("#material-save-card"),id:"short-materials"}
    ].forEach(({el,id})=>{
      if(!el) return;
      const saved=favoriteIds.includes(id);
      el.setAttribute("aria-pressed",saved?"true":"false");
      el.classList.toggle("is-saved",saved);
      el.querySelector(".i").textContent=saved?"bookmark_added":"bookmark_add";
      el.querySelector("span:last-child").textContent=saved?"В «Моей подборке»":"Сохранить в «Мою подборку»";
    });
  }
  function renderCollection(){
    const list=$("#collection-list");
    if(!list) return;
    const ids=(collectionTab==="favorites"?favoriteIds:recentIds).filter(isCollectible);
    list.replaceChildren();
    $("#collection-tab-favorites").classList.toggle("active",collectionTab==="favorites");
    $("#collection-tab-recent").classList.toggle("active",collectionTab==="recent");
    $("#collection-tab-favorites").setAttribute("aria-selected",collectionTab==="favorites"?"true":"false");
    $("#collection-tab-recent").setAttribute("aria-selected",collectionTab==="recent"?"true":"false");
    if(!ids.length){
      const empty=document.createElement("div");
      empty.className="collection-empty";
      const icon=document.createElement("span");
      icon.className="i";
      icon.textContent=collectionTab==="favorites"?"bookmark_border":"history";
      const title=document.createElement("b");
      title.textContent=collectionTab==="favorites"?"Пока пусто":"История пока пуста";
      const hint=document.createElement("p");
      hint.textContent=collectionTab==="favorites"?"Нажмите на закладку на карточке практики, чтобы сохранить её здесь.":"Открытые практики появятся здесь автоматически.";
      empty.append(icon,title,hint);
      list.append(empty);
      return;
    }
    ids.forEach(id=>{
      const item=practiceCatalog[id];
      const row=document.createElement("div");
      row.className="collection-item-row";
      const button=document.createElement("button");
      button.type="button";
      button.className="collection-item";
      const copy=document.createElement("span");
      copy.className="collection-item-copy";
      const type=document.createElement("small");
      type.textContent=item.type;
      const title=document.createElement("b");
      title.textContent=item.title;
      copy.append(type,title);
      const arrow=document.createElement("span");
      arrow.className="i";
      arrow.textContent="chevron_right";
      button.append(copy,arrow);
      button.addEventListener("click",()=>{
        $("#collection-dialog").close();
        if(item.quiz) startQuiz(item.quiz);
        else openDialog(item.dialog);
      });
      row.append(button);
      if(collectionTab==="favorites"){
        const removeBtn=document.createElement("button");
        removeBtn.type="button";
        removeBtn.className="collection-remove";
        removeBtn.setAttribute("aria-label","Убрать из подборки");
        removeBtn.innerHTML='<span class="i tiny">close</span>';
        removeBtn.addEventListener("click",()=>toggleFavorite(id));
        row.append(removeBtn);
      }
      list.append(row);
    });
  }
  function toggleFavorite(id){
    if(!isCollectible(id)){
      toast("Программа «21 день вместе» доступна отдельно.");
      return;
    }
    const adding=!favoriteIds.includes(id);
    favoriteIds=adding?[id,...favoriteIds]:favoriteIds.filter(item=>item!==id);
    writeJSON("vmeste:favorites",favoriteIds);
    syncFavoriteButtons();
    if($("#collection-dialog")?.open) renderCollection();
    toast(adding?"Добавлено в «Мою подборку»":"Убрано из «Моей подборки»");
  }
  function rememberRecent(id){
    if(!isCollectible(id)) return;
    recentIds=[id,...recentIds.filter(item=>item!==id)].slice(0,12);
    writeJSON("vmeste:recent",recentIds);
  }
  $$("[data-favorite-item]").forEach(button=>button.addEventListener("click",event=>{
    event.stopPropagation();
    toggleFavorite(button.dataset.favoriteItem);
  }));
  $("#deck-save-card")?.addEventListener("click",()=>toggleFavorite("card-deck"));
  $("#material-save-card")?.addEventListener("click",()=>toggleFavorite("short-materials"));
  $$("[data-collection-tab]").forEach(button=>button.addEventListener("click",()=>{
    collectionTab=button.dataset.collectionTab;
    renderCollection();
  }));
  $("#collection-open")?.addEventListener("click",()=>{
    collectionTab="favorites";
    renderCollection();
  });
  syncFavoriteButtons();

  function openDialog(id){
    const dialog=$("#"+id);
    if(dialog && typeof dialog.showModal==="function") dialog.showModal();
    const entry=Object.entries(practiceCatalog).find(([,item])=>item.dialog===id && !item.quiz);
    if(entry) rememberRecent(entry[0]);
  }
  $$("[data-open]").forEach(button=>button.addEventListener("click",()=>openDialog(button.dataset.open)));
  $$("[data-close]").forEach(button=>button.addEventListener("click",()=>{
    const dialog=$("#"+button.dataset.close);
    if(dialog) dialog.close();
  }));
  $$("dialog").forEach(dialog=>dialog.addEventListener("click",event=>{
    if(event.target===dialog) dialog.close();
  }));

  // ===== Onboarding =====
  const ONBOARDING_KEY = "vmeste:onboarding-done";
  const PAIR_DURATION_KEY = "vmeste:pair-duration";
  const onboardingSteps = [
    {
      kicker:"ЗНАКОМСТВО",
      title:"Вместе — пространство для двоих",
      description:"Короткие идеи, практики и поддержка, чтобы беречь тепло и спокойно говорить о важном.",
      ico:"#ico-care",
      theme:"onboarding-theme-welcome",
      note:"Весь функционал приложения бесплатный и реализован партнёрами проекта.",
      exampleLabel:"ТРИ РАЗДЕЛА",
      exampleText:"Главное · Практики · Помощь"
    },
    {
      kicker:"РАЗДЕЛ 1 ИЗ 3",
      title:"Главное",
      description:"Ежедневные идеи и простые задания на сегодня — чтобы находить время друг для друга.",
      ico:"#ico-sun",
      theme:"onboarding-theme-home",
      exampleLabel:"НАПРИМЕР",
      exampleText:"Прогулка 30 минут + вопрос дня"
    },
    {
      kicker:"РАЗДЕЛ 2 ИЗ 3",
      title:"Практики",
      description:"Упражнения, темы для разговора, карточки, мини-тесты и программа «21 день вместе».",
      ico:"#ico-cards",
      theme:"onboarding-theme-practices",
      exampleLabel:"НАПРИМЕР",
      exampleText:"«Какие дела даются тебе тяжелее всего?»"
    },
    {
      kicker:"РАЗДЕЛ 3 ИЗ 3",
      title:"Помощь",
      description:"Пошаговые разборы сложных ситуаций, материалы и отдельный блок экстренной поддержки.",
      ico:"#ico-shield",
      theme:"onboarding-theme-help",
      exampleLabel:"МАРШРУТ",
      exampleText:"Ситуация → шаги → материалы → специалист"
    }
  ];
  let onboardingIndex=0;
  const onboardingDialog=$("#onboarding-dialog");
  function renderOnboarding(){
    const step=onboardingSteps[onboardingIndex];
    const dots=$("#onboarding-dots");
    dots.replaceChildren();
    onboardingSteps.forEach((_,idx)=>{
      const dot=document.createElement("span");
      dot.className="onboarding-dot"+(idx===onboardingIndex?" active":"");
      dots.append(dot);
    });
    const visual=$("#onboarding-visual");
    visual.className="onboarding-visual "+step.theme;
    const useEl=$("#onboarding-svg use");
    if(useEl) useEl.setAttribute("href",step.ico);
    $("#onboarding-kicker").textContent=step.kicker;
    $("#onboarding-title").textContent=step.title;
    $("#onboarding-description").textContent=step.description;
    const noteEl=$("#onboarding-note");
    if(noteEl){
      if(step.note){
        noteEl.textContent=step.note;
        noteEl.hidden=false;
      }else{
        noteEl.textContent="";
        noteEl.hidden=true;
      }
    }
    const setupEl=$("#onboarding-setup");
    if(setupEl){
      setupEl.hidden=onboardingIndex!==0;
      if(onboardingIndex===0) syncPairDurationUI();
    }
    const example=$("#onboarding-example");
    example.replaceChildren();
    const exLabel=document.createElement("small");
    exLabel.textContent=step.exampleLabel;
    const exText=document.createElement("b");
    exText.textContent=step.exampleText;
    example.append(exLabel,exText);
    const prevBtn=$("#onboarding-prev");
    prevBtn.style.visibility=onboardingIndex===0?"hidden":"visible";
    $("#onboarding-next").innerHTML=onboardingIndex===onboardingSteps.length-1
      ?'Начать <span class="i tiny">check</span>'
      :'Далее <span class="i tiny">arrow_forward</span>';
  }
  function completeOnboarding(){
    try{localStorage.setItem(ONBOARDING_KEY,"1");}catch(error){}
    if(onboardingDialog?.open) onboardingDialog.close();
  }
  function openOnboarding(startAt=0){
    onboardingIndex=startAt;
    renderOnboarding();
    if(onboardingDialog && typeof onboardingDialog.showModal==="function") onboardingDialog.showModal();
  }
  $("#onboarding-prev")?.addEventListener("click",()=>{if(onboardingIndex>0){onboardingIndex--;renderOnboarding();}});
  $("#onboarding-next")?.addEventListener("click",()=>{if(onboardingIndex<onboardingSteps.length-1){onboardingIndex++;renderOnboarding();}else completeOnboarding();});
  $("#onboarding-skip")?.addEventListener("click",completeOnboarding);
  function getSavedPairDuration(){
    try{return localStorage.getItem(PAIR_DURATION_KEY)||"";}catch(error){return "";}
  }
  function syncPairDurationUI(){
    const saved=getSavedPairDuration();
    document.querySelectorAll(".onboarding-duration-pill").forEach((pill)=>{
      const active=pill.dataset.duration===saved;
      pill.classList.toggle("active",active);
      pill.setAttribute("aria-pressed",active?"true":"false");
    });
  }
  $("#onboarding-duration-group")?.addEventListener("click",(event)=>{
    const pill=event.target.closest(".onboarding-duration-pill");
    if(!pill) return;
    const value=pill.dataset.duration||"";
    try{localStorage.setItem(PAIR_DURATION_KEY,value);}catch(error){}
    syncPairDurationUI();
  });
  $("#onboarding-has-child")?.addEventListener("click",()=>{
    const note=$("#onboarding-child-note");
    if(!note) return;
    note.classList.remove("pulse");
    void note.offsetWidth;
    note.classList.add("pulse");
  });
  syncPairDurationUI();
  $("#onboarding-replay")?.addEventListener("click",()=>openOnboarding(0));
  onboardingDialog?.addEventListener("cancel",()=>{try{localStorage.setItem(ONBOARDING_KEY,"1");}catch(error){}});

  // ===== Unified "Задания на сегодня" + persisted daily question =====
  const taskChecks=$$(".today-check");
  let savedTasks=readJSON("vmeste:today-tasks",{});
  if(!savedTasks || typeof savedTasks!=="object") savedTasks={};
  taskChecks.forEach(input=>{
    if(savedTasks[input.dataset.taskId]) input.checked=true;
  });
  let savedDailyQ=readJSON("vmeste:daily-question",{mine:"",partner:"",answered:false});
  if(!savedDailyQ || typeof savedDailyQ!=="object") savedDailyQ={mine:"",partner:"",answered:false};

  function updateToday(){
    const total=taskChecks.length+1;
    const count=taskChecks.filter(input=>input.checked).length+(savedDailyQ.answered?1:0);
    $("#today-count").textContent=count+"/"+total;
    $("#today-ring").style.setProperty("--progress",(count/total*360)+"deg");
    const doneAll=count===total;
    $("#today-celebration").hidden=!doneAll;
    $("#today-subtitle").textContent=doneAll?"Сегодня всё получилось":"Три коротких дела и вопрос для разговора";
    const qRow=$("#today-question-row");
    const qBadge=$("#today-question-badge");
    const qHint=$("#today-question-hint");
    const qBtn=$("#today-question-btn");
    if(qRow) qRow.classList.toggle("is-answered",Boolean(savedDailyQ.answered));
    if(qBadge) qBadge.textContent=savedDailyQ.answered?"Вопрос дня · отвечено":"Вопрос дня";
    if(qHint) qHint.textContent=savedDailyQ.answered?"Ваш ответ сохранён на этом устройстве.":"Личные заметки — делитесь, когда захотите.";
    if(qBtn) qBtn.innerHTML=savedDailyQ.answered
      ?'Посмотреть ответ <span class="i tiny">arrow_forward</span>'
      :'Ответить <span class="i tiny">arrow_forward</span>';
  }
  taskChecks.forEach(input=>input.addEventListener("change",()=>{
    savedTasks[input.dataset.taskId]=input.checked;
    writeJSON("vmeste:today-tasks",savedTasks);
    updateToday();
    const count=taskChecks.filter(i=>i.checked).length+(savedDailyQ.answered?1:0);
    if(count===taskChecks.length+1) toast("Все задания на сегодня выполнены ♥");
  }));

  function showDailyQuestionView(){
    if(savedDailyQ.answered && savedDailyQ.mine){
      $("#answer-my-step").hidden=true;
      $("#answer-partner-step").hidden=true;
      $("#answer-complete-step").hidden=false;
      $("#answer-step-dot-1").classList.add("active");
      $("#answer-step-dot-2").classList.toggle("active",Boolean(savedDailyQ.partner));
      $("#answer-complete-title").textContent=savedDailyQ.partner?"Оба ответа сохранены":"Ваш ответ сохранён";
      $("#answer-complete-description").textContent=savedDailyQ.partner?"Можно сравнить и обсудить в спокойный момент.":"Можно пригласить партнёра ответить позже.";
      $("#daily-my-answer-preview").textContent=savedDailyQ.mine;
      $("#daily-partner-preview-card").hidden=!savedDailyQ.partner;
      $("#daily-partner-answer-preview").textContent=savedDailyQ.partner||"";
    }else{
      $("#daily-answer").value=savedDailyQ.mine||"";
      $("#partner-daily-answer").value=savedDailyQ.partner||"";
      $("#answer-my-step").hidden=false;
      $("#answer-partner-step").hidden=true;
      $("#answer-complete-step").hidden=true;
      $("#answer-step-dot-1").classList.add("active");
      $("#answer-step-dot-2").classList.remove("active");
    }
  }
  $("#today-question-btn")?.addEventListener("click",showDailyQuestionView);
  $("#save-my-daily-answer")?.addEventListener("click",()=>{
    const mine=$("#daily-answer").value.trim();
    if(!mine){toast("Напишите пару слов");return;}
    savedDailyQ.mine=mine;
    $("#answer-my-step").hidden=true;
    $("#answer-partner-step").hidden=false;
    $("#answer-step-dot-2").classList.add("active");
    $("#partner-daily-answer").focus();
  });
  $("#keep-own-daily-answer")?.addEventListener("click",()=>{
    if(!savedDailyQ.mine) return;
    savedDailyQ.partner="";
    savedDailyQ.answered=true;
    writeJSON("vmeste:daily-question",savedDailyQ);
    showDailyQuestionView();
    updateToday();
    toast("Ответ сохранён");
  });
  $("#save-both-daily-answers")?.addEventListener("click",()=>{
    const partner=$("#partner-daily-answer").value.trim();
    if(!partner){toast("Добавьте ответ партнёра или сохраните свой");return;}
    savedDailyQ.partner=partner;
    savedDailyQ.answered=true;
    writeJSON("vmeste:daily-question",savedDailyQ);
    showDailyQuestionView();
    updateToday();
    toast("Оба ответа сохранены ♥");
  });
  $("#edit-daily-answer")?.addEventListener("click",()=>{
    savedDailyQ.answered=false;
    showDailyQuestionView();
  });

  // ===== Stories with swipe & working action CTA =====
  const stories=[
    {kind:"ИДЕЯ · 1 МИН",title:"Маленькие знаки заботы",text:"Ценность заботы — в регулярности и искренности, а не в размере жеста. Делайте небольшие знаки внимания без ожидания немедленной «ответной услуги».",ico:"#ico-care",theme:"story-feature",ctaLabel:"Открыть «Маленькие ритуалы»",ctaAction:()=>openDialog("habits-dialog")},
    {kind:"СОВЕТ",title:"Слышать друг друга",text:"Признать чувства партнёра — не значит согласиться с каждым его выводом. Сначала покажите, что слышите переживание, и только потом обсуждайте решения.",ico:"#ico-listen",theme:"story-lilac",ctaLabel:"Попробовать упражнение",ctaAction:()=>openDialog("exercise-dialog")},
    {kind:"ПРАКТИКА",title:"Время только для нас",text:"Качественное время не требует больших денег или часов. Хватит короткого регулярного внимания вдвоём — без острых бытовых или финансовых споров.",ico:"#ico-sun",theme:"story-peach",ctaLabel:"Выбрать тему разговора",ctaAction:()=>{showView("practices");openTopicPrompt("Совместные планы");}},
    {kind:"МЫСЛЬ ДНЯ",title:"Бережные границы",text:"Границы — это не эмоциональный уход и не молчание. Если вы устали или перегружены, прямо скажите об этом и назовите время, когда вернётесь к разговору.",ico:"#ico-leaf",theme:"story-green",ctaLabel:"Вопросы о границах",ctaAction:()=>{showView("practices");openTopicPrompt("Личные границы");}}
  ];
  let storyIndex=0;
  function renderStory(){
    const story=stories[storyIndex];
    $("#story-kind").textContent=story.kind;
    $("#story-heading").textContent=story.title;
    $("#story-description").textContent=story.text;
    const useEl=$("#story-svg use");
    if(useEl) useEl.setAttribute("href",story.ico);
    $("#story-modal-surface").className="story-modal-surface "+story.theme;
    $("#story-progress-bar").style.width=((storyIndex+1)/stories.length*100)+"%";
    $("#story-prev").disabled=storyIndex===0;
    $("#story-prev").style.opacity=storyIndex===0?".4":"1";
    $("#story-next").innerHTML=storyIndex===stories.length-1 ? "Готово" : 'Дальше <span class="i tiny">arrow_forward</span>';
    const cta=$("#story-cta");
    if(cta){
      cta.hidden=!story.ctaLabel;
      cta.textContent=story.ctaLabel||"";
    }
  }
  $("#story-cta")?.addEventListener("click",()=>{
    const story=stories[storyIndex];
    $("#story-dialog").close();
    if(story && story.ctaAction) story.ctaAction();
  });
  $$("[data-story]").forEach(button=>button.addEventListener("click",()=>{
    storyIndex=Number(button.dataset.story)||0;
    renderStory();
    openDialog("story-dialog");
  }));
  $("#story-next").addEventListener("click",()=>{
    if(storyIndex<stories.length-1){storyIndex++;renderStory();}
    else $("#story-dialog").close();
  });
  $("#story-prev").addEventListener("click",()=>{if(storyIndex>0){storyIndex--;renderStory();}});
  // Touch swipe on story dialog
  let storyTouchX=null;
  $("#story-modal-surface")?.addEventListener("touchstart",e=>{storyTouchX=e.changedTouches[0].clientX;},{passive:true});
  $("#story-modal-surface")?.addEventListener("touchend",e=>{
    if(storyTouchX===null) return;
    const dx=e.changedTouches[0].clientX-storyTouchX;
    storyTouchX=null;
    if(Math.abs(dx)>45){
      if(dx<0 && storyIndex<stories.length-1){storyIndex++;renderStory();}
      else if(dx>0 && storyIndex>0){storyIndex--;renderStory();}
    }
  },{passive:true});

  // ===== Practice filters =====
  $$(".filter-chip").forEach(button=>button.addEventListener("click",()=>{
    $$(".filter-chip").forEach(chip=>{
      const active=chip===button;
      chip.classList.toggle("selected",active);
      chip.setAttribute("aria-selected",active?"true":"false");
    });
    const category=button.dataset.filter;
    $$(".practice-item").forEach(card=>{card.hidden=category!=="all" && card.dataset.category!==category;});
  }));

  // ===== 21 days interactive grid (excluded from Моя подборка) =====
  const programSteps=[
    {title:"Поблагодарить за мелочь",text:"Скажите сегодня спасибо за одно простое действие, которое обычно остаётся незамеченным."},
    {title:"15 минут без экранов",text:"Уберите телефоны в другую комнату и просто побудьте рядом."},
    {title:"Вспомнить хорошее",text:"Поделитесь одним моментом недели, когда рядом было особенно тепло."},
    {title:"Спросить об усталости",text:"Узнайте, что сегодня больше всего вымотало партнёра, и просто выслушайте."},
    {title:"Маленький сюрприз",text:"Принесите любимый напиток или оставьте короткую записку."},
    {title:"Прогулка без цели",text:"Пройдитесь 20 минут новым маршрутом, не обсуждая быт."},
    {title:"Недельный чек-ин",text:"Что на этой неделе получилось классно, а что хочется упростить?"}
  ];
  let completedDays=new Set((readJSON("vmeste:program-days-list",[])||[]).filter(n=>Number.isInteger(n)&&n>=1&&n<=21));
  // Backward compat with older numeric counter
  const legacyCount=Number(localStorage.getItem("vmeste:program-days")||0);
  if(!completedDays.size && legacyCount>0){
    for(let i=1;i<=Math.min(21,legacyCount);i++) completedDays.add(i);
    writeJSON("vmeste:program-days-list",Array.from(completedDays));
  }
  let selectedProgramDay=1;
  for(let i=1;i<=21;i++){if(!completedDays.has(i)){selectedProgramDay=i;break;}}

  function renderProgram(){
    const count=completedDays.size;
    const percent=Math.round(count/21*100);
    $("#program-progress-label").textContent="Пройдено "+count+" из 21";
    $("#program-progress-percent").textContent=percent+"%";
    $("#program-progress-bar").style.width=percent+"%";
    $("#program-next-step-label").textContent=count>=21?"Вводный курс завершён — сохраняйте свои ритуалы!":"21-дневный вводный курс для закладывания фундамента ритуалов.";
    const homeProgress=$("#program-home-progress");
    if(homeProgress) homeProgress.textContent=count?("Пройдено "+count+" из 21"):"";

    const grid=$("#program-day-grid");
    grid.replaceChildren();
    for(let d=1;d<=21;d++){
      const btn=document.createElement("button");
      btn.type="button";
      btn.className="program-day-cell"+(completedDays.has(d)?" is-done":"")+(d===selectedProgramDay?" is-selected":"");
      btn.textContent=completedDays.has(d)?"✓":String(d);
      btn.setAttribute("aria-label","День "+d+(completedDays.has(d)?" (выполнен)":""));
      btn.addEventListener("click",()=>{selectedProgramDay=d;renderProgram();});
      grid.append(btn);
    }
    const step=programSteps[(selectedProgramDay-1)%programSteps.length];
    $("#program-step-kicker").textContent="ДЕНЬ "+selectedProgramDay+(completedDays.has(selectedProgramDay)?" · ВЫПОЛНЕНО":"");
    $("#program-step-title").textContent=step.title;
    $("#program-step-text").textContent=step.text;
    const toggleBtn=$("#program-toggle-day");
    toggleBtn.textContent=completedDays.has(selectedProgramDay)?"Снять отметку":"Отметить выполненным";
  }
  $("#program-toggle-day")?.addEventListener("click",()=>{
    if(completedDays.has(selectedProgramDay)){
      completedDays.delete(selectedProgramDay);
      toast("Отметка снята");
    }else{
      completedDays.add(selectedProgramDay);
      toast("День "+selectedProgramDay+" выполнен ♥");
      if(selectedProgramDay<21 && !completedDays.has(selectedProgramDay+1)) selectedProgramDay++;
    }
    writeJSON("vmeste:program-days-list",Array.from(completedDays).sort((a,b)=>a-b));
    renderProgram();
  });
  $("#program-reset-progress")?.addEventListener("click",()=>{
    completedDays.clear();
    selectedProgramDay=1;
    writeJSON("vmeste:program-days-list",[]);
    try{localStorage.removeItem("vmeste:program-days");}catch(error){}
    renderProgram();
    toast("Прогресс сброшен");
  });
  renderProgram();

  // ===== Habits persisted checklist =====
  const habitChecks=$$(".habit-check");
  let savedHabits=readJSON("vmeste:habits",{});
  if(!savedHabits || typeof savedHabits!=="object") savedHabits={};
  function syncHabitCardButtons(){
    $$("[data-habit-toggle]").forEach(btn=>{
      const id=btn.dataset.habitToggle;
      const done=Boolean(savedHabits[id]);
      btn.setAttribute("aria-pressed",done?"true":"false");
      btn.classList.toggle("is-done",done);
      const label=btn.querySelector("span:last-child");
      if(label) label.textContent=done?"Выполнено ✓":"Отметить";
    });
  }
  function updateHabitsLabel(){
    const done=habitChecks.filter(i=>i.checked).length;
    $("#habits-progress-label").textContent="Отмечено "+done+" из "+habitChecks.length+" на этой неделе";
    syncHabitCardButtons();
  }
  $$("[data-habit-toggle]").forEach(btn=>btn.addEventListener("click",()=>{
    const id=btn.dataset.habitToggle;
    const next=!savedHabits[id];
    savedHabits[id]=next;
    writeJSON("vmeste:habits",savedHabits);
    const matchingCheck=habitChecks.find(i=>i.dataset.habitId===id);
    if(matchingCheck) matchingCheck.checked=next;
    updateHabitsLabel();
    toast(next?"Привычка отмечена ♥":"Отметка снята");
  }));
  habitChecks.forEach(input=>{
    if(savedHabits[input.dataset.habitId]) input.checked=true;
    input.addEventListener("change",()=>{
      savedHabits[input.dataset.habitId]=input.checked;
      writeJSON("vmeste:habits",savedHabits);
      updateHabitsLabel();
      if(habitChecks.every(i=>i.checked)) toast("Все ритуалы недели отмечены ♥");
    });
  });
  updateHabitsLabel();

  // ===== Exercise timer & completion =====
  let timerSeconds=120;
  let timerId=null;
  function renderTimer(){
    const m=String(Math.floor(timerSeconds/60)).padStart(2,"0");
    const s=String(timerSeconds%60).padStart(2,"0");
    $("#exercise-timer-display").textContent=m+":"+s;
    $("#exercise-timer-toggle").textContent=timerId?"Пауза":"Запустить";
  }
  function stopTimer(){if(timerId){window.clearInterval(timerId);timerId=null;}renderTimer();}
  $("#exercise-timer-toggle")?.addEventListener("click",()=>{
    if(timerId){stopTimer();return;}
    if(timerSeconds<=0) timerSeconds=120;
    timerId=window.setInterval(()=>{
      timerSeconds--;
      if(timerSeconds<=0){timerSeconds=0;stopTimer();toast("Время! Поменяйтесь ролями");}
      else renderTimer();
    },1000);
    renderTimer();
  });
  $("#exercise-timer-reset")?.addEventListener("click",()=>{stopTimer();timerSeconds=120;renderTimer();});
  $("#exercise-dialog")?.addEventListener("close",stopTimer);
  let exerciseDone=localStorage.getItem("vmeste:exercise-done")==="1";
  function syncExerciseDone(){
    const btn=$("#exercise-mark-done");
    if(btn) btn.textContent=exerciseDone?"Выполнено ✓":"Отметить выполненным";
  }
  $("#exercise-mark-done")?.addEventListener("click",()=>{
    exerciseDone=!exerciseDone;
    try{localStorage.setItem("vmeste:exercise-done",exerciseDone?"1":"0");}catch(error){}
    syncExerciseDone();
    toast(exerciseDone?"Упражнение выполнено ♥":"Отметка снята");
  });
  syncExerciseDone();
  renderTimer();

  // ===== Dual Working Mini-Quizzes with real result takeaways =====
  const quizSets={
    communication:{
      kicker:"МИНИ-ТЕСТ · ОБЩЕНИЕ",
      questions:[
        {q:"Как вам удобнее обсуждать общие планы?",opts:[{t:"Заранее выделить спокойное время",k:"plan"},{t:"Обсуждать по ходу дела",k:"flow"},{t:"Сначала записать идеи, потом сверить",k:"calm"}]},
        {q:"Как комфортнее напоминать о договорённости?",opts:[{t:"Спокойно сказать лично",k:"flow"},{t:"Короткое сообщение",k:"calm"},{t:"Общий календарь или список",k:"plan"}]},
        {q:"С чего проще начать сложный разговор?",opts:[{t:"С фактов и конкретной задачи",k:"plan"},{t:"С того, что я сейчас чувствую",k:"flow"},{t:"С паузы, чтобы собраться с мыслями",k:"calm"}]}
      ],
      results:{
        plan:{title:"Структура и ясность",lead:"Вам спокойнее, когда есть понятные договорённости и время, выделенное заранее.",tip:"Попробуйте раз в неделю 15-минутное планирование за чаем."},
        flow:{title:"Живой контакт",lead:"Вам важнее говорить здесь и сейчас, опираясь на чувства и прямой диалог.",tip:"Предупреждайте друг друга: «мне важно обсудить это сегодня, когда будет удобно?»."},
        calm:{title:"Бережный темп",lead:"Вам нужно немного пространства, чтобы спокойно обдумать слова и услышать себя.",tip:"Короткая заметка перед разговором поможет не потерять главное."}
      }
    },
    support:{
      kicker:"МИНИ-ТЕСТ · ПОДДЕРЖКА",
      questions:[
        {q:"Когда день выдался тяжёлым, что помогает быстрее?",opts:[{t:"Объятие и просто побыть рядом",k:"warm"},{t:"Взять часть моих дел на себя",k:"act"},{t:"Сказать тёплые слова поддержки",k:"word"}]},
        {q:"Как вы чаще замечаете заботу партнёра?",opts:[{t:"Через прикосновения и внимание",k:"warm"},{t:"Через конкретную помощь",k:"act"},{t:"Через комплименты и благодарность",k:"word"}]},
        {q:"Что особенно ценно в момент тревоги?",opts:[{t:"Тихое присутствие рядом",k:"warm"},{t:"План, что делать дальше",k:"act"},{t:"Фраза «мы справимся вместе»",k:"word"}]}
      ],
      results:{
        warm:{title:"Тепло и присутствие",lead:"Вас особенно поддерживает физическая близость и ощущение, что партнёр рядом.",tip:"Поделитесь этим: иногда достаточно 2 минут объятий после работы."},
        act:{title:"Забота через действия",lead:"Вы чувствуете опору, когда партнёр помогает разгрузить дела и решает задачи вместе.",tip:"Попробуйте прямо называть одно дело, где сегодня нужна подстраховка."},
        word:{title:"Поддержка словами",lead:"Вам важно слышать, что ваши старания видят и ценят вслух.",tip:"Договоритесь иногда обмениваться короткими сообщениями со словами поддержки."}
      }
    }
  };
  let activeQuizKey="communication";
  let quizIndex=0;
  let quizPicks=[];

  function renderQuiz(){
    const set=quizSets[activeQuizKey];
    const q=set.questions[quizIndex];
    $("#quiz-kicker").textContent=set.kicker;
    $("#quiz-step-label").textContent="ВОПРОС "+(quizIndex+1)+" ИЗ "+set.questions.length;
    const pct=Math.round(((quizIndex+1)/set.questions.length)*100);
    $("#quiz-progress-percent").textContent=pct+"%";
    $("#quiz-progress-bar").style.width=pct+"%";
    $("#quiz-question").textContent=q.q;
    const opts=$("#quiz-options");
    opts.replaceChildren();
    $("#quiz-next")?.remove();
    q.opts.forEach((opt,idx)=>{
      const btn=document.createElement("button");
      btn.type="button";
      btn.className="quiz-option";
      btn.textContent=opt.t;
      btn.addEventListener("click",()=>{
        quizPicks[quizIndex]=opt.k;
        $$(".quiz-option",opts).forEach((el,i)=>el.classList.toggle("selected",i===idx));
        $("#quiz-next")?.remove();
        const nextBtn=document.createElement("button");
        nextBtn.type="button";
        nextBtn.id="quiz-next";
        nextBtn.className="button button-primary quiz-next";
        nextBtn.textContent=quizIndex===set.questions.length-1?"Посмотреть результат":"Дальше";
        nextBtn.addEventListener("click",()=>{
          if(quizIndex<set.questions.length-1){quizIndex++;renderQuiz();}
          else showQuizResult();
        });
        opts.after(nextBtn);
      });
      opts.append(btn);
    });
  }
  function showQuizResult(){
    const set=quizSets[activeQuizKey];
    const counts={};
    quizPicks.forEach(k=>{counts[k]=(counts[k]||0)+1;});
    const topKey=Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0] || Object.keys(set.results)[0];
    const res=set.results[topKey];
    $("#quiz-stage").hidden=true;
    $("#quiz-result").hidden=false;
    $("#quiz-result-title").textContent=res.title;
    $("#quiz-result-lead").textContent=res.lead;
    $("#quiz-summary").textContent="Попробуйте вместе: "+res.tip;
    const disc=$("#quiz-disclaimer");
    if(disc) disc.textContent=activeQuizKey==="support"
      ?"Недиагностический инструмент для саморефлексии. Предпочитаемый способ поддержки не застывшая черта — в разные моменты усталости нужно разное."
      :"Недиагностический инструмент для саморефлексии: между профилями нет иерархии или «правильных» ответов.";
    $("#quiz-progress-percent").textContent="100%";
    $("#quiz-progress-bar").style.width="100%";
  }
  function startQuiz(key="communication"){
    activeQuizKey=quizSets[key]?key:"communication";
    quizIndex=0;
    quizPicks=[];
    $("#quiz-stage").hidden=false;
    $("#quiz-result").hidden=true;
    rememberRecent(activeQuizKey==="support"?"quiz-support":"quiz-communication");
    renderQuiz();
    openDialog("quiz-dialog");
  }
  $$("[data-start-quiz]").forEach(btn=>btn.addEventListener("click",()=>startQuiz(btn.dataset.startQuiz||"communication")));
  $("#quiz-retry")?.addEventListener("click",()=>startQuiz(activeQuizKey));

  // ===== "Темы для разговора": 6 topics x 4 real questions + discussed tracking + random + copy =====
  const topicPrompts={
    "Быт и обязанности":{
      ico:"#ico-home",
      questions:[
        {q:"Какие домашние дела даются тебе тяжелее всего?",tip:"Можно просто обменяться списками без попытки всё сразу переделать."},
        {q:"Какую задачу тебе было бы приятно передать или делать вместе?",tip:"Иногда совместное дело превращается в короткий ритуал."},
        {q:"Что для каждого из нас значит «дома достаточно чисто»?",tip:"Разные ожидания от порядка — частая причина тихой усталости."},
        {q:"Как удобнее сверяться по делам в загруженную неделю?",tip:"Например, короткое сообщение утром или список на холодильнике."}
      ]
    },
    "Деньги и бюджет":{
      ico:"#ico-money",
      questions:[
        {q:"Как нам комфортнее планировать общие траты?",tip:"Можно сравнить: общий счёт, доли или договорённость по категориям."},
        {q:"Какую сумму каждый хотел бы тратить свободно без согласования?",tip:"Личное пространство важно и в финансах."},
        {q:"Какая крупная цель или мечта нас сейчас вдохновляет?",tip:"От отпуска до подушки безопасности — важно слышать приоритеты."},
        {q:"Чего ты больше всего опасаешься в теме денег?",tip:"Спокойный ответ помогает понимать реакции друг друга."}
      ]
    },
    "Личные границы":{
      ico:"#ico-boundaries",
      questions:[
        {q:"Сколько времени наедине с собой помогает тебе отдохнуть?",tip:"Личное время восстанавливает ресурс для близости."},
        {q:"Как лучше сказать «мне сейчас нужна пауза», чтобы не обидеть?",tip:"Договоритесь о короткой и тёплой формулировке."},
        {q:"Есть ли мелочи в быту или общении, которые важно уважать?",tip:"Например, не заходить без стука или не читать переписку."},
        {q:"Как ты понимаешь, что твои границы слышат?",tip:"Назовите один конкретный знак уважения."}
      ]
    },
    "Родственники":{
      ico:"#ico-family",
      questions:[
        {q:"Как нам удобнее договариваться о встречах с родными?",tip:"Заранее, по очереди или по настроению."},
        {q:"Какие темы с родителями лучше держать внутри нашей пары?",tip:"Общие рамки защищают от лишнего давления."},
        {q:"В какой момент тебе особенно нужна моя поддержка при встречах?",tip:"Короткий взгляд или знак помогут быть командой."},
        {q:"Какие семейные традиции хочется сохранить, а какие — придумать свои?",tip:"Ваша семья может строить собственный ритм."}
      ]
    },
    "Общение и разногласия":{
      ico:"#ico-talk",
      questions:[
        {q:"Когда разговор накаляется, что помогает взять паузу?",tip:"Подойдёт простая фраза: «давай вернёмся к этому через полчаса»."},
        {q:"Как тебе легче мириться после ссоры?",tip:"Словами, объятием, коротким сообщением или совместным действием."},
        {q:"Какая фраза в споре задевает сильнее всего?",tip:"Знание триггеров помогает не ранить друг друга случайно."},
        {q:"О чём сейчас важно сказать, пока оно не накопилось?",tip:"Лучше обсудить маленькое сегодня, чем копить месяцами."}
      ]
    },
    "Совместные планы":{
      ico:"#ico-plans",
      questions:[
        {q:"О каком общем событии ты давно мечтаешь?",tip:"Поездка, переезд, новый навык или уютный вечер дома."},
        {q:"Как вы представляете себе идеальные выходные вдвоём?",tip:"Сравните: активный день или тихий отдых."},
        {q:"Что хочется попробовать вместе в ближайший месяц?",tip:"Пусть это будет что-то простое и достижимое."},
        {q:"Каким ты видишь наш общий ритм через год?",tip:"Поделитесь ожиданиями без давления и жёстких сроков."}
      ]
    }
  };
  let discussedTopics=readJSON("vmeste:discussed-topics",{});
  if(!discussedTopics || typeof discussedTopics!=="object") discussedTopics={};
  let activeTopic="Быт и обязанности";
  let topicQIndex=0;

  function syncTopicCardCounts(){
    $$("[data-topic-count]").forEach(el=>{
      const t=el.dataset.topicCount;
      const done=Array.isArray(discussedTopics[t])?discussedTopics[t].length:0;
      const total=topicPrompts[t]?topicPrompts[t].questions.length:4;
      el.textContent=done+"/"+total;
      el.classList.toggle("is-complete",done>=total);
    });
  }
  function renderTopicPrompt(){
    const data=topicPrompts[activeTopic];
    if(!data) return;
    const item=data.questions[topicQIndex];
    const doneArr=Array.isArray(discussedTopics[activeTopic])?discussedTopics[activeTopic]:[];
    const isDone=doneArr.includes(topicQIndex);
    $("#topic-dialog-title").textContent=activeTopic;
    $("#topic-dialog-svg use")?.setAttribute("href",data.ico);
    $("#topic-dialog-progress").textContent="Обсуждено "+doneArr.length+" из "+data.questions.length;
    $("#topic-question-index").textContent="ВОПРОС "+(topicQIndex+1)+" / "+data.questions.length;
    $("#topic-prompt").textContent=item.q;
    $("#topic-prompt-tip").textContent=item.tip;
    $("#topic-discussed-pill").hidden=!isDone;
    $("#topic-prompt-card").classList.toggle("is-discussed",isDone);
    const markBtn=$("#topic-mark-discussed");
    markBtn.setAttribute("aria-pressed",isDone?"true":"false");
    markBtn.classList.toggle("is-active",isDone);
    markBtn.querySelector("span:last-child").textContent=isDone?"Обсудили ✓":"Обсудили";
    $("#topic-prev").disabled=topicQIndex===0;
  }
  function openTopicPrompt(topic){
    if(!topicPrompts[topic]) return;
    activeTopic=topic;
    topicQIndex=0;
    renderTopicPrompt();
    openDialog("topic-dialog");
  }
  $$("[data-topic]").forEach(button=>button.addEventListener("click",()=>openTopicPrompt(button.dataset.topic)));
  $("#topic-prev")?.addEventListener("click",()=>{if(topicQIndex>0){topicQIndex--;renderTopicPrompt();}});
  $("#topic-next")?.addEventListener("click",()=>{
    const total=topicPrompts[activeTopic].questions.length;
    topicQIndex=(topicQIndex+1)%total;
    renderTopicPrompt();
  });
  $("#topic-random")?.addEventListener("click",()=>{
    const total=topicPrompts[activeTopic].questions.length;
    if(total<=1) return;
    let next=topicQIndex;
    while(next===topicQIndex) next=Math.floor(Math.random()*total);
    topicQIndex=next;
    renderTopicPrompt();
  });
  $("#topic-mark-discussed")?.addEventListener("click",()=>{
    const arr=new Set(Array.isArray(discussedTopics[activeTopic])?discussedTopics[activeTopic]:[]);
    if(arr.has(topicQIndex)){arr.delete(topicQIndex);toast("Отметка снята");}
    else{arr.add(topicQIndex);toast("Отмечено как обсуждённое ♥");}
    discussedTopics[activeTopic]=Array.from(arr);
    writeJSON("vmeste:discussed-topics",discussedTopics);
    renderTopicPrompt();
    syncTopicCardCounts();
  });
  $("#topic-copy")?.addEventListener("click",()=>{
    copyText(topicPrompts[activeTopic].questions[topicQIndex].q,"Вопрос скопирован");
  });
  syncTopicCardCounts();

  // ===== Card Deck (6 real cards + random + copy) =====
  const deckCards=[
    {type:"ВОПРОС",title:"Что сегодня заставило тебя улыбнуться?",desc:"Поделитесь даже самой маленькой мелочью, которая подняла настроение."},
    {type:"ИДЕЯ",title:"Короткая прогулка за чаем",desc:"Сходите в ближайшую пекарню или за кофе пешком — без спешки и телефона."},
    {type:"ВОПРОС",title:"За что хочется сказать спасибо?",desc:"Назовите один жест партнёра за последнюю неделю, который согрел."},
    {type:"РЕФЛЕКСИЯ",title:"Как я могу поддержать тебя на этой неделе?",desc:"Выслушайте ответ до конца, не перебивая советами."},
    {type:"ИДЕЯ",title:"Мини-свидание дома",desc:"Выберите один фильм, закуску и плед — как будто сегодня выходной."},
    {type:"ВОПРОС",title:"Какое наше воспоминание всегда греет?",desc:"Вспомните детали: где вы были, что смешило и что запомнилось."}
  ];
  let deckIndex=0;
  function renderDeckCard(){
    const card=deckCards[deckIndex];
    $("#deck-card-type").textContent=card.type;
    $("#deck-card-count").textContent=(deckIndex+1)+" / "+deckCards.length;
    $("#deck-card-title").textContent=card.title;
    $("#deck-card-description").textContent=card.desc;
    $("#deck-previous").disabled=deckIndex===0;
    $("#deck-next").textContent=deckIndex===deckCards.length-1?"С начала":"Следующая";
  }
  $("#deck-previous")?.addEventListener("click",()=>{deckIndex=Math.max(0,deckIndex-1);renderDeckCard();});
  $("#deck-next")?.addEventListener("click",()=>{deckIndex=(deckIndex+1)%deckCards.length;renderDeckCard();});
  $("#deck-random")?.addEventListener("click",()=>{
    let next=deckIndex;
    while(next===deckIndex) next=Math.floor(Math.random()*deckCards.length);
    deckIndex=next;
    renderDeckCard();
  });
  $("#deck-copy")?.addEventListener("click",()=>{
    const c=deckCards[deckIndex];
    copyText(c.title+" — "+c.desc,"Карточка скопирована");
  });
  renderDeckCard();

  // ===== Help Routes (warm real copy + checkable practical steps persisted in localStorage) =====
  const helpRoutes={
    "Финансы, жильё и льготы":{
      category:"СОЦИАЛЬНАЯ ПОДДЕРЖКА",
      description:"Если нужна ясность с выплатами, льготами, документами или жилищными вопросами — идите спокойно по шагам.",
      specialist:"Специалист по социальной работе",
      icon:"volunteer_activism",
      specialistDescription:"Помогает разобраться в мерах поддержки, выплатах, документах и доступных организациях.",
      solutions:[
        {title:"Записать вопросы заранее",text:"Соберите 3–5 главных вопросов о выплатах или жилье, чтобы ничего не забыть."},
        {title:"Проверить базовые документы",text:"Подготовьте паспорта, свидетельства и справки о доходах — это ускорит консультацию."}
      ],
      articles:[
        {title:"Региональный материнский капитал СПб (2026)",text:"В 2026 году в Санкт-Петербурге размер регионального маткапитала на третьего ребёнка составляет 224 578,50 ₽ (Закон СПб № 810-151). Оформление и перечень документов подскажет специалист по социальной работе."},
        {title:"Маршрут через районный ЦСПСД",text:"За уточнением выплат, субсидий и мер поддержки можно обратиться в районный Центр социальной помощи семье и детям (ЦСПСД). Заранее уточните часы приёма и базовый список справок."}
      ]
    },
    "Семье нужна социальная поддержка":{
      category:"ПОДДЕРЖКА СЕМЬИ",
      description:"Если семье нужна внешняя опора, здесь собраны первые шаги, полезные ориентиры и тип профильного специалиста.",
      specialist:"Специалист по социальной работе",
      icon:"family_restroom",
      specialistDescription:"Оценивает ситуацию семьи и подсказывает подходящие социальные услуги и сопровождение.",
      solutions:[
        {title:"Определить главную задачу",text:"Что сейчас важнее всего: уход, документы, помощь с детьми или временная поддержка?"},
        {title:"Выбрать удобный формат связи",text:"Многие центры принимают по телефону или онлайн — не обязательно ехать лично сразу."}
      ],
      articles:[
        {title:"Куда обратиться: районный ЦСПСД",text:"Специалист по социальной работе в районном ЦСПСД поможет сориентироваться в социальных услугах, сопровождении семьи с детьми и доступных мерах поддержки Санкт-Петербурга."},
        {title:"Когда стоит обратиться раньше",text:"Обратиться за социальной поддержкой можно на любом этапе — не обязательно ждать кризисной ситуации."}
      ]
    },
    "Не удаётся распределить бытовую нагрузку":{
      category:"ОТНОШЕНИЯ И БЫТ",
      description:"Споры о домашних делах чаще всего про усталость и невысказанные ожидания. Попробуйте начать с простого разбора.",
      specialist:"Психолог",
      icon:"psychology",
      specialistDescription:"Помогает паре спокойно обсудить ожидания, нагрузку и повторяющиеся разногласия.",
      solutions:[
        {title:"Выписать все невидимые дела",text:"Покупки, стирка, планирование еды и записи к врачам тоже требуют времени и внимания."},
        {title:"Выбрать тему для спокойного разговора",text:"Обсуждайте распределение в выходной или после отдыха, а не в разгар усталости."}
      ],
      articles:[
        {title:"Почему быт превращается в ссоры",text:"Когда кажется, что один тащит больше, накапливается обида — часто не из-за самой посуды, а из-за ощущения несправедливости."},
        {title:"Как договориться без упрёков",text:"Предложите конкретный обмен задачами на неделю и договоритесь пересмотреть список в воскресенье."}
      ]
    },
    "Конфликты и непонимание":{
      category:"ПСИХОЛОГИЧЕСКАЯ ПОДДЕРЖКА",
      description:"Когда ссоры повторяются, важнее сначала снизить напряжение, чем сразу искать правого.",
      specialist:"Психолог",
      icon:"psychology",
      specialistDescription:"Помогает увидеть повторяющийся сценарий ссор и наладить более бережный диалог.",
      solutions:[
        {title:"Договориться о праве на паузу",text:"20–30 минут перерыва помогают снизить накал и вернуться к сути без резких слов."},
        {title:"Говорить от своего имени",text:"Замените «ты всегда...» на «мне сейчас больно и важно...»."}
      ],
      articles:[
        {title:"Как выйти из круга одних и тех же споров",text:"Обратите внимание, что запускает ссору: усталость, нехватка времени или страх не быть услышанным."},
        {title:"Когда полезно пойти к специалисту",text:"Если важные темы раз за разом обрываются обидой, внешний взгляд помогает услышать друг друга."}
      ]
    },
    "Тревога и эмоционально тяжело":{
      category:"ПСИХОЛОГИЧЕСКАЯ ПОДДЕРЖКА",
      description:"Если накопились усталость, тревога или одиночество, двигайтесь маленькими шагами в комфортном темпе.",
      specialist:"Психолог",
      icon:"psychology",
      specialistDescription:"Помогает бережно разобраться с тревогой, выгоранием и тем, как они влияют на жизнь.",
      solutions:[
        {title:"Снизить нагрузку на один день",text:"Уберите хотя бы одно необязательное дело и дайте себе выдохнуть."},
        {title:"Подготовить пару фраз для специалиста",text:"Достаточно описать, как вы себя чувствуете последние недели и что мешает больше всего."}
      ],
      articles:[
        {title:"Эмоциональная усталость в паре",text:"Когда ресурс на нуле, даже мелкие просьбы могут казаться тяжёлыми. Восстановление начинается с отдыха и честного разговора."},
        {title:"Как выбрать формат консультации",text:"Можно начать с разовой встречи онлайн или очно, чтобы почувствовать, подходит ли специалист."}
      ]
    },
    "Отношения с родственниками и личные границы":{
      category:"ПСИХОЛОГИЧЕСКАЯ ПОДДЕРЖКА",
      description:"Давление близких или разные представления о границах могут создавать напряжение внутри пары.",
      specialist:"Психолог",
      icon:"psychology",
      specialistDescription:"Помогает выстроить здоровые границы с близкими и защитить комфорт вашей пары.",
      solutions:[
        {title:"Назвать, что именно напрягает",text:"Неожиданные визиты, непрошеные советы или обсуждение ваших решений?"},
        {title:"Согласовать общую позицию",text:"Когда пара договаривается заранее, отвечать родственникам спокойнее и проще."}
      ],
      articles:[
        {title:"Границы без конфликта",text:"Спокойная, короткая формулировка без оправданий обычно работает лучше длинных споров."},
        {title:"Если у вас разный взгляд на родных",text:"Важно уважать чувства каждого и искать компромисс, в котором комфортно обоим."}
      ]
    },
    "Небезопасная ситуация дома":{
      category:"КРИЗИСНАЯ ПОДДЕРЖКА",
      description:"Если есть угрозы, насилие или страх за себя — главный приоритет ваша безопасность. При прямой угрозе звоните 112 или 8 800 7000 600.",
      specialist:"Специалист кризисного центра",
      icon:"health_and_safety",
      specialistDescription:"Помогает сориентироваться в безопасных вариантах помощи и дальнейших шагах. Маршрут предназначен для личного обращения.",
      solutions:[
        {title:"Оценить ближайшую безопасность",text:"При прямой опасности уйдите в безопасное место и наберите 112."},
        {title:"Обратиться за поддержкой",text:"Позвоните на круглосуточную линию 8 800 7000 600."}
      ],
      articles:[
        {title:"Круглосуточные контакты",text:"Экстренные службы: 112. Всероссийская линия помощи при домашнем насилии: 8 800 7000 600 (бесплатно и круглосуточно)."}
      ],
      safety:true
    }
  };
  const helpRelatedPractices={
    "Не удаётся распределить бытовую нагрузку":[{title:"Быт и обязанности",type:"Темы для разговора",topic:"Быт и обязанности"},{id:"exercise-listening"}],
    "Конфликты и непонимание":[{id:"exercise-listening"},{id:"card-deck"}],
    "Тревога и эмоционально тяжело":[{id:"habit-rituals"},{id:"daily-question"}],
    "Отношения с родственниками и личные границы":[{title:"Личные границы",type:"Темы для разговора",topic:"Личные границы"},{id:"card-deck"}]
  };
  let helpStepsDone=readJSON("vmeste:help-steps",{});
  if(!helpStepsDone || typeof helpStepsDone!=="object") helpStepsDone={};

  function renderHelpArticles(issue){
    const route=helpRoutes[issue];
    if(!route) return;
    $("#help-issue-title").textContent=issue;
    $("#help-route-category").textContent=route.category;
    $("#help-issue-description").textContent=route.description||"";

    const solutions=$("#help-solutions");
    solutions.replaceChildren();
    const issueDone=Array.isArray(helpStepsDone[issue])?helpStepsDone[issue]:[];
    route.solutions.forEach((solution,index)=>{
      const label=document.createElement("label");
      label.className="help-solution-card help-solution-check";
      const cb=document.createElement("input");
      cb.type="checkbox";
      cb.checked=issueDone.includes(index);
      cb.addEventListener("change",()=>{
        const set=new Set(Array.isArray(helpStepsDone[issue])?helpStepsDone[issue]:[]);
        if(cb.checked) set.add(index); else set.delete(index);
        helpStepsDone[issue]=Array.from(set);
        writeJSON("vmeste:help-steps",helpStepsDone);
        label.classList.toggle("is-checked",cb.checked);
      });
      label.classList.toggle("is-checked",cb.checked);
      const copy=document.createElement("div");
      const title=document.createElement("b");
      title.textContent=solution.title;
      const desc=document.createElement("p");
      desc.textContent=solution.text;
      copy.append(title,desc);
      const mark=document.createElement("span");
      mark.className="task-check";
      mark.innerHTML='<span class="i">check</span>';
      label.append(cb,copy,mark);
      solutions.append(label);
    });

    const list=$("#help-articles");
    list.replaceChildren();
    route.articles.forEach((article,idx)=>{
      const details=document.createElement("details");
      details.className="help-article";
      if(idx===0) details.open=true;
      const summary=document.createElement("summary");
      summary.textContent=article.title;
      const p=document.createElement("p");
      p.textContent=article.text;
      details.append(summary,p);
      list.append(details);
    });

    const related=$("#help-practice-list");
    related.replaceChildren();
    (helpRelatedPractices[issue]||[]).forEach(practice=>{
      const item=practice.id?practiceCatalog[practice.id]:null;
      if(practice.id&&!item) return;
      const button=document.createElement("button");
      button.type="button";
      button.className="help-practice-item";
      const copy=document.createElement("span");
      copy.className="help-practice-copy";
      const type=document.createElement("small");
      type.textContent=practice.type||(item&&item.type)||"Практика";
      const title=document.createElement("b");
      title.textContent=practice.title||(item&&item.title)||"Открыть";
      copy.append(type,title);
      const arrow=document.createElement("span");
      arrow.className="i";
      arrow.textContent="arrow_forward";
      button.append(copy,arrow);
      button.addEventListener("click",()=>{
        if(practice.topic){showView("practices");openTopicPrompt(practice.topic);}
        else if(item.quiz) startQuiz(item.quiz);
        else openDialog(item.dialog);
      });
      related.append(button);
    });
    $("#help-related-practices").hidden=!related.children.length;
    $("#help-specialist-icon").textContent=route.icon;
    $("#help-specialist-teaser-role").textContent=route.specialist;
    $("#help-specialist-teaser-description").textContent=route.specialistDescription;
    $("#help-partner-status").textContent=route.safety
      ?"Приоритет — безопасность. Совместные практики для этой ситуации не предлагаются."
      :"Организация-партнёр в Санкт-Петербурге уточняется для пилота.";
    $("#help-detail").classList.toggle("is-safety",Boolean(route.safety));
    $("#help-start").hidden=true;
    $("#help-detail").hidden=false;
    $("#help-detail").scrollIntoView({behavior:"smooth",block:"start"});
    $("#help-back").focus();
  }
  $$("[data-issue]").forEach(button=>button.addEventListener("click",()=>renderHelpArticles(button.dataset.issue)));
  $("#help-back")?.addEventListener("click",()=>{
    $("#help-detail").hidden=true;
    $("#help-start").hidden=false;
    $("#help-start").scrollIntoView({behavior:"smooth",block:"start"});
  });

  // ===== Search =====
  const searchFab=$("#search-fab");
  const searchDialog=$("#search-dialog");
  const searchInput=$("#smart-search-input");
  const searchForm=$("#smart-search-form");
  const searchResultsContainer=$("#smart-search-results");
  let lastSearchResults=[];

  const searchResources=[
    {title:"21 день вместе",type:"Программа",description:"Небольшие шаги на каждый день для двоих.",keywords:"21 день вместе программа начать сблизиться забота",icon:"calendar_month",action:{view:"practices",dialog:"program-dialog"}},
    {title:"Маленькие ритуалы",type:"Привычки",description:"Простые ежедневные знаки внимания.",keywords:"ритуалы привычки внимание забота тепло чай прогулка",icon:"auto_awesome",action:{view:"practices",dialog:"habits-dialog"}},
    {title:"Услышать и понять",type:"Упражнение",description:"Практика с таймером, чтобы услышать друг друга.",keywords:"общение слушать слышит спор конфликт непонимание таймер",icon:"forum",action:{view:"practices",dialog:"exercise-dialog"}},
    {title:"Как нам удобнее договариваться?",type:"Мини-тест",description:"3 вопроса о стиле планирования и разговора.",keywords:"договориться общение тест планы решения",icon:"quiz",action:{view:"practices",quiz:"communication"}},
    {title:"Что для нас значит поддержка?",type:"Мини-тест",description:"3 вопроса о том, что даёт чувство опоры.",keywords:"поддержка тест забота объятия слова помощь",icon:"quiz",action:{view:"practices",quiz:"support"}},
    {title:"Карточки и вопросы",type:"Карточки",description:"6 карточек для тёплого вечера.",keywords:"карточки колода вопросы идея вечер",icon:"style",action:{view:"practices",dialog:"card-deck-dialog"}},
    {title:"Короткие материалы",type:"Материалы",description:"3 коротких текста о диалоге и тепле.",keywords:"материал статья чтение советы",icon:"menu_book",action:{view:"practices",dialog:"material-dialog"}},
    {title:"Быт и обязанности",type:"Темы для разговора",description:"4 вопроса о домашних делах.",keywords:"быт дом уборка готовка посуда обязанности нагрузка",icon:"home",action:{view:"practices",topic:"Быт и обязанности"}},
    {title:"Деньги и бюджет",type:"Темы для разговора",description:"4 вопроса об общих расходах.",keywords:"деньги финансы бюджет расходы траты долги",icon:"payments",action:{view:"practices",topic:"Деньги и бюджет"}},
    {title:"Личные границы",type:"Темы для разговора",description:"4 вопроса о времени и пространстве.",keywords:"границы личное пространство отдых давление контроль",icon:"person_raised_hand",action:{view:"practices",topic:"Личные границы"}},
    {title:"Родственники",type:"Темы для разговора",description:"4 вопроса об общении с близкими.",keywords:"родственники родители мама папа свекровь теща",icon:"family_restroom",action:{view:"practices",topic:"Родственники"}},
    {title:"Общение и разногласия",type:"Темы для разговора",description:"4 вопроса для сложных тем.",keywords:"ссоры ссоримся ругаемся спор конфликт обида пауза",icon:"forum",action:{view:"practices",topic:"Общение и разногласия"}},
    {title:"Совместные планы",type:"Темы для разговора",description:"4 вопроса о мечтах и целях.",keywords:"планы будущее цели мечты отпуск выходные",icon:"event",action:{view:"practices",topic:"Совместные планы"}},
    {title:"Быт и нагрузка",type:"Помощь",description:"Шаги и маршрут к психологу.",keywords:"быт дом дела обязанности усталость споры",icon:"menu_book",action:{view:"help",issue:"Не удаётся распределить бытовую нагрузку"}},
    {title:"Финансы и жильё",type:"Помощь",description:"Шаги и специалист по соцподдержке.",keywords:"деньги финансы жилье выплаты льготы пособия",icon:"support",action:{view:"help",issue:"Финансы, жильё и льготы"}},
    {title:"Частые ссоры",type:"Помощь",description:"Шаги и поддержка психолога.",keywords:"ссоры ругаемся конфликт скандал непонимание",icon:"favorite",action:{view:"help",issue:"Конфликты и непонимание"}},
    {title:"Личные границы (помощь)",type:"Помощь",description:"Шаги и поддержка психолога.",keywords:"границы давление родственники",icon:"family_restroom",action:{view:"help",issue:"Отношения с родственниками и личные границы"}},
    {title:"Поддержка семьи",type:"Помощь",description:"Соцподдержка семей с детьми.",keywords:"ребенок малыш декрет родительство семья",icon:"child_care",action:{view:"help",issue:"Семье нужна социальная поддержка"}},
    {title:"Эмоционально тяжело",type:"Помощь",description:"Тревога, усталость, выгорание.",keywords:"тревога стресс усталость одиночество тяжело психолог",icon:"psychology",action:{view:"help",issue:"Тревога и эмоционально тяжело"}},
    {title:"Экстренная поддержка",type:"Экстренная поддержка",description:"112, 8 800 7000 600 и алгоритм безопасности.",keywords:"опасность насилие угрозы бьют страшно боюсь кризис 112",icon:"shield",action:{view:"help",issue:"Небезопасная ситуация дома"}}
  ];
  const searchSynonymGroups=[
    ["деньги","финансы","бюджет","расходы","траты","долги","выплаты"],
    ["быт","дом","обязанности","уборка","готовка","посуда","дела","нагрузка"],
    ["ссоры","ссоримся","ругаемся","спор","конфликт","скандал","разногласия","обида"],
    ["общение","разговор","диалог","обсудить","слушать","слышать"],
    ["границы","пространство","давление","контроль"],
    ["родственники","родители","мама","папа","свекровь","теща"],
    ["опасность","опасно","насилие","угрозы","бьют","страшно","боюсь","кризис","112"]
  ];
  const searchStopWords=new Set(["как","что","это","мы","вы","я","мне","нам","и","а","но","или","в","на","у","от","для","с","к","не","очень","все","всё","часто"]);
  function norm(v){return String(v||"").toLocaleLowerCase("ru").replace(/ё/g,"е").replace(/[^a-zа-я0-9]+/g," ").trim();}
  function score(res, q, tokens){
    const title=norm(res.title);
    const corpus=norm([res.title,res.description,res.keywords,res.type].join(" "));
    const tw=new Set(title.split(" "));
    const cw=new Set(corpus.split(" "));
    let s=0;
    tokens.forEach(tok=>{
      const grp=searchSynonymGroups.find(g=>g.some(t=>{const nt=norm(t);return nt===tok||(tok.length>=4&&nt.startsWith(tok.slice(0,4)));}));
      const terms=(grp||[tok]).map(norm);
      if(terms.some(t=>cw.has(t))) s+=terms.some(t=>tw.has(t))?4:2;
    });
    return s;
  }
  function renderSearchEmpty(msg, detail){
    searchResultsContainer.replaceChildren();
    const empty=document.createElement("div");
    empty.className="search-empty";
    empty.innerHTML='<span class="i">travel_explore</span>';
    const p=document.createElement("p");p.textContent=msg;
    const sm=document.createElement("small");sm.textContent=detail;
    empty.append(p,sm);
    searchResultsContainer.append(empty);
  }
  function renderSearchResults(raw){
    const q=norm(raw);
    if(!q){lastSearchResults=[];renderSearchEmpty("Опишите ситуацию своими словами.","Например: «не можем договориться о деньгах»");return;}
    const tokens=q.split(" ").filter(t=>t.length>2&&!searchStopWords.has(t));
    lastSearchResults=searchResources.map(r=>({r,s:score(r,q,tokens)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,6).map(x=>x.r);
    if(!lastSearchResults.length){renderSearchEmpty("Пока ничего не нашлось.","Попробуйте другие слова.");return;}
    searchResultsContainer.replaceChildren();
    lastSearchResults.forEach((r,idx)=>{
      const btn=document.createElement("button");
      btn.type="button";
      btn.className="search-result";
      btn.dataset.searchIndex=String(idx);
      btn.innerHTML=`<span class="search-result-icon"><span class="i">${r.icon}</span></span><span class="search-result-copy"><span class="search-result-type">${r.type}</span><span class="search-result-title">${r.title}</span><span class="search-result-description">${r.description}</span></span><span class="i search-result-arrow">chevron_right</span>`;
      searchResultsContainer.append(btn);
    });
  }
  searchFab?.addEventListener("click",()=>{openDialog("search-dialog");searchInput.focus();});
  searchInput?.addEventListener("input",()=>renderSearchResults(searchInput.value));
  searchForm?.addEventListener("submit",e=>{e.preventDefault();renderSearchResults(searchInput.value);});
  searchResultsContainer?.addEventListener("click",e=>{
    const btn=e.target.closest("button[data-search-index]");
    if(!btn) return;
    const r=lastSearchResults[Number(btn.dataset.searchIndex)];
    if(!r) return;
    searchDialog.close();
    const a=r.action||{};
    if(a.view) showView(a.view);
    if(a.topic) openTopicPrompt(a.topic);
    if(a.issue) renderHelpArticles(a.issue);
    if(a.dialog) openDialog(a.dialog);
    if(a.quiz) startQuiz(a.quiz);
  });
  searchDialog?.addEventListener("close",()=>{searchInput.value="";lastSearchResults=[];renderSearchEmpty("Опишите ситуацию своими словами.","Например: «не можем договориться о деньгах»");searchFab.focus();});


  // Init
  showView("home");
  updateToday();
  try{if(!localStorage.getItem(ONBOARDING_KEY)) openOnboarding(0);}catch(error){}
})();
