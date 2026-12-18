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
  $$("[data-go]").forEach(button=>button.addEventListener("click",()=>showView(button.dataset.go)));

  let toastTimer;
  function toast(message){
    const element=$("#toast");
    element.textContent=message;
    element.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer=window.setTimeout(()=>element.classList.remove("show"),2300);
  }
  $$("[data-toast]").forEach(button=>button.addEventListener("click",()=>toast(button.dataset.toast)));

  function openDialog(id){
    const dialog=$("#"+id);
    if(dialog && typeof dialog.showModal==="function") dialog.showModal();
  }
  $$("[data-open]").forEach(button=>button.addEventListener("click",()=>openDialog(button.dataset.open)));
  $$("[data-close]").forEach(button=>button.addEventListener("click",()=>{
    const dialog=$("#"+button.dataset.close);
    if(dialog) dialog.close();
  }));
  $$("dialog").forEach(dialog=>dialog.addEventListener("click",event=>{
    if(event.target===dialog) dialog.close();
  }));

  // Search prototype: local keyword matching with a small Russian synonym dictionary.
  // It does not call an AI model or send the query to a server.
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
    {title:"Быт и обязанности",type:"Тема для диалога",description:"Обсудить домашние дела, нагрузку и распределение ответственности.",keywords:"быт домашние дела дом уборка готовка посуда обязанности нагрузка усталость распределение справедливость",icon:"home",action:{view:"practices",topic:"Быт и обязанности"}},
    {title:"Деньги и бюджет",type:"Тема для диалога",description:"Поговорить об общих расходах, личных деньгах и семейном бюджете.",keywords:"деньги денег денежный финансы финансовые бюджет расходы траты долги доходы покупки жилье жильё выплаты",icon:"payments",action:{view:"practices",topic:"Деньги и бюджет"}},
    {title:"Личные границы",type:"Тема для диалога",description:"Обсудить личное пространство, время для себя и взаимное уважение.",keywords:"границы личное пространство свобода отдельное время для себя давление контроль уважение",icon:"person_raised_hand",action:{view:"practices",topic:"Личные границы"}},
    {title:"Родственники",type:"Тема для диалога",description:"Найти общий подход к общению с родителями и другими близкими.",keywords:"родственники родствен родные мама папа родители свекровь теща тёща визиты границы",icon:"family_restroom",action:{view:"practices",topic:"Родственники"}},
    {title:"Общение и разногласия",type:"Тема для диалога",description:"Подготовиться к сложному разговору и обсудить повторяющиеся конфликты.",keywords:"общение коммуникация ссоры ссоримся ругаемся спор конфликт скандал разногласия непонимание обида разговор",icon:"forum",action:{view:"practices",topic:"Общение и разногласия"}},
    {title:"Совместные планы",type:"Тема для диалога",description:"Обсудить общие цели, ожидания и то, чего хочется в будущем.",keywords:"планы будущее цели мечты отпуск отдых поездка вместе семья",icon:"event",action:{view:"practices",topic:"Совместные планы"}},
    {title:"Не можем договориться о быте",type:"Помощь",description:"Короткие материалы о домашних обязанностях и распределении нагрузки.",keywords:"быт дом дела обязанности уборка готовка посуда нагрузка усталость ссоры",icon:"menu_book",action:{view:"help",issue:"Не можем договориться о быте"}},
    {title:"Деньги, жильё или выплаты",type:"Помощь",description:"Материалы о бюджете и о том, где искать социальную поддержку.",keywords:"деньги денег финансы бюджет расходы траты жилье жильё выплаты долги доходы помощь поддержка",icon:"support",action:{view:"help",issue:"Деньги, жильё или выплаты"}},
    {title:"Частые ссоры и непонимание",type:"Помощь",description:"Материалы о конфликтах, паузах и возвращении к непростому разговору.",keywords:"ссоры ссоримся ругаемся спор конфликт скандал разногласия непонимание обида общение разговор",icon:"favorite",action:{view:"help",issue:"Частые ссоры и непонимание"}},
    {title:"Сложности с родственниками",type:"Помощь",description:"Как договориться о границах и общении с близкими.",keywords:"родственники родители родствен мама папа свекровь теща тёща границы давление",icon:"family_restroom",action:{view:"help",issue:"Сложности с родственниками"}},
    {title:"Стало тяжело после рождения ребёнка",type:"Помощь",description:"Материалы об адаптации семьи и распределении новой нагрузки.",keywords:"ребенок ребёнок рождения малыш декрет родительство усталость нагрузка уход обязанности помощь",icon:"child_care",action:{view:"help",issue:"Стало тяжело после рождения ребёнка"}},
    {title:"Найти помощь специалиста",type:"Помощь специалиста",description:"Перейти к вариантам обращения за семейной или психологической поддержкой.",keywords:"психолог специалист семейный психолог социальная служба нко центр помощь поддержка консультация",icon:"support_agent",action:{view:"help",issue:"Не знаем, какую поддержку можем получить",specialist:true}},
    {title:"Экстренная помощь",type:"Экстренные контакты",description:"Номера экстренных служб и контакты поддержки для женщин в кризисной ситуации.",keywords:"срочно опасность опасно страшно боюсь насилие угрозы угроза бьют кризис безопасность экстренная помощь 112 телефон доверия",icon:"emergency",action:{view:"help"}}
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
    if(action.topic){
      const topicButton=$$("[data-topic]").find(button=>button.dataset.topic===action.topic);
      topicButton?.click();
    }
    if(action.issue){
      const issueButton=$$(".issue-row").find(button=>button.dataset.issue===action.issue);
      issueButton?.click();
      if(action.specialist) $("#help-expert")?.click();
    }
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

  // Daily tasks use local demo state only.
  const taskChecks=$$(".today-check");
  function updateToday(){
    const count=taskChecks.filter(input=>input.checked).length;
    $("#today-count").textContent=count+"/3";
    $("#today-ring").style.setProperty("--progress",(count/3*360)+"deg");
    if(count===3) toast("Все три дела отмечены — отличный маленький шаг!");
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
    $(".practice-item").forEach(card=>{card.hidden=category!=="all" && card.dataset.category!==category;});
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

  // Daily answer is not sent anywhere and is not shared with a partner in this prototype.
  $("#save-daily-answer").addEventListener("click",()=>{
    const answer=$("#daily-answer").value.trim();
    if(!answer){toast("Сначала напишите ответ");return;}
    $("#question-dialog").close();
    $("#daily-answer").value="";
    toast("Ответ принят в демонстрационном сценарии; отправка не выполняется");
  });

  // Topic dialogue: structure placeholder pending expert review.
  const topicPrompts={
    "Быт и обязанности":{symbol:"⌂",prompt:"Как вам удобнее распределять повседневные дела?",options:["Закрепить постоянные зоны ответственности","Чередовать задачи","Обсуждать распределение каждую неделю"]},
    "Деньги и бюджет":{symbol:"₽",prompt:"Как вам комфортнее планировать общие расходы?",options:["Общий бюджет на совместные расходы","Заранее согласовывать общие траты","Обсуждать бюджет раз в неделю"]},
    "Личные границы":{symbol:"☼",prompt:"Как вам удобнее планировать время для себя?",options:["Регулярное личное время","Несколько свободных вечеров в неделю","Договариваться по ситуации"]},
    "Родственники":{symbol:"♡",prompt:"Как вам комфортнее планировать встречи с родственниками?",options:["Планировать заранее","Решать по обстоятельствам","Иногда встречаться отдельно"]},
    "Общение и разногласия":{symbol:"…",prompt:"Как вам удобнее возвращаться к непростому разговору?",options:["Сразу, если оба готовы","После небольшой паузы","Заранее назначить время"]},
    "Совместные планы":{symbol:"✦",prompt:"Как вам удобнее выбирать общие планы?",options:["Планировать на месяц вперёд","Выбирать планы на неделю","Оставлять пространство для спонтанности"]}
  };
  let selectedTopic="";
  let selectedTopicOption="";
  const savedTopics=[];
  function renderSavedTopics(){
    $("#saved-empty").hidden=savedTopics.length>0;
    $("#saved-list").innerHTML="";
    savedTopics.forEach(topic=>{
      const item=document.createElement("div");
      item.className="saved-item";
      const symbol=document.createElement("span");
      symbol.textContent="♡";
      const content=document.createElement("div");
      const title=document.createElement("b");
      title.textContent=topic.name;
      const note=document.createElement("small");
      note.textContent="Ваш вариант: "+topic.answer;
      content.append(title,note);
      item.append(symbol,content);
      $("#saved-list").appendChild(item);
    });
  }
  $$("[data-topic]").forEach(button=>button.addEventListener("click",()=>{
    selectedTopic=button.dataset.topic;
    selectedTopicOption="";
    const details=topicPrompts[selectedTopic];
    $("#topic-dialog-title").textContent=selectedTopic;
    $("#topic-dialog-symbol").textContent=details.symbol;
    $("#topic-prompt").textContent=details.prompt;
    $("#topic-options").innerHTML="";
    $("#save-agreement").disabled=true;
    details.options.forEach(option=>{
      const choice=document.createElement("button");
      choice.type="button";
      choice.className="topic-option";
      choice.textContent=option;
      choice.addEventListener("click",()=>{
        selectedTopicOption=option;
        $$(".topic-option").forEach(item=>item.classList.toggle("selected",item===choice));
        $("#save-agreement").disabled=false;
      });
      $("#topic-options").appendChild(choice);
    });
    openDialog("topic-dialog");
  }));
  $("#save-agreement").addEventListener("click",()=>{
    if(!selectedTopic || !selectedTopicOption) return;
    savedTopics.unshift({name:selectedTopic,answer:selectedTopicOption});
    renderSavedTopics();
    $("#topic-dialog").close();
    toast("Тема сохранена в демонстрационном списке");
  });

  // Help flow: category -> short articles -> a concrete support service.
  const helpContent = {
    "Не можем договориться о быте": [
      {title:"Начните с наблюдений, а не с претензий",text:"Перечислите повторяющиеся задачи и время, которое они занимают. Затем распределите ответственность целиком, а не только отдельные напоминания."},
      {title:"Вернитесь к договорённости через неделю",text:"Обсудите, что оказалось удобным, а что стоит перераспределить. Домашние обязанности могут меняться вместе с нагрузкой и обстоятельствами."}
    ],
    "Деньги, жильё или выплаты": [
      {title:"Разделите общие и личные расходы",text:"Сначала перечислите обязательные общие траты. Затем отдельно обсудите личные деньги и решения, которые каждый принимает самостоятельно."},
      {title:"Уточняйте социальную поддержку по региону",text:"Условия выплат и социальных услуг могут различаться. Начать поиск можно с официального органа социальной защиты вашего региона."}
    ],
    "Частые ссоры и непонимание": [
      {title:"Сделайте паузу, если разговор накаляется",text:"Договоритесь о короткой паузе и конкретном времени, когда вернётесь к теме. Пауза нужна не для наказания молчанием, а чтобы продолжить разговор спокойнее."},
      {title:"Обсуждайте конкретную ситуацию",text:"Опишите один эпизод и то, что вы почувствовали или о чём беспокоитесь. Избегайте обобщений вроде «ты всегда» и «ты никогда»."}
    ],
    "Сложности с родственниками": [
      {title:"Сначала согласуйте границы внутри пары",text:"Обсудите между собой, что для вас приемлемо в вопросах визитов, советов, личной информации и помощи родственникам."},
      {title:"Заранее выберите общую формулировку",text:"Если нужно обозначить границу родственникам, договоритесь о спокойном и понятном ответе, который оба готовы поддержать."}
    ],
    "Стало тяжело после рождения ребёнка": [
      {title:"Пересмотрите распределение повседневной нагрузки",text:"После рождения ребёнка меняется объём задач. Обсуждайте не только разовую помощь, но и полноценную ответственность за отдельные дела."},
      {title:"Просите о конкретной поддержке",text:"Вместо общего «помогите» можно попросить о конкретном безопасном деле: купить продукты, приготовить еду или погулять с ребёнком."}
    ],
    "Не знаем, какую поддержку можем получить": [
      {title:"Определите, какой вопрос нужно решить",text:"Социальные, семейные, психологические и юридические вопросы могут решаться разными службами. Начните с самого срочного запроса."},
      {title:"Подготовьте короткое описание ситуации",text:"Запишите, что происходит, какая помощь нужна и как с вами безопасно связаться. Это поможет быстрее объяснить запрос специалисту."}
    ]
  };
  let selectedHelpIssue = "";
  function renderHelpArticles(issue){
    selectedHelpIssue = issue;
    $("#help-issue-title").textContent = issue;
    const list = $("#help-articles");
    list.replaceChildren();
    (helpContent[issue] || []).forEach(article=>{
      const details = document.createElement("details");
      details.className = "help-article";
      const summary = document.createElement("summary");
      summary.textContent = article.title;
      const paragraph = document.createElement("p");
      paragraph.textContent = article.text;
      details.append(summary,paragraph);
      list.append(details);
    });
    $("#help-detail").hidden = false;
    $("#help-specialists").hidden = true;
    $$(".issue-row").forEach(row=>row.hidden = true);
    $("#help-back").focus();
    $("#help-detail").scrollIntoView({behavior:"smooth",block:"nearest"});
  }
  $$(".issue-row").forEach(button=>button.addEventListener("click",()=>{
    renderHelpArticles(button.dataset.issue);
  }));
  $("#help-expert").addEventListener("click",()=>{
    $("#help-detail").hidden = true;
    $("#help-specialists").hidden = false;
    $("#help-specialists-back").focus();
    $("#help-specialists").scrollIntoView({behavior:"smooth",block:"nearest"});
  });
  $("#help-back").addEventListener("click",()=>{
    $("#help-detail").hidden = true;
    $$(".issue-row").forEach(row=>row.hidden = false);
  });
  $("#help-specialists-back").addEventListener("click",()=>{
    $("#help-specialists").hidden = true;
    $("#help-detail").hidden = false;
    $("#help-expert").focus();
  });

  // Keep the initial state predictable on refresh.
  showView("home");
})();