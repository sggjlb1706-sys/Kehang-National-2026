'use strict';

// This dialog owns only illustrative choices. Never pass its examples to the target registry.
const CourseTutorial = (()=>{
  const lessons = {
    'python-basics': {
      question:'项目使用 .venv，哪个文件对应它？',
      choices:['CourseLab\\.venv\\Scripts\\python.exe','D:\\Tools\\Python\\python.exe'], right:0,
      why:'编辑器选中了项目里的 .venv。另一份 Python 即使版本相同，安装的包也可能不同。',
      problem:'检查说缺少 requests，明明安装过了？',
      fix:'核对报告中的解释器路径。选错了就换到项目的 Python 重新初检。路径正确时，按课程指引在这个环境中补齐 requests。',
      verify:'复检同一份 Python，确认版本符合要求，且 requests 能成功导入。'
    },
    'node-basics': {
      question:'检查 Node.js 和 npm 时该选哪一个？',
      choices:['npm.cmd','node.exe'], right:1,
      why:'选择运行 JavaScript 的 node.exe。课航会从它的安装目录查找 npm，npm.cmd 只是启动脚本。',
      problem:'终端能用 npm，为什么课程里找不到？',
      fix:'终端可能用了另一套安装。先查看所选 node.exe 同目录下的 node_modules，再按安装指引补齐这一套 npm。',
      verify:'重新检查所选 Node.js，分别看 Node.js 和同目录 npm 的版本及运行结果。'
    },
    'java-jdk': {
      question:'“JDK 根目录”指的是哪一层？',
      choices:['C:\\Program Files\\Eclipse Adoptium\\jdk-21…\\bin','C:\\Program Files\\Eclipse Adoptium\\jdk-21…'], right:1,
      why:'选择包含 bin 的上一级目录。课航会从这里查找同一套编译器和运行程序。',
      problem:'可以运行 Java，却没有编译器？',
      fix:'确认选中的是完整 JDK 的根目录。只有运行环境时，按课程要求准备带 javac 的 JDK。',
      verify:'核对 java 和 javac 来自同一目录，再看固定程序能否编译并运行。换了 JDK 请重新初检。'
    },
    'notebook-data': {
      question:'课程 Python 选好了，内核一栏选什么？',
      pick:'进入检测页后，点“查找本机候选”。在内核一栏找与 Notebook 右上角内核名称对应的文件。',
      choices:['kernels\\kehang-data\\kernel.json','第一课.ipynb'], right:0,
      why:'kernel.json 记录内核怎样启动。核对它指向课程 Python，再选这个文件。.ipynb 保存的是笔记和代码。',
      problem:'装过 Pandas，为什么还是无法导入？',
      fix:'先核对内核使用的 Python。若这个内核找不到 Pandas，按指引把依赖补到对应环境，重启同一内核再复检。',
      verify:'看示例中 Pandas 导入和固定计算的变化。更换内核或解释器后，要重新初检。'
    },
    'sqlite-basics': {
      question:'哪个文件可以用来检查课程练习库？',
      pick:'在文件窗口打开练习文件夹，找到刚刚创建的库。没有文件时，先按准备步骤生成练习库。',
      choices:['notes.sql','demo.sqlite'], right:1,
      why:'选择已经生成的专用数据库文件。.sql 存放查询语句。连续实训使用练习生成的 scores.sqlite，请避开私人数据库。',
      problem:'选了数据库，为什么查询仍不通过？',
      fix:'空文件和改了后缀的文本都缺少课程数据。确认选中的是按指引生成的练习库。若要重新创建，请使用新的文件名。',
      verify:'检查报告里的文件路径和只读查询结果。换了数据库文件请重新初检。'
    },
    'pytorch-cpu': {
      question:'要确认这份 Python 能运行张量计算，选哪个？',
      choices:['CourseLab\\.venv\\Scripts\\python.exe','CourseLab\\.venv\\Lib\\site-packages\\torch'], right:0,
      why:'选择运行代码的 Python。torch 文件夹里放的是库，单看文件夹不能确认它可用。',
      problem:'能导入 torch 就准备好了吗？',
      fix:'先确认报告中的 Python 是课程解释器，再看固定 CPU 运算有没有执行。若不能导入，按对应 Python 和课程要求检查安装。',
      verify:'同一解释器下，分别核对 torch 版本、导入和 CPU 张量计算结果。'
    },
    'pytorch-gpu': {
      question:'哪个目标能反映课程代码使用的 PyTorch？',
      choices:['显卡驱动安装目录','CourseLab\\.venv\\Scripts\\python.exe'], right:1,
      why:'选择运行代码的 Python，检查其中安装的 torch 和 CUDA 支持。只看驱动目录无法确认它能调用显卡。',
      problem:'已经识别显卡，为什么还显示未验证？',
      fix:'识别设备和实际运算是两项检查。核对兼容性和可用显存，只有本人愿意时才在正式检测中授权本次 GPU 运算。',
      verify:'查看固定 GPU 张量计算是否实际执行并通过。未执行时保留未验证状态。'
    },
    'vm-linux': {
      question:'使用 VirtualBox 时，“虚拟化程序”选哪个？',
      choices:['VBoxManage.exe','Linux 安装镜像.iso'], right:0,
      why:'VBoxManage.exe 用于查询 VirtualBox。镜像用于安装系统。还需要课程实例的 UUID，或明确只检查宿主与软件。',
      problem:'宿主检查通过，Linux 还有哪些没确认？',
      fix:'宿主是你当前的电脑，来宾是虚拟机里的 Linux。确认实例一致后，按指引补充同任务、同实例的来宾报告。',
      verify:'分别查看宿主、实例和来宾的结果。课航不会自动启动虚拟机。缺少来宾证据时该项仍未知。'
    }
  };
  const sources={
    pythonHome:['Python','https://www.python.org/'],
    pythonRelease:['Python 3.14.11','https://www.python.org/downloads/release/python-31411/'],
    python:['Python','https://www.python.org/downloads/windows/'],
    notebook:['Jupyter','https://jupyter.org/install'],
    nbHelp:['Notebook 手册','https://jupyter-notebook.readthedocs.io/en/stable/notebook.html'],
    sqlite:['sqlite3 手册','https://docs.python.org/3.14/library/sqlite3.html'],
    node:['Node.js 24','https://nodejs.org/en/download/archive/v24.24.0'],
    java:['Temurin 21','https://adoptium.net/temurin/releases/?version=21&os=windows&arch=x64&package=jdk'],
    torch:['PyTorch','https://pytorch.org/get-started/locally/'],
    vm:['VirtualBox','https://www.virtualbox.org/wiki/Downloads'],
    ova:['导入手册','https://docs.oracle.com/en/virtualization/virtualbox/7.2/user/working-with-vms.html#ovf-import-appliance']
  };
  const get=name=>document.getElementById('tutorial'+(name?'-'+name:''));
  const dialog=get(),tabs=[...get('steps').children],options=[...get('options').children];
  let task=null, lesson=null, stage=0, step=0, revision=0, tour=[], previewTitle=null, playing=false;
  const element=(tag,cls,text)=>{
    const el=document.createElement(tag);
    el.className=cls;
    el.textContent=text;
    return el;
  };
  function pause(){
    playing=false;
    get('play').textContent='自动演示';
    CoursePlayer.pause();
    get('play').setAttribute('aria-pressed','false');
    get('scene').classList.remove('playing');
    for(const option of options)option.classList.remove('setup-cue');
  }
  function close(){
    pause();
    revision++;
    CoursePlayer.reset();
    if(dialog.open)dialog.close();
    if(previewTitle){
      task=lesson=previewTitle=null;
      stage=0;
    }
    get('evidence').replaceChildren();
  }
  function sync(current,stageIndex){
    if(previewTitle&&!current)return;
    if(current!==task||stageIndex!==stage)close();
    task=current;
    stage=stageIndex;
    lesson=lessons[task?.scenario];
    get('open').hidden=!lesson;
    if(lesson)get('open').textContent=['','从零安装演示','看演示 · 选目标','看演示 · 读结果'][stage];
  }
  async function sample(after){
    const request=++revision;
    const box=get('evidence'), button=get('recheck');
    box.textContent='正在核对内置示例…';
    button.hidden=true;
    try{
      const view=await api('/api/environment',{sample:after?'B':'A'});
      if(request!==revision||!dialog.open)return;
      if(!view.checks?.length||after&&!view.outcome)throw Error();
      showEvidence(box,view,after?'内置示例 · 同一解释器与内核':'内置示例 · 不计入课程报告',{tutorial:true});
      button.hidden=after&&view.passed&&view.outcome!=='incomplete';
      button.textContent=after?'重试示例复检':'查看示例复检';
      button.onclick=()=>sample(true);
    }catch{
      if(request!==revision||!dialog.open)return;
      box.textContent='暂时无法核对示例报告，仍可返回课程。';
      button.hidden=false;
      button.textContent=after?'重试示例复检':'重试示例初检';
      button.onclick=()=>sample(after);
    }
  }
  const examples={
    'python-basics':['Python 版本　3.10 至 3.15（不含 3.15）','课程依赖　requests ≥ 2.31，且可导入'],
    'node-basics':['Node.js　能够运行','同目录 npm　未找到'],
    'java-jdk':['java.exe　能够运行','javac.exe　未找到'],
    'sqlite-basics':['数据库　可以打开','固定查询　没有返回预期记录'],
    'pytorch-cpu':['torch　导入成功','CPU 运算　未取得运行结果'],
    'pytorch-gpu':['CPU 运算　已完成','GPU 运算　未授权，尚未执行'],
    'vm-linux':['宿主与实例　已识别','Linux 来宾　尚无报告']
  };
  function showChecks(){
    const host=get('checks');
    host.hidden=false;
    const title=element('summary','','查看通过条件和排错方法');
    const expected={
      'python-basics':'所选解释器与项目一致，版本符合要求，requests 能导入。',
      'node-basics':'所选 Node.js 和同目录 npm 的版本、固定程序执行均符合课程要求。',
      'java-jdk':'同一 JDK 下的 java 与 javac 能编译和运行固定程序。',
      'notebook-data':'解释器与内核一致，NumPy 和 Pandas 能导入，固定分析与清理均完成。',
      'sqlite-basics':'固定只读查询结果符合要求，检查前后数据库内容保持一致。',
      'pytorch-cpu':'课程解释器能导入 torch，并完成固定 CPU 张量计算。',
      'pytorch-gpu':'除 CPU 和驱动检查外，还需本次授权下真实完成 GPU 张量运算。',
      'vm-linux':'宿主、软件、实例和同任务 Linux 来宾的有效报告都满足要求。'
    };
    host.open=false;
    host.replaceChildren(title,element('p','',expected[task.scenario]+' 最终以你自己的检测报告为准。'),
      element('strong','',lesson.problem),element('p','',lesson.fix));
  }
  function draw(item){
    const host=get('content');
    host.replaceChildren();
    get('scene').dataset.kind=item.kind;
    get('window').textContent=item.window||'';
    get('options').hidden=item.kind!=='pick';
    get('note').textContent='';
    get('evidence').replaceChildren();
    get('recheck').hidden=true;
    get('checks').hidden=true;
    if(item.kind==='photo'){
      CoursePlayer.drawPhoto(item);
      return;
    }
    if(item.kind==='result'){
      showChecks();
      if(task.scenario==='notebook-data')sample(false);
      else{
        host.append(element('strong','setup-heading',task.scenario==='python-basics'?'通过条件 · 示例':'示例报告 · 还需处理'));
        for(const text of examples[task.scenario])host.append(element('p','setup-row',text));
      }
      get('note').textContent=task.scenario==='python-basics'?'如果缺少 requests，先核对所选路径，再用该环境安装依赖并复检。':lesson.verify;
      return;
    }
    if(item.kind==='pick'){
      options.forEach((button,i)=>{
        button.textContent=lesson.choices[i];
        button.setAttribute('aria-pressed','false');
        button.classList.toggle('setup-cue',playing&&i===lesson.right);
      });
    }
    if(item.kind==='terminal'){
      host.append(element('code','setup-command',item.heading[0]));
      const button=element('button','setup-action setup-cue',item.action);
      button.type='button';
      button.id='tutorial-action';
      button.onclick=()=>go(step+1);
      host.append(element('p','setup-row',item.lines[0]),button);
    }else host.append(element('strong','setup-heading',item.heading));
  }
  function choose(i){
    options.forEach((button,index)=>button.setAttribute('aria-pressed',String(index===i)));
    get('note').textContent=(i===lesson.right?'选对了。':'再看一下。')+lesson.why;
  }
  function show(index){
    step=index;
    revision++;
    const item=tour[index];
    const last=step===tour.length-1;
    tabs.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(item.chapter===i));
      button.classList.toggle('visited',i<item.chapter);
    });
    get('count').textContent=(step+1)+' / '+tour.length;
    get('title').textContent=item.title;
    get('body').textContent=item.body;
    get('guide').hidden=!!previewTitle||stage!==1||dialog.hasAttribute('data-offline');
    get('targets').hidden=!!previewTitle||stage!==1||dialog.hasAttribute('data-offline');
    get('prev').disabled=step===0;
    get('next').textContent=last?(previewTitle||dialog.hasAttribute('data-offline')?'返回选课':'返回课程'):step===tour.length-2?'看示例结果 →':'下一步 →';
    const link=get('source');
    link.hidden=!item.source;
    if(item.source){
      const [name,url]=sources[item.source];
      link.href=url;
      link.textContent='打开 '+name+(name.endsWith('手册')?'':' 官网')+' ↗';
    }else link.removeAttribute('href');
    draw(item);
    CoursePlayer.prepare(item,()=>show(step+1),()=>choose(lesson.right),pause);
    if(playing){
      if(last)pause();
      else CoursePlayer.play();
    }
    get('play').textContent=last?'从头演示':playing?'暂停演示':'自动演示';
    if(!playing)get('title').focus({preventScroll:true});
    dialog.scrollTop=0;
  }
  function go(index){
    pause();
    if(index>=tour.length)close();
    else if(index>=0)show(index);
  }
  options.forEach((option,i)=>option.onclick=()=>{pause();choose(i);});
  tabs.forEach((tab,i)=>tab.onclick=()=>go(tour.findIndex(item=>item.chapter===i)));
  get('close').onclick=close;
  get('prev').onclick=()=>go(step-1);
  get('next').onclick=()=>go(step+1);
  get('source').onclick=pause;
  get('play').onclick=()=>{
    if(playing){pause();return;}
    playing=true;
    get('play').setAttribute('aria-pressed','true');
    get('scene').classList.add('playing');
    if(step!==tour.length-1){
      get('play').textContent='暂停演示';
      CoursePlayer.play();
    }else show(step===tour.length-1?0:step);
  };
  get('targets').onclick=()=>{close();showRoute('course',2);};
  get('guide').onclick=()=>{
    close();
    $('full-guidance').open=true;
    $('full-guidance').querySelector('summary').focus();
    $('full-guidance').scrollIntoView({block:'start'});
  };
  get('open').onclick=()=>{
    if(!lesson)return;
    dialog.classList.add('pilot');
    document.getElementById('pilot-status').hidden=false;
    get('disclaimer').textContent='Windows x64 · 界面取景与操作示例 · 不会实际下载安装或检测';
    tour=CoursePlayer.tour(task.scenario,lesson);
    get('course').textContent=(previewTitle||courseHeading())+' · 分步演示';
    document.dispatchEvent(new Event('kehang-tutorial-open'));
    dialog.showModal();
    const selection=tour.findIndex(item=>item.chapter===3);
    show(stage===1?0:stage===2?selection:tour.length-1);
  };
  dialog.addEventListener('cancel',close);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&dialog.open)pause();});
  window.addEventListener('pagehide',close);
  // Home and offline players can run without loading a formal task or changing progress.
  function preview(scenario,title){
    if(dialog.open||!lessons[scenario])return;
    previewTitle=title;
    task={scenario};
    lesson=lessons[scenario];
    stage=1;
    get('open').click();
    get('play').click();
    get('play').focus({preventScroll:true});
  }
  // Reuse the course's real target-selection scene. Opening a picture never starts playback.
  function illustrate(file,title){
    if(!lesson||dialog.open)return;
    get('open').click();
    const index=tour.findIndex(frame=>file?frame.file==='demos/'+file:frame.title===title);
    if(index>=0)go(index);
  }
  return {sync,close,preview,illustrate};
})();
