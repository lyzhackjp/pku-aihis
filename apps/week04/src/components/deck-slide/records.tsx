// 候选，未经教师确认。独立练习不写入书库。
import {h} from '@stencil/core';
import {sample,sampleFields,tasks,inspect,branches,levels,layers} from '../../lib/records';
export const exercise={values:{...sample},follow:'',reveal:false};

export function requirements(i:number, data:typeof exercise, set:(x:Partial<typeof exercise>)=>void,pick:(n:number)=>void){
  const task=tasks[i];
  const change=(key:string,value:string)=>set({values:{...data.values,[key]:value}});
  return <div class="op-lesson rec-practice">
    <div class="op-choices" role="group" aria-label="选择需求">{tasks.map((t,j)=>
      <button aria-pressed={String(i===j)} onClick={()=>pick(j)}>{t.label}</button>)}</div>
    <h2>{task.ask}</h2>
    <div class="rec-form">{sampleFields.map(([key,title,caption])=>
      <label class={task.keys.includes(key)?'needed':''}><span>{title} <small>{caption}</small></span>
        <input aria-label={title} value={data.values[key]} maxLength={16} onInput={(e:any)=>change(key,e.target.value)}/></label>)}</div>
    <div class="rec-answer" aria-live="polite"><b>{inspect(i,data.values)}</b><small>{task.next}</small></div>
    <div class="op-line">
      <button onClick={()=>set({values:{...sample}})}>还原四项</button>
      <button onClick={()=>task.keys.forEach(k=>change(k,''))} hidden={i===0}>试去掉{task.label}</button>
      {i===0&&<button onClick={()=>change('given','')}>试去掉名</button>}
    </div>
    <label class="rec-action">下一步<input aria-label="补查动作" placeholder="记下要查的原件与位置" value={data.follow} onInput={(e:any)=>set({follow:e.target.value})}/></label>
  </div>;
}
export function capital(i:number,j:number,show:boolean,pick:(n:number)=>void,choose:(n:number)=>void,reveal:()=>void){
  const branch=branches[i], path=layers(i);
  return <section class="op-lesson rec-capital">
    <div class="op-choices" role="group" aria-label="选择语言分支">{branches.map(([key,name],k)=>
      <button aria-pressed={String(i===k)} onClick={()=>pick(k)}>{name}</button>)}</div>
    <div class="rec-route">
      <div class="rec-spine" role="group" aria-label="作品到单件">{levels.map(([letter,level],k)=>
        <button aria-pressed={String(j===k)} onClick={()=>choose(k)}>
          <b>{letter}</b><span>{level}</span><strong>{path[k]}</strong></button>)}</div>
      <figure><img src={'assets/covers/'+branch[0]+'.jpg'} alt={branch[1]+'封面示意'}/><figcaption>封面供辨识语言<br/>藏本为课堂假设</figcaption></figure>
    </div>
    <div class="rec-answer" aria-live="polite"><div class="op-line"><b>{levels[j][2]}</b>
      <button aria-pressed={String(show)} onClick={reveal}>{show?'收起':'辨析'}</button></div>
      <small>{show?levels[j][3]:'沿一条分支选一层，再换语言看哪一层保持不变。'}</small></div>
  </section>;
}
