'use strict';
const M=window.MetaLogic,$=id=>document.getElementById(id);
const storageKey='metanote.decisions.v1';
let records=[], selected=null, changed=false, config={enabled:false}, aiRun=0;
const fields=['event','facts','guess','counter','experiment','prediction','due','p'];
const now=()=>new Date().toISOString();
const unique=()=>globalThis.crypto?.randomUUID?.()||'note-'+Date.now()+'-'+Math.random().toString(36).slice(2);
const notice=s=>{$('notice').textContent=s;};
function read(d){return d?{...Object.fromEntries(fields.map(k=>[k,d[k]??(k==='p'?60:'')])),...d}:{...Object.fromEntries(fields.map(k=>[k,$(k).value])),p:Number($('p').value)};}
function persist(list){
 try{localStorage.setItem(storageKey,JSON.stringify(list));records=list;return true;}
 catch(_){notice('本浏览器没有写入记录。请检查存储权限或空间，再试一次；旧备份不会被覆盖。');return false;}
}
try{const raw=localStorage.getItem(storageKey);if(raw)records=M.restore(JSON.parse(raw));}
catch(_){notice('读不到本地数据。你可以导入已保存的 JSON 备份。');}
function byId(){return records.find(x=>x.id===selected);}
function today(offset=0){const d=new Date();d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
function open(d,draft=false){
 selected=draft?null:d?.id||null;changed=!!draft;
 aiRun++;$('aiAnswer').hidden=true;$('reply').textContent='';$('sendAI').disabled=false;
 const val=d?read(d):{p:60};
 for(const k of fields)$(k).value=val[k]??'';
 if(d?.forecast)for(const k of ['prediction','due','p'])$(k).value=d.forecast[k];
 for(const k of ['prediction','due','p'])$(k).disabled=!!d?.forecast;
 $('pct').textContent=$('p').value+'%';
 $('forecastHint').textContent=d?.forecast?'原始预测已锁定。验证日到了，再到下方记录实际结果。':'写一个能判定「是／否」的事件和截止日。首次保存后锁定，避免事后改写。';
 $('recordState').textContent=d&&!draft?'已保存':'尚未保存';
 $('editorTitle').textContent=d&&!draft?'编辑判断':'写一条判断';
 $('reviewPane').hidden=!d?.forecast;
 $('forecastSummary').textContent=d?.forecast?d.forecast.prediction+' ｜ '+d.forecast.due+' ｜ '+d.forecast.p+'%':'';
 $('outcome').value=d?.outcome||'';$('result').value=d?.result||'';
 notice('');render();
}
const canLeave=()=>!changed||window.confirm('这页还有未保存的修改。确定离开？');
function render(){
 $('count').textContent=records.length+' 条';
 const done=records.filter(x=>x.forecast&&['yes','no'].includes(x.outcome)).length;
 const overdue=records.filter(x=>x.forecast&&!x.outcome&&x.forecast.due<=today()).length;
 const score=M.score(records);$('score').textContent=score===null?'—':score.toFixed(3);
 $('statsNote').textContent=done+' 条有明确结果 · '+overdue+' 条到期未复盘。分数是每次「概率与实际结果之差的平方」的平均值；样本少时只当提示。';
 const q=$('search').value.trim().toLowerCase();
 const found=records.filter(x=>[x.event,x.facts].some(z=>z.toLowerCase().includes(q))).sort((a,b)=>b.updated.localeCompare(a.updated));
 const el=$('entries');el.replaceChildren();
 if(!found.length){const p=document.createElement('p');p.className='empty';p.textContent=q?'没找到匹配笔记。':'还没有记录。先写一条，或试用示例。';el.append(p);return;}
 for(const d of found){
  const row=document.createElement('div');row.className='entry';
  const pick=document.createElement('button');pick.type='button';pick.className='pick';pick.textContent=d.event;
  if(d.id===selected)pick.setAttribute('aria-current','true');
  const sub=document.createElement('small');sub.textContent=d.outcome?'已复盘':d.forecast?(d.forecast.due<=today()?'可复盘':'验证日 '+d.forecast.due):'仅记录';
  pick.append(sub);pick.onclick=()=>{if(canLeave()){open(d);$('editorTitle').scrollIntoView({block:'start'});}};
  const del=document.createElement('button');del.type='button';del.className='quiet del';del.textContent='删除';del.setAttribute('aria-label','删除：'+d.event);
  del.onclick=()=>{if(confirm('删除这条笔记及其复盘？')&&persist(records.filter(x=>x.id!==d.id))){if(selected===d.id)open();else render();notice('已删除这条笔记。');}};
  row.append(pick,del);el.append(row);
 }
}
$('editor').addEventListener('input',()=>{changed=true;$('pct').textContent=$('p').value+'%';$('recordState').textContent='有未保存修改';});
for(const k of ['outcome','result'])$(k).addEventListener('input',()=>{changed=true;});
window.addEventListener('beforeunload',e=>{if(changed){e.preventDefault();e.returnValue=true;}});
$('editor').addEventListener('submit',e=>{
 e.preventDefault();try{
 const old=byId(), data=read();
 if(!old?.forecast&&Boolean(data.prediction.trim())!==Boolean(data.due))throw Error('预测和验证日请同时填写，或都留空。');
 if(!old?.forecast&&data.due&&data.due<today())throw Error('验证日不能早于今天。');
 let d=M.save(data,old,old?.id||unique(),now());
 if(old?.forecast&&($('outcome').value!==old.outcome||$('result').value!==old.result))
 d=M.settle(d,$('outcome').value,$('result').value,now());
 if(persist([...records.filter(x=>x.id!==d.id),d])){open(d);notice('已保存在当前浏览器。');}
 }catch(err){notice(err.message);}
});
$('saveReview').onclick=()=>{$('editor').requestSubmit();};
$('new').onclick=()=>{if(canLeave()){open();$('event').focus();}};
$('sample').onclick=()=>{if(canLeave()){open({event:'我应该优先投质量数字化岗位吗？',facts:'我做过质量工作；我提出过一次表单自动化需求，由 IT 实施。',guess:'业务侧的需求分析可能比研发岗更适合我。',counter:'有些写着“业务”的岗位，其实也要求独立开发或多年实施经验。',experiment:'挑 3 条 JD，逐条核实开发要求，再投符合条件的岗位。',prediction:'验证日前，至少收到一个匹配岗位的初筛邀请。',due:today(14),p:60},true);$('event').focus();notice('这是虚构示例。可以修改后保存。');}};
$('search').addEventListener('input',render);
$('export').onclick=()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,decisions:records},null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='判断力笔记备份-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notice('已导出本地备份，不含密钥。');
};
$('import').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{
 const f=e.target.files[0];try{if(!f)return;if(f.size>6000000)throw Error('备份文件超过 6 MB。');
 const obj=JSON.parse(await f.text());if(obj.version!==1)throw Error('不支持这个备份版本。');
 const list=M.restore(obj.decisions), known=new Set(records.map(x=>x.id)),incoming=list.filter(x=>!known.has(x.id));
 if(records.length+incoming.length>1000)throw Error('合并后超过 1,000 条，请先导出并整理。');
 if(persist([...records,...incoming])){render();notice('导入 '+incoming.length+' 条；同 ID 的 '+(list.length-incoming.length)+' 条没有覆盖。');}
 }catch(err){notice('没有导入：'+err.message);}finally{e.target.value='';}
};
function status(){
 const msg=config.enabled?'已配置 '+config.host+' · '+config.model:location.protocol==='file:'?'你打开的是独立离线版。要用 AI，请启动软件包里的「Start-AI.cmd」。':'本次没有连接 AI，可以照常记录。要连接，请用「Start-AI.cmd」重启。';
 $('configStatus').textContent=msg;$('aiBadge').textContent=config.enabled?'AI 已配置 · 不自动发送':'本地存储 · AI 未连接';
}
$('settings').onclick=()=>{status();$('configDialog').showModal();};
document.querySelectorAll('[data-close]').forEach(x=>x.onclick=()=>$(x.dataset.close).close());
$('reviewAI').onclick=()=>{
 if(!config.enabled){$('settings').click();return;}
 const d=read();if(!d.event.trim()){notice('先写一句你正在判断什么。');$('event').focus();return;}
 $('preview').value=M.preview(d);$('sendTo').textContent='将发送至 '+config.host+'，模型 '+config.model+'。不会发送历史或复盘，也不会自动保存 AI 的输出。';
 $('sendDialog').showModal();
};
$('sendAI').onclick=async()=>{
 const note=$('preview').value.trim();if(!note){$('preview').focus();return;}
 const run=++aiRun;$('sendAI').disabled=true;$('sendDialog').close();
 $('aiAnswer').hidden=false;$('reply').textContent='正在等待 AI 复核…';
 try{
  const res=await fetch('/api/review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({note})});
  const x=await res.json();if(!res.ok)throw Error(x.error||'未获得回复。');
  if(run===aiRun)$('reply').textContent=x.reply;
 }catch(e){if(run===aiRun)$('reply').textContent='复核未完成：'+e.message;}
 finally{if(run===aiRun)$('sendAI').disabled=false;}
};
render();status();
if(location.protocol!=='file:'&&['127.0.0.1','localhost'].includes(location.hostname))fetch('/api/status').then(r=>r.ok?r.json():null).then(x=>{if(x){config=x;status();}}).catch(()=>{});
