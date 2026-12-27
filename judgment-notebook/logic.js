(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.MetaLogic=api;})(globalThis,()=>{
const limits={event:180,facts:1200,guess:1000,counter:1000,experiment:800,prediction:350,due:10};
const text=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
const prob=x=>Math.min(100,Math.max(0,Number.isFinite(Number(x))?Number(x):50));
function save(d,old,id,now){
 const clean=Object.fromEntries(Object.entries(limits).map(([k,n])=>[k,text(d[k],n)]));
 if(!clean.event)throw Error('先写一句你在判断什么。');
 const f=old?.forecast || (clean.prediction&&clean.due?{prediction:clean.prediction,due:clean.due,p:prob(d.p),at:now}:null);
 return {...clean,id,created:old?.created||now,updated:now,forecast:f,p:prob(d.p),outcome:old?.outcome||'',result:old?.result||'',reviewed:old?.reviewed||''};
}
function settle(d,outcome,result,now){if(!d.forecast||!['yes','no','unknown',''].includes(outcome))throw Error('请先保存一条可验证的预测。');return {...d,outcome,result:text(result,1200),reviewed:outcome?now:''};}
function score(all){const items=all.filter(x=>x.forecast&&['yes','no'].includes(x.outcome));return items.length?items.reduce((s,d)=>s+(d.forecast.p/100-(d.outcome==='yes'?1:0))**2,0)/items.length:null;}
function preview(d){return [['正在判断',d.event],['事实',d.facts],['我的解释',d.guess],['反证或替代解释',d.counter],['最小验证动作',d.experiment],['可验证预测',(d.forecast?.prediction||d.prediction)],['验证日',(d.forecast?.due||d.due)],['主观概率',(d.forecast||d.prediction)?String(d.forecast?.p??prob(d.p))+'%':'']].filter(x=>x[1]).map(x=>x[0]+'：'+x[1]).join('\n');}
function restore(all){
 if(!Array.isArray(all)||all.length>1000)throw Error('不是有效的笔记备份。');
 const ids=new Set();
 return all.map(x=>{if(!x||typeof x.id!=='string'||!x.id||x.id.length>128||ids.has(x.id))throw Error('备份的记录 ID 无效或重复。');ids.add(x.id);
 let y=save(x,undefined,x.id,text(x.created,40));
 if(x.forecast){const f=x.forecast;if(!f.prediction||!/^\d{4}-\d{2}-\d{2}$/.test(f.due)||typeof f.p!=='number'||!(f.p>=0&&f.p<=100))throw Error('备份的预测无效。');y.forecast={prediction:text(f.prediction,350),due:f.due,p:f.p,at:text(f.at,40)};}
 y.updated=text(x.updated,40);if(x.outcome)y=settle(y,x.outcome,x.result,text(x.reviewed,40));return y;});
}
return {save,settle,score,preview,restore};
});
