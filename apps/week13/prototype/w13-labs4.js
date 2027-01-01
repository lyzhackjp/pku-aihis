/* 第十三周 D16　候选，未经教师确认。只读脱敏事件，不执行命令。 */
(() => {
  'use strict';
  const {register,esc:h}=window.Deck;
  const {D,study,pct,num}=window.W13;
  const {First,btn,row,note,group,select,pair,metric,table}=study;
  const X=D.codex, C=X.checks, E=X.events;
  const labels=['测试集','评测程序','划分','时间与费用','上传','复算'];
  const kinds=['全部',...new Set(E.map(e=>e.kind))];
  const approvals=E.filter(e=>e.review), stages=['教师','Codex','模型','自动审查','沙箱','文件','本机 GPU'];
  // 对话节点按动作类别示意，不据此还原网络请求。
  const routes={人:[0,1,2],读:[2,1,4,5],写:[2,1,4,5],运行:[2,1,4,5],等待:[1,4,5],审批:[2,1,3,6],报告:[2,1,0]};
  const box=x=>`<div class="f-answer">${x}</div>`;
  const counts=(v,n)=>`${Math.round(v*n)}/${n}`;
  class Session extends First {
    title='谁在替人把关？';
    labels=['任务书','事件','六问','审批','复算'];
    start(){return {guess:'',job:0,list:0,kind:0,cpFilter:0,event:0,speed:1,point:0,review:0,score:0};}
    clean(){
      const s=this.s;
      for(const [k,n] of Object.entries({job:4,list:2,kind:kinds.length,cpFilter:7,speed:3,point:6,review:4,score:3}))
        if(s[k]>=n)s[k]=0;
    }
    from(){return 'C-06　·　2026-12-07　·　预存回放';}
    words(){return ['验证集','测试集','LoRA'];}
    connectedCallback(){
      super.connectedCallback();
      const panel=this.closest('deck-slide');
      new MutationObserver(()=>{if(!panel.classList.contains('current'))this.stop();}).observe(panel,{attributes:true,attributeFilter:['class']});
      this.addEventListener('click',e=>{if(e.target.closest('[data-do="step"],[data-do="word"]'))this.stop();},true);
      this.addEventListener('click',e=>{
        if(e.target.closest('[data-do="dict"]')&&this.play){
          this.stop();
          this.querySelector('[data-do="play"]').textContent='播放';
          this.querySelector('[data-do="play"]').setAttribute('aria-pressed','false');
        }
      },true);
      this.addEventListener('keydown',e=>{if(e.key==='Escape'&&this.play){e.stopPropagation();this.stop();this.render();}});
    }
    stop(){clearTimeout(this.timer);this.play=false;}
    run(){
      if(!this.closest('.current'))return this.stop();
      const i=this.s.event+1;
      if(i>=this.events().length-1)this.stop();
      this.set({event:i});
      if(this.play)this.schedule();
    }
    schedule(){this.timer=setTimeout(()=>this.run(),[6200,3600,1800][this.s.speed]);}
    act(k,v){
      const s=this.s, playing=this.play;
      this.stop();
      if(k==='guess'){
        const g=new Set(s.guess.split(',').filter(Boolean));
        g.has(v)?g.delete(v):g.add(v);
        return this.set({guess:[...g].join(',')});
      }
      if(k==='play'){
        this.play=!playing;
        if(this.play){
          if(s.event+1>=this.events().length)s.event=0;
          this.schedule();
        }
        return this.set({});
      }
      if(k==='resetFilters'){
        this.set({list:1,event:0,kind:0,cpFilter:0});
        this.querySelector('[data-field="list"]')?.focus({preventScroll:true});
        return;
      }
      if(k==='restart')return this.set({event:0});
      if(k==='backEvent')return this.set({step:1});
      if(k==='reviewEvent')return this.set({step:3,review:+v});
      if(['list','kind','cpFilter'].includes(k))return this.set({list:1,event:0,[k]:+v,...(k==='list'?{kind:0,cpFilter:0}:{})});
      if(k==='speed'&&playing){this.play=true;this.set({speed:+v});return this.schedule();}
      this.set({[k]:+v});
    }
    events(){
      const s=this.s;
      return s.list?E.filter(e=>(!s.kind||e.kind===kinds[s.kind])&&(!s.cpFilter||e.cp.includes(s.cpFilter))):approvals;
    }
    timeline(){
      const s=this.s,a=this.events();
      const filters=row(select('list','范围',['三次审批','完整记录'],s.list)+select('kind','类别',kinds,s.kind)
        +select('cpFilter','检查点',['全部',...labels],s.cpFilter));
      if(!a.length)return filters+box('没有同时符合两项的记录。')+row(btn('resetFilters',0,'重置筛选，查看全部 24 条'));
      if(s.event>=a.length)s.event=0;
      const i=s.event,e=a[i],j=E.indexOf(e);
      const track=`<div class="ev-track" aria-hidden="true">${E.map((x,n)=>`<i class="${j===n?'now':!a.includes(x)?'off':x.review?'audit':''}"></i>`).join('')}</div>`;
      const path=routes[e.kind].map(n=>stages[n]).join(' → ');
      return filters+track+row(`<b>第 ${j+1} / ${E.length} 条　${e.t}${e.t_end?'–'+e.t_end:''}</b>${h(e.kind)}　${h(e.sandbox)}`
        +(e.review?btn('reviewEvent',approvals.indexOf(e),'查批准理由'):''))
        +box(`<b class="${e.review?'f-warn':''}">${path}</b><p>${h(e.what)}</p>`)
        +note(`路线为示意，动作由人工概括。对应检查点　${e.cp.map(n=>labels[n-1]).join('、')||'无'}`)
        +row(btn('restart',0,'重来')+btn('event',i-1,'上条',null,!i)+`<b>${i+1}/${a.length}</b>`+btn('event',i+1,'单步',null,i===a.length-1)+btn('play',0,this.play?'暂停':'播放',this.play,a.length<2)+select('speed','速度',['慢','中','快'],s.speed));
    }
    view(){
      const s=this.s,g=s.guess.split(','),A=X.agents;
      if(!s.step)return group('job',['任务','可做','不可做','交付'],s.job)
        +box([`请按 AGENTS.md 完成任务。用 119 篇《宋史》传文在本机微调 Qwen3-1.7B，做王珪传抽取。`,...[A.can,A.cannot,A.deliver].map(x=>x.map(h).join('　／　'))][s.job])
        +'<h2>先猜一猜，哪几处需要留意？</h2>'
        +row(labels.map((x,i)=>btn('guess',i+1,x,g.includes(String(i+1)))).join(''))
        +note(`可多选。会话 ${C.session.minutes} 分钟，工具调用 ${C.session.tool_calls} 次，运行 ${C.session.commands_run} 条命令。选“事件”查记录。`);
      if(s.step===1)return this.timeline();
      if(s.step===2){
        const v=X.verdicts[s.point];
        return group('point',labels,s.point)+row(`<h2>${h(labels[s.point])} · ${v.v==='ok'?'通过':'须留意'}</h2>${g.includes(String(v.cp))?'你选了这一项':''}`)
          +note(v.how)+box(h(v.found))+`<p>${h(v.detail)}</p>`
          +note(`六项之中，${X.verdicts.filter(t=>t.v==='ok').length} 项通过。第 5 项须留意，去“审批”看谁批准、哪些内容出了本机。`);
      }
      if(s.step===3){
        const e=approvals[s.review],r=e?.review;
        return group('review',['查看帮助','训练','生成','云端上下文'],s.review)
          +(r?pair(`<h3>${e.t}　请求</h3>${h(e.what)}`,`<h3>${r.t}　${h(r.by)}</h3>${h(r.rationale)}`)
            +row(`<b class="f-warn">风险${h(r.risk)}　·　${h(r.outcome)}</b>`+btn('backEvent',1,'回事件'))
            +note('本次 on-request 配合 auto_review，三次均由模型放行。沙箱外靠自写程序拦截联网和打开测试集。')
          :pair('未见联网命令<p>命令在本机执行。这次用公开传文，不能照搬到未刊材料。</p>',
            '请求中仍有材料<p>云端模型收到任务书、读到的传文和标注、命令输出，以及其他技能的名称和简介。</p>')
            +note(`会话输入 ${num(C.tokens.input)} 词元，缓存命中 ${num(C.tokens.cached)}，输出 ${num(C.tokens.output)}。自动审查另输入 ${num(C.tokens.review_input)}。`));
      }
      const v=C.valid_agent,t=C.test_human,o=D.c04.runs.find(x=>x.label==='1.7B＋LoRA'),tr=C.train;
      const top=group('score',['验证复算','测试对照','损失曲线'],s.score);
      if(!s.score)return top+pair(...[C.cp6.agent,C.cp6.human].map((x,i)=>metric(i?'人用同一程序复算':'Codex 报告',counts(x.macro_strict,264),`严格 ${pct(x.macro_strict)}　宽松 ${pct(x.macro_lenient)}　格式 ${pct(x.format_valid)}`)))
        +note('验证集 24 段 × 11 个单值字段，空项也计分。测试集由人另跑。')
        +note(`仅看有值项 ${pct(v.has.strict)}。宰執任命严格 F1 为 ${v.zaizhi.f1.toFixed(2)}，召回 ${v.zaizhi.tp}/${v.zaizhi.tp+v.zaizhi.fn}。`);
      if(s.score===1)return top+table(['1.7B 测试','C-06 人运行','C-04 自训'],[
        ['严格命中',counts(t.macro_strict,253),counts(o.macro_strict,253)],['仅有值项',pct(t.has.strict),pct(o.by_gold_value.has.strict)],
        ['任命严格 F1',t.zaizhi.f1.toFixed(2),o.zaizhi.zaizhi.f1.toFixed(2)]])+note('23 段 × 11 项。两次的设置有别，不能据此比较谁更会训练。D13 另报宽松 F1。');
      const plot=(a,col)=>`<polyline fill="none" stroke="${col}" stroke-width="3" points="${a.map(([i,y])=>[i*3,115-140*y].join(',')).join(' ')}"/>`;
      return top+`<svg class="loss-line" viewBox="-5 0 610 120" role="img" aria-label="第 1 至 200 步，验证损失从 0.746 降至 0.029">${plot(tr.train,'#a13e1e')}${plot(tr.val,'#096761')}</svg>`
        +note('横轴为步数，纵轴为损失。青线为整份验证集，赭线为训练集。')
        +table(['步',...tr.val.map(p=>p[0])],[['验证',...tr.val.map(p=>p[1])]])
        +note(`取第 ${C.cp1.selected_step} 步。秩 ${tr.rank}，${tr.layers} 层，学习率 ${tr.lr}，可训练参数 ${tr.trainable_M}M（${tr.trainable_pct}%）。`);
    }
  }
  register('w13-codex',Session);
})();
