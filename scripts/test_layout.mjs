import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {transform} from '@babel/standalone';
import {loadAppSource} from './source.mjs';
const {source}=await loadAppSource();
const card=source.slice(source.indexOf('function Card('),source.indexOf('function SelectionBar('));
const calendar=source.slice(source.indexOf('function DateView('),source.indexOf('function TagView('));
let state=[],cursor=0,toggled=false,selected=false;
const context={React:{createElement:(type,props,...children)=>({type,props:props||{},children})},
useState(initial){const i=cursor++;if(!(i in state))state[i]=typeof initial==='function'?initial():initial;return [state[i],value=>state[i]=typeof value==='function'?value(state[i]):value];},
todayStr:()=> '2026-10-27',pad:n=>String(n).padStart(2,'0'),getDday:()=>null,fmtTs:String,sanitizeMemoHtml:x=>x,isTask:e=>e.kind!=='memo'};
for(const name of ['CatBadge','PriBadge','PhotoGallery','AttachList','TagChip','Empty'])context[name]=function(){};
runInNewContext(transform(card+calendar,{presets:['react']}).code+'\nthis.Card=Card;this.NoteRow=NoteRow;this.DateView=DateView;',context);
function nodes(tree){return tree&&typeof tree==='object'?[tree,...(tree.children||[]).flat(Infinity).flatMap(nodes)]:[];}
const task={id:'a',title:'제목',body:'긴 메모',bodyHtml:'<b>긴 메모</b>',date:'2026-10-27',category:'task',photos:['photo'],attachments:[]};
const props={entry:task,cats:[{id:'task',color:'#123456'}],selected:false,onSelect:()=>selected=true,onToggle:()=>toggled=true};
function renderCard(){cursor=0;return context.Card(props);}
let tree=renderCard();assert.ok(!nodes(tree).some(n=>n.type===context.PhotoGallery));
const title=nodes(tree).find(n=>n.props['aria-expanded']===false);title.props.onClick();
tree=renderCard();assert.ok(nodes(tree).some(n=>n.props.dangerouslySetInnerHTML?.__html==='<b>긴 메모</b>'));
nodes(tree).find(n=>n.props.type==='checkbox').props.onChange();assert.ok(selected);assert.equal(toggled,false);
nodes(tree).find(n=>n.props['aria-label']==='업무 완료 처리').props.onClick();assert.ok(toggled);
nodes(tree).find(n=>n.props['aria-expanded']===true).props.onClick();assert.ok(!nodes(renderCard()).some(n=>n.type===context.PhotoGallery));
cursor=0;
const memoCard=context.Card({...props,entry:{...task,kind:'memo'},snippet:{before:'앞 ',match:'검색어',after:' 뒤'}});
assert.ok(nodes(memoCard).some(n=>n.type==='mark'&&n.children.includes('검색어')));
assert.ok(!nodes(memoCard).some(n=>n.props['aria-label']==='업무 완료 처리'));
state=[];
function renderCalendar(){cursor=0;return context.DateView({entries:[task],cats:props.cats,selected:new Set(),onEdit(){},onSelect(){}});}
tree=renderCalendar();assert.ok(nodes(tree).some(n=>n.props['aria-label']==='2026-10-27 업무 1건'&&n.props['aria-pressed']));
nodes(tree).find(n=>n.props['aria-label']==='표시할 연월').props.onChange({target:{value:'2026-12'}});
tree=renderCalendar();nodes(tree).find(n=>n.props['aria-label']==='다음 달').props.onClick();
tree=renderCalendar();assert.equal(nodes(tree).find(n=>n.props.type==='month').props.value,'2027-01');
nodes(tree).find(n=>n.children.includes('오늘')).props.onClick();
tree=renderCalendar();nodes(tree).find(n=>n.props['aria-label']==='날짜별 업무 목록 닫기').props.onClick();
tree=renderCalendar();assert.ok(!nodes(tree).some(n=>n.props['aria-label']==='선택한 날짜의 업무'));
nodes(tree).find(n=>n.props['aria-label']==='2026-10-27 업무 1건').props.onClick();
assert.ok(nodes(renderCalendar()).some(n=>n.props['aria-label']==='선택한 날짜의 업무'));
// 기록 탭 한 줄 행: 접힌 상태는 제목+내용 한 줄+남은 후속 조치만, 선택 체크박스는 선택 모드에서만
{const follows=[];let rowToggled=false;state=[];
const note={...task,kind:'memo',body:'첫 줄 내용\n  둘째   줄',bodyHtml:'',attachments:[{name:'a.pdf'}],followUps:[{id:'f1',text:'회신하기',done:false,deadline:'2026-12-16'},{id:'f2',text:'끝난 일',done:true}]};
const rowProps={entry:note,cats:[{id:'task',label:'통화',color:'#123456'}],selectMode:false,selected:false,onSelect:()=>{},onEdit(){},onDelete(){},onToggle:()=>rowToggled=true,onToggleFollow:(e,a)=>follows.push(e+':'+a)};
const renderRow=(extra={})=>{cursor=0;return context.NoteRow({...rowProps,...extra});};
let row=renderRow();
assert.ok(!nodes(row).some(n=>n.props.type==='checkbox'&&n.props['aria-label']?.endsWith(' 선택')));
assert.ok(nodes(row).some(n=>n.children.includes('첫 줄 내용 둘째 줄')));
assert.ok(nodes(row).some(n=>n.children.includes('통화')));
assert.ok(nodes(row).some(n=>n.props['aria-label']==='첨부 1개'));
assert.ok(nodes(row).some(n=>n.props['aria-label']==='회신하기 완료'));
assert.ok(!nodes(row).some(n=>n.props['aria-label']==='끝난 일 미완료로 되돌리기'));
assert.ok(!nodes(row).some(n=>n.type===context.PhotoGallery));
assert.ok(!nodes(row).some(n=>n.props['aria-label']==='업무 완료 처리'));
nodes(row).find(n=>n.props['aria-label']==='회신하기 완료').props.onChange();assert.deepEqual(follows,['a:f1']);
assert.ok(nodes(renderRow({selectMode:true})).some(n=>n.props['aria-label']==='제목 선택'));
assert.ok(nodes(renderRow({snippet:{before:'앞 ',match:'단어',after:' 뒤'}})).some(n=>n.type==='mark'&&n.children.includes('단어')));
row=renderRow();nodes(row).find(n=>n.props['aria-expanded']===false).props.onClick();row=renderRow();
assert.ok(nodes(row).some(n=>n.type===context.PhotoGallery));
assert.ok(nodes(row).some(n=>n.props['aria-label']==='끝난 일 미완료로 되돌리기'));
assert.ok(!nodes(row).some(n=>n.children.includes('첫 줄 내용 둘째 줄')));
state=[];cursor=0;const taskRow=context.NoteRow({...rowProps,entry:{...task,deadline:''}});
assert.ok(nodes(taskRow).some(n=>n.children.includes('할 일')));
}
console.log('OK: one-line record rows, collapsed memo/media, independent selection/completion, month rollover, today and close/reopen checks passed.');
