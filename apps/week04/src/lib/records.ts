// 候选，未经教师确认。第四讲 §1.1–1.4 的课堂练习。
export const sample = {family:'赵',given:'德宇',issued:'2001-06',pages:'12–15'};
export const tasks = [
  {label:'姓名',ask:'按姓、名分栏列出个人署名',keys:['family','given'],next:'查原文署名，先确认怎样分写。'},
  {label:'出版日期',ask:'与 2001 年 9 月比较出版先后',keys:['issued'],next:'查出版说明，入库日期另记。'},
  {label:'页码',ask:'在同一版本里找出文章的起讫页',keys:['pages'],next:'翻看文章首页与末页的印刷页码。'}
];
export const sampleFields=[
  ['family','作者姓','family'],['given','作者名','given'],
  ['issued','出版日期','issued · 年月'],['pages','页码','page'],
];
export function inspect(task:number, data:typeof sample){
  const [a,b,d,p]=[data.family,data.given,data.issued,data.pages].map(x=>x.trim());
  if(task===0)return a&&b?'署名可分列　'+a+' ｜ '+b:'还缺'+[!a?'姓':'',!b?'名':''].filter(Boolean).join('和');
  if(task===1){
    if(!/^[0-9]{4}(-(?:0[1-9]|1[0-2]))?$/.test(d)||+d.slice(0,4)===0)return '请填出版年或年月，如 2001-06';
    if(d==='2001')return '同年，缺月份，先后待查';
    return d==='2001-09'?'同月，先后待查':(d<'2001-09'?'早于':'晚于')+' 2001 年 9 月';
  }
  const m=p.match(/^(\d{1,6})\s*[-–—]\s*(\d{1,6})$/);
  if(!m||+m[1]<1||+m[1]>+m[2])return '请核对印刷起讫页，如 12–15';
  return '文章范围　'+m[1]+'–'+m[2]+' 页。引原话还须核到具体页。';
}

// 据课堂原图 capital.svg。图中各藏本为教学示意，封面仅供辨识语言。
export const branches=[
  ['de','德语','德语原文','汉堡 · Otto Meissner，1894，第三卷','巴伐利亚州立图书馆的一册'],
  ['nl','荷兰语','Lipschits、Driessen 译','阿姆斯特丹 · Boom，2010','阿姆斯特丹大学图书馆的一册，有划线'],
  ['zh','汉语','中共中央编译局译','北京 · 人民出版社，1975，三卷本','某高校历史系资料室的一套，有馆藏章'],
  ['en','英语','Ben Fowkes 译','伦敦 · Penguin Classics，1990','密歇根大学图书馆的一册，有借还章']
];
export const levels=[
  ['W','作品','换一种语言，仍在谈哪一部著作？','创作本身，几条语言分支都从这里出发。'],
  ['E','表达','原文和译文的措辞在哪一层比较？','语言与翻译体现内容实现的方式。'],
  ['M','载体表现','同一译文再版，出版社和版次记在哪里？','某次出版的形态可以有许多复本。'],
  ['I','单件','只在这一册留下的痕迹，能推及全版吗？','馆藏章或批注要落实到手头的具体复本。']
];
export function layers(branch:number){
  return ['马克思《资本论》',...branches[branch].slice(2)];
}
export function addressProblem(uri:string){
  if(!uri.trim())return '先从检索结果带入地址，或粘贴完整地址。';
  if(!/^patchouli:\/\/texts\/[\w-]+\/page-[1-9]\d*\.md\?/.test(uri.trim()))return '请用本库的正文地址，页序从 1 起。';
  const u=new URL(uri.trim());
  const keys=Array.from(u.searchParams.keys());
  if(!u.searchParams.get('rev'))return '缺修订号 rev。请回到命中复制完整地址。';
  if(u.hash||keys.some(k=>!['rev','box'].includes(k)||!u.searchParams.get(k)||u.searchParams.getAll(k).length!==1))
    return '请检查地址，只保留一个 rev 和至多一个非空 box。';
  return '';
}
export function pageAddress(doc:string,page:number,revision:string){
  return revision?'patchouli://texts/'+doc+'/page-'+page+'.md?rev='+revision:'';
}
export function difference(old:string,now:string) {
  const a=Array.from(old),b=Array.from(now);
  let i=0;
  while(i<a.length&&a[i]===b[i])i++;
  if(a.length===b.length&&i===a.length)return null;
  const cut=(x:string[])=>[x.slice(Math.max(0,i-14),i).join(''),x[i]??'〔末〕',x.slice(i+1,i+22).join('')];
  return [cut(a),cut(b)];
}

// 分段只影响显示。保留空白、行界和补充平面字符，保存时原样接回。
export function fieldSections(text:string){
  const rows:string[]=[];
  let row='',width=0,breaks=0;
  for(const ch of text){
    const cost=/[ -~]/.test(ch)?1:2;
    if(width+cost>86||breaks>=2){
      rows.push(row);row='';width=breaks=0;
    }
    row+=ch;width+=cost;
    if(ch==='\n')breaks++;
  }
  return [...rows,row];
}
