"""Read-only first-lab evidence views. No collector, file upload or model invocation."""
from hashlib import sha256
import json

from .rules import analyze, compare, task, validate_task

MODES = {'hint':'给我提示', 'locate':'定位故障', 'principle':'解释原理'}
COURSES = ('python-basics', 'notebook-data', 'sqlite-basics')
STATES = {'pass':'通过','missing':'未找到','mismatch':'不符合','unknown':'证据不足'}
NAMES = {'os':'系统','python':'课程 Python','package:requests':'Requests',
         'package:numpy':'NumPy','package:pandas':'Pandas','notebook:run':'固定分析程序',
         'notebook:spec':'内核配置','notebook:identity':'内核解释器','notebook:cleanup':'临时内核清理',
         'package:jupyter_client':'Jupyter 通信组件','package:ipykernel':'Python 内核组件',
         'sqlite:runtime':'SQLite 版本','sqlite:database':'数据库文件','sqlite:readonly':'只读保护',
         'sqlite:query':'固定查询','run':'固定导入程序'}


def sample(stage):
    """Synthetic observations in notebook_probe's schema, never sent to a collector."""
    if stage not in ('A','B'):
        raise ValueError('仅支持固定初检和复检')
    initial = stage == 'A'
    when = '2026-12-01T09:0' + ('0' if initial else '5') + ':00+08:00'
    target = r'D:\DemoLab\python.exe'
    argv = [target,'-m','ipykernel_launcher','-f','{connection_file}']
    config = dict(language='python', display_name='课程内核', argv=argv)
    kernel = dict(spec_path=r'D:\DemoLab\kernels\course\kernel.json',exists=True,
                  spec_sha256=sha256(json.dumps(config).encode()).hexdigest(),argv=argv,
                  validated=True,started=True,actual=target,python='3.12.6',error='')
    packages = {k:dict(installed=True,version=v,imported=True,
                       path=rf'D:\DemoLab\Lib\site-packages\{k}\__init__.py',error='')
                for k,v in [('numpy','2.1.2'),('pandas','2.2.3')]}
    if initial:
        packages['pandas'] = dict(installed=False,version=None,imported=False,path=None,
                                  error='PackageNotFoundError: No package metadata was found for pandas')
    cell = dict(actual=target,python=kernel['python'],packages=packages,
                result=None if initial else dict(array_sum=42,group_totals={'A':30,'B':12},rows=3),
                error="ModuleNotFoundError: No module named 'pandas'" if initial else '')
    return dict(schema=1,task_id=task('notebook-data')['id'],collected_at=when,
                target=dict(requested=target,actual=target,exists=True),
                facts=dict(os='Windows',python=kernel['python'],kernel=kernel,packages=packages,
                    dependencies={k:dict(installed=True,version=v,error='')
                                  for k,v in [('ipykernel','6.29.5'),('jupyter_client','8.6.3')]},
                    run=dict(returncode=1 if initial else 0,result=cell['result'],executed_at=when,
                             stdout='CAMPUSLAB_DATA='+json.dumps(cell)+'\n',error=cell['error']),
                    cleanup=dict(kernel_stopped=True,channels_stopped=True,error='')))


def observation(check):
    key, value, status = check['id'], check['observed'], check['status']
    if key in ('package:numpy','package:pandas'):
        if value['installed'] is True and value['imported'] is False:
            return '已安装，导入失败'
        if value['imported'] is True:
            return '已导入 '+str(value['version'])+'，'+STATES[status]
        if value['installed'] is not False and value['imported'] is None:
            return '导入证据不足'
    if key in ('notebook:run','run','sqlite:query'):
        if value['returncode'] is None:
            return '未执行或未取得执行证据'
        if key=='notebook:run' and status=='pass':
            return '通过，固定程序已运行，结果符合预期'
        if value['returncode']!=0:
            return '运行失败，退出码 '+str(value['returncode'])
        return STATES[status]+'，退出码 0'
    if key=='notebook:identity' and status=='pass':
        return '与课程 Python 一致'
    if key in ('os','python','package:requests') and value:
        return str(value)+' · '+STATES[status]
    if key in ('package:ipykernel','package:jupyter_client','sqlite:runtime') and value.get('version'):
        return value['version']+' · '+STATES[status]
    return STATES[status]


