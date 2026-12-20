// 候选，未经教师确认。只在主屏替换原品牌位置，保留周内地图、备注和页内键盘。
export function returnLink({w,ids,aliases}){
  const normalize=()=>{
    const key=location.hash.slice(1);
    if(Object.hasOwn(aliases,key)) history.replaceState(history.state,'','#'+aliases[key]);
  };
  normalize();
  window.addEventListener('hashchange',normalize,true);
  function remember(){
    const id=location.hash.slice(1);
    if(ids.includes(id)) try{localStorage.setItem('aihis:last:v1',w+'/'+id);}catch{}
  }
  function mount(){
    const brand=document.querySelector('deck-container .deck-top > :is(.brand,a[href="../"])');
    if(!brand) return false;
    const a=brand.tagName==='A'?brand:document.createElement('a');
    a.href='../#return';
    a.textContent='← 全课目录';
    a.style.cssText='display:inline-flex;align-items:center;min-height:32px;white-space:nowrap;margin-right:auto;font-size:14px;color:inherit;letter-spacing:0;text-underline-offset:4px';
    if(brand!==a) brand.replaceWith(a);
    a.addEventListener('click',remember);
    window.addEventListener('pagehide',remember);
    window.addEventListener('pageshow',remember);
    // 翻页以 replaceState 更新，监听页码节点，无需轮询或接管周内函数。
    const nav=a.closest('deck-container').querySelector('.deck-nav');
    if(nav) new MutationObserver(remember).observe(nav,{childList:true,subtree:true,characterData:true});
    remember();
    return true;
  }
  const watch=new MutationObserver(()=>{if(mount())watch.disconnect();});
  watch.observe(document.documentElement,{childList:true,subtree:true});
  window.addEventListener('pagehide',()=>watch.disconnect(),{once:true});
}
