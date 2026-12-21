'use strict';
// A view of the existing verdict. Never infer an installation failure from an unknown check.
const RepairGuide=(()=>{
  const courses={
    'python-basics':['py','课程 Python','不同的 Python 可以各自安装不同的包。'],
    'node-basics':['node','Node.js','课航检查所选 node.exe 旁边的 npm，终端默认的版本可能不同。'],
    'java-jdk':['jdk','JDK 目录','java 用来运行程序，javac 用来编译。课程需要同一套 JDK 里的两个工具。'],
    'notebook-data':['notebook','课程 Python','笔记本实际使用的 Python 由内核决定，和你在终端里用的可能不同。'],
    'sqlite-basics':['sqlite','练习数据库','课航只读查询课程练习库。空文件和 SQL 文本都不能代替这份库。'],
    'pytorch-cpu':['cpu','课程 Python','能导入 torch 和能在 CPU 上算出正确结果，需要分别验证。'],
    'pytorch-gpu':['gpu','课程 Python','CPU 能运行、能识别显卡和在显卡上算出正确结果是三项不同的检查。'],
    'vm-linux':['vm','虚拟化程序','宿主机是你的电脑。确认软件已安装，还不能说明虚拟机里的 Linux 能运行。']
  };
  const supports=scenario=>Object.hasOwn(courses,scenario);
  const titles={
    'torch:import':'加载 PyTorch','torch:cpu':'CPU 计算','torch:cuda-build':'CUDA 版本',
    'torch:gpu-available':'显卡可用性','torch:gpu-identity':'显卡编号','torch:gpu-run':'GPU 计算',
    'host:virtualization':'电脑的虚拟化支持','vm:software':'虚拟化软件','vm:instance':'虚拟机选择',
    'vm:running':'虚拟机运行状态','guest:identity':'来宾身份','guest:linux':'来宾系统','guest:run':'来宾运行结果'
  };
  const walkthroughs={
    py:['安装课程依赖','怎么看依赖安装步骤？'],node:['核对 Node.js 和 npm','怎么看版本？'],
    jdk:['检查 Java 与编译器','怎么查编译器？'],notebook:['确认正在用哪个内核','怎么看内核名？'],
    sqlite:['展开“改用手动工具”','怎么建练习库？'],cpu:['点选 CPU','怎么选 CPU 版？'],
    gpu:['按设备和驱动选择 CUDA','怎么选 CUDA 版？'],vm:['找到虚拟机的编号','怎么找 UUID？']
  };
  let current=null,lastReport;
  // Without a baseline identity the comparator cannot accept a B, even after a successful repair.
  function needsInitial(){
    if(!state.before)return false;
    const {facts,target}=state.before;
    if(state.task?.scenario==='vm-linux')return !facts.host.id;
    if(state.task?.scenario!=='notebook-data')return false;
    const k=facts.kernel;
    return !k.validated||!k.spec_path||!k.spec_sha256||!k.argv||!k.started||!k.actual||!k.python||
      !target.actual||!facts.python||state.analysis?.checks.some(c=>c.id==='notebook:identity'&&c.status!=='pass');
  }
  function resolution(task,check,report){
    const [key,subject,why]=courses[task.scenario];
    const {id,status}=check;
    let title='先核对'+subject,field='target',frame='browse',action='去核对'+subject;
    let first='打开“运行检测”，确认选中的是上课用的'+subject+'。';
    let second='在下方详细分析里查看这项的实际结果和课程要求，再请老师核对。';
    const py='在“课程 Python”一行选择上课用的 python.exe。';
    if(id==='os'){
      title='先核对检测用的电脑';
      first='确认你是在课程要求的 Windows 电脑上生成的报告。';
      second='如果换了电脑，请在那台电脑重新选择课程目标，做一次初检。';
    }else if(id==='python'){
      first=py;
      const v=task.python;
      second=status==='mismatch'&&v?.min?'从已安装的版本中选择 '+v.min+' 或更高、低于 '+v.max_exclusive+' 的版本。':'如果找不到文件，打开本课安装演示，跟到选择 Python 的步骤。';
    }else if(id==='notebook:spec'||id==='notebook:identity'){
      title='先核对 Notebook 用的内核';field='kernel_spec';frame='kernel';action='去核对内核';
      first='在“运行检测”里确认第一行选了上课用的 Python。';
      second='点“查找本机候选”，在第二行选笔记本当前内核的 kernel.json。';
    }else if(id.startsWith('package:')||id==='torch:import'){
      const pkg=id==='torch:import'?'torch':id.slice(8);
      title='先检查 '+pkg+' 所在的环境';first=py;
      if(status==='unknown')second='还无法确认 '+pkg+' 的状态。先核对路径，再检测一次。';
      else if(pkg==='torch')second='在安装演示中核对你选的是'+(key==='gpu'?'与显卡兼容的 CUDA':'课程使用的 CPU')+' 版本。加载失败时先查看具体报错。';
      else if(pkg==='requests')second='如果这个环境确实缺包或版本太低，按本课安装演示，在这个 Python 环境里安装符合要求的 requests。';
      else second='按安装演示核对这个环境里的 '+pkg+'。如果只在别的 Python 里安装过，请改选配套的 Python 和内核。';
    }else if(id==='notebook:cleanup'){
      title='先确认临时内核是否已关闭';field='kernel_spec';frame='kernel';action='去核对内核';
      first='保存自己的笔记本，展开详细分析查看“临时内核清理”。';
      second='请老师核对本次检测的临时内核，保留你正在使用的会话。';
    }else if(id==='notebook:run'||id==='run'&&key==='py'){
      title=id==='run'?'先核对 Python 的运行结果':'先检查内核里的计算结果';
      first='展开详细分析，查看固定程序的输出和要求，记下第一条错误。';
      second=key==='py'?'检查刚才选择的 Python 能否导入 requests。':'确认当前内核能导入 NumPy 和 Pandas，再运行检测。';
    }else if(key==='node'){
      title=id==='npm'?'先找和 Node.js 配套的 npm':id==='run'?'先检查 Node.js 的运行结果':'先选择课程用的 Node.js';
      first='在“课程 Node.js”一行选择安装目录中的 node.exe。';
      second=id==='npm'?'打开同一目录，核对 node_modules 下的 npm 文件夹。缺少时按演示核对安装组件。':
        id==='run'?'展开详细分析，核对固定程序的输出和第一条报错。':'对照课程要求核对版本，有多个版本时选上课用的那一个。';
    }else if(key==='jdk'){
      title=id==='java:compile'?'先检查 Java 编译器':id==='java:run'?'先检查 Java 运行结果':'先检查 JDK 目录和版本';
      first='打开 JDK 的 bin 文件夹，确认 java.exe 和 javac.exe 都在，版本为 21 至 24。';
      second='回到上一级，点“选择目录”，选包含 bin 的整个 JDK 文件夹。';
    }else if(key==='sqlite'){
      title=id==='sqlite:runtime'?'先核对 SQLite 工具版本':'先选对课程练习库';
      first='点“选择文件”，选本课使用的 .sqlite 数据库，避开私人文件。';
      second=id==='sqlite:runtime'?'在详细分析里核对工具使用的 SQLite 版本，请老师确认课程运行环境。':
        id==='sqlite:readonly'?'请老师核对文件是否仍在被写入。保留原库和旁边的文件。':
        '若没有练习库，按本课演示在新路径创建 demo.sqlite，保留原文件。';
    }else if(id==='torch:cpu'){
      title='先检查 CPU 上的计算';first=py;
      second='在详细分析中查看 CPU 计算的输出和错误，请老师核对当前 PyTorch 版本。';
    }else if(key==='gpu'){
      if(id==='torch:gpu-run'&&report.facts.gpu.run.requested===false){
        title='决定是否验证显卡计算';frame='consent';field='gpu';action='查看授权位置';
        first='这次没有请求显卡运算。只检查环境的话，保持未勾选即可。';
        second='需要验证时，先核对课程许可和显卡，再自行勾选本次运算并确认。';
      }else{
        title=id==='torch:cuda-build'?'先核对 PyTorch 的 CUDA 版本':'先核对这台电脑的显卡';
        first='确认选中的是安装了 CUDA 版 PyTorch 的课程 Python。';
        second='向老师核对显卡型号和驱动支持。只有你同意时才运行 GPU 测试。';
      }
    }else if(key==='vm'){
      const vbox=report.facts.software.provider==='virtualbox';
      first='在“虚拟化程序”一行选择安装目录中的 VBoxManage.exe 或 vmrun.exe。';
      second='和老师核对软件版本及课程虚拟机。课航不会启动虚拟机。';
      if(id==='host:virtualization'){
        title='先确认电脑支持虚拟化';
        first='打开任务管理器，在“性能”里的 CPU 页面查看“虚拟化”。';
        second='记下显示的状态交给老师核对。先保留电脑现有设置。';
      }else if(id==='vm:instance'||id==='vm:running'||id.startsWith('guest:')){
        title=id.startsWith('guest:')?'先核对虚拟机里的检测报告':'先核对课程虚拟机';
        if(vbox)frame='uuid';
        field=id.startsWith('guest:')?'guest_report':vbox?'uuid':'vm_id';action='去核对虚拟机';
        first=vbox?'核对课程虚拟机的 UUID，填入实例编号栏。若只检测宿主，来宾结果会保留未知。':'在 VMware 实例一行选择老师指定的 .vmx 文件。';
        second=id.startsWith('guest:')?'请老师协助，在已运行的课程 Linux 里取得同一任务、同一实例的新来宾报告，再选它。':'向老师确认该实例的运行状态。课航不会启动或登录虚拟机。';
        if(!report.facts.instance.requested){
          first=localState.selected?'要检查具体实例，请先取消勾选“仅检测宿主与虚拟化软件”。':'要检查具体实例，请核对手动工具里的实例设置。';
          second=(vbox?'填入课程虚拟机的 UUID':'选择课程虚拟机的 .vmx 文件')+'，重新初检。课航不会启动虚拟机。';
        }
      }
    }
    if(!localState.selected){
      if(field==='kernel_spec'&&id!=='notebook:cleanup'){
        first='在采集电脑的课程 Python 终端运行 python -m jupyter kernelspec list，找到当前内核目录。';
        second='在手动采集设置中填入该目录下 kernel.json 的完整路径，核对课程 Python。';
      }else if(key==='sqlite')first='在手动采集设置中填写本课 .sqlite 练习库的完整路径。';
      else if(key==='jdk')second='回到上一级，将包含 bin 的 JDK 文件夹路径填入手动采集设置。';
      else if(key==='node')first='在手动采集设置中填写课程 node.exe 的完整路径。';
      else if(first===py)first='核对手动采集设置里的 python.exe 路径，确认这是上课用的 Python。';
    }
    const help=key==='notebook'&&id.startsWith('package:')?['用项目环境安装 Notebook','怎么安装依赖？']:walkthroughs[key];
    return {title,first,second,field,action,why,file:key+'-'+frame,help};
  }
  function navigate(){
    const {field='target'}=current||{};
    const local=!!localState.selected&&localReady();
    $('report-stage').value=needsInitial()||local?'A':'B';
    $('command').textContent='';$('report-files').value='';
    showRoute('course',2);
    let dest;
    if(local){
      const id={gpu:'local-gpu',uuid:'local-vm-uuid'}[field]||'local-field-'+field;
      dest=$(id)||$('local-discover');
      if(['uuid','vm_id','guest_report'].includes(field)&&$('local-host-only').checked)dest=$('local-host-only');
    }else{
      $('manual-collection').open=true;
      $('command-panel').open=true;
      dest=$({kernel_spec:'kernel-spec',gpu:'gpu-run',uuid:'vm-id',vm_id:'vm-id',guest_report:'guest-path'}[field]||'target');
    }
    dest.focus({preventScroll:true});
    dest.scrollIntoView({block:'center',behavior:'instant'});
  }
  function node(tag,text,cls){
    const el=document.createElement(tag);
    if(text)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  }
  function draw(plan,problem,remaining,unknown){
    const host=$('repair-guide'),text=node('div'),photo=node('button',null,'repair-photo');
    const title=node('h2',plan.title);
    title.id='repair-title';
    const issue=titles[problem.id]||names[problem.id]||'课程检查';
    const pending=unknown?'另有 '+unknown+' 项暂时无法判断。':'';
    const other=remaining?'还有 '+remaining+' 项未通过，先做这一步。':'';
    const status=problem.status==='unknown'?'还没有足够信息判断“'+issue+'”。':issue+' · '+labels[problem.status]+'。';
    const steps=node('ol');
    steps.append(node('li',plan.first),node('li',plan.second));
    const button=node('button',localState.selected?plan.action:'去核对手动采集设置');
    button.id='repair-action';button.type='button';button.onclick=navigate;
    const hostOnly=state.task.scenario==='vm-linux'&&!state.before.facts.instance.requested;
    const next=node('p',needsInitial()?'这次无法确认检测目标。请保留原报告，核对后重新初检。':
      hostOnly?'只检查宿主时，虚拟机里的运行情况会保留为未知。':
      localState.selected?'目标没变，可在这里复检。换了目标，请重新初检。':'编辑路径会清空页面上的报告。同一目标可一起导入原 A 和较晚的 B，换目标请重新初检。','repair-next');
    const help=node('button',plan.help[1],'text-button');
    help.type='button';help.id='repair-how';help.onclick=()=>CourseTutorial.illustrate(null,plan.help[0]);
    help.hidden=state.task.scenario==='vm-linux'&&(state.after||state.before).facts.software.provider!=='virtualbox';
    text.append(title,node('p',status+other+pending,'repair-state'),steps,button,help,next);
    if(help.hidden){host.replaceChildren(text);return;}
    const crop=node('span',null,'repair-crop'),img=node('img');
    img.alt='本机操作示例，'+plan.action;
    img.src='/demos/'+plan.file+'.png';
    img.onerror=()=>{photo.hidden=true;};
    crop.append(img,node('span',null,'repair-mark'));
    photo.dataset.field=plan.field;photo.type='button';
    photo.append(crop,node('span','本机操作示例 · 点图看分步演示 →'));
    photo.onclick=()=>CourseTutorial.illustrate(plan.file);
    host.replaceChildren(text,photo);
  }
  function sync(stage){
    const supported=supports(state.task?.scenario),report=state.after||state.before;
    const active=stage===3&&supported&&report&&state.analysis;
    const interrupted=active&&(localState.interrupted||practiceState.environment[practiceEnvironmentKey()]?.interrupted);
    const issues=active&&!interrupted&&!state.analysis.passed?state.analysis.checks.filter(c=>c.status!=='pass'):[];
    const problem=issues.find(c=>c.status!=='unknown')||issues[0];
    const details=$('review-analysis');
    if(lastReport!==report||!active||interrupted)details.open=!supported;
    details.querySelector('summary').hidden=!supported;
    lastReport=report;
    current=problem?resolution(state.task,problem,report):null;
    $('repair-guide').hidden=!current;
    $('review-title').hidden=$('review-hint').hidden=!!current;
    $('local-recheck').hidden=!!(supported&&needsInitial());
    $('local-recheck').textContent=state.task?.scenario==='vm-linux'&&state.before&&!state.before.facts.instance.requested?
      '只复检宿主和软件':'重新检测当前环境';
    $('local-ai').hidden=!!current;
    $('lesson-retry').hidden=!!(supported&&needsInitial());
    const tutorialHost=document.querySelector(current?'.course-actions':'.guide-heading');
    if($('tutorial-open').parentElement!==tutorialHost)tutorialHost.append($('tutorial-open'));
    if(!current){$('repair-guide').replaceChildren();return;}
    const rest=issues.filter(c=>c!==problem);
    draw(current,problem,rest.filter(c=>c.status!=='unknown').length,rest.filter(c=>c.status==='unknown').length);
    if(needsInitial()||localState.selected){
      $('guide-next').hidden=needsInitial()&&!localState.selected;
      $('guide-next').textContent='返回选课';
      $('guide-next').classList.add('secondary');
    }
    if(needsInitial())$('progress-recheck').textContent='③ 需重新初检';
  }
  function advice(mode){
    if(!current)return '';
    if(mode==='principle')return current.why;
    if(mode==='hint')return '对照操作示例，你选的位置和上课时使用的一致吗？';
    return needsInitial()?'先核对目标再做初检。其余标为未知的项目可以先放一放。':
      diagnosticCourses.includes(state.task.scenario)?'先看“'+current.title+'”这一步。展开详细分析可核对原始结果。':current.why;
  }
  return {supports,sync,navigate,needsInitial,advice};
})();
