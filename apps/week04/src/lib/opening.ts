// 候选，未经教师确认。讲义导言、概念附录和原课件的课堂对照。
export const needs = [
  ['找得到','发现','从哪条线索入手？','分类目录、索引','检索题名或正文','记下检索词、范围和候选题名。','只记得关键词，换一个库还找得到同一篇吗？'],
  ['辨得清','判断','手头是哪一版？','比对异本、查叙录','比对题录和原件','记下作者、版本、取得途径和核对依据。','文件名相同，两份扫描件就出自同一版吗？'],
  ['引得准','对话','原话在什么地方？','抄录原句、注明卷页','钉住所用修订和文本块','原话与释义分记，留下能回查的页码和地址。','只留下机器摘要，还能核对作者的限定语吗？'],
];
export const eras = [
  ['约前240年','卡利马科斯','《表》','按学科和字母次序编排，附作者小传。','从学科进入，再按姓名找。','用小传辨别同名作者。','仅凭目录，能标出引文所在的一页吗？'],
  ['西汉','刘向、刘歆','校书与叙录','汇集异本，校雠文字，记录篇目与旨意。','查篇目，核对书名。','比较异文，说明取舍。','征引异文时要指明所据传本。'],
  ['约987年','伊本·纳迪姆','《群书索引》','著录所知文献，区分亲见与耳闻。','按门类寻找著录。','先分清亲见和转述。','由他人转述得知，能写作亲见吗？'],
  ['1841年','帕尼齐','大英博物馆编目规则','用九十一条规则组织馆藏目录。','按统一的著录形式查人名。','同类书聚在一起，仍要辨清版本。','据哪一条记录还原所用版本？'],
  ['1876年','卡特','字典式目录规则','让读者找到特定文献，也能看见馆藏的相关文献。','由作者、题名或主题查找。','把相关的几种版本放在一起看。','从相关文献中指明实际用过的那一种。'],
  ['1931年','阮冈纳赞','图书馆学五定律','从读者的使用出发，重视取用所需的时间。','读者要花多久才能查到？','怎样让读者选到合用的版本？','别人能否顺着引文迅速找到原页？'],
  ['1998年','FRBR','书目记录功能需求','区分作品、表达、载体表现与单件。','由作品找不同译本。','区分出版版本和具体藏本。','依据藏本批注立论，须指明哪一册。'],
  ['2016年','FAIR','研究数据管理原则','可发现、可访问、可互操作、可重用。','用标识符和元数据定位。','核对数据的来源和加工经过。','记录版本和许可，交代怎样取得数据。'],
];
export const principles = [
  ['用户导向','这帮助谁找到什么？','半年后的我想重读哪一句？','D28','只留下收藏日期','把研究问题和原句放在一起'],
  ['内容与载体分离','版本与副本能分别指认吗？','同一版扫描了两次，怎么记？','D09','一个文件名指代整部作品','同一版本下分别登记两份扫描件'],
  ['实体与关系','关系有类型与理由吗？','两篇文章为何放在一起？','D22','只写“相关”','记明哪篇反驳了哪一条判断'],
  ['词汇控制','异称可查、首选名明确吗？','用旧名检索能找到新名下的记录吗？','D25','用新名覆盖旧名','保留原称，把异称连到同一概念'],
  ['标准化与互操作','字段语义与身份能交换吗？','换了工具，日期还指同一件事吗？','D12','只写一个日期','分列出版日期与取得日期'],
  ['充分、必要、简约','每个装置承担什么功能？','若只需找书，哪些字段已经够用？','D07','见到字段就填满','先按查找需要记作者和题名，征引再补版本与页码'],
  ['可演化的结构','新对象能顺利纳入吗？','新问题出现，要不要重排全部旧记录？','D16','强制每本书只归一类','保留原分类，按新问题追加标签'],
  ['可追溯与可信任','能沿记录回到所据原文吗？','工作文本改过，怎样核对旧引文？','D26','只留改过的文字','保留原页、所引修订和改动依据'],
];
export const laws = [
  ['Books are for use.','书是为了用的。'],['Every reader his book.','每个读者有其书。'],
  ['Every book its reader.','每本书有其读者。'],['Save the time of the reader.','节省读者的时间。'],
  ['A library is a growing organism.','图书馆是生长中的有机体。'],
];
export const terms = {
  '权威记录与派生投影':'题录和正文要保存，全文索引可以据此重建。','FTS行号与映射':'用行号查映射表，再用单元 ID 回到正文。',
  '字段映射':'先查清两边的字段各指什么，再决定如何转换。','Dublin Core':'其中的 source 指当前资源所由衍生的资源。',
  'ISBD':'规定书目描述的要素、次序和标点。','MARC21':'用字段号、指示符和子字段编码书目信息。',
  '引文样式语言':'CSL 样式规定怎样选取、排列和显示字段。',
  '名字空间':'一个标识在哪个范围里指向哪个对象？','持久标识符':'长期回查还依赖登记、解析与维护。',
  '收藏':'按研究目的把多条题录汇在一起。','标签':'按主题跨集合找文献，同一题录可有多个标签。',
  '个人知识管理':'让材料、理解和联系能在下次研究中接续。',
  '题录':'整篇文献的著录记录，可据此找作者和题名。','引文':'征引原话时还要留下所据版本和位置。',
  '版本':'用来辨明本次读的是哪一种文本。','目录学':'研究文献的著录、组织与源流。',
  '校勘':'比较不同传本，记录异文和取舍根据。','FRBR':'把作品、表达、载体表现和单件分开描述。',
  '用户导向':'先问谁要用这条记录、要恢复什么判断。','图书馆学五定律':'从读者的使用和书库的生长来考察组织方法。',
  '附件':'与题录关联的文件，须打开原件核对。','SQLite':'在本机文件里保存结构化书库的数据库引擎。',
  '元数据':'描述文献的信息，如作者、出版日期与题名。','字段名、字段值与类型':'字段名说明记什么，字段值是这次所记的内容。',
  '文档实例':'题录下的一份具体文档，页和修订都归到这一份。',
  '证据 URI 与修订定位':'rev 指向一版工作文本，box 指向其中一块。','状态与就绪条件':'已收录、可检索、读过、核过引文要分开记录。',
  '充分、必要与简约':'先问这些信息够不够，再看去掉哪一项会妨碍任务。',
  '物理页与印刷页码':'PDF 页序按文件数，印刷页码看页上标记。','对象标识与UUID':'UUID 用来区分对象，不能从中读出年代或页码。',
  'WEMI':'四个字母分别指作品、表达、载体表现和单件。','ISBN':'书号帮助区分出版物，具体藏本还需另行标记。',
  'patchouli':'本课实验性文献管理器，可按页与修订号回查。',
};
export const groups = [['个人知识管理','题录'],['题录','版本','引文'],['目录学','校勘','FRBR'],['用户导向','图书馆学五定律'],['附件','SQLite','patchouli'],
  ['元数据','字段名、字段值与类型','文档实例'],['证据 URI 与修订定位','状态与就绪条件'],
  ['充分、必要与简约','元数据'],['版本','物理页与印刷页码','对象标识与UUID'],['FRBR','WEMI','ISBN'],
  ['权威记录与派生投影','FTS行号与映射'],['字段映射','Dublin Core'],['ISBD','MARC21','引文样式语言'],
  ['名字空间','持久标识符','证据 URI 与修订定位'],['收藏','标签']];