def advice(scenario, checks, mode):
    hint, principle, step = {
        'notebook-data': ('这份 Notebook 正在用哪个 Python？先对照课程解释器和内核中的 sys.executable。',
                          '终端和 Notebook 内核可能绑定不同的 Python。终端安装成功，另一个内核仍可能无法导入。固定程序还要在该内核中完成计算。',
                          '确认内核绑定的课程 Python 和内核配置，再检查对应依赖。'),
        'python-basics': ('打开编辑器的解释器设置。里面的 python.exe 路径，和你给这门课选的路径一样吗？',
                          '同一台电脑可以安装多个 Python。把 requests 安装到一个环境，另一个环境不一定能用。所以要用课程选中的 Python 实际导入一次。',
                          '核对编辑器的解释器和所选 Python，按课程要求检查版本和依赖。'),
        'sqlite-basics': ('你选中的是本次练习生成的数据库吗？',
                          '能打开数据库不代表选对了数据。固定查询会只读复算分组结果，还会核对文件是否保持原样。',
                          '确认选择的是本次练习生成的数据库，核对文件和只读查询要求。')
    }[scenario]
    if not checks:
        if mode=='hint':
            return {'提示':hint, '试一试':'还没安装时，先看本课的配置演示。准备好后再采集初检报告。'}
        if mode=='principle':
            return {'原理':principle}
        return {'当前状态':'尚无检测报告，暂时无法定位故障。',
                '下一步':step+'选择目标并采集初检报告，或导入原始报告。'}
    if mode=='hint':
        return {'提示':hint}
    if mode=='principle':
        return {'原理':principle}
    issue=next((item for item in checks if item['status']!='pass'),None)
    if not issue:
        return {'结论':'本次报告的课程检查项均已通过。','下一步':'可以继续实验。更换目标后请重新初检。'}
    if issue['id'] in ('package:pandas','package:numpy'):
        if issue['status']=='missing':
            step='先确认内核对应的课程 Python，再向该环境补充缺少的依赖。'
        elif '导入失败' in issue['observed']:
            step='检查该内核的导入错误和版本兼容性，不要直接重复安装。'
    return {'检查项':issue['name'],'观察':issue['observed'],'要求':issue['requirement'],
            '下一步':step+'保留初检报告，在同一目标复检。'}


def inspect_reports(spec, before=None, after=None, mode='locate'):
    validate_task(spec)
    scenario=spec['scenario']
    if mode not in MODES or (after is not None and before is None):
        raise ValueError('需要对应的初检和辅导方式')
    for report in (before,after):
        if report is not None and (not isinstance(report,dict) or report.get('share_only')):
            raise ValueError('请提供原始采集报告')
    pair=compare(spec,before,after) if after is not None else None
    latest=pair['after'] if pair else analyze(spec,before) if before is not None else None
    earlier={c['id']:c for c in pair['before']['checks']} if pair else {}
    checks=[]
    for item in latest['checks'] if latest else []:
        key=item['id']
        requirement=item['requirement']
        if key=='python' and isinstance(requirement,dict):
            requirement=f"{requirement['min']} 至 {requirement['max_exclusive']}（不含上限）"
        elif not isinstance(requirement,str):
            requirement=json.dumps(requirement,ensure_ascii=False)
        row=dict(id=key,name=NAMES.get(key,key),status=item['status'],
                 observed=observation(item),requirement=requirement)
        if pair:
            row.update(before=earlier[key]['status'],initial=observation(earlier[key]))
        checks.append(row)
    return dict(passed=latest['passed'] if latest else None,checks=checks,
                outcome=pair['outcome'] if pair else None,
                advice=advice(scenario,checks,mode) if scenario in COURSES else {})


def inspect_request(body):
    mode=body.get('mode','locate')
    if 'sample' in body:
        if set(body)-{'sample','mode'} or body['sample'] not in ('A','B'):
            raise ValueError('演示只读取所选内置报告')
        a=sample('A')
        b=sample('B') if body['sample']=='B' else None
        if not a or (body['sample']=='B' and not b):
            raise ValueError('缺少演示报告')
        return inspect_reports(task('notebook-data'),a,b,mode)
    if set(body)-{'task','before','after','mode'}:
        raise ValueError('仅核对课程与原始报告')
    return inspect_reports(body['task'],body.get('before'),body.get('after'),mode)


def chat_evidence(view):
    # Never serialize observed values, user titles, paths, error text or raw reports.
    return dict(passed=view['passed'],outcome=view['outcome'],
                checks=[{k:row[k] for k in ('id','status','before') if k in row}
                        for row in view['checks'] if row['id'] in NAMES])
