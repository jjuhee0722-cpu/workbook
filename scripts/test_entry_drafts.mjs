import assert from "node:assert/strict";
import {runInNewContext} from "node:vm";
import {transform} from "@babel/standalone";
import {loadAppSource} from "./source.mjs";

const {source}=await loadAppSource();
const editor=source.slice(source.indexOf("function readEntryDraft("),source.indexOf("function CatManageModal("));
const storage=new Map();
let state=[],cursor=0,closed=0,failSave=true,submitted;
const context={
  React:{createElement:(type,props,...children)=>({type,props:props||{},children})},
  useState(initial){
    const i=cursor++;
    if(!(i in state))state[i]=typeof initial==="function"?initial():initial;
    return [state[i],value=>{state[i]=value;}];
  },
  useRef(initial){
    const i=cursor++;
    return state[i]??(state[i]={current:initial});
  },
  LS:{},
  storageGet:(_,key)=>storage.get(key)??null,
  storageSet:(_,key,value)=>{storage.set(key,value);return true;},
  storageRemove:(_,key)=>storage.delete(key),
  window:{confirm:()=>true},
  isTask:entry=>entry.kind!=="memo",
  MobSelect(){}, Lbl(){}, MemoEditor(){}, TagChip(){},
  PRIS:[],
  uid:()=>"f",
};
runInNewContext(transform(editor,{presets:[["react",{runtime:"classic"}]]}).code+"\nthis.EntryModal=EntryModal",context);
const blank={kind:"memo",title:"",body:"",tags:[],photos:[],attachments:[]};
function render(userId="first", initial=blank){
  cursor=0;
  return context.EntryModal({initial,userId,cats:[],onClose:()=>closed++,async onSubmit(form){
    if(failSave)throw new Error("Local write failed");
    submitted=form;
  }});
}
function nodes(tree){
  return tree&&typeof tree==="object"?[tree,...(tree.children||[]).flat(Infinity).flatMap(nodes)]:[];
}
const title=tree=>nodes(tree).find(n=>n.props["aria-label"]==="제목");
const memo=tree=>nodes(tree).find(n=>n.type===context.MemoEditor);
const button=(tree,label)=>nodes(tree).find(n=>n.type==="button"&&n.children.includes(label));
let tree=render("first",{...blank,date:"2026-12-11"});
assert.equal(button(tree,"메모").props["aria-pressed"],true);
// 작성창 순서: 날짜 → 제목 → 내용 → 태그, 메모는 마감기한 없음, 저장 버튼은 스크롤 영역 밖 하단 고정
const order=nodes(tree);
const at=pred=>order.findIndex(pred);
const dateAt=at(n=>n.props["aria-label"]==="기록일"),titleAt=at(n=>n.props["aria-label"]==="제목"),memoAt=at(n=>n.type===context.MemoEditor),tagAt=at(n=>n.props.placeholder==="#태그 입력 후 Enter");
assert.ok(dateAt>=0&&dateAt<titleAt&&titleAt<memoAt&&memoAt<tagAt,[dateAt,titleAt,memoAt,tagAt].join());
assert.ok(!order.some(n=>n.props["aria-label"]==="마감기한"),"memo hides deadline");
const scrollBody=order.find(n=>n.props.style?.overflowY==="auto");
assert.ok(scrollBody&&!nodes(scrollBody).some(n=>n.type==="button"&&n.children.includes("저장")),"save button stays outside scroll area");
button(tree,"할 일").props.onClick();
assert.equal(tree.props.onClick,undefined);
title(tree).props.onChange({target:{value:"작성 중"}});
memo(tree).props.onChange({body:"본문",bodyHtml:"<b>본문</b>"});
nodes(render()).find(n=>n.props.placeholder==="#태그 입력 후 Enter").props.onChange({target:{value:"#초안"}});
button(render(),"+ 후속 조치").props.onClick();
nodes(render()).find(n=>n.props["aria-label"]==="후속 조치 내용").props.onChange({target:{value:"견적 요청"}});
button(render(),"닫기").props.onClick();
assert.equal(closed,1);
state=[];
assert.equal(title(render("second")).props.value,"");
state=[];
assert.equal(title(render("first",{...blank,id:"existing",title:"기존"})).props.value,"기존");
state=[];
tree=render();
assert.equal(title(tree).props.value,"작성 중");
assert.equal(button(tree,"할 일").props["aria-pressed"],true);
assert.equal(memo(tree).props.initial.bodyHtml,"<b>본문</b>");
await button(tree,"저장").props.onClick();
assert.equal(closed,1);
assert.equal(storage.size,1);
assert.ok(nodes(render()).some(n=>n.props.role==="alert"&&n.children.includes("Local write failed")));
failSave=false;
await button(render(),"저장").props.onClick();
assert.equal(submitted.date,"2026-12-11");
assert.equal(submitted.followUps[0].text,"견적 요청");
assert.equal(submitted.title,"작성 중");
assert.equal(submitted.tags[0],"초안");
assert.equal(storage.size,0);
assert.equal(closed,2);
// 제목 없이 저장: 제목과 내용이 모두 비면 저장 불가, 제목을 비우면 내용 첫 줄이 제목이 된다
state=[];
tree=render();
assert.equal(button(tree,"저장").props.disabled,true);
memo(tree).props.onChange({body:"\n  김과장 통화 납품 일정  \n둘째 줄",bodyHtml:""});
tree=render();
assert.equal(button(tree,"저장").props.disabled,false);
await button(tree,"저장").props.onClick();
assert.equal(submitted.title,"김과장 통화 납품 일정");
assert.equal(submitted.body,"\n  김과장 통화 납품 일정  \n둘째 줄");
assert.equal(context.titleFromBody("가".repeat(45)),"가".repeat(40)+"…");
console.log("OK: draft recovery, scope isolation, backdrop, save failure and untitled save checks passed.");