// Bound the displayed excerpt by visual units, leaving the original text intact.
export function parts(text:string, limit=106) {
  const out:string[]=[];
  let row='', n=0;
  for(const ch of (text||'').replace(/\s+/g,' ').trim()){
    const add=/[\x20-\x7e]/.test(ch)?1:2;
    if(n+add>limit){
      const tail=/[a-z0-9]$/i.test(ch)&&row.match(/ [a-z0-9'’-]+$/i)?.[0].slice(1);
      const keep=tail && tail.length<limit/2 ? tail : '';
      out.push(row.slice(0,row.length-keep.length));
      row=keep;n=keep.length;
    }
    row+=ch;n+=add;
  }
  if(row)out.push(row);
  return out;
}
export function hitPart(rows:string[], query:string){
  const needle=query.trim().toLowerCase().split(/\s+/)[0];
  const offset=rows.join('').toLowerCase().indexOf(needle);
  let start=0;
  for(let i=0;i<rows.length;i++){start+=rows[i].length;if(start>offset)return i;}
  return 0;
}

// Only the in-memory database owns these D04 bookmarks. A replacement library
// never inherits the old library's location, even if it reuses the same IDs.
export type ReadingPosition={hitIndex:number;pageIndex:number;fullText:boolean;showUri:boolean};
const locations=new WeakMap<object,Map<string,ReadingPosition>>();
export function readingPosition(db:object,documentId:string,pageId:string,revision:string,hitUri:string){
  let pages=locations.get(db);
  if(!pages){pages=new Map();locations.set(db,pages);}
  const key=JSON.stringify([documentId,pageId,revision,hitUri]);
  let position=pages.get(key);
  if(!position){
    position={hitIndex:0,pageIndex:0,fullText:false,showUri:false};
    pages.set(key,position);
  }
  return position;
}
