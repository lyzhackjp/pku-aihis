// 候选，未经教师确认。全角、大小写和页号别名归一只用于寻找，显示保留原题。
export function matches(page,query){
  const clean=x=>x.normalize('NFKC').toUpperCase().replace(/\s/g,'');
  const q=clean(query);
  const ref=q.match(/^(?:(?:W(?:EEK)?|第)?(\d{1,2})(?:周)?(?:\/#|[\/#·-])?)?(D(?:\d{1,2}[A-Z]?|[A-Z]))$/);
  if(ref){
    const [,w,key]=ref;
    return (!w||w.padStart(2,'0')===page.w) &&
      [page.id,...page.old].includes(key.replace(/^D(\d)(?=[A-Z]?$)/,'D0$1'));
  }
  return clean(page.title).includes(q);
}

// 搜索拥有单独的筛选与分组。改词、翻页和查来源时都不改写进入检索前的位置。
export function changeQuery(state,q){
  const {w,start,source}=state;
  const origin=state.beforeSearch??{w,start,source};
  if(!q.trim())return {...origin,q,beforeSearch:null};
  return {q,w:'',start:0,source:'',beforeSearch:origin};
}
