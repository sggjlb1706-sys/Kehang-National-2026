'use strict';

// Coordinates use the original viewport, shared by the picture, focus box and pointer.
// This player only changes its own DOM. No downloads, native actions or target IDs.
const CoursePlayer=(()=>{
  const get=id=>document.getElementById('tutorial-'+id);
  const dialog=document.getElementById('tutorial');
  const fit=document.getElementById('pilot-fit');
  const label=document.getElementById('pilot-label');
  const progress=document.getElementById('pilot-progress');
  const sourceSize={site:[1220,760],edge:[1060,660],setup:[670,422],course:[1140,710],msi:[509,399],desk:[724,408],cell:[724,214]};
  function photo(chapter,title,body,action,group,file,box,duration,source){
    return {chapter,title,body,action,kind:'photo',group,file,box,duration,source};
  }
  function command(title,body,cmd,output){
    return {chapter:2,title,body,kind:'terminal',window:'Windows PowerShell · 输入示例',heading:[cmd],
      lines:[output],action:'按 Enter ↵',duration:Math.max(cmd.includes('\n')?6200:4800,cmd.length*54+2600)};
  }
  function pythonSteps(){
    return [
      photo(0,'移到 Downloads','打开 python.org，把鼠标移到顶部的 Downloads。停一下，下载菜单就会展开。','悬停 Downloads','site','home',[268,162,131,53,1.5],2700,'pythonHome'),
      photo(0,'点击左侧的 Windows','沿菜单左侧向下移，点 Windows。本课需要低于 3.15 的版本，先跳过右侧的新版入口。','Windows','site','menu',[268,299,228,42,1.5,.19],3750,'pythonHome'),
      photo(0,'下载 64 位安装包','本例用 Windows x64。在 Stable Releases 下找到 Python 3.14.11，点它下面的 Windows installer (64-bit)。','Windows installer (64-bit)','site','windows',[141,681,170,25,2.05],5500,'python'),
      photo(0,'打开刚下载的文件','在 Edge 按 Ctrl + J，点“打开所在文件夹”。确认来自 python.org 后，双击 python-3.14.11-amd64.exe。','打开所在文件夹','edge','downloads',[373,185,107,24,1.65],4900),
      photo(1,'先勾选底部的 PATH','确认是 Python 3.14.11 (64-bit) 的安装窗口。勾选 Add python.exe to PATH，方便终端找到 Python。','勾选 Add python.exe to PATH','setup','start',[190,377,176,23,1,.055],4000,'pythonRelease'),
      photo(1,'看到蓝色勾，再点 Install Now','安装位置可以保留默认值，图中路径仅作示例。实际安装成功后点 Close 关闭向导，再打开新终端。','Install Now','setup','path',[197,178,126,29,1],5300,'pythonRelease'),
      command('确认版本','按 Windows 键，搜索 PowerShell 并打开。输入下面这行，按回车。若版本不对或找不到命令，先检查刚才的 PATH 选项。','python --version','Python 3.14.11'),
      command('新建课程文件夹','逐行输入，每行按一次回车。在用户目录新建 CourseLab 并进入。如果重名，请改用空目录。','mkdir "$HOME\\CourseLab"\ncd "$HOME\\CourseLab"','进入 CourseLab 后再继续'),
      command('给这门课创建独立环境','在 CourseLab 里运行这条命令。等提示符重新出现，文件夹中就会有一个 .venv 目录。','python -m venv .venv','课程解释器　.venv\\Scripts\\python.exe'),
      command('安装课程依赖','留在刚才的文件夹里。用新环境的 Python 安装 requests，等命令完成。遇到报错先停下核对。','.\\.venv\\Scripts\\python.exe -m pip install "requests>=2.31"','示例　Successfully installed … requests-…'),
    ];
  }

  // All seven tours use the same clock and the same pointer as the Python course.
  function tour(scenario,lesson){
    const key={'python-basics':'py','node-basics':'node','java-jdk':'jdk','vm-linux':'vm',
      'notebook-data':'notebook','sqlite-basics':'sqlite','pytorch-cpu':'cpu','pytorch-gpu':'gpu'}[scenario];
    const steps=[];
    const add=(...frames)=>steps.push(...frames);
    const picture=(chapter,group,file,box,title,body,action,source,duration=4900)=>{
      const scene=photo(chapter,title,body,action,group,'demos/'+file,box,duration,source);
      add(scene);
      return scene;
    };
    const app=(chapter,file,box,title,body,action)=>picture(chapter,'course',key+'-'+file,box,title,body,action);
    const cmd=(...args)=>add(command(...args));
    const python='.\\.venv\\Scripts\\python.exe';
    const packageName={node:'Node.js 24',jdk:'Temurin JDK 21',vm:'VirtualBox 7.2'}[key];
    if(packageName){
      if(key==='node'){
        picture(0,'site','node-site',[124,365,156,29,2.1],'下载 Node.js 24 的 MSI',
          '打开下方官网链接。往下找到 Installer Packages，点 Windows、x64 这一行的 .msi。这个版本附带 npm 11。','node-v24.24.0-x64.msi','node');
      }else if(key==='jdk'){
        picture(0,'site','jdk-filters',[428,356,363,48,1.46],'选中 Windows 和 x64',
          '官网链接已筛选 JDK 21。检查版本、操作系统和架构三项。这个例子使用 Windows x64。','Operating System','java');
        picture(0,'site','jdk-site',[57,358,134,44,1.85],'在 JDK 下点 MSI',
          '确认选中 JDK，里面有编译器。点击下方的 MSI 下载 Windows 安装向导。','MSI','java');
      }else{
        picture(0,'site','vm-site',[215,363,124,33,1.88],'点 Windows hosts',
          '在 VirtualBox Platform Packages 下选择 Windows hosts。本课用 7.x 基础包，无需下载右侧 Extension Pack。','Windows hosts','vm');
      }
      const filename={node:'node-v24.24.0-x64.msi',jdk:'OpenJDK21U-jdk_x64_windows…msi',vm:'VirtualBox-7.2.24…Win.exe'}[key];
      picture(0,'edge',key+'-file',[373,185,107,24,1.65],'打开刚下载的安装包',
        '在 Edge 按 Ctrl + J，点“打开所在文件夹”。核对来源和版本后，双击 '+filename+'。','打开所在文件夹');
      const next=[322,355,74,22,1];
      const wizard=(file,box,title,body,action='Next')=>picture(1,'msi',key+'-'+file,box,title,body,action);
      wizard('welcome',next,'进入 '+packageName+' 安装向导','确认软件名称与刚才下载的一致，点右下角 Next 继续。');
      wizard('licenseagreement',key==='vm'?[36,279,248,20,1,.04]:[30,307,238,23,1,.045],
        '阅读许可协议','先阅读条款。只有你同意时才选 I accept，再点 Next。如果不同意，请取消。演示不会替你同意。','查看接受条款的位置').pointOnly=true;
      if(key==='node'){
        wizard('nativetools',next,'保留 npm，跳过额外工具',
          '在前两页保留默认目录、npm 和 Add to PATH，分别点 Next。到这一页，额外编译工具可以不勾，点 Next。');
      }else if(key==='jdk'){
        wizard('custominstallscope',[31,104,190,21,1,.05],'选择安装范围',
          '如有此页，个人电脑可选 Install just for you，再点 Next。记下 JDK 目录，在自定义页保留 Add to PATH 后继续。','Install just for you');
      }else{
        wizard('warndisconnetifaces',next,'留意网络中断提示',
          '组件页按课程要求选择，点 Next。若出现此警告，请先保存联网工作。准备好短暂断网再点 Yes，暂不继续可选 No。','查看网络警告').pointOnly=true;
        wizard('warnpython',next,'如果提示缺少 Python 组件',
          '这是 VirtualBox 的 Python 接口依赖提示。只用图形界面时可按提示选 Yes，稍后再配。没有此页可跳过。','Yes');
        wizard('customize2',next,'选择需要的快捷方式',
          '按需保留开始菜单或桌面快捷方式，点 Next。不同版本可能省略这一页。');
      }
      wizard('verifyready',key==='vm'?next:[290,355,106,22,1],'确认后点 Install',
        '核对上一步的选择，再决定是否安装。实际安装成功后点 Finish，重新打开 PowerShell。出现错误先保留提示。','Install');
      if(key==='node'){
        cmd('核对 Node.js 和 npm','按 Windows 键，搜索 PowerShell 并打开。逐行输入，分别按回车。本课要求 Node.js 22 至 24，npm 10 或 11。',
          'node --version\nnpm.cmd --version','示例　v24.24.0 和 11.21.3');
        cmd('找到 node.exe','记下输出的完整路径。若有多个结果，选刚安装并且同目录有 npm 的那一份。','where.exe node','示例　C:\\Program Files\\nodejs\\node.exe');
      }else if(key==='jdk'){
        cmd('检查 Java 与编译器','在新 PowerShell 逐行输入。两个版本应来自同一份 JDK。本例用 21，课程接受 21 至 24。',
          'java -version\njavac -version','示例　openjdk 21… ／ javac 21…');
        cmd('找到 JDK 根目录','对照安装位置，找到 javac.exe。检测时选择 bin 的上一级目录。','where.exe javac','路径示例　…\\jdk-21…\\bin\\javac.exe');
      }else{
        picture(2,'site','ova',[483,98,358,90,1.65],'导入老师提供的 OVA',
          '课航按 Oracle 手册示意导入步骤。打开管理器，点 Home → Import，选择老师给的 .ova，核对设置和磁盘空间后导入。','查看导入步骤','ova').pointOnly=true;
        cmd('找到虚拟机的编号','在 PowerShell 用安装目录中的 VBoxManage 列出已登记实例。找到课程虚拟机，记下花括号中的完整 UUID。',
          '& "C:\\Program Files\\Oracle\\VirtualBox\\VBoxManage.exe" list vms','示例　"ClassLinux" {…实例 UUID…}');
      }
    }else{
      const base=pythonSteps();
      add(...base.slice(0,key==='sqlite'?7:9));
      const dependency={notebook:'Notebook',sqlite:'本课的 SQLite 工具',cpu:'PyTorch CPU',gpu:'PyTorch GPU'}[key];
      if(dependency){
        steps[0].title='先为 '+dependency+' 准备 Python';
        steps[0].body='本例从零开始。在 python.org 悬停 Downloads。已装好符合要求的 Python 可以直接点“配置”。';
      }
      if(key==='py'){
        add(base[9]);
      }else if(key==='notebook'){
        picture(2,'site','jupyter',[264,364,167,30,2],'找到 Jupyter Notebook',
          '在 Jupyter 安装页找到 Jupyter Notebook 一节。下步会用课程环境来运行这里的安装命令，并补齐分析依赖。','pip install notebook','notebook').pointOnly=true;
        cmd('用项目环境安装 Notebook','保持在 CourseLab 目录。在 PowerShell 输入这一整行，等依赖安装结束。',
          python+' -m pip install notebook "ipykernel>=6" "jupyter-client>=8" "numpy>=1.24" "pandas>=2"','完成后再注册内核');
        cmd('注册一个容易辨认的内核','本例把内核命名为 Course Data。如果名字已被使用，请换一个新名字。第二行会列出内核目录，记下 kehang-data 的位置。',
          python+' -m ipykernel install --user --name kehang-data --display-name "Course Data"\n.\\.venv\\Scripts\\jupyter.exe kernelspec list','本课要选该目录中的 kernel.json');
        cmd('启动 Notebook','在同一个 PowerShell 中启动，保留窗口。浏览器打开后再新建笔记本。',python+' -m notebook','浏览器将进入 Notebook 文件页');
        picture(2,'desk','dashboard',[569,60,32,19,2.7],'点 New 新建笔记本',
          '课航按 Jupyter 手册示意文件页。点 New，选择 Notebook。如果出现内核选择窗口，选刚注册的 Course Data。','New','nbHelp');
        picture(2,'cell','cell',[190,42,43,23,1.12],'确认正在用哪个内核',
          '在课航示意图中找到 Kernel 菜单。要切换时点 Kernel → Change Kernel，选择 Course Data。','Kernel','nbHelp');
      }else if(key==='sqlite'){
        picture(2,'site','sqlite',[338,355,333,50,1.65],'Python 自带 sqlite3 接口',
          '课航按 Python 手册绘制示例。这里无需额外安装数据库服务器。课程要用专用练习库，不要照抄手册里的 tutorial.db。','查看 sqlite3 模块','sqlite').pointOnly=true;
        cmd('查看 SQLite 版本','在 PowerShell 输入这一行，课程要求 SQLite 至少 3.35。再回到课航准备用于本课的练习库。',
          'python -c "import sqlite3; print(sqlite3.sqlite_version)"','示例　3.45.3');
        cmd('找到工具 Python 的完整路径','如果课航工具包没有独立运行时，稍后填写下方命令在你电脑上输出的路径。',
          'python -c "import sys; print(sys.executable)"','记录显示的 python.exe 路径');
      }else{
        const gpu=key==='gpu';
        picture(2,'site','torch-win',[946,363,96,35,1.6],'选 Windows、Pip 和 Python',
          '在 PyTorch 官网选择 Stable、Windows、Pip、Python。下一行 Compute Platform 决定安装哪种计算版本。','Windows','torch');
        picture(2,'site',gpu?'torch-cuda':'torch-cpu',gpu?[543,351,96,58,1.55]:[994,361,70,38,1.65],
          gpu?'按设备和驱动选择 CUDA':'点选 CPU',
          gpu?'课航按官网选项绘图，CUDA 13.2 仅供示范。先确认显卡和驱动支持哪一档，再按自己页面生成的命令操作。':'点 Compute Platform 最右侧的 CPU。下方命令会切换为 CPU 版本。','选择计算平台','torch');
        cmd('安装到刚建好的 .venv',gpu?'用项目 Python 替换官网的 pip3。下方地址来自取景时的示例，实际请使用适配你设备的官网参数。':'用项目 Python 安装 CPU 版 torch。本例明确指定官方 CPU 包来源。',
          python+' -m pip install torch --index-url https://download.pytorch.org/whl/'+(gpu?'cu132':'cpu'),'安装结束，确认没有报错再继续');
        cmd('检查 torch 能否导入',gpu?'这里只展示查看版本的命令。实际 GPU 运算需在正式检测里由你另行授权。':'版本至少为 2.2。能导入后，还需由课航验证固定的 CPU 张量运算。',
          python+' -c "import torch; print(torch.__version__)"','示例　2.x，具体以安装版本为准');
      }
    }
    app(2,'prepare',[608,614,164,44,1.5],'回到课航，进入检测','在本课准备页往下滚，点右下角“准备好了，去检测”。这里演示位置，正式检测需自己发起。','准备好了，去检测');
    if(key==='sqlite'){
      app(2,'manual',[22,406,249,35,1.6],'展开“改用手动工具”','若还没有课程练习库，在检测页展开手动工具。请使用本课专用数据库，避开私人文件。','改用手动工具');
      app(2,'tool',[24,332,144,45,1.6],'下载课程工具','下载 ZIP，右键选择“全部解压”。打开含有 task.json 的那一层文件夹，记下完整路径。','下载检测工具');
      app(2,'runtime',[23,341,266,31,1.6],'填写工具目录和新库路径','展开填写路径的入口。填解压目录和未用过的 demo.sqlite 路径。包内无运行时就展开这里，填写刚记下的 Python 路径。','使用已有工具 Python');
      app(2,'create',[24,332,207,45,1.6],'生成建库命令','检查路径和文件名，点“生成创建演示数据库命令”。文件已存在就换一个名字。','生成创建演示数据库命令');
      app(2,'script',[24,285,266,139,1.52],'在 PowerShell 执行自己的命令','点“查看全图”看完整示例。在 PowerShell 中运行自己生成的整段命令，成功后回课航选文件。','查看生成的命令').pointOnly=true;
    }
    const selectText={
      py:'在“课程 Python”一行点“选择文件…”。打开 CourseLab，再进入 .venv 和 Scripts。',
      node:'按刚才记下的路径找到 node.exe。课航会检查同一目录里的 npm。',
      jdk:'在文件窗口中回到 bin 的上一级。选中包含 bin 的 JDK 根目录。',
      notebook:'先选 CourseLab 下的 .venv\\Scripts\\python.exe。下一步还需要同一个环境的内核。',
      sqlite:'选择刚才建好的 demo.sqlite。不要选 SQL 文本或空数据库。',
      cpu:'在 CourseLab 里打开 .venv 和 Scripts，选安装了 CPU 版 torch 的 python.exe。',
      gpu:'在 CourseLab 里打开 .venv 和 Scripts，选安装了 CUDA 版 torch 的 python.exe。',
      vm:'选安装目录中的 VBoxManage.exe。软件路径和实例编号要分别填写。'
    };
    const action=key==='jdk'?'选择目录':'选择文件';
    app(3,'browse',[670,333,102,44,1.5],'点“'+action+'”',selectText[key],action);
    if(key==='notebook')app(3,'kernel',[670,333,102,44,1.52],'再选 kernel.json','在第二行点击“选择文件”，进入 kernelspec list 列出的 kehang-data 目录。核对后选 kernel.json。','选择内核文件');
    if(key==='vm')app(3,'uuid',[24,332,370,46,1.45],'填写课程虚拟机的 UUID','把刚查到的编号填在这里，图中只是示例。仅检查宿主可选下方选项，来宾环境将保留为未验证。','实例 UUID');
    if(key==='gpu')app(3,'consent',[21,340,235,33,1.7,.05],'由你决定是否运行 GPU 检测','本次同意运行时才勾选。保持未选也可检查 CPU 和驱动，GPU 实际运算将标为未验证。演示不会授权。','查看本次授权位置').pointOnly=true;
    add({chapter:3,kind:'pick',title:lesson.question,body:'核对要交给课航的目标，再选一项试试。',window:'选择检测目标 · 练习',heading:'哪一项符合本课要求？',lines:[],duration:4800});
    app(3,'check',[24,333,128,44,1.45],'核对路径，开始检测',key==='gpu'?'图中保留未勾选的状态。实际检测范围由你刚才的选择决定。':'图中是示例目标。确认自己的目标和刚才配置的一致，再点“开始本机检测”。','开始本机检测');
    const overview={
      py:['看版本和 requests 两项','检查 Python 版本是否符合要求，再看 requests 能否导入。'],
      node:['检查 Node.js 和 npm','核对两个版本，再看固定程序能否运行。'],
      jdk:['检查编译与运行','既要能执行 java，也要能用同一套 javac 编译课程程序。'],
      notebook:['排错示例 · 内核缺少 Pandas','这是内置示例。先看初检，再点“查看示例复检”，核对同一解释器和内核的变化。'],
      sqlite:['查看固定查询的结果','检查数据库文件、只读查询和数据内容。'],
      cpu:['检查 CPU 张量运算','先看导入，再看固定运算是否实际执行。'],
      gpu:['辨别 GPU 是否已验证','确认是否授权、实际执行了 GPU 运算，以及结果是否正确。'],
      vm:['区分宿主、实例与 Linux 来宾','来宾验证还需要按老师要求，主动提供同一任务、同一实例的有效 Linux 报告。']
    }[key];
    add({chapter:3,kind:'result',window:'读懂检测结果 · 示例',title:overview[0],body:overview[1]+' 以自己的正式报告为准。'});
    return steps;
  }

  let item, target, image, pointer, layer, commands, onPick, onAdvance;
  let raf=0, elapsed=0, running=false, full=false, lastPoint=null, origin=null;
  let width=0;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=n=>Math.min(1,Math.max(0,n));
  const ease=n=>clamp(n)**2*(3-2*clamp(n));
  function imgSrc(name){
    return window.CoursePictures?.[name]||(name.startsWith('demos/')?'/':'/python/')+name+'.png';
  }
  function drawPhoto(scene){
    const host=get('content');
    const [w,h]=sourceSize[scene.group];
    const [x,y,bw,bh]=scene.box;
    layer=document.createElement('div');
    layer.className='pilot-layer';
    image=new Image();
    image.alt=scene.title+' · '+scene.action;
    image.src=imgSrc(scene.file);
    image.onerror=()=>{
      if(scene!==item)return;
      get('body').textContent='这张截图未能加载。'+scene.body+' 可用“下一步”继续。';
    };
    target=document.createElement('button');
    target.type='button';
    target.id='tutorial-action';
    target.className='pilot-focus';
    target.textContent=scene.action;
    target.setAttribute('aria-label','演示操作 · '+scene.action);
    target.onclick=()=>get('next').click();
    Object.assign(target.style,{left:x/w*100+'%',top:y/h*100+'%',width:bw/w*100+'%',height:bh/h*100+'%'});
    layer.append(image,target);
    pointer=document.createElement('span');
    pointer.className='pilot-pointer';
    pointer.setAttribute('aria-hidden','true');
    const viewport=document.createElement('div');
    viewport.className='demo-viewport';
    viewport.style.aspectRatio=w+'/'+h;
    if(w/h<1.6)viewport.style.height='100%';
    else viewport.style.width='100%';
    viewport.append(layer,pointer);
    host.append(viewport);
  }
  function camera(t){
    const [w,h]=sourceSize[item.group];
    const [x,y,bw,bh,focus,aim=.69]=item.box;
    const zoom=full?1:Math.min(w/(bw*1.33),Math.max(focus,w/(width+40)));
    const z=1+(zoom-1)*(reduce.matches||full||item.file==='menu'?1:ease(t/.43));
    const dx=Math.min(z-1,Math.max(0,(x+bw/2)/w*z-.5));
    const dy=Math.min(z-1,Math.max(0,(y+bh/2)/h*z-.49));
    layer.style.transform='translate('+(-dx*100)+'%,'+(-dy*100)+'%) scale('+z+')';
    const end=[(x+bw*aim)/w*z-dx,(y+bh*.62)/h*z-dy];
    const move=reduce.matches||full?1:ease(t/.64);
    if(item.file==='start'&&t>.81)end[0]+=.12*ease((t-.81)/.19);
    lastPoint=end.map((v,i)=>origin[i]+(v-origin[i])*move);
    pointer.style.left=lastPoint[0]*100+'%';
    pointer.style.top=lastPoint[1]*100+'%';
    const press=!item.pointOnly&&item.file!=='home'&&t>=.68&&t<.81;
    pointer.classList.toggle('press',press);
    target.classList.toggle('press',press);
    if(item.file==='demos/torch-cpu'){
      const before=elapsed>=0&&elapsed<item.duration*.73;
      if(before!==image.classList.contains('choosing')){
        image.src=imgSrc(before?'demos/torch-choice':item.file);
        image.classList.toggle('choosing',before);
      }
    }
    if(item.file==='start'){
      const checked=elapsed>=item.duration*.73;
      if(checked!==image.classList.contains('checked')){
        image.src=imgSrc(checked?'path':'start');
        image.classList.toggle('checked',checked);
      }
    }
  }
  function paint(){
    if(!item)return;
    const t=elapsed<0 ? .65 : clamp(elapsed/item.duration);
    if(item.kind==='photo')camera(t);
    if(item.kind==='terminal'){
      const lines=commands.lines;
      const phase=clamp(t/.82)*lines.length;
      const row=Math.min(lines.length-1,Math.floor(phase));
      const fraction=phase-row;
      const text=lines.slice(0,row);
      text.push(lines[row].slice(0,Math.ceil(clamp(fraction/.71)*lines[row].length)));
      commands.node.textContent=elapsed<0||reduce.matches?lines.join('\n'):text.join('\n');
      get('scene').classList.toggle('entering',elapsed>=0&&phase<lines.length-.1);
      get('action').classList.toggle('press',elapsed>=0&&fraction>=.71&&fraction<.90);
    }
    if(item.kind==='pick'&&running&&t>.46&&onPick){
      onPick();
      onPick=null;
    }
    progress.value=elapsed<0?0:t;
    if(running){
      const remaining=Math.ceil((item.duration-elapsed)/1000);
      const text=(item.kind==='terminal'?'正在输入示例':item.kind==='pick'?'正在选择目标':'自动演示中')+' · '+remaining+' 秒后下一步';
      if(label.textContent!==text)label.textContent=text;
    }
  }
  function pause(){
    cancelAnimationFrame(raf);
    if(running){
      running=false;
      label.textContent='已暂停 · 可以继续播放';
      get('play').textContent='继续演示';
    }
  }
  function play(){
    if(!item||!item.duration||running)return;
    if(elapsed<0)elapsed=0;
    full=false;
    fit.textContent='查看全图';
    running=true;
    let then=performance.now();
    function tick(now){
      if(!running)return;
      elapsed+=Math.max(0,now-then);
      then=now;
      if(elapsed>=item.duration){
        running=false;
        onAdvance();
        return;
      }
      paint();
      raf=requestAnimationFrame(tick);
    }
    tick(then);
  }
  function prepare(scene,advance,pick,stop){
    pause();
    item=scene;
    onAdvance=advance;
    onPick=pick;
    full=false;
    elapsed=-1;
    if(!scene.duration){
      label.textContent='已到最后一步';
      fit.hidden=true;
      progress.value=1;
      return;
    }
    const shot=scene.kind==='photo';
    fit.hidden=!shot;
    fit.textContent='查看全图';
    label.textContent=shot?'点橙框跟练，或自动演示':'跟着示例练习，或自动演示';
    origin=lastPoint||[.78,.74];
    if(!shot)lastPoint=null;
    if(shot){
      width=layer.parentElement.clientWidth;
      fit.onclick=()=>{
        stop();
        full=!full;
        fit.textContent=full?'放大操作区':'查看全图';
        camera(.65);
      };
    }
    if(scene.kind==='terminal')commands={node:get('content').querySelector('code'),lines:scene.heading[0].split('\n')};
    paint();
  }
  function reset(){
    pause();
    item=null;
    lastPoint=null;
    fit.onclick=null;
    get('scene').classList.remove('entering');
  }
  new ResizeObserver(()=>{
    if(item?.kind!=='photo'||!dialog.open)return;
    width=layer.parentElement.clientWidth;
    paint();
  }).observe(get('content'));
  return {tour,drawPhoto,prepare,play,pause,reset};
})();
