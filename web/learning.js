'use strict';
// Course buttons reuse the existing task loader; choosing a course runs no collector.
const learningCourses = [
  ['python-basics','Python 基础','解释器、版本与基础依赖','coding','Py'],
  ['node-basics','Node.js / npm','JavaScript 运行与包管理','coding','JS'],
  ['java-jdk','Java / JDK','编译器与 Java 程序运行','coding','Jv'],
  ['notebook-data','Notebook 数据分析','Jupyter 内核、NumPy 与 Pandas','data','Nb'],
  ['sqlite-basics','SQLite 数据库','数据库文件与 SQL 查询','data','SQL'],
  ['pytorch-cpu','PyTorch · CPU','用 CPU 开始张量计算','ai','CPU'],
  ['pytorch-gpu','PyTorch · GPU','CUDA 环境与 GPU 实际运算','ai','GPU'],
  ['vm-linux','虚拟机 / Linux','虚拟化软件、实例与来宾系统','system','VM']
];
let courseLoading = false;
for(const [value,label] of [['all','全部课程 · '+learningCourses.length],['coding','基础编程'],['data','数据分析'],['ai','深度学习'],['system','系统环境']]){
  const button=document.createElement('button');button.type='button';button.textContent=label;button.dataset.filter=value;button.setAttribute('aria-pressed',String(value==='all'));
  button.addEventListener('click',()=>{
    for(const item of $('course-filters').children)item.setAttribute('aria-pressed',String(item===button));
    for(const item of $('course-grid').children)item.hidden=value!=='all'&&item.dataset.category!==value;
    $('course-selection-status').textContent='';
  });$('course-filters').append(button);
}
for(const [scenario,title,description,category,monogram] of learningCourses){
  const button=document.createElement('button');button.type='button';button.className='course-card';button.dataset.scenario=scenario;button.dataset.category=category;
  const icon=document.createElement('span');icon.className='course-monogram';icon.textContent=monogram;icon.setAttribute('aria-hidden','true');
  const copy=document.createElement('span'),name=document.createElement('strong'),detail=document.createElement('small'),arrow=document.createElement('span');
  name.textContent=title;detail.textContent=description;copy.append(name,detail);arrow.className='course-arrow';arrow.textContent='↗';arrow.setAttribute('aria-hidden','true');button.append(icon,copy,arrow);
  button.addEventListener('click',async()=>{
    if(courseLoading)return;
    courseLoading=true;for(const item of $('course-grid').querySelectorAll('button'))item.disabled=true;
    $('course-selection-status').textContent='正在打开 '+title+'…';
    try{
      guided.fromPractice=false;showRoute('course',0);$('goal').value=scenario;
      await chooseTask(()=>api('/api/goal?goal='+encodeURIComponent(scenario)));
      if(guided.route==='course')$('notice').hidden=true;
    }catch(error){notice('课程读取失败，请重试。'+error.message,true);}
    finally{courseLoading=false;for(const item of $('course-grid').querySelectorAll('button'))item.disabled=false;$('course-selection-status').textContent='';}
  });
  const entry=document.createElement('div');
  entry.className='course-entry';
  entry.dataset.category=category;
  const watch=document.createElement('button');
  watch.type='button';
  watch.className='course-watch';
  watch.dataset.watch=scenario;
  watch.textContent='看安装演示';
  watch.setAttribute('aria-label',title+' · 看安装演示');
  watch.setAttribute('aria-haspopup','dialog');
  watch.onclick=()=>CourseTutorial.preview(scenario,title);
  entry.append(button,watch);
  $('course-grid').append(entry);
}

