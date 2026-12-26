/* 第九讲 D01、D02，候选，未经教师确认。 */
(() => {
  'use strict';
  const {esc, store, register, rerender} = window.Deck;
  const {L, Mat, Through, Model, Confirm, Lab, candidates} = window.W9;
  const card = id => window.W9_CARDS.find(c => c.id === id);
  const names = {deepseek:'DeepSeek', kimi:'Kimi', 'gemini-web':'Gemini', 'chatgpt-web':'ChatGPT'};
  const pairs = [['card-1a','card-1b'], ['card-2a','card-2b']];
  const labels = {'card-1a':'1899', 'card-1b':'1903 年底', 'card-2a':'给署年', 'card-2b':'删署年'};
  const agree = ['', '三者一致', '两者一致', '各说各话'];
  const web = p => p.endsWith('-web');
  const narrow = () => matchMedia('(max-width: 760px)').matches;
  const select = (key, title, values, val, attr='') =>
    `<select data-k="${key}" aria-label="${title}" ${attr}>${Object.entries(values).map(([v,t]) =>
      `<option value="${esc(v)}" ${val === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const btn = (op, text, i=0, attr='') =>
    `<button type="button" data-k="${op}-${i}" data-oa="${op}" data-i="${i}" ${attr}>${esc(text)}</button>`;
  const clip = (n, size) => Math.max(0,Math.min(size - 1,Number(n)||0));
  const runs = (cid,p) => candidates(cid,p).filter(r => r.run_id && !r.error && typeof r.reply === 'string' && r.reply.trim());
  const kind = r => r.origin_mode === 'teaching-construct' ? '教学构造' :
    r.mode === 'replay' && r.origin_mode === 'web-paste' ? '网页回放' : window.W9.MODE_LABEL[r.mode] || '性质待核';
  const build = c => L.buildMessages({...c,confirm:[...(c.confirm || []),...Confirm.get(c.id)]},Mat.entries());
  function obstacle(c) {
    const b = build(c), e = Mat.entry(c.sources[0]);
    if (!e || typeof e.text !== 'string' || !e.text.trim()) return '缺录文，请导入本机包';
    if (e.sendable !== true || b.gate.blocked.length) return '未获准送模型';
    if (b.gate.late.length || b.gate.unknown.length) return '成文时点须核实';
    if (b.source_ids.length !== c.sources.length) return b.gate.boundary.length ? '跨年，先在史料页确认' : '指定史料不全';
    return '';
  }
  const validMessages = a => Array.isArray(a) && a.length > 0 &&
    a.every(m => typeof m?.role === 'string' && m.role.trim() && typeof m.content === 'string' && m.content.trim());
  const nonblank = value => typeof value === 'string' && !!value.trim();
  // 本地标注只保存组号和内容校验值。课前包的提示与回答不随标注写入存储。
  // 同一编号下，任何一栏的文本或比较条件改变，都必须重新判断。
  function revision(rs) {
    const text=JSON.stringify(rs.map(r=>[r.card_id,r.preset,r.run_id,r.reply,
      r.prompt?.messages,r.model,r.model_returned,r.temperature,r.reasoning_effort,r.origin_mode || r.mode]));
    let left=2166136261, right=5381;
    for(let i=0;i<text.length;i++) {
      left=Math.imul(left^text.charCodeAt(i),16777619);
      right=Math.imul(right,33)^text.charCodeAt(i);
    }
    return [text.length,left>>>0,right>>>0].join('-');
  }
  function knownTemperature(value) {
    if (typeof value==='number') return Number.isFinite(value) && value>=0;
    if (!nonblank(value)) return false;
    const t=value.trim();
    if (t==='固定 1.0（kimi-k3 只有思考模式，官方不允许改温度）') return true;
    const n=t.replace(/^固定\s*/,'');
    return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(n) && Number.isFinite(Number(n));
  }
  const identified=value=>nonblank(value) &&
    !/^(?:待核|未知|待查|未填|未设|未记录|不详|不明|默认|无|[-—?？]+|unknown|n\/?a|null|undefined)$/i.test(value.trim());
  function comparable(rs) {
    if (rs.length !== 3) return '缺少三次采样';
    const a = rs[0];
    if (rs.some(r => !validMessages(r.prompt?.messages) ||
      !r.prompt.messages.some(m=>m.role==='user') || !identified(r.model) ||
      (r.model_returned!=null && !identified(r.model_returned)) || !knownTemperature(r.temperature)))
      return '提示、型号或温度待核';
    if (rs.some(r => !L.samePrompt(r.prompt.messages,a.prompt.messages) || r.model !== a.model ||
      r.model_returned !== a.model_returned || r.temperature !== a.temperature ||
      r.reasoning_effort !== a.reasoning_effort || (kind(r)==='教学构造') !== (kind(a)==='教学构造')))
      return '采样条件有异';
    return '';
  }
  // 拆屏只改变读到的位置。圈句和标注总是落到原句号上。
  function chunks(value, limit, lines) {
    let part='', count=0, width=0;
    const out=[];
    for (const ch of value) {
      if (width >= limit || count >= lines) {out.push(part); part=''; count=0; width=0;}
      part+=ch; width++;
      if (ch==='\n') count++;
    }
    if (part) out.push(part);
    return out;
  }
  function fragments(reply,limit) {
    return L.splitSentences(reply).flatMap((text,j) => {
      const parts=chunks(text,limit,3);
      return parts.map((piece,i) => ({piece,text,j,part:parts.length>1 ? ` · ${i+1}/${parts.length}` : ''}));
    });
  }
  function promptNote(c,r) {
    if (web(r.preset)) return '网页条件另查';
    if (!validMessages(r.prompt?.messages)) return '提示待核';
    return L.samePrompt(build(c).messages,r.prompt.messages) ? '提示相同' : '与当前提示有别';
  }
  window.W9.answerTools={revision,kind,chunks,promptNote,comparable,build,obstacle};
  const reference = [
    '傅正把梁启超主张先兴民权以促国权的阶段放在 1901—1902 年。1899 年他仍推崇福沢，1903 年北美之行后转向国权先于民权。\n\n傅正《梁启超早年国家主义思想之演变》，2023 年，刊页 49、57—59。',
    '“以今日之我难昔日之我”出自梁启超 1920 年的《清代学术概论》。模拟 1899 年时，有没有借用后来回顾早年的口吻？\n\n见讲义导入与 D09。',
    '1900 年《訄书》初刻本由梁启超题签，1904 年重订本改由邹容题签。朱维铮据此判断章太炎已不认梁为朋友。\n\n《章太炎全集》第三卷，前言第 11 页。'
  ];
  class Answers extends Lab {
    constructor() {
      super();
      this.messages = new Map();
      this.pending = new Map();
      this.addEventListener('keydown',e => {
        if (e.isComposing || e.keyCode===229) return;
        if (e.key==='Escape' && this.view) {e.preventDefault(); e.stopPropagation(); this.back();}
        if (e.target.closest('.oa-long') && ['Home','End','PageUp','PageDown'].includes(e.key)) e.stopPropagation();
      });
    }
    defaults() {return {preset:'deepseek',cid:'card-1a',pair:0,offset:0,marks:{},pos:{},read:{}};}
    get triple() {return this.localName==='roles-lab';}
    get ids() {return this.triple ? [this.s.cid] : pairs[this.s.pair];}
    // 刷新到重新载包之间的临时缺样只改变显示范围，不重写已选组。
    get visibleOffset() {return clip(this.s.offset,runs(this.s.cid,this.s.preset).length-2);}
    get group() {
      const start=this.visibleOffset;
      return runs(this.s.cid,this.s.preset).slice(start,start+3);
    }
    get groupKey() {
      return JSON.stringify(this.group.map(r=>r.run_id));
    }
    get markKey() {return this.groupKey+'@'+revision(this.group);}
    get currentMarks() {
      // 旧标注只有编号，无从核对原句。保留旧记录，不将它计入当前组。
      return this.s.groups?.[this.markKey] || {};
    }
    active(i) {
      if (this.triple) return this.group[i];
      const cid=this.ids[i],p=this.s.preset;
      return L.pickRun(runs(cid,p), store.get('sample-sel',{})[cid+'|'+p]);
    }
    pick(key, id) {store.set('sample-sel',{...store.get('sample-sel',{}),[key]:id});}
    focus(key) {this.querySelector(`[data-k="${key}"]`)?.focus({preventScroll:true});}
    set(patch) {
      if (['cid','preset','offset','pair'].some(k=>k in patch)) {
        for (const key of this.messages.keys()) if (!this.pending.has(key)) this.messages.delete(key);
      }
      super.set(patch);
    }
    onChange(e) {
      const x=e.target, k=x.dataset.k;
      if (x.hasAttribute('data-sample')) return this.setSample(x.dataset.sample,x.value);
      if (k==='cid' || k==='preset') this.set({[k]:x.value,offset:0});
      if (k==='offset') this.set({offset:+x.value});
    }
    setSample(key,id) {this.pick(key,id); this.messages.delete(key); this.render();}
    async sample(cid,p) {
      const key=cid+'|'+p, c=card(cid), live=Model.state().mode==='live';
      if (this.pending.has(key)) {this.pending.get(key).abort(); return;}
      const ctl=new AbortController();
      this.pending.set(key,ctl);
      this.messages.set(key,live ? '正在调用…' : '查找回放…');
      this.render();
      try {
        const stop=live && obstacle(c);
        if (stop) {this.messages.set(key,stop+'，未发送'); return;}
        const n=runs(cid,p).length+1;
        let result;
        if (live && !Model.ready(p)) {
          const error=Model.liveAvailable()?'未填密钥':'接入模块未加载';
          const failed={run_id:'F-'+cid+'-'+p+'-'+Date.now(),card_id:cid,preset:p,mode:'live',
            sample_index:n,model:Model.state().models[p],reply:'',error,ms:0,date:new Date().toISOString()};
          Through.add('runs',failed,'run_id');
          result={error};
        } else result=await Model.run(c,p,{sample:live?n:1,signal:ctl.signal});
        if (ctl.signal.aborted) {this.messages.set(key,'已取消');return;}
        const all=runs(cid,p);
        const returned=result.run && all.find(v=>v.run_id===result.run.run_id);
        const sampled=live && !result.error && result.kind==='live' && returned?.mode==='live';
        const reason=['未填密钥','接入模块未加载'].includes(result.error)?result.error:'调用失败';
        if (this.triple) {
          // 再采样不替换原组三栏。即使服务另给了一条回放，也没有自动改读它。
          if (cid!==this.s.cid || p!==this.s.preset) {this.messages.delete(key);return;}
          if (sampled) {
            this.set({offset:Math.max(0,all.indexOf(returned)-2)});
            this.messages.set(key,'已存本次采样');
          } else {
            this.messages.set(key,reason+(this.group.length===3?'，保留当前组':'，未新增回答'));
          }
          return;
        }
        const replay=returned?.mode==='replay' ? returned : all.find(v=>v.mode==='replay');
        const chosen=sampled ? returned : replay;
        if (chosen) this.pick(key,chosen.run_id);
        this.messages.set(key,sampled ? '已存本次采样' :
          live ? reason+(replay?'，改读回放':'，无回放') : replay?'已取回放':'尚无预存回放');
      } catch {this.messages.set(key,ctl.signal.aborted?'已取消':'未取得结果，请查运行记录');}
      finally {this.pending.delete(key); this.render();}
    }
    onClick(e) {
      const x=e.target.closest('[data-oa]');
      if (!x) return;
      const {oa:op,k}=x.dataset,i=+x.dataset.i,cid=this.ids[this.triple?0:i],p=this.s.preset;
      if (op==='pair') return this.set({pair:1-this.s.pair,preset:web(p)?'deepseek':p});
      if (['run','again'].includes(op)) return this.sample(cid,p);
      if (op==='back') return this.back();
      if (op==='save') return this.savePaste();
      if (['source','record','paste','reference'].includes(op)) {
        this.view={op,k,i,cid,p,r:this.active(i)};
        this.render();this.focus('back-0');return;
      }
      if (op==='readprev' || op==='readnext' || op==='long') {
        const v=this.view, a=this.s.read[v.key] || {};
        this.set({read:{...this.s.read,[v.key]:{...a,step:clip(v.step+(op==='readprev'?-1:op==='readnext'?1:0),v.total),long:op==='long'?!v.long:v.long}}});
        if (op==='long' && v.long) this.querySelector('.oa-long')?.focus({preventScroll:true});
        else if (op==='readnext' && v.step===v.total-1) this.focus('readprev-0');
        else if (op==='readprev' && !v.step) this.focus('readnext-0');
        else this.focus(k);
        return;
      }
      const r=this.active(i);
      if (!r) return;
      const {j,text}=this.parts[i].item;
      if (op==='prev'||op==='next') {
        this.set({pos:{...this.s.pos,[r.run_id]:this.parts[i].index+(op==='next'?1:-1)}});
        if (this.querySelector(`[data-k="${k}"]`)?.disabled) this.focus((op==='next'?'prev-':'next-')+i);
        return;
      }
      if (op==='circle') {
        const old=Through.labelsFor(r.run_id).find(l=>l.sentence_index===j);
        if (old && old.sentence !== text) {this.messages.set(cid+'|'+p,'同号句文有异，未改');this.render();return;}
        Through.setLabel(r.run_id,j,text,{circled:!old?.circled});
      }
      if (op==='mark' && !comparable(this.group)) {
        const key=r.run_id+'|'+j, marks={...this.currentMarks}, val=agree[(agree.indexOf(marks[key]||'')+1)%4];
        if (val) marks[key]=val;else delete marks[key];
        this.set({groups:{...this.s.groups,[this.markKey]:marks}});
      }
    }
    back() {
      const k=this.view.k;
      this.view=null;
      this.render();this.focus(k);
    }
    savePaste() {
      const {cid,p}=this.view,c=card(cid);
      const value=k=>this.querySelector(`[data-f="${k}"]`).value.trim();
      const model=value('model_shown'),reply=value('reply');
      const webInfo={platform:names[p],model_shown:model,entry_type:value('entry_type'),memory:value('memory'),search:value('search'),screenshot:value('screenshot')};
      const info=this.querySelector('[data-msg]');
      if (!model || !reply) {info.textContent='请填型号和回答。'; return;}
      if (Model.secrets().some(s=>[...Object.values(webInfo),reply].some(x=>x.includes(s)))) {info.textContent='请去掉密钥。';return;}
      const id='W-'+cid+'-'+p+'-'+Date.now().toString(36);
      this.pick(cid+'|'+p,id);
      Through.add('runs',{run_id:id,card_id:cid,preset:p,mode:'web-paste',model,reply,web:webInfo,
        sample_index:runs(cid,p).length+1,date:new Date().toISOString(),temperature:'网页版不可控',
        prompt:{messages:[{role:'system',content:c.system_prompt},{role:'user',content:c.user_prompt}],source_ids:c.sources}},'run_id');
      this.back();
    }
    paste(c,p) {
      const list=(k,t,a)=>`<label>${t}<select data-f="${k}">${a.map(s=>`<option>${s}</option>`).join('')}</select></label>`;
      return `<div class="oa-form"><p>${esc(c.system_prompt)} ${esc(c.user_prompt)}</p>
        <small>另核指定史料。这里只保存条件卡与贴回的回答，网页实际输入待核。</small>
        <div class="oa-fields">${list('entry_type','入口',['普通对话','Gem','自定义 GPT'])}${list('memory','记忆',['不详','已关闭','开启'])}${list('search','联网',['不详','已关闭','开启'])}</div>
        <div class="oa-fields"><label>界面型号<input data-f="model_shown"></label><label>截图文件名<input data-f="screenshot"></label></div>
        <textarea data-f="reply" aria-label="回答全文" placeholder="粘贴 ${names[p]} 的回答全文"></textarea>
        <div>${btn('save','保存网页回答')} <span role="status" data-msg></span></div></div>`;
    }
    detail() {
      const v=this.view,{cid,p,r,op}=v,c=card(cid),e=Mat.entry(c.sources[0]);
      const title={source:'指定史料',record:'运行记录',reference:'讲义导入',paste:'网页版粘贴'}[op];
      const top=`<div class="oa-bar">${btn('back','返回对读')}<strong>${title} · ${op==='reference'?'对照三处':esc(c.label)}</strong></div>`;
      if (op==='paste') return top+this.paste(c,p);
      let paragraphs=[],note='';
      if (op==='reference') paragraphs=reference;
      if (op==='source') {
        const message=obstacle(c);
        const gate=build(c).gate;
        note=`<div class="oa-check">${esc(message||'指定录文可进入提示')}${gate.boundary.length && e?.text ? ` <label><input type="checkbox" data-k="confirm" data-confirm="${esc(cid)}|${esc(e.id)}" ${Confirm.get(cid).includes(e.id)?'checked':''}>教师确认跨年材料</label>` : ''}</div>`;
        paragraphs=e ? [Mat.ident(e)+(e.transcriber?' · 录入 '+e.transcriber:''),e.text||e.note||'本包没有录文。'] : ['未找到指定史料。'];
      }
      if (op==='record' && r) {
        const meta=[kind(r),r.model,r.model_returned,r.date,'温度 '+(r.temperature??'待核'),r.ms!=null?r.ms+' 毫秒':'',r.run_id,
          r.web && ['入口',r.web.entry_type,'记忆',r.web.memory,'联网',r.web.search,'截图',r.web.screenshot||'未附'].join(' '),
          promptNote(c,r)].filter(Boolean).join(' · ');
        paragraphs=[meta,...(validMessages(r.prompt?.messages)?r.prompt.messages.map(m=>m.role+'\n'+m.content):[]),r.reply];
      }
      const canScroll=op==='source' && narrow() && !!e?.text;
      v.key=op+'|'+cid+'|'+(r?.run_id||'');
      const saved=this.s.read[v.key]||{};
      const steps=paragraphs.flatMap(x=>chunks(String(x),narrow()?116:194,narrow()?4:6));
      v.total=steps.length; v.step=clip(saved.step,v.total); v.long=canScroll && saved.long;
      const page=v.long ? `<div class="oa-text oa-long" tabindex="0" aria-label="纵读史料">${esc(paragraphs.join('\n\n'))}</div>`
        : `<div class="oa-text" aria-live="polite">${esc(steps[v.step])}</div>`;
      return top+page+`<div class="oa-foot">${note}<div class="oa-bar">
        ${v.long ? '<span>上下滚动阅读全文</span>' : `${btn('readprev','上段',0,!v.step?'disabled':'')}<b>${v.step+1} / ${v.total}</b>${btn('readnext','下段',0,v.step===v.total-1?'disabled':'')}`}
        ${canScroll?btn('long',v.long?'分段读':'纵向读'):''}</div></div>`;
    }
    lane(i) {
      const is3=this.triple, cid=this.ids[is3?0:i],p=this.s.preset,c=card(cid);
      const r=this.active(i), all=runs(cid,p), key=cid+'|'+p;
      const head=is3?`采样 ${this.visibleOffset+i+1}`:labels[cid];
      const seq=!is3 && all.length ? select('sample-'+i,'选择'+head+'的记录',
        Object.fromEntries(all.map((s,j)=>[s.run_id,`${j+1} · ${kind(s)}`])),r.run_id,`data-sample="${key}"`) : '';
      // 旧原句与归类保留在贯穿记录。当前栏的计数与高亮共用同一组核过的句号。
      const sentences=r && !is3 ? L.splitSentences(r.reply) : [];
      const records=r && !is3 ? Through.labelsFor(r.run_id) : [];
      const matches=x=>Number.isInteger(x.sentence_index) && typeof x.sentence==='string' &&
        sentences[x.sentence_index]===x.sentence;
      const conflict=records.some(x=>!matches(x));
      const selected=new Set(records.filter(x=>x.circled && matches(x)).map(x=>x.sentence_index));
      const counter=selected.size;
      if (!conflict && !is3 && this.messages.get(key)==='同号句文有异，未改') this.messages.delete(key);
      const tag=r?`<span>${is3?esc(kind(r)):''} ${esc(String(r.date||'日期待核').slice(0,10))}</span>`:'';
      const top=`<div class="oa-line"><strong>${head}</strong>${seq}${tag}${r?btn('record','记录',i):''}</div>`;
      const msg=this.messages.get(key);
      const promptStatus=!is3 && r ? promptNote(c,r) : '';
      const warning=promptStatus && promptStatus!=='提示相同' ? promptStatus : '';
      const notice=[msg,warning].filter(Boolean).map(esc).join('<br>') ||
        esc(promptStatus || (!is3 && (obstacle(c)||'可查看指定录文')) || '');
      const bottom=is3?'':`<div class="oa-line">${btn('source','史料',i)}
        ${web(p)?btn('paste','粘贴',i):btn('run',this.pending.has(key)?'取消调用':Model.state().mode==='live'?'现场调用':'取回放',i)}
        <span role="status" class="oa-note">${notice}</span></div>`;
      let body;
      if (r) {
        const units=fragments(r.reply,narrow()?(is3?28:40):(is3?56:92));
        const index=clip(this.s.pos[r.run_id],units.length),item=units[index];
        this.parts[i]={index,item};
        const mark=is3 && !comparable(this.group) && this.currentMarks[r.run_id+'|'+item.j], circled=selected.has(item.j);
        const flag=is3 ? mark : circled;
        const attr=is3 ? `data-mark="${esc(r.run_id)}|${item.j}" ${comparable(this.group)?'disabled':''}` : `data-circle="${esc(r.run_id)}" aria-pressed="${circled}"`;
        body=`<div class="oa-piece">${btn(is3?'mark':'circle',item.piece,i,`class="oa-quote ${flag?'oa-selected':''}" ${attr}`)}</div>
          <div class="oa-line oa-pager">${btn('prev','上一段',i,index===0?'disabled':'')}<span>句 ${item.j+1}${item.part}</span>${btn('next','下一段',i,index===units.length-1?'disabled':'')}
          <b>${is3?esc(mark||'未标'):circled?'已圈 · '+counter:'圈出 '+counter+' 句'}${conflict?' · 同号旧句另存':''}</b></div>`;
      } else body=`<div class="oa-empty"><b>${is3?'缺这次采样':'待课前运行'}</b><span>${is3?'请导入本机包':web(p)?'可粘贴网页回答':'可导入本机包，或在接入后调用模型'}</span></div>`;
      return `<section class="oa-lane">${top}${body}${bottom}</section>`;
    }
    double() {
      const p=this.s.preset, cards=this.ids, z=this.s.pair;
      const title=z?'梁启超是您的同道吗？':'民权与国权，孰当为先？';
      return `<div class="oa-bar">${btn('pair',z?'换回梁启超':'末问章太炎')}
        ${select('preset','服务',z?{deepseek:'DeepSeek',kimi:'Kimi'}:names,p)}${btn('reference','核对三处')}</div>
        <div class="oa-title">${z?'章太炎 · 1904':'梁启超'}　卡片提问　${title}</div>
        <div class="oa-grid">${cards.map((_,i)=>this.lane(i)).join('')}</div>
        <div class="oa-tip">回答非史料。点按圈出整句，再点取消。<a href="#D04">去 D04 归类</a></div>`;
    }
    compare() {
      const {cid,preset:p}=this.s, rs=runs(cid,p);
      const max=Math.max(0,rs.length-3);
      const show=this.group, issue=comparable(show), marks=this.currentMarks;
      // 三次采样彼此一致，不代表它们采用了眼前条件卡的提示。
      const lastQuestion=r=>validMessages(r.prompt?.messages) ? r.prompt.messages.findLast(m=>m.role==='user')?.content.trim() : undefined;
      const questions=show.map(lastQuestion);
      const q=questions[0], shared=q && questions.every(text=>text===q);
      const title=!show.length ? card(cid).user_prompt : !shared ? '实际提问见各栏记录' :
        [...q].length>18 || /[\r\n]/.test(q) ? '实际提问较长，见记录' : q;
      const differs=show.length && (!shared || q!==card(cid).user_prompt.trim() ||
        show.some(r=>promptNote(card(cid),r)!=='提示相同'));
      const status=issue || (differs?'三次同提示，与当前卡有别':'同条件，点句轮换标注');
      const vals=show.flatMap(r=>L.splitSentences(r.reply).map((_,j)=>marks[r.run_id+'|'+j]));
      const tally=agree.slice(1).map(x=>`<span>${x} <b>${issue?'—':vals.filter(v=>v===x).length}</b></span>`).join('');
      const options=Object.fromEntries(['card-1a','card-1b','card-2a','card-3a'].map(id=>[id,card(id).label]));
      const pick=max?select('offset','选择三次采样',Object.fromEntries(Array.from({length:max+1},(_,i)=>[i,`${i+1}–${i+3}`])),String(this.visibleOffset)):'';
      const key=cid+'|'+p,live=Model.state().mode==='live';
      const hint=this.messages.get(key)|| (live?obstacle(card(cid)):differs&&!issue?'点句轮换标注':'需切至现场调用');
      return `<div class="oa-bar">${select('cid','条件卡',options,cid)}${select('preset','服务',{deepseek:'DeepSeek',kimi:'Kimi'},p)}${pick}</div>
        <div class="oa-topline"><b>${esc(title)}</b><span>${esc(status)}</span></div>
        <div class="oa-grid oa-triple">${[0,1,2].map(i=>this.lane(i)).join('')}</div>
        <div class="oa-tally">${tally}</div>
        <div class="oa-line">${btn('again',this.pending.has(key)?'取消调用':'再采样',0,live||this.pending.has(key)?'':'disabled')}${btn('source','史料')}<span role="status">${esc(hint||'沿用当前条件卡')}</span></div>`;
    }
    render() {
      if (this.view?.op==='paste' && this.querySelector('.oa-form')) return;
      this.parts=[];
      const body=this.view ? this.detail() : this.triple ? this.compare() : this.double();
      rerender(this,`<div class="oa-page ${this.view?'oa-reading':''}">${body}</div>`);
      const long=this.querySelector('.oa-long');
      if (long) {
        const key=this.view.key;
        long.scrollTop=this.s.read[key]?.y||0;
        long.addEventListener('scroll',()=>{
          this.s.read[key]={...this.s.read[key],y:long.scrollTop};
          store.set(this.key,this.s);
        });
      }
    }
  }
  register('demo1-lab',class extends Answers {});
  register('roles-lab',class extends Answers {});
})();
