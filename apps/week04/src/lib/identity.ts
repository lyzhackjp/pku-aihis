// 候选，未经教师确认。第四讲 1.4–2.1。课堂假设与书库实读分开。
export const cases = [
  ['复制 PDF','保持','沿用','相同','沿用','只复制到另一目录，库内仍引用同一份文档。'],
  ['重新扫描','保持','另建','不同','另计','同一版重扫得到另一份文件，须另记扫描和识读结果。'],
  ['更换版本','另建','另建','不同','另计','换用另一出版版本的扫描件。题名相同也要区分两版。'],
  ['校对文字','保持','保持','相同','新增','提交校对会增加正文修订，旧引文仍要保留原修订号。']
];
export const tools=[
  ['Zotero','父条目 → 附件','同一库内，附件用 parentItem 指回父条目。'],
  ['JabRef','引用键 → 书目条目','用键找到 .bib 记录，file 字段可另指附件。'],
  ['Tropy','条目 → 照片 → 选区','把首页作为照片，可给题署所在的选区另作笔记。'],
  ['Patchouli','题录 → 文档 → 文件','文档连接题录与文件，页下另存各次正文修订。']
];
export const stages=[
  ['身份层次','四种工具','索引对账','追查词项'],
  ['出版来源','取得原件','衍生说明','核对草稿'],
  ['字段职责','引文样式','结构数据'],
  ['选择地址','逐级解析','原页核对'],
  ['收藏集合','主题标签','交叉筛选','工作进度']
];
export function editUri(uri:string,key:string){
  const u=new URL(uri);
  if(key==='doc')u.pathname=u.pathname.replace(/^\/[^/]+\//,'/missing-document/');
  else u.searchParams.set(key,'missing-'+key);
  return u.href;
}
export function noteSections(text:string){
  const out:string[]=[];
  let row='',width=0,lines=0;
  for(const ch of text){
    const n=/[ -~]/.test(ch)?1:2;
    if(width+n>112||lines>=3){out.push(row);row='';lines=width=0;}
    row+=ch;width+=n;if(ch==='\n')lines++;
  }
  return [...out,row];
}
export function probe(lib:any,term:string,unit=''){
  const count=(sql:string,params:any[]=[])=>Number(lib.rows(sql,params)[0].n);
  const total=count("select count(*) n from search_units where status='current'");
  const hits=count("select count(*) n from search_units_fts where search_units_fts match ?",['"'+term.replace(/"/g,'""')+'"']);
  const records=JSON.stringify(lib.rows('select item_id,title,note,tags_json from items order by item_id'));
  const revisions=JSON.stringify(lib.rows("select tree_revision_id from document_tree_revisions where status='committed' order by tree_revision_id"));
  let row;
  try {
    lib.run('CREATE VIRTUAL TABLE temp.lesson_postings USING fts5vocab(main,search_units_fts,instance)');
    row=lib.rows(`select v.term,v.doc,v.col,v.offset,f.rowid,f.resolved_text,f.page_id,f.unit_id,
      f.document_instance_id,m.fts_row_id,p.page_index+1 page,s.box_id,s.tree_revision_id
      from temp.lesson_postings v join search_units_fts f on f.rowid=v.doc
      join fts_row_map m on m.fts_row_id=f.rowid and m.unit_id=f.unit_id and m.document_instance_id=f.document_instance_id
      join search_units s on s.unit_id=m.unit_id and s.document_instance_id=m.document_instance_id and s.page_id=f.page_id
      join pages p on p.page_id=s.page_id
      where v.term=? and s.status='current' and (?='' or s.unit_id=?) order by f.unit_id,v.offset limit 1`,[term,unit,unit])[0];
  } finally {lib.run('DROP TABLE IF EXISTS temp.lesson_postings');}
  return {total,hits,row,records,revisions};
}
export function evidence(row:any){
  return 'patchouli://texts/'+row.document_instance_id+'/page-'+row.page+'.md?rev='+row.tree_revision_id+'&box='+row.box_id;
}
export function memberships(lib:any,collection:string,tag:string){
  return lib.rows(`select i.item_id,i.title from items i where i.deleted_at is null and i.merged_into_item_id is null
    and (?='' or exists(select 1 from item_collections c where c.item_id=i.item_id and c.collection_id=?))
    and (?='' or exists(select 1 from item_tag_memberships t where t.item_id=i.item_id and t.is_active=1 and t.tag=?))
    order by i.title,i.item_id`,[collection,collection,tag,tag]);
}
export function deriveNote(title:string,uri:string){
  return ['# 衍生说明','## 所描述的资源',title,'当前形态　','## 来源资源','题名与版本　',uri?'[核对原页]('+uri+')':'原页待核',
    '## 衍生关系','谁在何时作了哪些加工　','保留与删改　','## 判定依据','据何判断　','仍待核对　'].join('\n');
}