const KehangChat = (()=>{
  const conversations=new Map();
  let scope='',fingerprint='',preview=null,busy=false,epoch=0,lastTrigger=null,pagePolicy='';
  const desktop=window.matchMedia('(min-width: 1120px)');
  const questions={principle:'请解释当前步骤的原理。',hint:'请用一个问题引导我，不直接告诉我答案。',locate:'怎么看这次结果？',review:'请总结本轮结果，给我一道不计分的练习。'};
  let mode='locate',attemptKey='',adviceEpoch=0,previewEpoch=-1;
  function environment(){
    return guided.route==='course'&&guided.courseStep>0&&diagnosticCourses.includes(state.task?.scenario);
  }
  function canTutor(){
    return environment()||!!values().current;
  }
  function values(){
    if(guided.route==='practice'&&guided.practiceStep===3&&practiceState.current)
      return tutorValues(practiceState.attempts);
    return {};
  }
  function currentContext(){
    const course=guided.route==='course'&&guided.courseStep>0;
    const attach=$('chat-attach').checked;
    const base={route:guided.route,step:course?guided.courseStep:guided.route==='practice'?guided.practiceStep:0,
      task:course?state.task:null,report:null};
    if(environment()){
      if(course&&attach&&state.before){
        base.report=state.after||state.before;
        if(state.after)base.before=state.before;
      }
      return {...base,phase:'environment',mode,...(attach?values():{})};
    }
    if(course)base.report=state.after||state.before;
    if(guided.route==='extensions')base.extension=KehangExtensions.current();
    return values().current?{...base,mode,...(attach?values():{})}:base;
  }
  function conversation(){return conversations.get(scope);}
  function setStatus(text,error=false){$('chat-status').textContent=text;$('chat-status').classList.toggle('state-mismatch',error);}
  function discard(ticket){
    if(ticket)api('/api/chat/cancel',{token:ticket.token}).catch(()=>{});
  }
  function invalidate(){epoch++;discard(preview);preview=null;busy=false;$('chat-preview').textContent='';$('chat-destination').textContent='';$('chat-preview-panel').hidden=true;updateButtons();}
  function updateButtons(){
    $('chat-preview-button').disabled=busy||!state.config||!$('chat-input').value.trim();
    $('chat-send').disabled=busy||!preview?.ai.configured;
    $('chat-input').readOnly=busy;
    $('chat-preview-button').textContent=busy?'正在处理…':'预览发送 →';
    $('chat-messages').setAttribute('aria-busy',String(busy));
  }
  function renderMessages(){
    const box=$('chat-messages');box.replaceChildren();
    if(!conversation().messages.length){
      box.append($('chat-welcome').content.cloneNode(true));
    }
    for(const message of conversation().messages){
      const item=document.createElement('div');item.className='chat-message chat-'+message.role;
      const author=document.createElement('strong'),text=document.createElement('p');author.textContent=message.role==='user'?'你':'课航 AI';text.textContent=message.content;item.append(author,text);box.append(item);
    }
    box.scrollTop=box.scrollHeight;
  }
  async function localAdvice(){
    const serial=++adviceEpoch,box=$('tutor-advice');
    box.replaceChildren();
    const tip=RepairGuide.advice(mode);
    if(tip){
      const label=document.createElement('strong');label.textContent='本地规则';
      const line=document.createElement('p');line.textContent=tip;
      box.append(label,line);return;
    }
    if(!canTutor())return;
    box.textContent='正在核对本次结果…';
    try{
      const data=environment()?(await api('/api/environment',{task:state.task,before:state.before,after:state.after,mode})).advice:
        await api('/api/practice/tutor',{...values(),mode});
      if(serial===adviceEpoch)displayAdvice(box,data);
    }catch(error){if(serial===adviceEpoch)box.textContent='本地核验未完成，请重新选择辅导方式。';}
  }
  function renderContext(){
    const canAttach=canTutor(),env=environment();
    const buttons=$('tutor-modes').children;
    buttons[1].textContent=env?'定位故障':'定位错误';
    buttons[2].dataset.mode=env?'principle':'review';
    buttons[2].textContent=env?'解释原理':'学习复盘';
    $('practice-explain').disabled=!canAttach||guided.route!=='practice';
    const brief=!!RepairGuide.advice(mode);
    $('tutor').hidden=!canAttach&&!brief;
    $('tutor').querySelector('summary').textContent=canAttach?'提问方式与本地提示':'本地提示';
    $('tutor-modes').hidden=!canAttach;
    $('chat-attach-option').hidden=!canAttach||(env&&guided.route==='course'&&!state.before);
    $('chat-suggestions').hidden=canAttach||brief;
    const activeKey=env?'environment:'+state.task.id+':'+guided.courseStep+':'+state.importEpoch+':'+(state.after?'B':state.before?'A':'empty'):
      guided.route==='practice'?'practice:'+practiceState.session+':'+practiceState.submissionEpoch:'';
    if(!canAttach||activeKey!==attemptKey){
      $('tutor').open=false;
      $('chat-attach').checked=false;
      mode='locate';
    }
    attemptKey=activeKey;
    for(const button of $('tutor-modes').children)button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
    const value=currentContext(),key=activeKey?activeKey+':'+mode+':'+$('chat-attach').checked:
      value.route==='course'?'course:'+(value.task?.id||'selection'):
      value.route==='extensions'?'extensions:'+(value.extension||'index'):value.route;
    const nextFingerprint=key+JSON.stringify(value);
    $('chat-context').hidden=value.route==='course'&&value.step>0&&RepairGuide.supports(state.task.scenario);
    if(nextFingerprint!==fingerprint){
      if(scope&&conversations.has(scope))conversation().draft=$('chat-input').value;
      if(/^(practice|environment):/.test(scope)&&scope!==key)conversations.delete(scope);
      invalidate();fingerprint=nextFingerprint;
      if((!canAttach&&!brief)||$('learning-chat').hidden){adviceEpoch++;$('tutor-advice').replaceChildren();}
      else localAdvice();
      if(key!==scope){scope=key;if(!conversations.has(scope))conversations.set(scope,{messages:[],draft:''});$('chat-input').value=conversation().draft;renderMessages();}
      setStatus('');
    }
    const stages={selection:['选择课程'],course:['选择课程','准备环境','运行检测','查看检测结果'],practice:['了解任务','准备环境','跟做练习','提交成果'],teacher:['教师工作台'],extensions:['拓展工具指南']};
    $('chat-context').textContent=(value.task?courseHeading()+' · ':'')+stages[value.route][value.step]+(env?' · 环境诊断':'');
    const configured=state.config?.ai.configured;
    $('chat-connection').textContent=!state.config?'正在读取连接状态…':configured?'已配置 · '+state.config.ai.model:'尚未连接模型';
    $('chat-setup').hidden=!state.config||configured;
    const suggestions=value.route==='selection'||(value.route==='course'&&value.step===0)?['我刚入门，应该选哪门课？','Notebook 和 Python 有什么区别？']:value.step===3&&value.route==='course'?['这个结果意味着什么？','下一步该怎么做？']:['这一步我要准备什么？','我找不到需要的文件，怎么办？'];
    const box=$('chat-suggestions');box.replaceChildren();
    for(const question of suggestions){const button=document.createElement('button');button.type='button';button.className='text-button';button.textContent=question;button.addEventListener('click',()=>open(question));box.append(button);}
    updateButtons();
    const nextPolicy=value.route==='course'&&value.step>0?'workspace':value.route;
    if(pagePolicy!==nextPolicy){pagePolicy=nextPolicy;setOpen(pagePolicy==='workspace'&&desktop.matches);}
  }
  function setOpen(value,focus=false){
    if(value&&!$('learning-chat').contains(document.activeElement))lastTrigger=document.activeElement;
    $('learning-chat').hidden=!value;document.body.classList.toggle('chat-open',value);$('chat-toggle').setAttribute('aria-expanded',String(value));
    if(value&&(canTutor()||RepairGuide.advice(mode))){localAdvice();$('learning-chat').scrollTop=0;}
    if(focus&&value)$('chat-input').focus({preventScroll:true});
    if(!value){
      $('tutor').open=false;
      adviceEpoch++;invalidate();
      if($('learning-chat').contains(document.activeElement))(lastTrigger?.isConnected&&lastTrigger.getClientRects().length?lastTrigger:$('chat-toggle')).focus({preventScroll:true});
    }
  }
  function open(question){
    setOpen(true,true);
    if(question){invalidate();$('chat-input').value=question;conversation().draft=question;updateButtons();}
  }
  function chooseMode(next,shortcut=false){
    // Only replace a suggested question. Keep a typed draft when adjusting the options.
    const draft=$('chat-input').value;
    const question=shortcut||!draft.trim()||draft===questions[mode]?questions[next]:draft;
    mode=next;
    renderContext();
    invalidate();
    $('chat-input').value=question;
    conversation().draft=question;
    setStatus('');updateButtons();
    $('learning-chat').scrollTop=0;
  }
  function tutor(next){
    if(!canTutor())return;
    $('chat-attach').checked=!(environment()&&guided.route==='course'&&!state.before);
    chooseMode(next,true);setOpen(true);
    $('tutor').open=true;
    $('tutor-modes').querySelector('[aria-pressed=true]').focus({preventScroll:true});
    // Preserve direct diagnosis + preview. Consent is always a separate click.
    $('chat-form').requestSubmit();
  }
  $('tutor').addEventListener('toggle',()=>{
    if(!$('tutor').open&&(preview||(busy&&epoch===previewEpoch))){invalidate();setStatus('');}
  });
  $('chat-attach').addEventListener('change',()=>chooseMode(mode));
  for(const button of $('tutor-modes').children)
    button.addEventListener('click',()=>chooseMode(button.dataset.mode));
  $('practice-explain').addEventListener('click',()=>tutor('locate'));
  $('chat-toggle').addEventListener('click',()=>setOpen($('learning-chat').hidden,true));
  $('chat-close').addEventListener('click',()=>setOpen(false));
  $('home-chat').addEventListener('click',()=>open('我刚入门，应该选哪门课？'));
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('tutorial').open&&!$('learning-chat').hidden){setOpen(false);}});
  document.addEventListener('kehang-context',renderContext);
  function revoke(){
    invalidate();clearAI();setStatus('');
  }
  document.addEventListener('kehang-target-change',revoke);
  document.addEventListener('kehang-tutorial-open',revoke);
  // Revoke before asynchronous file reading, including failed imports and progress restores.
  document.addEventListener('change',event=>{
    if(event.target.matches('input[type=file],#mode,#report-stage,#teacher-goal,#teacher-env-task'))revoke();
  },true);
  $('teacher-form').addEventListener('input',revoke);
  window.addEventListener('pagehide',clearAI);
  window.addEventListener('pagehide',()=>{
    if(preview)fetch('/api/chat/cancel',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({token:preview.token})}).catch(()=>{});
    preview=null;invalidate();
  });
  $('chat-input').addEventListener('input',()=>{invalidate();conversation().draft=$('chat-input').value;setStatus('');});
  $('chat-clear').addEventListener('click',()=>{invalidate();conversation().messages=[];conversation().draft='';$('chat-input').value='';setStatus('');renderMessages();$('chat-input').focus();});
  $('chat-cancel').addEventListener('click',()=>{invalidate();setStatus('');$('chat-input').focus();});
  $('chat-form').addEventListener('submit',async event=>{
    event.preventDefault();if(busy||!$('chat-input').value.trim())return;
    invalidate();
    const requestEpoch=++epoch;previewEpoch=requestEpoch;busy=true;updateButtons();setStatus('正在整理当前步骤与对话…');
    try{
      const value=await api('/api/chat/preview',{...currentContext(),question:$('chat-input').value.trim(),history:conversation().messages.slice(-20)});
      if(requestEpoch!==epoch){discard(value);return;}
      $('chat-preview-panel').querySelector('details').open=!!(value.preview.context.results||value.preview.context.evidence);
      preview=value;$('chat-preview').textContent=JSON.stringify(value.preview,null,2);$('chat-system').textContent=value.ai.system;
      $('chat-destination').textContent=value.ai.configured?'发送至 '+value.ai.destination+' · '+value.ai.model:'尚未连接模型，本次不会发送。';
      $('chat-preview-panel').hidden=false;setStatus(value.ai.configured?'核对后，点击“同意并发送这条”。':'预览已就绪。未连接模型，不会发送。');
      if(!value.preview.context.results)$('chat-preview-panel').scrollIntoView({block:'nearest'});
    }catch(error){if(requestEpoch===epoch)setStatus('预览失败：'+error.message+'。请重试。',true);}
    finally{if(requestEpoch===epoch){busy=false;updateButtons();}}
  });
  $('chat-send').addEventListener('click',async()=>{
    if(busy||!preview?.ai.configured)return;
    const request=preview,question=request.preview.messages.at(-1).content,requestEpoch=++epoch;
    preview=null;busy=true;updateButtons();setStatus('AI 正在回复…');$('chat-preview-panel').hidden=true;
    try{
      const result=await api('/api/chat',{token:request.token,consent:true});if(requestEpoch!==epoch)return;
      if(!result.completed){setStatus('AI 暂时未能回复。问题已保留，可重新预览后重试。',true);return;}
      conversation().messages.push({role:'user',content:question},{role:'assistant',content:result.explanation});
      $('chat-input').value='';conversation().draft='';renderMessages();setStatus('可以接着追问。');
      $('learning-chat').scrollTop=0;
    }catch(error){if(requestEpoch===epoch)setStatus('发送未完成：'+error.message+'。问题已保留。',true);}
    finally{if(requestEpoch===epoch){busy=false;updateButtons();}}
  });
  desktop.addEventListener('change',()=>{
    if(!canTutor())setOpen(pagePolicy==='workspace'&&desktop.matches);
  });
  renderContext();
  return Object.freeze({open,tutor,close:()=>setOpen(false)});
})();
