(function(){
  "use strict";
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector));
  const views = ["home","practices","help"];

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
    toastTimer=window.setTimeout(()=>element.classList.remove("show"),2300);
  }
  $$("[data-toast]").forEach(button=>button.addEventListener("click",()=>toast(button.dataset.toast)));

  // Local prototype library: favourites and recently opened.
  // "program-21" is intentionally excluded from "Моя подборка" and lives standalone in Practices.
  const NON_COLLECTIBLE_IDS = new Set(["program-21"]);
  const practiceCatalog={
    "program-21":{title:"21 день вместе",type:"Программа",dialog:"program-dialog"},
    "habit-rituals":{title:"Маленькие ритуалы",type:"Привычка",dialog:"habits-dialog"},
    "exercise-listening":{title:"Услышать и понять",type:"Упражнение",dialog:"exercise-dialog"},
    "quiz-communication":{title:"Как нам удобнее договариваться?",type:"Мини-тест",dialog:"quiz-dialog",quiz:true},
    "card-deck":{title:"Карточки и вопросы",type:"Колода",dialog:"card-deck-dialog"},
    "short-materials":{title:"Короткие материалы",type:"Материал",dialog:"material-dialog"},
    "daily-question":{title:"Вопрос дня",type:"Карточка",dialog:"question-dialog"}
  };
  function isCollectible(id){
    return Boolean(practiceCatalog[id]) && !NON_COLLECTIBLE_IDS.has(id);
  }
  function readLocalArray(key){
    try{const value=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(value)?value.filter(item=>typeof item==="string"):[];}
    catch(error){return [];}
  }
  function writeLocalArray(key,value){
    try{localStorage.setItem(key,JSON.stringify(value));}
    catch(error){toast("Браузер не разрешил сохранить подборку на этом устройстве.");}
  }
  let favoriteIds=Array.from(new Set(readLocalArray("vmeste:favorites").filter(isCollectible)));
  let recentIds=Array.from(new Set(readLocalArray("vmeste:recent").filter(isCollectible)));
  // Persist sanitized list if old entries (like program-21) were present.
  writeLocalArray("vmeste:favorites",favoriteIds);
  writeLocalArray("vmeste:recent",recentIds);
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
      button.setAttribute("aria-label",saved?"Убрать из избранного":"Добавить в избранное");
    });
    const count=$("#favorites-total");
    if(count) count.textContent=String(favoriteIds.length);
    const deckSave=$("#deck-save-card");
    if(deckSave){
      const saved=favoriteIds.includes("card-deck");
      deckSave.setAttribute("aria-pressed",saved?"true":"false");
      deckSave.classList.toggle("is-saved",saved);
      deckSave.querySelector(".i").textContent=saved?"bookmark_added":"bookmark_add";
      deckSave.querySelector("span:last-child").textContent=saved?"В избранном":"Добавить колоду в избранное";
    }
  }
  function renderCollection(){
    const list=$("#collection-list");
    if(!list) return;
    const ids=collectionTab==="favorites"?favoriteIds:recentIds;
    list.replaceChildren();
    $("#collection-tab-favorites").classList.toggle("active",collectionTab==="favorites");
    $("#collection-tab-recent").classList.toggle("active",collectionTab==="recent");
    $("#collection-tab-favorites").setAttribute("aria-selected",collectionTab==="favorites"?"true":"false");
    $("#collection-tab-recent").setAttribute("aria-selected",collectionTab==="recent"?"true":"false");
    const validIds=ids.filter(isCollectible);
    if(!validIds.length){
      const empty=document.createElement("div");
      empty.className="collection-empty";
      const icon=document.createElement("span");
      icon.className="i";
      icon.textContent=collectionTab==="favorites"?"bookmark_border":"history";
      const title=document.createElement("b");
      title.textContent=collectionTab==="favorites"?"Пока ничего не сохранено":"Здесь появятся недавно открытые материалы";
      const hint=document.createElement("p");
      hint.textContent=collectionTab==="favorites"?"Нажмите на значок закладки на карточке практики, чтобы сохранить её здесь.":"Открытые практики и материалы появятся здесь автоматически.";
      empty.append(icon,title,hint);
      list.append(empty);
      return;
    }
    validIds.forEach(id=>{
      const item=practiceCatalog[id];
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
        if(item.quiz) startQuiz();
        else openDialog(item.dialog);
      });
      list.append(button);
    });
  }
  function toggleFavorite(id){
    if(!isCollectible(id)){
      toast("Эта программа доступна отдельно и не добавляется в «Мою подборку».");
      return;
    }
    favoriteIds=favoriteIds.includes(id)?favoriteIds.filter(item=>item!==id):[id,...favoriteIds];
    writeLocalArray("vmeste:favorites",favoriteIds);
    syncFavoriteButtons();
    if($("#collection-dialog")?.open) renderCollection();
    toast(favoriteIds.includes(id)?"Добавлено в «Мою подборку»":"Убрано из «Моей подборки»");
  }
  function rememberRecent(id){
    if(!isCollectible(id)) return;
    recentIds=[id,...recentIds.filter(item=>item!==id)].slice(0,12);
    writeLocalArray("vmeste:recent",recentIds);
  }
  $$("[data-favorite-item]").forEach(button=>button.addEventListener("click",event=>{
    event.stopPropagation();
    toggleFavorite(button.dataset.favoriteItem);
  }));
  $$("[data-collection-tab]").forEach(button=>button.addEventListener("click",()=>{
    collectionTab=button.dataset.collectionTab;
    renderCollection();
  }));
  $("#collection-open").addEventListener("click",()=>{
    collectionTab="favorites";
    renderCollection();
  });
  syncFavoriteButtons();

  function openDialog(id){
    const dialog=$("#"+id);
    if(dialog && typeof dialog.showModal==="function") dialog.showModal();
    const entry=Object.entries(practiceCatalog).find(([,item])=>item.dialog===id);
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

  // Onboarding (welcome flow on first launch, persisted via localStorage).
  const ONBOARDING_KEY = "vmeste:onboarding-done";
  const onboardingSteps = [
    {
      kicker:"ДОБРО ПОЖАЛОВАТЬ",
      title:"Вместе — пространство для двоих",
      description:"Короткие идеи, упражнения и понятные маршруты поддержки, чтобы беречь отношения и говорить о важном спокойно.",
      symbol:"♡",
      theme:"onboarding-theme-welcome",
      exampleLabel:"3 ПРОСТЫХ РАЗДЕЛА",
      exampleText:"Главное · Практики · Помощь"
    },
    {
      kicker:"РАЗДЕЛ 1 ИЗ 3",
      title:"Главное",
      description:"Ежедневные предложения и совместные задания на сегодня — всё, что можно сделать вдвоём прямо сейчас.",
      symbol:"☼",
      theme:"onboarding-theme-home",
      exampleLabel:"ПРИМЕР НА СЕГОДНЯ",
      exampleText:"Прогулка 30 минут + вопрос дня для обсуждения"
    },
    {
      kicker:"РАЗДЕЛ 2 ИЗ 3",
      title:"Практики",
      description:"Упражнения, темы для разговора, карточки, мини-тесты и отдельная программа «21 день вместе».",
      symbol:"✳",
      theme:"onboarding-theme-practices",
      exampleLabel:"ПРИМЕР ТЕМЫ",
      exampleText:"«Как нам удобнее распределять повседневные дела?»"
    },
    {
      kicker:"РАЗДЕЛ 3 ИЗ 3",
      title:"Помощь",
      description:"Понятные разборы сложных ситуаций, проверенные материалы и отдельный блок экстренной поддержки «Дом небезопасен».",
      symbol:"♥",
      theme:"onboarding-theme-help",
      exampleLabel:"МАРШРУТ ПОМОЩИ",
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
    visual.textContent=step.symbol;
    visual.className="onboarding-visual "+step.theme;
    $("#onboarding-kicker").textContent=step.kicker;
    $("#onboarding-title").textContent=step.title;
    $("#onboarding-description").textContent=step.description;
    const example=$("#onboarding-example");
    example.replaceChildren();
    const exLabel=document.createElement("small");
    exLabel.textContent=step.exampleLabel;
    const exText=document.createElement("b");
    exText.textContent=step.exampleText;
    example.append(exLabel,exText);
    const prevBtn=$("#onboarding-prev");
    prevBtn.disabled=onboardingIndex===0;
    prevBtn.style.visibility=onboardingIndex===0?"hidden":"visible";
    const nextBtn=$("#onboarding-next");
    nextBtn.innerHTML=onboardingIndex===onboardingSteps.length-1
      ?"Начать <span class=\"i tiny\">check</span>"
      :"Далее <span class=\"i tiny\">arrow_forward</span>";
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
  $("#onboarding-prev")?.addEventListener("click",()=>{
    if(onboardingIndex>0){onboardingIndex--;renderOnboarding();}
  });
  $("#onboarding-next")?.addEventListener("click",()=>{
    if(onboardingIndex<onboardingSteps.length-1){onboardingIndex++;renderOnboarding();}
    else completeOnboarding();
  });
  $("#onboarding-skip")?.addEventListener("click",completeOnboarding);
  $("#onboarding-replay")?.addEventListener("click",()=>openOnboarding(0));
  onboardingDialog?.addEventListener("cancel",()=>{
    try{localStorage.setItem(ONBOARDING_KEY,"1");}catch(error){}
  });

  // Search prototype: local keyword matching with a small Russian synonym dictionary.
  const searchFab = $("#search-fab");
  const searchDialog = $("#search-dialog");
  const searchInput = $("#smart-search-input");
  const searchForm = $("#smart-search-form");
  const searchResultsContainer = $("#smart-search-results");
  let lastSearchResults = [];

  const searchResources = [
    {title:"Программа «21 день вместе»",type:"Программа",description:"Небольшие последовательные шаги, чтобы уделять больше внимания отношениям.",keywords:"21 день вместе программа начать сначала сблизиться стать ближе забота внимание совместные привычки",icon:"calendar_month",action:{view:"practices",dialog:"program-dialog"}},
    {title:"Маленькие ритуалы",type:"Практика",description:"Простые ежедневные привычки и знаки внимания для двоих.",keywords:"ритуалы привычки внимание забота нежность близость тепло отдалились одиноко одиночество время вместе",icon:"auto_awesome",action:{view:"practices",dialog:"habits-dialog"}},
    {title:"Услышать и понять",type:"Упражнение",description:"Совместное упражнение, если трудно слушать друг друга и спокойно говорить о важном.",keywords:"общение разговор поговорить говорить слушать слышать слышит непонимание не слышит партнер партнёр ссоры спор конфликт разногласия",icon:"forum",action:{view:"practices",dialog:"exercise-dialog"}},
    {title:"Как нам удобнее договариваться?",type:"Мини-тест",description:"Небольшой тест, который поможет начать разговор о совместных решениях.",keywords:"договориться договариваться общение разговор спор планы решения вместе",icon:"quiz",action:{view:"practices",quiz:true}},
    {title:"Карточки и вопросы",type:"Колода",description:"Открывайте короткие карточки по одной и сохраняйте понравившиеся.",keywords:"карточки карточка колода вопрос вопросы идея для двоих разговор случайная карточка",icon:"style",action:{view:"practices",dialog:"card-deck-dialog"}},
    {title:"Короткие материалы",type:"Материалы",description:"Подборка коротких образовательных материалов и связанных практик.",keywords:"материал статья чтение узнать разобраться объяснение информация советы",icon:"menu_book",action:{view:"practices",dialog:"material-dialog"}},
    {title:"Быт и обязанности",type:"Тема для разговора",description:"Обсудить домашние дела, нагрузку и распределение ответственности.",keywords:"быт домашние дела дом уборка готовка посуда обязанности нагрузка усталость распределение справедливость",icon:"home",action:{view:"practices",topic:"Быт и обязанности"}},
    {title:"Деньги и бюджет",type:"Тема для разговора",description:"Поговорить об общих расходах, личных деньгах и семейном бюджете.",keywords:"деньги денег денежный финансы финансовые бюджет расходы траты долги доходы покупки жилье жильё выплаты",icon:"payments",action:{view:"practices",topic:"Деньги и бюджет"}},
    {title:"Личные границы",type:"Тема для разговора",description:"Обсудить личное пространство, время для себя и взаимное уважение.",keywords:"границы личное пространство свобода отдельное время для себя давление контроль уважение",icon:"person_raised_hand",action:{view:"practices",topic:"Личные границы"}},
    {title:"Родственники",type:"Тема для разговора",description:"Найти общий подход к общению с родителями и другими близкими.",keywords:"родственники родствен родные мама папа родители свекровь теща тёща визиты границы",icon:"family_restroom",action:{view:"practices",topic:"Родственники"}},
    {title:"Общение и разногласия",type:"Тема для разговора",description:"Подготовиться к сложному разговору и обсудить повторяющиеся конфликты.",keywords:"общение коммуникация ссоры ссоримся ругаемся спор конфликт скандал разногласия непонимание обида разговор",icon:"forum",action:{view:"practices",topic:"Общение и разногласия"}},
    {title:"Совместные планы",type:"Тема для разговора",description:"Обсудить общие цели, ожидания и то, чего хочется в будущем.",keywords:"планы будущее цели мечты отпуск отдых поездка вместе семья",icon:"event",action:{view:"practices",topic:"Совместные планы"}},
    {title:"Не удаётся распределить бытовую нагрузку",type:"Помощь",description:"Материалы и маршрут к психологу в Санкт-Петербурге.",keywords:"быт дом дела обязанности уборка готовка посуда нагрузка усталость ссоры",icon:"menu_book",action:{view:"help",issue:"Не удаётся распределить бытовую нагрузку"}},
    {title:"Финансы, жильё и льготы",type:"Помощь",description:"Материалы и маршрут к специалисту по социальной работе в Санкт-Петербурге.",keywords:"деньги денег финансы бюджет расходы траты жилье жильё выплаты льготы пособия долги доходы помощь поддержка",icon:"support",action:{view:"help",issue:"Финансы, жильё и льготы"}},
    {title:"Конфликты и непонимание",type:"Помощь",description:"Материалы и маршрут к психологу в Санкт-Петербурге.",keywords:"ссоры ссоримся ругаемся спор конфликт скандал разногласия непонимание обида общение разговор",icon:"favorite",action:{view:"help",issue:"Конфликты и непонимание"}},
    {title:"Отношения с родственниками и личные границы",type:"Помощь",description:"Материалы и маршрут к психологу в Санкт-Петербурге.",keywords:"родственники родители родствен мама папа свекровь теща тёща границы давление",icon:"family_restroom",action:{view:"help",issue:"Отношения с родственниками и личные границы"}},
    {title:"Семье нужна социальная поддержка",type:"Помощь",description:"Материалы и маршрут к специалисту по социальной работе в Санкт-Петербурге.",keywords:"ребенок ребёнок рождения малыш декрет родительство усталость нагрузка уход обязанности помощь социальная поддержка",icon:"child_care",action:{view:"help",issue:"Семье нужна социальная поддержка"}},
    {title:"Тревога и эмоционально тяжело",type:"Помощь",description:"Материалы и маршрут к психологу в Санкт-Петербурге.",keywords:"психолог тревога тревожно беспокойство стресс эмоционально тяжело одиночество специалист консультация",icon:"psychology",action:{view:"help",issue:"Тревога и эмоционально тяжело"}},
    {title:"Дом небезопасен",type:"Экстренная поддержка",description:"Контакты 112, линии поддержки и кризисный маршрут в Санкт-Петербурге.",keywords:"срочно опасность опасно страшно боюсь насилие угрозы угроза бьют кризис безопасность экстренная помощь 112 телефон доверия",icon:"shield",action:{view:"help",issue:"Небезопасная ситуация дома"}}
  ];

  const searchSynonymGroups = [
    ["деньги","денег","денежный","финансы","финансовые","бюджет","расходы","траты","долги","доходы","платежи"],
    ["быт","домашние","дом","обязанности","уборка","готовка","посуду","дела","нагрузка","усталость"],
    ["ссоры","ссоримся","ругаемся","ругаться","спор","конфликт","скандал","разногласия","непонимание","обида"],
    ["общение","разговор","поговорить","говорить","диалог","обсудить"],
    ["слушать","слышать","слышит","выслушать","услышать"],
    ["границы","пространство","личное","давление","контроль","уважение"],
    ["родственники","родители","родные","мама","папа","свекровь","теща","тёща"],
    ["ребенок","ребёнок","рождения","малыш","декрет","родительство","уход"],
    ["психолог","специалист","консультация","семейный"],
    ["помощь","поддержка","помогите","обратиться","служба","центр"],
    ["опасность","опасно","насилие","угрозы","угроза","бьют","страшно","боюсь","кризис","безопасность","экстренно","срочно"],
    ["близость","отдалились","внимание","одиноко","одиночество","тепло","забота","нежность"],
    ["планы","будущее","цели","мечты","отпуск","отдых","поездка"]
  ];
  const searchStopWords = new Set(["как","что","это","мы","вы","я","мне","нам","мой","моя","наш","наша","и","а","но","или","из","за","по","в","во","на","у","от","для","с","со","к","ко","не","ни","ли","же","бы","то","так","очень","постоянно","все","всё","один","одна","друг","друга","другом","партнер","партнёр","партнера","партнёра","можем","можно","нужно","хочу","хотим","договориться","дома","есть","часто","всегда","иногда"]);

  function normalizeSearchText(value){
    return String(value || "").toLocaleLowerCase("ru").replace(/ё/g,"е").replace(/[^a-zа-я0-9]+/g," ").trim();
  }
  function searchGroupForToken(token){
    const prefix=token.slice(0,Math.min(4,token.length));
    return searchSynonymGroups.find(group=>group.some(term=>{
      const normalized=normalizeSearchText(term);
      const termPrefix=normalized.slice(0,Math.min(4,normalized.length));
      return normalized===token || (token.length>=4 && normalized.startsWith(prefix)) || (normalized.length>=4 && token.startsWith(termPrefix));
    }));
  }
  function scoreSearchResource(resource, query, tokens){
    const title=normalizeSearchText(resource.title);
    const corpus=normalizeSearchText([resource.title,resource.description,resource.keywords,resource.type].join(" "));
    const titleWords=new Set(title.split(" "));
    const corpusWords=new Set(corpus.split(" "));
    let score=0;
    if(query.length>=4 && query.split(" ").filter(word=>!searchStopWords.has(word)).every(word=>corpusWords.has(word))) score+=6;
    tokens.forEach(token=>{
      const group=searchGroupForToken(token);
      const terms=(group || [token]).map(normalizeSearchText);
      const matchedTerms=terms.filter(term=>corpusWords.has(term));
      if(matchedTerms.length){
        score+=matchedTerms.some(term=>titleWords.has(term)) || titleWords.has(token) ? 4 : 2;
      }
    });
    return score;
  }
  function renderSearchEmpty(message, detail){
    searchResultsContainer.replaceChildren();
    const empty=document.createElement("div");
    empty.className="search-empty";
    const icon=document.createElement("span");
    icon.className="i";
    icon.textContent="travel_explore";
    const title=document.createElement("p");
    title.textContent=message;
    const hint=document.createElement("small");
    hint.textContent=detail;
    empty.append(icon,title,hint);
    searchResultsContainer.append(empty);
  }
  function renderSearchResults(rawQuery){
    const query=normalizeSearchText(rawQuery);
    if(!query){
      lastSearchResults=[];
      renderSearchEmpty("Опишите ситуацию своими словами.","Например: «не можем договориться о деньгах»");
      return;
    }
    const tokens=query.split(" ").filter(token=>token.length>2 && !searchStopWords.has(token));
    const ranked=searchResources.map(resource=>({resource,score:scoreSearchResource(resource,query,tokens)}))
      .filter(item=>item.score>0)
      .sort((a,b)=>b.score-a.score)
      .slice(0,6);
    lastSearchResults=ranked.map(item=>item.resource);
    if(!lastSearchResults.length){
      renderSearchEmpty("Пока ничего не нашлось.","Попробуйте описать ситуацию другими словами.");
      return;
    }
    searchResultsContainer.replaceChildren();
    lastSearchResults.forEach((resource,index)=>{
      const button=document.createElement("button");
      button.type="button";
      button.className="search-result";
      button.dataset.searchIndex=String(index);
      const iconBox=document.createElement("span");
      iconBox.className="search-result-icon";
      const icon=document.createElement("span");
      icon.className="i";
      icon.textContent=resource.icon;
      iconBox.append(icon);
      const copy=document.createElement("span");
      copy.className="search-result-copy";
      const type=document.createElement("span");
      type.className="search-result-type";
      type.textContent=resource.type;
      const title=document.createElement("span");
      title.className="search-result-title";
      title.textContent=resource.title;
      const description=document.createElement("span");
      description.className="search-result-description";
      description.textContent=resource.description;
      copy.append(type,title,description);
      const arrow=document.createElement("span");
      arrow.className="i search-result-arrow";
      arrow.textContent="chevron_right";
      button.append(iconBox,copy,arrow);
      searchResultsContainer.append(button);
    });
  }
  function openSearchResource(resource){
    const action=resource.action || {};
    if(action.view) showView(action.view);
    if(action.topic) openTopicPrompt(action.topic);
    if(action.issue) renderHelpArticles(action.issue);
    if(action.dialog) openDialog(action.dialog);
    if(action.quiz) startQuiz();
  }
  searchFab.addEventListener("click",()=>{
    openDialog("search-dialog");
    searchInput.focus();
  });
  searchInput.addEventListener("input",()=>renderSearchResults(searchInput.value));
  searchForm.addEventListener("submit",event=>{
    event.preventDefault();
    renderSearchResults(searchInput.value);
  });
  searchResultsContainer.addEventListener("click",event=>{
    const button=event.target.closest("button[data-search-index]");
    if(!button) return;
    const resource=lastSearchResults[Number(button.dataset.searchIndex)];
    if(!resource) return;
    searchDialog.close();
    openSearchResource(resource);
  });
  searchDialog.addEventListener("close",()=>{
    searchInput.value="";
    lastSearchResults=[];
    renderSearchEmpty("Опишите ситуацию своими словами.","Например: «не можем договориться о деньгах»");
    searchFab.focus();
  });

  // Daily tasks + discussion question unified inside "Задания на сегодня".
  const taskChecks=$$(".today-check");
  let dailyQuestionAnswered=false;
  function updateToday(){
    const total=taskChecks.length+1;
    const count=taskChecks.filter(input=>input.checked).length+(dailyQuestionAnswered?1:0);
    $("#today-count").textContent=count+"/"+total;
    $("#today-ring").style.setProperty("--progress",(count/total*360)+"deg");
    const qRow=$("#today-question-row");
    const qBadge=$("#today-question-badge");
    const qBtn=$("#today-question-btn");
    if(qRow) qRow.classList.toggle("is-answered",dailyQuestionAnswered);
    if(qBadge) qBadge.textContent=dailyQuestionAnswered?"Вопрос дня · отвечено":"Вопрос дня";
    if(qBtn) qBtn.innerHTML=dailyQuestionAnswered
      ?"Вернуться к вопросу <span class=\"i tiny\">arrow_forward</span>"
      :"Ответить на вопрос <span class=\"i tiny\">arrow_forward</span>";
    if(count===total) toast("Все задания на сегодня выполнены — отличный шаг!");
  }
  taskChecks.forEach(input=>input.addEventListener("change",updateToday));

  // Story cards use placeholder copy pending expert review.
  const stories=[
    {kind:"ИДЕЯ ДЛЯ ДВОИХ",title:"Маленькие знаки заботы",text:"В этом формате появятся короткие идеи, которые можно попробовать в повседневной жизни. Конкретный совет будет добавлен после экспертной проверки.",symbol:"♡",theme:"story-feature"},
    {kind:"СОВЕТ СПЕЦИАЛИСТА",title:"Слышать друг друга",text:"Здесь будет короткая карточка с рекомендацией семейного психолога, авторством и ссылкой на подробный материал.",symbol:"✳",theme:"story-lilac"},
    {kind:"ПОПРОБУЙТЕ ВМЕСТЕ",title:"Время только для нас",text:"В этом формате разместим небольшое совместное упражнение с понятной продолжительностью и инструкцией.",symbol:"☼",theme:"story-peach"},
    {kind:"МЫСЛЬ ДНЯ",title:"Бережные границы",text:"Здесь будет мысль или цитата о взаимном уважении. Источник и авторство будут указаны в карточке.",symbol:"❋",theme:"story-green"}
  ];
  let storyIndex=0;
  function renderStory(){
    const story=stories[storyIndex];
    $("#story-kind").textContent=story.kind;
    $("#story-heading").textContent=story.title;
    $("#story-description").textContent=story.text;
    $("#story-illustration").textContent=story.symbol;
    $("#story-modal-surface").className="story-modal-surface "+story.theme;
    $("#story-progress-bar").style.width=((storyIndex+1)/stories.length*100)+"%";
    $("#story-prev").disabled=storyIndex===0;
    $("#story-prev").style.opacity=storyIndex===0?".45":"1";
    $("#story-next").innerHTML=storyIndex===stories.length-1 ? "Готово" : "Дальше <span class=\"i tiny\">arrow_forward</span>";
  }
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

  // Practice filters.
  $$(".filter-chip").forEach(button=>button.addEventListener("click",()=>{
    $$(".filter-chip").forEach(chip=>{
      const active=chip===button;
      chip.classList.toggle("selected",active);
      chip.setAttribute("aria-selected",active?"true":"false");
    });
    const category=button.dataset.filter;
    $$(".practice-item").forEach(card=>{card.hidden=category!=="all" && card.dataset.category!==category;});
    const dialogueSection=$("#practice-dialogues");
    if(dialogueSection) dialogueSection.hidden=category!=="all" && category!=="dialogs";
  }));

  // A short, non-diagnostic demo questionnaire. It creates a discussion prompt, not a score.
  const quizQuestions=[
    {question:"Как вам удобнее обсуждать общие планы?",options:["Заранее выделить время и всё обсудить","Обсуждать по мере появления вопросов","Сначала записать идеи, а потом вернуться к ним"]},
    {question:"Как вам комфортнее напоминать друг другу о договорённости?",options:["Спокойно сказать лично","Написать короткое сообщение","Заранее договориться о напоминании"]},
    {question:"С чего проще начать разговор о сложной теме?",options:["С конкретной ситуации","С того, что каждый чувствует","С вопроса о том, чего хочется достичь вместе"]}
  ];
  let quizIndex=0;
  let quizAnswers=[];
  function renderQuiz(){
    const question=quizQuestions[quizIndex];
    $("#quiz-step-label").textContent="ВОПРОС "+(quizIndex+1)+" ИЗ "+quizQuestions.length;
    $("#quiz-progress-percent").textContent=Math.round(((quizIndex+1)/quizQuestions.length)*100)+"%";
    $("#quiz-progress-bar").style.width=((quizIndex+1)/quizQuestions.length*100)+"%";
    $("#quiz-question").textContent=question.question;
    $("#quiz-options").innerHTML="";
    question.options.forEach((option,index)=>{
      const button=document.createElement("button");
      button.type="button";
      button.className="quiz-option";
      button.textContent=option;
      button.addEventListener("click",()=>{
        quizAnswers[quizIndex]=option;
        $$(".quiz-option",$("#quiz-options")).forEach((item,i)=>item.classList.toggle("selected",i===index));
        $("#quiz-next")?.remove();
        const action=document.createElement("button");
        action.type="button";
        action.id="quiz-next";
        action.className="button button-primary quiz-next";
        action.textContent=quizIndex===quizQuestions.length-1 ? "Посмотреть итог" : "Следующий вопрос";
        action.addEventListener("click",()=>{
          if(quizIndex<quizQuestions.length-1){quizIndex++;renderQuiz();}
          else showQuizResult();
        });
        $("#quiz-options").after(action);
      });
      $("#quiz-options").appendChild(button);
    });
  }
  function showQuizResult(){
    $("#quiz-stage").hidden=true;
    $("#quiz-result").hidden=false;
    const answers=quizAnswers.map((answer,index)=>(index+1)+". "+quizQuestions[index].question+" — "+answer);
    $("#quiz-summary").textContent="Ваши ответы:\n"+answers.join("\n")+"\n\nПопробуйте сравнить их с ответами партнёра, если оба захотите ими поделиться.";
    $("#quiz-progress-percent").textContent="100%";
  }
  function startQuiz(){
    quizIndex=0;
    quizAnswers=[];
    $("#quiz-stage").hidden=false;
    $("#quiz-result").hidden=true;
    renderQuiz();
    openDialog("quiz-dialog");
  }
  $$("[data-start-quiz]").forEach(button=>button.addEventListener("click",startQuiz));
  $("#quiz-dialog").addEventListener("close",()=>{
    $("#quiz-next")?.remove();
    $("#quiz-stage").hidden=false;
    $("#quiz-result").hidden=true;
  });

  // Paired daily question: each response is entered separately on the same demo device.
  let dailyMyAnswer="";
  let dailyPartnerAnswer="";
  function resetDailyQuestion(){
    dailyMyAnswer="";
    dailyPartnerAnswer="";
    $("#daily-answer").value="";
    $("#partner-daily-answer").value="";
    $("#answer-my-step").hidden=false;
    $("#answer-partner-step").hidden=true;
    $("#answer-complete-step").hidden=true;
    $("#answer-step-dot-1").classList.add("active");
    $("#answer-step-dot-2").classList.remove("active");
  }
  function showDailyAnswers(includePartner){
    dailyQuestionAnswered=true;
    updateToday();
    $("#answer-my-step").hidden=true;
    $("#answer-partner-step").hidden=true;
    $("#answer-complete-step").hidden=false;
    $("#answer-step-dot-1").classList.add("active");
    $("#answer-step-dot-2").classList.toggle("active",includePartner);
    $("#answer-complete-title").textContent=includePartner?"Оба ответа готовы":"Ваш ответ сохранён";
    $("#answer-complete-description").textContent=includePartner?"Ответы можно сравнить и использовать как начало разговора.":"Вы можете вернуться к вопросу самостоятельно или пригласить партнёра позже.";
    $("#daily-my-answer-preview").textContent=dailyMyAnswer;
    $("#daily-partner-preview-card").hidden=!includePartner;
    $("#daily-partner-answer-preview").textContent=dailyPartnerAnswer;
  }
  $("#save-my-daily-answer").addEventListener("click",()=>{
    dailyMyAnswer=$("#daily-answer").value.trim();
    if(!dailyMyAnswer){toast("Сначала напишите свой ответ");return;}
    $("#answer-my-step").hidden=true;
    $("#answer-partner-step").hidden=false;
    $("#answer-step-dot-2").classList.add("active");
    $("#partner-daily-answer").focus();
  });
  $("#keep-own-daily-answer").addEventListener("click",()=>{
    if(!dailyMyAnswer) return;
    showDailyAnswers(false);
  });
  $("#save-both-daily-answers").addEventListener("click",()=>{
    dailyPartnerAnswer=$("#partner-daily-answer").value.trim();
    if(!dailyPartnerAnswer){toast("Можно сохранить только свой ответ или заполнить ответ партнёра");return;}
    showDailyAnswers(true);
  });
  $("#question-dialog").addEventListener("close",resetDailyQuestion);

  // Programme progress is local, independent of dates and notifications.
  let completedProgramDays=0;
  try{completedProgramDays=Math.max(0,Math.min(21,Number(localStorage.getItem("vmeste:program-days"))||0));}catch(error){}
  function updateProgramProgress(){
    const percent=Math.round(completedProgramDays/21*100);
    $("#program-progress-label").textContent="Пройдено "+completedProgramDays+" из 21 дней";
    $("#program-progress-percent").textContent=percent+"%";
    $("#program-progress-bar").style.width=percent+"%";
    $("#program-next-step-label").textContent=completedProgramDays>=21?"Демонстрационная программа завершена.":"Следующий шаг: день "+(completedProgramDays+1)+" из 21.";
    $("#program-complete-day").disabled=completedProgramDays>=21;
    $("#program-complete-day").textContent=completedProgramDays>=21?"Программа завершена":"Отметить день "+(completedProgramDays+1);
    const homeProgress=$("#program-home-progress");
    if(homeProgress) homeProgress.textContent=completedProgramDays?("Пройдено "+completedProgramDays+" из 21 дней"):"";
  }
  $("#program-complete-day").addEventListener("click",()=>{
    if(completedProgramDays>=21) return;
    completedProgramDays++;
    try{localStorage.setItem("vmeste:program-days",String(completedProgramDays));}catch(error){}
    updateProgramProgress();
    toast("Прогресс сохранён на этом устройстве");
  });
  updateProgramProgress();

  // Card deck: browse one card at a time and save the deck to favourites.
  const deckCards=[
    {type:"ВОПРОС ДЛЯ ДВОИХ",title:"Карточка-вопрос",description:"Здесь будет один открытый вопрос, на который каждый сможет ответить отдельно."},
    {type:"ИДЕЯ ДЛЯ ДВОИХ",title:"Карточка-идея",description:"Здесь появится небольшое совместное действие или идея для повседневной жизни."},
    {type:"РЕФЛЕКСИЯ",title:"Карточка для размышления",description:"Здесь будет короткая тема для личной рефлексии или спокойного разговора."}
  ];
  let deckIndex=0;
  function renderDeckCard(){
    const card=deckCards[deckIndex];
    $("#deck-card-type").textContent=card.type;
    $("#deck-card-count").textContent=(deckIndex+1)+" / "+deckCards.length;
    $("#deck-card-title").textContent=card.title;
    $("#deck-card-description").textContent=card.description;
    $("#deck-previous").disabled=deckIndex===0;
    $("#deck-next").textContent=deckIndex===deckCards.length-1?"Начать сначала":"Следующая карточка";
  }
  $("#deck-previous").addEventListener("click",()=>{
    deckIndex=Math.max(0,deckIndex-1);
    renderDeckCard();
  });
  $("#deck-next").addEventListener("click",()=>{
    deckIndex=deckIndex===deckCards.length-1?0:deckIndex+1;
    renderDeckCard();
  });
  $("#deck-save-card").addEventListener("click",()=>toggleFavorite("card-deck"));
  $("#card-deck-dialog").addEventListener("close",()=>{deckIndex=0;renderDeckCard();});
  renderDeckCard();

  // Topic dialogue: choose a prompt to start a conversation.
  const topicPrompts={
    "Быт и обязанности":{symbol:"⌂",prompt:"Как вам удобнее распределять повседневные дела?",options:["Закрепить постоянные зоны ответственности","Чередовать задачи","Обсуждать распределение каждую неделю"]},
    "Деньги и бюджет":{symbol:"₽",prompt:"Как вам комфортнее планировать общие расходы?",options:["Общий бюджет на совместные расходы","Заранее согласовывать общие траты","Обсуждать бюджет раз в неделю"]},
    "Личные границы":{symbol:"☼",prompt:"Как вам удобнее планировать время для себя?",options:["Регулярное личное время","Несколько свободных вечеров в неделю","Договариваться по ситуации"]},
    "Родственники":{symbol:"♡",prompt:"Как вам комфортнее планировать встречи с родственниками?",options:["Планировать заранее","Решать по обстоятельствам","Иногда встречаться отдельно"]},
    "Общение и разногласия":{symbol:"…",prompt:"Как вам удобнее возвращаться к непростому разговору?",options:["Сразу, если оба готовы","После небольшой паузы","Заранее назначить время"]},
    "Совместные планы":{symbol:"✦",prompt:"Как вам удобнее выбирать общие планы?",options:["Планировать на месяц вперёд","Выбирать планы на неделю","Оставлять пространство для спонтанности"]}
  };
  function openTopicPrompt(topic){
    const details=topicPrompts[topic];
    if(!details) return;
    $("#topic-dialog-title").textContent=topic;
    $("#topic-dialog-symbol").textContent=details.symbol;
    $("#topic-prompt").textContent=details.prompt;
    const options=$("#topic-options");
    options.replaceChildren();
    details.options.forEach(option=>{
      const choice=document.createElement("button");
      choice.type="button";
      choice.className="topic-option";
      choice.textContent=option;
      choice.addEventListener("click",()=>{
        $$(".topic-option").forEach(item=>item.classList.toggle("selected",item===choice));
      });
      options.appendChild(choice);
    });
    openDialog("topic-dialog");
  }
  $$("[data-topic]").forEach(button=>button.addEventListener("click",()=>openTopicPrompt(button.dataset.topic)));

  // Help assistant: issue description -> practical steps -> informational articles -> specialist support.
  const helpRoutes={
    "Финансы, жильё и льготы":{
      category:"СОЦИАЛЬНАЯ ПОДДЕРЖКА",
      description:"Если семье нужна ясность с выплатами, льготами, документами или жилищными вопросами, разберитесь по шагам и при необходимости обратитесь к специалисту.",
      specialist:"Специалист по социальной работе",
      icon:"volunteer_activism",
      specialistDescription:"Помогает разобраться в мерах социальной поддержки, выплатах, жилищных вопросах, документах и доступных организациях.",
      institution:"Название учреждения социальной поддержки Санкт-Петербурга",
      solutions:[
        {title:"Собрать исходную информацию",text:"Заглушка для списка сведений, которые помогут описать ситуацию."},
        {title:"Проверить возможные меры поддержки",text:"Заглушка для понятного маршрута проверки льгот, выплат и условий участия."}
      ],
      articles:[
        {title:"Материал: выплаты и льготы",text:"Здесь будет статья с объяснением основных вариантов поддержки и условий их получения."},
        {title:"Материал: жильё и семейные обстоятельства",text:"Здесь будет материал о возможных маршрутах решения жилищного вопроса."},
        {title:"Подготовка к разговору со специалистом",text:"Здесь будет короткий список того, что полезно подготовить к первой консультации."}
      ]
    },
    "Семье нужна социальная поддержка":{
      category:"СОЦИАЛЬНАЯ ПОДДЕРЖКА СЕМЬИ",
      description:"Если семье с детьми или молодой паре нужна внешняя опора, здесь собраны первые шаги, полезные материалы и маршрут к профильному специалисту.",
      specialist:"Специалист по социальной работе",
      icon:"family_restroom",
      specialistDescription:"Помогает оценить жизненную ситуацию семьи, сориентироваться в социальных услугах, сопровождении и доступных организациях Санкт-Петербурга.",
      institution:"Название семейного центра или учреждения Санкт-Петербурга",
      solutions:[
        {title:"Определить, какая поддержка нужна сейчас",text:"Заглушка для простого способа сформулировать запрос семьи."},
        {title:"Выбрать удобный способ обращения",text:"Заглушка для вариантов первичного контакта и сопровождения."}
      ],
      articles:[
        {title:"Материал: социальное сопровождение семьи",text:"Здесь будет объяснение, какую поддержку можно получить и в каких случаях."},
        {title:"Материал: поддержка семей с детьми",text:"Здесь будет обзор подходящих ресурсов и возможных следующих шагов."}
      ]
    },
    "Не удаётся распределить бытовую нагрузку":{
      category:"ОТНОШЕНИЯ И ПОВСЕДНЕВНАЯ ЖИЗНЬ",
      description:"Повторяющиеся споры о домашних делах часто связаны с усталостью и невысказанными ожиданиями. Начните с короткого плана ниже.",
      specialist:"Психолог",
      icon:"psychology",
      specialistDescription:"Помогает паре разобраться в повторяющемся напряжении, ожиданиях и способах обсуждать распределение повседневных обязанностей.",
      institution:"Название психологического центра Санкт-Петербурга",
      solutions:[
        {title:"Описать ситуацию без поиска виноватого",text:"Заглушка для короткого упражнения, которое помогает сформулировать проблему."},
        {title:"Подготовить тему для разговора",text:"Заглушка для последовательности вопросов или совместной практики."}
      ],
      articles:[
        {title:"Материал: почему бытовые вопросы становятся конфликтом",text:"Здесь будет статья о распределении нагрузки, ожиданиях и повторяющихся спорах."},
        {title:"Материал: как подготовиться к совместному разговору",text:"Здесь будет практический материал с безопасным сценарием обсуждения."}
      ]
    },
    "Конфликты и непонимание":{
      category:"ПСИХОЛОГИЧЕСКАЯ ПОДДЕРЖКА",
      description:"Когда ссоры повторяются и разговор заходит в тупик, важно сначала снизить напряжение и выбрать удобный следующий шаг.",
      specialist:"Психолог",
      icon:"psychology",
      specialistDescription:"Помогает разобраться в повторяющихся конфликтах, эмоциональных реакциях и трудностях общения. Формат консультации и возможность индивидуальной встречи будут указаны в карточке центра.",
      institution:"Название психологического центра Санкт-Петербурга",
      solutions:[
        {title:"Определить ближайшую задачу",text:"Заглушка для безопасного первого шага, если разговор становится слишком напряжённым."},
        {title:"Выбрать формат дальнейшего разговора",text:"Заглушка для вариантов самостоятельного обсуждения или обращения за помощью."}
      ],
      articles:[
        {title:"Материал: повторяющиеся конфликты",text:"Здесь будет статья о типичных сценариях конфликтов и вариантах дальнейших действий."},
        {title:"Материал: разговор, который трудно начать",text:"Здесь будет пошаговый материал для подготовки к сложной беседе."},
        {title:"Когда стоит обратиться к психологу",text:"Здесь будут ориентиры для выбора профессиональной поддержки без постановки диагноза."}
      ]
    },
    "Тревога и эмоционально тяжело":{
      category:"ПСИХОЛОГИЧЕСКАЯ ПОДДЕРЖКА",
      description:"Если накопились усталость, тревога или ощущение одиночества, можно двигаться маленькими шагами — самостоятельно или вместе со специалистом.",
      specialist:"Психолог",
      icon:"psychology",
      specialistDescription:"Помогает обсудить эмоциональное состояние, тревогу, переживания и то, как они влияют на повседневную жизнь и отношения.",
      institution:"Название психологического центра Санкт-Петербурга",
      solutions:[
        {title:"Определить, какая поддержка нужна",text:"Заглушка для бережной самопроверки и выбора подходящего следующего шага."},
        {title:"Подготовиться к первой консультации",text:"Заглушка для списка вопросов, которые можно обсудить со специалистом."}
      ],
      articles:[
        {title:"Материал: эмоциональная нагрузка",text:"Здесь будет материал о переживаниях, усталости и способах поиска поддержки."},
        {title:"Материал: как выбрать формат консультации",text:"Здесь будет объяснение возможных форматов психологической помощи."}
      ]
    },
    "Отношения с родственниками и личные границы":{
      category:"ПСИХОЛОГИЧЕСКАЯ ПОДДЕРЖКА",
      description:"Давление близких или разные представления о границах могут создавать напряжение внутри пары. Ниже — ориентиры, с чего начать.",
      specialist:"Психолог",
      icon:"psychology",
      specialistDescription:"Помогает разобраться с эмоционально сложными отношениями, личными границами и подготовить безопасный способ обсуждения ситуации.",
      institution:"Название психологического центра Санкт-Петербурга",
      solutions:[
        {title:"Определить, что именно вызывает напряжение",text:"Заглушка для структурирования ситуации и личных границ."},
        {title:"Подготовить следующий разговор или решение",text:"Заглушка для вариантов самостоятельного шага и профессиональной поддержки."}
      ],
      articles:[
        {title:"Материал: личные границы",text:"Здесь будет статья о границах и уважительном взаимодействии."},
        {title:"Материал: влияние родственников на отношения",text:"Здесь будет материал о семейных ролях и способах выстраивания взаимодействия."}
      ]
    },
    "Небезопасная ситуация дома":{
      category:"КРИЗИСНАЯ ПОДДЕРЖКА",
      description:"Если дома есть угрозы, насилие или страх за себя, главный приоритет — ваша безопасность. При прямой угрозе звоните 112 или на круглосуточную линию 8 800 7000 600.",
      specialist:"Специалист кризисного центра",
      icon:"health_and_safety",
      specialistDescription:"Помогает сориентироваться в доступных вариантах безопасной поддержки и определить дальнейшие действия. Этот маршрут предназначен для индивидуального обращения.",
      institution:"Название кризисного центра Санкт-Петербурга",
      solutions:[
        {title:"В первую очередь оценить безопасность",text:"Здесь будет безопасный алгоритм первичных действий и вариантов экстренного обращения."},
        {title:"Выбрать безопасный канал связи",text:"Здесь будут рекомендации по конфиденциальному обращению и защите личной информации."}
      ],
      articles:[
        {title:"Материал: куда обратиться в кризисной ситуации",text:"Здесь будет проверенная информация о кризисных службах Санкт-Петербурга."},
        {title:"Материал: цифровая безопасность",text:"Здесь будут рекомендации о безопасном использовании устройства и истории обращений."}
      ],
      safety:true
    }
  };
  const helpRelatedPractices={
    "Не удаётся распределить бытовую нагрузку":[{title:"Обсудить распределение дел",type:"Тема для разговора",topic:"Быт и обязанности"},{id:"exercise-listening"}],
    "Конфликты и непонимание":[{id:"exercise-listening"},{id:"card-deck"}],
    "Тревога и эмоционально тяжело":[{id:"habit-rituals"},{id:"daily-question"}],
    "Отношения с родственниками и личные границы":[{title:"Поговорить о личных границах",type:"Тема для разговора",topic:"Личные границы"},{id:"card-deck"}]
  };
  function renderHelpArticles(issue){
    const route=helpRoutes[issue];
    if(!route) return;
    $("#help-issue-title").textContent=issue;
    $("#help-route-category").textContent=route.category;
    const descriptionEl=$("#help-issue-description");
    if(descriptionEl) descriptionEl.textContent=route.description || "";
    const solutions=$("#help-solutions");
    solutions.replaceChildren();
    route.solutions.forEach((solution,index)=>{
      const card=document.createElement("article");
      card.className="help-solution-card";
      const number=document.createElement("span");
      number.className="help-solution-number";
      number.textContent=String(index+1).padStart(2,"0");
      const copy=document.createElement("div");
      const title=document.createElement("b");
      title.textContent=solution.title;
      const description=document.createElement("p");
      description.textContent=solution.text;
      copy.append(title,description);
      card.append(number,copy);
      solutions.append(card);
    });
    const list=$("#help-articles");
    list.replaceChildren();
    route.articles.forEach(article=>{
      const details=document.createElement("details");
      details.className="help-article";
      const summary=document.createElement("summary");
      summary.textContent=article.title;
      const paragraph=document.createElement("p");
      paragraph.textContent=article.text;
      details.append(summary,paragraph);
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
      title.textContent=practice.title||(item&&item.title)||"Открыть практику";
      copy.append(type,title);
      const arrow=document.createElement("span");
      arrow.className="i";
      arrow.textContent="arrow_forward";
      button.append(copy,arrow);
      button.addEventListener("click",()=>{
        if(practice.topic) openTopicPrompt(practice.topic);
        else if(item.quiz) startQuiz();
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
  $("#help-back").addEventListener("click",()=>{
    $("#help-detail").hidden=true;
    $("#help-start").hidden=false;
    $("#help-start").scrollIntoView({behavior:"smooth",block:"start"});
  });

  showView("home");
  updateToday();

  // Auto-open onboarding on first visit.
  try{
    if(!localStorage.getItem(ONBOARDING_KEY)){
      openOnboarding(0);
    }
  }catch(error){}
})();
