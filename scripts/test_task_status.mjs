import {loadAppSource,extractFunctions} from './source.mjs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {transform} from '@babel/standalone';
const {source:html}=await loadAppSource();
let app=html.slice(html.indexOf('function App({user})'),html.indexOf('const domRoot'));
// Seed the local cache and skip asynchronous DB loading; exercise actual UI handlers.
app=app.replace('useState([])','useState(seedEntries)').replace(/(const \[dbReady,\s*setDbReady\]\s*=\s*useState\()false/,'$1true');
const selectionBar=html.slice(html.indexOf('function SelectionBar('),html.indexOf('// Store only a small'));
let state=[],cursor=0;
function fakeStorage(items){const map=new Map(Object.entries(items));return {get length(){return map.size;},key:i=>[...map.keys()][i]??null,getItem:k=>map.get(k)??null};}
function draft(title){return JSON.stringify({version:1,form:{title,body:title?'':'내용만 적은 초안',tags:[]},tagInput:''});}
const context={window:{confirm:()=>true,scrollTo(){}},useWide:()=>false,seedEntries:[
  {id:'a',title:'미완료 업무',done:false,category:'task',date:'2026-12-01',updatedAt:1},
  {id:'b',title:'완료 업무',body:'회의에서\n들은 단서',done:true,category:'meeting',date:'2026-11-30',updatedAt:2},
  {id:'c',title:'삭제 업무',done:false,deletedAt:1,category:'task'},
  {id:'m',title:'수첩 기록',kind:'memo',category:'task',date:'2026-12-14',updatedAt:3,tags:['회의']},
],React:{createElement:(type,props,...children)=>({type,props:props||{},children}),Fragment:'fragment'},
useState(initial){const i=cursor++;if(!(i in state))state[i]=typeof initial==='function'?initial():initial;return [state[i],value=>state[i]=typeof value==='function'?value(state[i]):value];},
useEffect(){},useCallback:fn=>fn,useRef:current=>({current}),
DEFAULT_CATS:[{id:'task',label:'할 일',color:'#123456'},{id:'meeting',label:'회의',color:'#123456'}],SS:null,LS:fakeStorage({
  [JSON.stringify(['wb_entry_draft','test',null])]:draft('새로 쓰던 통화 메모'),
  [JSON.stringify(['wb_entry_draft','test','a'])]:draft('미완료 업무 고치는 중'),
  [JSON.stringify(['wb_entry_draft','test','c'])]:draft(''),
  [JSON.stringify(['wb_entry_draft','other',null])]:draft('다른 계정'),
  wb_lock_unrelated:'x',
}),PW_SESSION:'session',PW_KEY:'pw',storageGet:(store,key)=>store?store.getItem(key):null,
pad:n=>String(n).padStart(2,'0'),todayStr:()=>'2026-12-14',
isLiveRecord:e=>!e.deletedAt,isTask:e=>e.kind!=='memo',navigator:{onLine:true},NAV_TABS:[],colorToBg:c=>c+'18',fmtTs:String,
};
const helpers=extractFunctions(html,['recordDay','fmtRecordDay','readEntryDraft','titleFromBody','entryTitle','listEntryDrafts','normalizeSearchText','searchTerms','findSpaced','matchRecord','pendingActions','sortActions','ActionList']);
context.PRIS=[{id:'high',label:'긴급'},{id:'mid',label:'보통'},{id:'low',label:'낮음'}];context.getDday=()=>null;
for(const name of ['CatBadge','PriBadge','DraftShelf','Card','NoteRow','SelectModeButton','Empty','DateView','TagView','PasteTab','ContactTab','EntryModal','CatManageModal','PasswordModal','LockScreen','SideNav','WeekStrip','MiniMonth'])context[name]=function(){};
runInNewContext(transform(helpers+'\n'+selectionBar+'\n'+app,{presets:['react']}).code+'\nthis.renderApp=App;this.renderBar=SelectionBar;',context);
function render(){cursor=0;return context.renderApp({user:{id:'test',email:'test@example.com'}});}
function nodes(tree){return tree&&typeof tree==='object'?[tree,...(tree.children||[]).flat(Infinity).flatMap(nodes)]:[];}
function cards(tree){return nodes(tree).filter(n=>n.type===context.NoteRow);}
function filter(tree,label){const n=nodes(tree).find(n=>n.type==='button'&&n.children.join('').startsWith(label+' ('));assert.ok(n,label);n.props.onClick();}
function bar(tree){const n=nodes(tree).find(n=>n.type?.name==='SelectionBar');assert.ok(n);return context.renderBar(n.props);}
let tree=render();assert.equal(cards(tree).length,3);assert.equal(cards(tree)[0].props.entry.id,'m');
// 작성 날짜 최신순으로 정렬하고 날짜마다 머리글을 붙인다
assert.deepEqual(cards(tree).map(c=>c.props.entry.id),['m','a','b']);
const headings=nodes(tree).filter(n=>n.type==='h3').map(n=>n.children.join(''));
assert.equal(headings.length,3);assert.ok(headings[0].includes('12월 14일')&&headings[0].includes('오늘'),headings[0]);
// 이 기기에 남은 이 계정의 초안만 기록 화면에 보인다
const shelf=nodes(tree).find(n=>n.type===context.DraftShelf);assert.ok(shelf);
assert.equal(JSON.stringify(shelf.props.drafts.map(d=>[d.entryId,d.missing])),JSON.stringify([[null,false],['a',false],['c',true]]));
// 기록 화면에는 유형 필터가 없다 (할 일 관리는 할 일 탭에서)
assert.ok(!nodes(tree).some(n=>n.props['aria-label']==='기록 필터'));
assert.ok(!nodes(tree).some(n=>n.type==='button'&&/^(전체|메모|할 일|미완료|완료) \(/.test(n.children.join(''))));
const row=id=>cards(render()).find(c=>c.props.entry.id===id);
row('m').props.onSelect('m');tree=render();
assert.ok(!nodes(bar(tree)).some(n=>n.children.join('').includes('선택한 업무 완료')));
row('m').props.onSelect('m');row('a').props.onSelect('a');
tree=render();let action=nodes(bar(tree)).find(n=>n.type==='button'&&n.children.join('').includes('선택한 업무 완료'));
assert.equal(action.props.disabled,false);action.props.onClick();
tree=render();assert.equal(cards(tree).length,3);assert.equal(state[0].find(e=>e.id==='a').done,true);
row('a').props.onSelect('a');tree=render();
assert.ok(nodes(bar(tree)).some(n=>n.children.includes('✓ 이미 완료됨')&&n.props.disabled));
action=nodes(bar(tree)).find(n=>n.type==='button'&&n.children.join('').includes('미완료로 되돌리기'));action.props.onClick();
tree=render();assert.equal(state[0].find(e=>e.id==='a').done,false);
assert.ok(!nodes(tree).some(n=>n.type?.name==='SelectionBar'));
// 상단·하단 탭의 남은 할 일 수는 할 일 기록(미완료)만 센다: a
assert.ok(nodes(tree).some(n=>n.children.join?.('')==='남은 할 일 1건'));
nodes(tree).find(n=>n.type==='button'&&n.children.includes('☰')).props.onClick();
tree=render();
nodes(tree).find(n=>n.type==='button'&&n.props.style?.textAlign==='left'&&nodes(n).some(child=>child.children.includes('할 일'))).props.onClick();
const setQuery=value=>nodes(render()).find(n=>n.props.type==='search').props.onChange({target:{value}});
setQuery('들은 단서');
tree=render();
assert.equal(cards(tree).length,1);
assert.equal(cards(tree)[0].props.entry.id,'b');
assert.equal(cards(tree)[0].props.snippet.match,'들은 단서');
assert.ok(!nodes(tree).some(n=>n.props['aria-label']==='기록 필터'));
setQuery('회의');assert.equal(cards(render()).length,2);
setQuery('삭제');assert.equal(cards(render()).length,0);
// 띄어쓰기 무시: "들은단서"로 "들은 단서"를 찾고, 원문 그대로 강조한다
setQuery('들은단서');tree=render();assert.equal(cards(tree).length,1);assert.equal(cards(tree)[0].props.snippet.match,'들은 단서');
// 여러 단어: 각 단어가 어느 칸에든 모두 있어야 한다 (제목 "수첩 기록" + 태그 "회의")
setQuery('수첩  회의');assert.deepEqual(cards(render()).map(c=>c.props.entry.id),['m']);
setQuery('회의 단서');assert.deepEqual(cards(render()).map(c=>c.props.entry.id),['b']);
setQuery('단서 없음');assert.equal(cards(render()).length,0);
// 분류 이름, 첨부 파일 이름, 대소문자·한글 조합형(NFD)도 찾는다
const rec={title:'제목',body:'Body Text',attachments:[{name:'견적서_v2.pdf'}]};
assert.ok(context.matchRecord(rec,context.searchTerms('견적서'),[]));
assert.ok(context.matchRecord(rec,context.searchTerms('bodytext'),[]));
assert.ok(context.matchRecord(rec,context.searchTerms('안건'),['안건']));
assert.ok(context.matchRecord(rec,context.searchTerms('제목'.normalize('NFD')),[]));
assert.equal(context.matchRecord(rec,context.searchTerms('견적서 회의'),[]),null);
setQuery('');assert.equal(cards(render())[0].props.entry.category,'task');
// 초안 이어 쓰기: 새 기록 초안은 새 작성창, 기존 기록 초안은 그 기록의 작성창을 연다
const editor=()=>nodes(render()).find(n=>n.type===context.EntryModal);
const openDraft=d=>nodes(render()).find(n=>n.type===context.DraftShelf).props.onOpen(d);
const shelfDrafts=nodes(render()).find(n=>n.type===context.DraftShelf).props.drafts;
openDraft(shelfDrafts[0]);assert.equal(editor().props.initial.id,undefined);editor().props.onClose();
openDraft(shelfDrafts[1]);assert.equal(editor().props.initial.id,'a');assert.equal(editor().props.initial.title,'미완료 업무');editor().props.onClose();
assert.ok(!editor());
setQuery('통화');assert.ok(!nodes(render()).some(n=>n.type===context.DraftShelf));setQuery('');
setQuery("");
nodes(render()).find(n=>n.type==="button"&&nodes(n).some(c=>c.children.includes("달력"))).props.onClick();
nodes(render()).find(n=>n.type===context.DateView).props.onDateChange("2026-12-11");
nodes(render()).find(n=>n.children.includes("+ 추가")).props.onClick();
assert.equal(nodes(render()).find(n=>n.type===context.EntryModal).props.initial.date,"2026-12-11");
context.NAV_TABS=[{id:"actions",label:"할 일"}];
context.seedEntries[0].priority="high";
context.seedEntries[3].followUps=[{id:"f",text:"견적 요청",done:false,deadline:"2026-12-20"}];
state=[];tree=render();
nodes(nodes(tree).find(n=>n.type==="nav")).find(n=>n.type==="button"&&nodes(n).some(x=>x.children.includes("할 일"))).props.onClick();
// 할 일 화면: 실제 목록 컴포넌트를 그려서 확인
const actionNode=()=>nodes(render()).find(n=>n.type===context.ActionList);
const actionTexts=()=>nodes(context.ActionList(actionNode().props)).filter(n=>n.props.type==="checkbox").map(n=>n.props["aria-label"]);
assert.ok(nodes(render()).some(n=>n.children?.includes?.("☑ 할 일")));
// 기본은 중요도순: 긴급(미완료 업무) → 보통(후속 조치)
assert.equal(actionTexts().join("|"),"미완료 업무 완료|견적 요청 완료");
// 중요도 필터: 보통만
actionNode().props.onPriority("mid");assert.equal(actionTexts().join("|"),"견적 요청 완료");
actionNode().props.onPriority("low");assert.equal(actionTexts().length,0);
actionNode().props.onPriority("all");
// 최신순: 기록일 12-14(수첩 기록의 후속 조치) → 12-01
actionNode().props.onSort("recent");assert.equal(actionTexts().join("|"),"견적 요청 완료|미완료 업무 완료");
actionNode().props.onSort("oldest");assert.equal(actionTexts().join("|"),"미완료 업무 완료|견적 요청 완료");
// 마감임박순: 마감일 있는 후속 조치가 먼저
actionNode().props.onSort("deadline");assert.equal(actionTexts().join("|"),"견적 요청 완료|미완료 업무 완료");
// 후속 조치는 원래 기록 제목을 함께 보여준다
assert.ok(nodes(context.ActionList(actionNode().props)).some(n=>n.children?.includes?.("↳ 수첩 기록")));
// 체크하면 완료되어 목록에서 빠진다
context.window={confirm:()=>true};
nodes(context.ActionList(actionNode().props)).find(n=>n.props["aria-label"]==="견적 요청 완료").props.onChange();
assert.equal(actionTexts().join("|"),"미완료 업무 완료");
assert.equal(state[0].find(e=>e.id==="m").title,"수첩 기록");
assert.equal(state[0].find(e=>e.id==="m").followUps[0].done,true);
// 완료 보기: 완료한 할 일 기록(b)과 완료한 후속 조치가 보이고, 체크를 풀면 남은 할 일로 돌아간다
actionNode().props.onView("done");
const doneTexts=()=>nodes(context.ActionList(actionNode().props)).filter(n=>n.props.type==="checkbox").map(n=>n.props["aria-label"]);
assert.equal(doneTexts().sort().join("|"),"견적 요청 미완료로 되돌리기|완료 업무 미완료로 되돌리기");
assert.ok(nodes(context.ActionList(actionNode().props)).filter(n=>n.props.type==="checkbox").every(n=>n.props.checked===true));
nodes(context.ActionList(actionNode().props)).find(n=>n.props["aria-label"]==="견적 요청 미완료로 되돌리기").props.onChange();
assert.equal(doneTexts().join("|"),"완료 업무 미완료로 되돌리기");
actionNode().props.onView("pending");assert.ok(actionTexts().includes("견적 요청 완료"));
// 메뉴의 "완료한 할 일 보기"는 할 일 탭의 완료 보기를 연다
actionNode().props.onView("pending");
nodes(render()).find(n=>n.type==='button'&&n.children.includes('☰')).props.onClick();
nodes(render()).find(n=>n.type==='button'&&n.children.includes('✓ 완료한 할 일 보기')).props.onClick();
assert.equal(actionNode().props.view,"done");
// 기록 화면: 보이는 기록 모두 선택 → 메모로 바꾸기 (다른 필드는 보존, updatedAt 갱신)
context.NAV_TABS=[{id:'list',label:'기록'},{id:'actions',label:'할 일'}];
nodes(nodes(render()).find(n=>n.type==='nav')).find(n=>n.type==='button'&&nodes(n).some(c=>c.children.includes('기록'))).props.onClick();
setQuery('');tree=render();
const before=JSON.parse(JSON.stringify(state[0]));
assert.ok(!nodes(tree).some(n=>n.type==='button'&&n.children.includes('보이는 기록 모두 선택')));
assert.ok(cards(tree).every(c=>c.props.selectMode===false));
const selBtn=nodes(tree).find(n=>n.type===context.SelectModeButton);assert.equal(selBtn.props.active,false);selBtn.props.onClick();tree=render();
assert.equal(nodes(tree).find(n=>n.type===context.SelectModeButton).props.active,true);
assert.ok(cards(tree).every(c=>c.props.selectMode===true));
nodes(tree).find(n=>n.type==='button'&&n.children.includes('보이는 기록 모두 선택')).props.onClick();tree=render();
assert.equal(cards(tree).length,cards(tree).filter(c=>c.props.selected).length);
assert.ok(nodes(render()).some(n=>n.type==='button'&&n.children.includes('모두 해제')));
let confirmText='';context.window={confirm:t=>{confirmText=t;return true;}};
const toMemo=nodes(bar(render())).find(n=>n.type==='button'&&n.children.join('').startsWith('📝 메모로 바꾸기'));
assert.ok(toMemo);toMemo.props.onClick();assert.match(confirmText,/메모로 바꿀까요/);
tree=render();
for(const e of state[0]){const old=before.find(x=>x.id===e.id);
  if(old.deletedAt){assert.deepEqual(e,old);continue;}
  assert.equal(e.kind,'memo');
  if(old.kind==='memo'){assert.equal(e.updatedAt,old.updatedAt);continue;}
  assert.ok(e.updatedAt>old.updatedAt);
  const {kind:_k,updatedAt:_u,...rest}=e,{kind:_k2,updatedAt:_u2,...oldRest}=old;assert.equal(JSON.stringify(rest),JSON.stringify(oldRest));}
assert.ok(!nodes(tree).some(n=>n.type?.name==='SelectionBar'));
assert.ok(nodes(tree).some(n=>n.children.join?.('')==='남은 할 일 1건'));
// 되돌리기: 할 일로 바꾸기
cards(tree)[0].props.onSelect(cards(tree)[0].props.entry.id);
nodes(bar(render())).find(n=>n.type==='button'&&n.children.join('').startsWith('☑ 할 일로 바꾸기')).props.onClick();
assert.equal(state[0].filter(e=>!e.deletedAt&&e.kind==='task').length,1);
console.log('OK: bulk select and memo/task conversion passed.');
console.log('OK: record filters, date grouping, draft shelf, calendar-date add, follow-up actions, action priority filter, sorting and done view, no record type filters, bulk completion, spacing-insensitive multi-word search, excerpts and filter restoration passed.');

// 넓은 화면의 검색: 왼쪽 목록에서 고른 기록을 오른쪽에 펼쳐 보여준다
context.useWide=()=>true;state=[];render();
setQuery('업무');tree=render();
let shown=cards(tree).filter(c=>c.props.defaultExpanded);
assert.equal(shown.length,1);
const other=cards(tree).find(c=>!c.props.defaultExpanded&&c.props.entry.id!==shown[0].props.entry.id);
other.props.onOpen(other.props.entry.id);
assert.equal(cards(render()).find(c=>c.props.defaultExpanded).props.entry.id,other.props.entry.id);
// 검색 연도 범위를 벗어나면 결과가 없다
nodes(render()).find(n=>n.props['aria-label']==='검색 연도').props.onChange({target:{value:'1999'}});
assert.equal(cards(render()).length,0);
console.log('OK: split search view and search period filter passed.');

// 홈 작은 달력: 날짜를 골라도 화면은 그대로, 기록을 누르면 상세 화면, 돌아오면 홈
setQuery('');state=[];tree=render();
const mini=()=>nodes(render()).find(n=>n.type===context.MiniMonth);
mini().props.onSelectDate('2026-12-01');
assert.equal(mini().props.selectedDate,'2026-12-01');
assert.ok(!nodes(render()).some(n=>n.type===context.DateView));
mini().props.onOpen(context.seedEntries[0]);
shown=cards(render());assert.equal(shown.length,1);assert.equal(shown[0].props.defaultExpanded,true);
assert.ok(!mini());
nodes(render()).find(n=>n.type==='button'&&n.children.includes('‹ 돌아가기')).props.onClick();
assert.equal(mini().props.selectedDate,'2026-12-01');
console.log('OK: home mini calendar selection and detail screen passed.');

// 할 일 탭에서 연 기록은 수정창이 아니라 상세 화면, 돌아가면 다시 할 일 탭
context.NAV_TABS=[{id:'actions',label:'할 일'}];context.useWide=()=>false;state=[];tree=render();
nodes(nodes(tree).find(n=>n.type==='nav')).find(n=>n.type==='button'&&nodes(n).some(c=>c.children.includes('할 일'))).props.onClick();
actionNode().props.onOpen(context.seedEntries[0]);
assert.ok(!editor());assert.ok(!actionNode());
assert.equal(cards(render())[0].props.defaultExpanded,true);
nodes(render()).find(n=>n.type==='button'&&n.children.includes('‹ 돌아가기')).props.onClick();
assert.ok(actionNode());
console.log('OK: to-do opens the detail screen and returns to the to-do tab.');

// 할 일 탭 체크박스: 확인창에서 취소하면 완료되지 않고, 확인하면 완료된다
{let toggled=[];const props={entries:[{id:'c1',kind:'task',title:'확인 테스트',body:'',date:'2026-12-17',done:false,category:'task'}],cats:[],view:'pending',sortBy:'deadline',priority:'all',onView(){},onSort(){},onPriority(){},onToggleEntry:id=>toggled.push(id),onToggleFollow(){},onOpen(){}};
const box=()=>nodes(context.ActionList(props)).find(n=>n.props.type==='checkbox');
context.window={confirm:()=>false};box().props.onChange();assert.equal(toggled.length,0);
context.window={confirm:()=>true};box().props.onChange();assert.deepEqual(toggled,['c1']);
console.log('OK: to-do completion asks for confirmation.');}
