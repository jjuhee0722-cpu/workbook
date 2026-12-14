const Lbl = ({children}) => <div style={{fontSize:11,color:"#888",marginBottom:3}}>{children}</div>;

function MobSelect({value,onChange,children,style}) {
  return (
    <select value={value} onChange={e=>onChange(e.target.value)}
      style={{width:"100%",padding:"10px 8px",border:"1px solid #ddd",borderRadius:8,fontSize:14,background:"#fff",boxSizing:"border-box",...style}}>
      {children}
    </select>
  );
}

function TagChip({tag,onRemove,onClick,active}) {
  return (
    <span onClick={onClick}
      style={{display:"inline-flex",alignItems:"center",gap:3,background:active?"#1a1a2e":"#ececec",color:active?"#fff":"#555",borderRadius:12,padding:"3px 10px",fontSize:11,cursor:onClick||onRemove?"pointer":"default",fontWeight:active?700:400,userSelect:"none"}}>
      #{tag}
      {onRemove&&<span onClick={e=>{e.stopPropagation();onRemove();}} style={{marginLeft:2,opacity:0.6,lineHeight:1}}>✕</span>}
    </span>
  );
}

function CatBadge({id,cats}) {
  const c=cats.find(x=>x.id===id)||cats[0]||{icon:"◆",label:id,color:"#888"};
  return <span style={{fontSize:10,background:colorToBg(c.color),color:c.color,padding:"2px 8px",borderRadius:10,fontWeight:700,border:"1px solid "+c.color+"33",whiteSpace:"nowrap"}}>{c.icon} {c.label}</span>;
}
function PriBadge({id}) {
  const p=PRIS.find(x=>x.id===id)||PRIS[1];
  return <span style={{fontSize:10,color:p.color,fontWeight:700,whiteSpace:"nowrap"}}>● {p.label}</span>;
}

// ══════════════════════════════════════════════════════════
//  항목 카드
// ══════════════════════════════════════════════════════════
function Card({entry:record,snippet,cats,selected,onSelect,onEdit,onDelete,onToggle}) {
  const [expanded,setExpanded]=useState(false);
  const task=isTask(record);
  const entry=task?record:{...record,done:false};
  const cat  = cats.find(c=>c.id===entry.category)||cats[0]||{color:"#888"};
  const dday = getDday(entry.deadline);
  return (
    <div style={{background:selected?"#eef4ff":entry.done?"#f7f7f5":"#fff",border:"1px solid "+(selected?"#2980b9":entry.done?"#e5e5e0":"#ddd"),borderLeft:"4px solid "+(selected?"#2980b9":entry.done?"#bbb":cat.color),borderRadius:10,padding:"12px 14px",display:"flex",alignItems:"flex-start",gap:10,transition:"background 0.15s"}}>

      {/* 선택 체크박스 */}
      <input type="checkbox" aria-label={`${entry.title} 선택`} checked={selected} onChange={()=>onSelect(entry.id)} style={{marginTop:3,flexShrink:0,width:22,height:22,accentColor:"#2980b9",cursor:"pointer"}}/>

      <div style={{flex:1,minWidth:0}}>
        <div style={{display:"flex",alignItems:"center",gap:5,flexWrap:"wrap",marginBottom:5}}>
          <CatBadge id={entry.category} cats={cats}/>
          <span style={{fontSize:11,color:"#555",fontWeight:600}}>{task?"할 일":"메모"}</span>
          {task&&!entry.done&&<PriBadge id={entry.priority}/>}
          {entry.date&&<span style={{fontSize:10,color:"#bbb"}}>{"📅 "+entry.date}</span>}
          {task&&entry.deadline&&!entry.done&&dday&&(
            <span style={{fontSize:10,fontWeight:700,color:dday.color,background:dday.color+"22",padding:"2px 7px",borderRadius:8}}>{"🗓 "+entry.deadline+" ("+dday.label+")"}</span>
          )}
          {task&&entry.done&&<span style={{fontSize:10,color:"#27ae60",fontWeight:700}}>✓ 완료</span>}
        </div>
        <button type="button" aria-expanded={expanded} aria-controls={`task-details-${entry.id}`} onClick={()=>setExpanded(v=>!v)} style={{display:"block",width:"100%",padding:0,border:0,background:"transparent",textAlign:"left",cursor:"pointer",fontFamily:"inherit",fontSize:15,fontWeight:700,lineHeight:1.5,wordBreak:"break-word",color:entry.done?"#888":"#1a1a2e",textDecoration:entry.done?"line-through":"none"}}>{entry.title}<span style={{marginLeft:8,fontSize:11,color:"#777",fontWeight:400}}>{expanded?"▴ 접기":"▾ 펼치기"}</span></button>
        {!expanded&&snippet&&<p style={{marginTop:6,fontSize:13,color:"#555",lineHeight:1.5,overflowWrap:"anywhere",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{snippet.before}<mark>{snippet.match}</mark>{snippet.after}</p>}
        {!expanded&&!snippet&&<div style={{marginTop:6,fontSize:11,color:"#777"}}>{[entry.body||entry.bodyHtml?"내용 있음":"",(entry.photos?.length||entry.photo)?`사진 ${entry.photos?.length||1}장`:"",entry.attachments?.length?`첨부 ${entry.attachments.length}개`:""].filter(Boolean).join(" · ")}</div>}
        {expanded&&<div id={`task-details-${entry.id}`} style={{borderTop:"1px solid #eee",paddingTop:10,marginTop:10}}>
        {entry.bodyHtml?<div style={{fontSize:14,color:entry.done?"#bbb":"#666",marginTop:5,whiteSpace:"pre-wrap",wordBreak:"break-word",lineHeight:1.6}} dangerouslySetInnerHTML={{__html:sanitizeMemoHtml(entry.bodyHtml)}}/>:entry.body&&<div style={{fontSize:13,color:entry.done?"#bbb":"#666",marginTop:5,whiteSpace:"pre-wrap",wordBreak:"break-word",lineHeight:1.6}}>{entry.body}</div>}
        {(entry.followUps||[]).map(a=><div key={a.id} style={{fontSize:13,marginTop:4}}>{a.done?"☑":"☐"} {a.text} {a.deadline}</div>)}
        <div style={{opacity:entry.done?0.5:1}}>
          <PhotoGallery photos={entry.photos||(entry.photo?[entry.photo]:[])} />
          <AttachList attachments={entry.attachments||[]}/>
        </div>
        {entry.tags&&entry.tags.length>0&&(
          <div style={{display:"flex",gap:4,flexWrap:"wrap",marginTop:6,opacity:entry.done?0.5:1}}>
            {entry.tags.map(t=><TagChip key={t} tag={t}/>)}
          </div>
        )}
        <div style={{fontSize:10,color:"#ccc",marginTop:5}}>{fmtTs(entry.updatedAt)}</div>
        <div style={{display:"flex",gap:8,marginTop:12}}>
          <button onClick={()=>onEdit(record)} style={{padding:"7px 12px",border:"1px solid #ddd",borderRadius:7,background:"#fff",color:"#444",cursor:"pointer"}}>수정</button>
          <button onClick={()=>onDelete(entry.id)} style={{padding:"7px 12px",border:"1px solid #fcc",borderRadius:7,background:"#fff",color:"#c0392b",cursor:"pointer"}}>삭제</button>
        </div>
        </div>}
      </div>

      {task&&<div style={{display:"flex",flexDirection:"column",gap:4,flexShrink:0}}>
        <button onClick={()=>onToggle(entry.id)} aria-label={entry.done?"미완료로 되돌리기":"업무 완료 처리"} style={{padding:"5px 8px",border:"1px solid #ddd",borderRadius:6,background:"#fff",fontSize:11,cursor:"pointer",color:entry.done?"#888":"#16854b",minWidth:44}}>{entry.done?"↩ 미완료로":"✓ 완료"}</button>
      </div>}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  노트형 한 줄 기록 (기록 탭)
// ══════════════════════════════════════════════════════════
function notePreview(entry) {
  return String(entry.body||"").replace(/\s+/g," ").trim();
}
function NoteRow({entry:record,snippet,cats,selectMode,selected,onSelect,onEdit,onDelete,onToggle,onToggleFollow}) {
  const [expanded,setExpanded]=useState(false);
  const task=isTask(record);
  const entry=task?record:{...record,done:false};
  const cat=cats.find(c=>c.id===entry.category)||cats[0]||{color:"#888",label:""};
  const dday=task&&!entry.done&&entry.deadline?getDday(entry.deadline):null;
  const photoCount=entry.photos?.length||(entry.photo?1:0);
  const attachCount=entry.attachments?.length||0;
  const follows=(entry.followUps||[]).filter(a=>(a.text||"").trim());
  const openFollows=follows.filter(a=>!a.done);
  const preview=notePreview(entry);
  const followLine=a=>(
    <label key={a.id} style={{display:"flex",alignItems:"center",gap:7,fontSize:13,color:a.done?"#999":"#444",padding:"3px 0",cursor:"pointer"}}>
      <input type="checkbox" aria-label={a.text+(a.done?" 미완료로 되돌리기":" 완료")} checked={!!a.done} onChange={()=>onToggleFollow&&onToggleFollow(entry.id,a.id)} style={{width:16,height:16,margin:0,accentColor:"#16854b",cursor:"pointer",flexShrink:0}}/>
      <span style={{textDecoration:a.done?"line-through":"none",overflowWrap:"anywhere"}}>{a.text}</span>
      {a.deadline&&!a.done&&<span style={{fontSize:11,color:"#c0392b",whiteSpace:"nowrap"}}>~{a.deadline.slice(5).replace("-","/")}</span>}
    </label>
  );
  return (
    <div style={{borderBottom:"1px solid #ecece8",background:selected?"#eef4ff":expanded?"#fbfbf8":"#fff"}}>
      <div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 12px",minHeight:24}}>
        {selectMode&&<input type="checkbox" aria-label={`${entry.title} 선택`} checked={selected} onChange={()=>onSelect(entry.id)} style={{width:18,height:18,margin:0,flexShrink:0,accentColor:"#2980b9",cursor:"pointer"}}/>}
        <span className="note-cat" title={cat.label} style={{display:"flex",alignItems:"center",gap:6,width:96,flexShrink:0,fontSize:11,color:"#666",overflow:"hidden"}}>
          <span aria-hidden="true" style={{width:8,height:8,borderRadius:2,background:cat.color,flexShrink:0}}/>
          <span className="note-cat-label" style={{whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{cat.label}</span>
        </span>
        <button type="button" aria-expanded={expanded} aria-controls={`note-details-${entry.id}`} onClick={()=>setExpanded(v=>!v)} style={{flex:1,minWidth:0,display:"flex",alignItems:"baseline",gap:10,padding:0,border:0,background:"transparent",textAlign:"left",cursor:"pointer",fontFamily:"inherit"}}>
          <span style={{flex:"0 1 auto",minWidth:0,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",fontSize:14,fontWeight:700,color:entry.done?"#999":"#1a1a2e",textDecoration:entry.done?"line-through":"none"}}>{entry.title}</span>
          {!expanded&&<span style={{flex:"1 1 0",minWidth:0,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",fontSize:13,color:"#888"}}>{snippet?<>{snippet.before}<mark>{snippet.match}</mark>{snippet.after}</>:preview}</span>}
        </button>
        <span style={{display:"flex",alignItems:"center",gap:6,flexShrink:0,fontSize:11,color:"#999"}}>
          {task&&<span style={{fontWeight:700,color:entry.done?"#27ae60":"#555"}}>{entry.done?"✓ 완료":"할 일"}</span>}
          {dday&&<span style={{fontWeight:700,color:dday.color,background:dday.color+"22",padding:"1px 6px",borderRadius:6}}>{dday.label}</span>}
          {photoCount>0&&<span title={`사진 ${photoCount}장`} aria-label={`사진 ${photoCount}장`}>🖼</span>}
          {attachCount>0&&<span title={`첨부 ${attachCount}개`} aria-label={`첨부 ${attachCount}개`}>📎</span>}
        </span>
      </div>
      {!expanded&&openFollows.length>0&&<div className="note-sub" style={{marginTop:-4}}>{openFollows.map(followLine)}</div>}
      {expanded&&<div id={`note-details-${entry.id}`} className="note-sub">
        {entry.bodyHtml?<div style={{fontSize:14,color:"#444",whiteSpace:"pre-wrap",wordBreak:"break-word",lineHeight:1.7}} dangerouslySetInnerHTML={{__html:sanitizeMemoHtml(entry.bodyHtml)}}/>:entry.body&&<div style={{fontSize:14,color:"#444",whiteSpace:"pre-wrap",wordBreak:"break-word",lineHeight:1.7}}>{entry.body}</div>}
        {follows.length>0&&<div style={{marginTop:8}}><div style={{fontSize:11,color:"#888",marginBottom:2}}>후속 조치</div>{follows.map(followLine)}</div>}
        <PhotoGallery photos={entry.photos||(entry.photo?[entry.photo]:[])} />
        <AttachList attachments={entry.attachments||[]}/>
        {entry.tags&&entry.tags.length>0&&<div style={{display:"flex",gap:4,flexWrap:"wrap",marginTop:8}}>{entry.tags.map(t=><TagChip key={t} tag={t}/>)}</div>}
        <div style={{display:"flex",alignItems:"center",gap:8,marginTop:10,flexWrap:"wrap"}}>
          <button onClick={()=>onEdit(record)} style={{padding:"6px 12px",border:"1px solid #ddd",borderRadius:7,background:"#fff",color:"#444",cursor:"pointer"}}>수정</button>
          {task&&<button onClick={()=>onToggle(entry.id)} aria-label={entry.done?"미완료로 되돌리기":"업무 완료 처리"} style={{padding:"6px 12px",border:"1px solid #ddd",borderRadius:7,background:"#fff",color:entry.done?"#888":"#16854b",cursor:"pointer"}}>{entry.done?"↩ 미완료로":"✓ 완료"}</button>}
          <button onClick={()=>onDelete(entry.id)} style={{padding:"6px 12px",border:"1px solid #fcc",borderRadius:7,background:"#fff",color:"#c0392b",cursor:"pointer"}}>삭제</button>
          <span style={{fontSize:10,color:"#bbb",marginLeft:"auto"}}>{fmtTs(entry.updatedAt)}</span>
        </div>
      </div>}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  할 일 탭 (할 일 기록 + 기록에 딸린 후속 조치, 남은 것/완료한 것)
// ══════════════════════════════════════════════════════════
function pendingActions(entries, done=false) {
  return entries.flatMap(entry=>{
    const priority=["high","mid","low"].includes(entry.priority)?entry.priority:"mid";
    const own=isTask(entry)&&!!entry.done===done?[{key:JSON.stringify([entry.id,null]),entry,followUp:null,text:entry.title,deadline:entry.deadline||"",priority}]:[];
    const follows=(entry.followUps||[]).filter(a=>!!a.done===done&&(a.text||"").trim())
      .map(a=>({key:JSON.stringify([entry.id,a.id]),entry,followUp:a,text:a.text,deadline:a.deadline||"",priority}));
    return [...own,...follows];
  });
}

function sortActions(items, sortBy) {
  const rank={high:0,mid:1,low:2};
  const byDeadline=(a,b)=>a.deadline&&b.deadline?a.deadline.localeCompare(b.deadline):a.deadline?-1:b.deadline?1:0;
  const byPriority=(a,b)=>rank[a.priority]-rank[b.priority];
  const byRecent=(a,b)=>recordDay(b.entry).localeCompare(recordDay(a.entry))||(b.entry.updatedAt||0)-(a.entry.updatedAt||0);
  const order={
    priority:[byPriority,byDeadline,byRecent],
    deadline:[byDeadline,byPriority,byRecent],
    recent:[byRecent,byPriority],
    oldest:[(a,b)=>-byRecent(a,b),byPriority],
  }[sortBy]||[byPriority,byDeadline,byRecent];
  return [...items].sort((a,b)=>{ for(const compare of order){ const r=compare(a,b); if(r) return r; } return 0; });
}

function ActionList({entries,cats,view="pending",onView,sortBy,onSort,priority,onPriority,onToggleEntry,onToggleFollow,onOpen}) {
  const done=view==="done";
  const all=pendingActions(entries,done);
  const viewCounts={pending:done?pendingActions(entries).length:all.length,done:done?all.length:pendingActions(entries,true).length};
  const counts={all:all.length};
  PRIS.forEach(p=>{counts[p.id]=all.filter(item=>item.priority===p.id).length;});
  const items=sortActions(all.filter(item=>priority==="all"||item.priority===priority),sortBy);
  const priLabel=PRIS.find(p=>p.id===priority)?.label;
  return <section aria-label={done?"완료한 할 일":"남은 할 일"}>
    <div role="group" aria-label="할 일 보기" style={{display:"flex",gap:4,marginBottom:8,padding:5,background:"#e6e6e1",borderRadius:8}}>
      {[["pending","남은 할 일"],["done","완료"]].map(([value,label])=>
        <button key={value} aria-pressed={view===value} onClick={()=>onView(value)} style={{flex:1,minWidth:0,padding:"10px 2px",border:"none",borderRadius:6,background:view===value?"#fff":"transparent",color:view===value?(value==="done"?"#16854b":"#1a1a2e"):"#555",fontSize:13,fontWeight:700,cursor:"pointer"}}>{label} ({viewCounts[value]})</button>)}
    </div>
    <div role="group" aria-label="중요도 필터" style={{display:"flex",gap:4,marginBottom:8,padding:5,background:"#e6e6e1",borderRadius:8}}>
      {[["all","전체"],...PRIS.map(p=>[p.id,p.label])].map(([value,label])=>
        <button key={value} aria-pressed={priority===value} onClick={()=>onPriority(value)} style={{flex:1,minWidth:0,padding:"10px 2px",border:"none",borderRadius:6,background:priority===value?"#fff":"transparent",color:priority===value?(PRIS.find(p=>p.id===value)?.color||"#1a1a2e"):"#555",fontSize:12,fontWeight:700,cursor:"pointer"}}>{label} ({counts[value]})</button>)}
    </div>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:10}}>
      <span role="status" style={{fontSize:12,color:"#555"}}>{done?"완료한 할 일":"남은 할 일"} {items.length}건</span>
      <select aria-label="할 일 정렬" value={sortBy} onChange={e=>onSort(e.target.value)} style={{padding:"6px 8px",border:"1px solid #ddd",borderRadius:8,fontSize:12,background:"#fff",color:"#555"}}>
        {[["priority","중요도순"],["deadline","마감임박순"],["recent","최신순"],["oldest","오래된순"]].map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </select>
    </div>
    {items.length===0?<Empty text={(priority==="all"?"":priLabel+" ")+(done?"완료한 할 일이 없습니다.":"남은 할 일이 없습니다.")}/>:
    <div style={{display:"flex",flexDirection:"column",gap:8}}>
      {items.map(item=>{
        const {entry,followUp}=item;
        const cat=cats.find(c=>c.id===entry.category)||cats[0]||{color:"#888"};
        const dday=getDday(item.deadline);
        return <div key={item.key} style={{background:done?"#f7f7f5":"#fff",border:"1px solid "+(done?"#e5e5e0":"#ddd"),borderLeft:"4px solid "+(done?"#bbb":cat.color),borderRadius:10,padding:"12px 14px",display:"flex",gap:10,alignItems:"flex-start"}}>
          <input type="checkbox" aria-label={done?item.text+" 미완료로 되돌리기":item.text+" 완료"} checked={done} onChange={()=>followUp?onToggleFollow(entry.id,followUp.id):onToggleEntry(entry.id)} style={{marginTop:3,flexShrink:0,width:22,height:22,accentColor:"#16854b",cursor:"pointer"}}/>
          <div style={{flex:1,minWidth:0}}>
            <div style={{display:"flex",alignItems:"center",gap:5,flexWrap:"wrap",marginBottom:5}}>
              <CatBadge id={entry.category} cats={cats}/>
              <span style={{fontSize:11,color:"#555",fontWeight:600}}>{followUp?"후속 조치":"할 일"}</span>
              {done?<span style={{fontSize:10,color:"#27ae60",fontWeight:700}}>✓ 완료</span>:<PriBadge id={item.priority}/>}
              {entry.date&&<span style={{fontSize:10,color:"#999"}}>{"📅 "+entry.date}</span>}
              {!done&&item.deadline&&dday&&<span style={{fontSize:10,fontWeight:700,color:dday.color,background:dday.color+"22",padding:"2px 7px",borderRadius:8}}>{"🗓 "+item.deadline+" ("+dday.label+")"}</span>}
            </div>
            <button type="button" onClick={()=>onOpen(entry)} style={{display:"block",width:"100%",padding:0,border:0,background:"transparent",textAlign:"left",cursor:"pointer",fontFamily:"inherit",fontSize:15,fontWeight:700,lineHeight:1.5,wordBreak:"break-word",color:done?"#888":"#1a1a2e",textDecoration:done?"line-through":"none"}}>{item.text}</button>
            {followUp&&<div style={{marginTop:4,fontSize:12,color:"#777",overflowWrap:"anywhere"}}>{"↳ "+entry.title}</div>}
          </div>
        </div>;
      })}
    </div>}
  </section>;
}

// ══════════════════════════════════════════════════════════
//  선택 액션 바
// ══════════════════════════════════════════════════════════
function SelectionBar({selected,entries,cats,onClear,onMarkDone,onMarkUndone,onDelete,onSetKind,barRef}) {
  const selEntries  = entries.filter(e=>selected.has(e.id));
  const tasks       = selEntries.filter(isTask);
  const doneCount   = tasks.filter(e=>e.done).length;
  const undoneCount = tasks.length - doneCount;
  const memoCount   = selEntries.length - tasks.length;
  const catCounts   = {};
  selEntries.forEach(e=>{ catCounts[e.category]=(catCounts[e.category]||0)+1; });
  const catSummary  = Object.entries(catCounts).map(([id,cnt])=>{ const c=cats.find(x=>x.id===id)||{icon:"◆",label:id,color:"#888"}; return {c,cnt}; });

  return (
    <div ref={barRef} style={{background:"#1a1a2e",color:"#fff",padding:"8px 14px 10px",boxShadow:"0 3px 12px rgba(0,0,0,0.3)"}}>
      {/* 선택 요약 */}
      <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",marginBottom:6}}>
        <span style={{fontWeight:700,fontSize:13}}>{selected.size}개 선택됨</span>
        <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
          {catSummary.map(({c,cnt})=>(
            <span key={c.id||c.label} style={{fontSize:10,background:colorToBg(c.color),color:c.color,padding:"2px 7px",borderRadius:10,fontWeight:700,border:"1px solid "+c.color+"44"}}>
              {c.icon} {c.label} {cnt}
            </span>
          ))}
        </div>
      </div>
      {/* 선택 항목 제목 */}
      <div style={{fontSize:11,color:"#aaa",marginBottom:8,lineHeight:1.6,maxHeight:44,overflowY:"auto"}}>
        {selEntries.map(e=>(
          <span key={e.id} style={{display:"inline-block",background:"rgba(255,255,255,0.1)",borderRadius:5,padding:"1px 7px",margin:"2px 3px 2px 0"}}>
            {e.title.length>18?e.title.slice(0,18)+"…":e.title}
          </span>
        ))}
      </div>
      {/* 액션 */}
      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
        {tasks.length>0&&<button disabled={!undoneCount} onClick={onMarkDone} style={{padding:"8px 12px",border:"none",borderRadius:7,background:undoneCount?"#16854b":"#59625e",color:"#fff",fontSize:12,fontWeight:700,cursor:undoneCount?"pointer":"default"}}>{undoneCount?`✓ 선택한 업무 완료 (${undoneCount})`:"✓ 이미 완료됨"}</button>}
        {doneCount>0&&<button onClick={onMarkUndone} style={{padding:"8px 12px",border:"none",borderRadius:7,background:"#e67e22",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer"}}>↩ 미완료로 되돌리기 ({doneCount})</button>}
        {onSetKind&&tasks.length>0&&<button onClick={()=>{if(window.confirm(`선택한 할 일 ${tasks.length}개를 메모로 바꿀까요?\n내용·완료 여부·마감기한은 그대로 남고, 할 일 탭에서는 빠집니다.`))onSetKind("memo");}} style={{padding:"8px 12px",border:"none",borderRadius:7,background:"#2c6e9b",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer"}}>📝 메모로 바꾸기 ({tasks.length})</button>}
        {onSetKind&&memoCount>0&&<button onClick={()=>onSetKind("task")} style={{padding:"8px 12px",border:"none",borderRadius:7,background:"#6c5ce7",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer"}}>☑ 할 일로 바꾸기 ({memoCount})</button>}
        <button onClick={()=>{if(window.confirm(selected.size+"개를 삭제하시겠습니까?"))onDelete();}} style={{padding:"6px 12px",border:"none",borderRadius:7,background:"#c0392b",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer"}}>🗑 삭제({selected.size})</button>
        <button onClick={onClear} style={{padding:"6px 10px",border:"1px solid rgba(255,255,255,0.3)",borderRadius:7,background:"transparent",color:"#ccc",fontSize:12,cursor:"pointer"}}>선택 해제</button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  항목 입력 모달
// ══════════════════════════════════════════════════════════
// Store only a small, inert subset of HTML; body stays plain text for search/export.
function sanitizeMemoHtml(html) {
  const source=new DOMParser().parseFromString(String(html||""),"text/html");
  const output=document.createElement("div");
  const allowed=new Set(["B","STRONG","SPAN","DIV","P","BR","FONT"]);
  const blocked=new Set(["SCRIPT","STYLE","IFRAME","OBJECT","SVG","MATH","TEMPLATE"]);
  function copy(node,parent){
    if(node.nodeType===3){parent.appendChild(document.createTextNode(node.textContent));return;}
    if(node.nodeType!==1||blocked.has(node.tagName))return;
    if(!allowed.has(node.tagName)){Array.from(node.childNodes).forEach(n=>copy(n,parent));return;}
    const el=document.createElement(node.tagName==="FONT"?"span":node.tagName.toLowerCase());
    const color=node.style.color||node.getAttribute("color")||"";
    if(/^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]+)$/i.test(color))el.style.color=color;
    const size=node.style.fontSize||({2:"12px",3:"14px",5:"20px"}[node.getAttribute("size")]||"");
    if(["12px","14px","20px"].includes(size))el.style.fontSize=size;
    if(["bold","700"].includes(node.style.fontWeight))el.style.fontWeight="700";
    Array.from(node.childNodes).forEach(n=>copy(n,el));parent.appendChild(el);
  }
  Array.from(source.body.childNodes).forEach(n=>copy(n,output));
  return output.innerHTML;
}

function MemoEditor({initial,onChange,disabled}) {
  const editor=useRef(null);
  const selection=useRef(null);
  useEffect(()=>{
    const el=editor.current;
    if(initial.bodyHtml)el.innerHTML=sanitizeMemoHtml(initial.bodyHtml);
    else el.textContent=initial.body||"";
    function remember(){
      const s=window.getSelection();
      if(s?.rangeCount&&el.contains(s.anchorNode)&&el.contains(s.focusNode))selection.current=s.getRangeAt(0).cloneRange();
    }
    document.addEventListener("selectionchange",remember);
    return ()=>document.removeEventListener("selectionchange",remember);
  },[]);
  function emit(){
    const el=editor.current;
    onChange({body:el.innerText,bodyHtml:sanitizeMemoHtml(el.innerHTML)});
  }
  function format(command,value){
    const el=editor.current;el.focus();
    const s=window.getSelection();
    if(selection.current&&el.contains(selection.current.commonAncestorContainer)){
      s.removeAllRanges();s.addRange(selection.current);
    }
    document.execCommand(command,false,value);
    if(s.rangeCount)selection.current=s.getRangeAt(0).cloneRange();
    emit();
  }
  const buttonStyle={padding:"7px 10px",border:"1px solid #ddd",borderRadius:7,background:"#fff",cursor:"pointer",fontSize:13};
  return <div style={{marginBottom:12}}>
    <div role="toolbar" aria-label="메모 서식" style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center",padding:8,background:"#f6f6f6",border:"1px solid #ddd",borderRadius:"8px 8px 0 0"}}>
      <button type="button" title="선택한 글씨 굵게" onMouseDown={e=>e.preventDefault()} onClick={()=>format("bold")} style={{...buttonStyle,fontWeight:800}}>굵게 B</button>
      <select aria-label="글씨 크기" defaultValue="" onChange={e=>{format("fontSize",e.target.value);e.target.value="";}} style={buttonStyle}>
        <option value="" disabled>글씨 크기</option><option value="2">작게 (12)</option><option value="3">보통 (14)</option><option value="5">크게 (20)</option>
      </select>
      {[['기본','#666666'],['빨강','#c0392b'],['파랑','#2980b9'],['초록','#16854b'],['보라','#8e44ad']].map(([label,color])=><button key={color} type="button" aria-label={label+" 글씨"} title={label} onMouseDown={e=>e.preventDefault()} onClick={()=>format("foreColor",color)} style={{...buttonStyle,padding:8}}><span style={{display:"block",width:16,height:16,borderRadius:"50%",background:color}}/></button>)}
      <button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>format("removeFormat")} style={buttonStyle}>서식 지우기</button>
    </div>
    <div ref={editor} contentEditable={!disabled} suppressContentEditableWarning role="textbox" aria-label="메모 내용" aria-multiline="true" onInput={emit}
      onPaste={e=>{e.preventDefault();document.execCommand("insertText",false,e.clipboardData.getData("text/plain"));emit();}}
      onDrop={e=>e.preventDefault()}
      style={{width:"100%",padding:10,border:"1px solid #ddd",borderTop:0,borderRadius:"0 0 8px 8px",fontSize:14,minHeight:160,lineHeight:1.7,whiteSpace:"pre-wrap",overflowWrap:"anywhere",outlineOffset:2}}/>
    <div style={{fontSize:11,color:"#888",marginTop:5}}>문장을 선택한 뒤 크기·굵기·색상을 지정하세요.</div>
  </div>;
}

function readEntryDraft(key) {
  try {
    const draft=JSON.parse(storageGet(LS,key));
    return draft?.version===1 && typeof draft.form?.title==="string" && typeof draft.tagInput==="string" ? draft : null;
  } catch {
    return null;
  }
}

// 제목을 비워 두면 내용의 첫 줄(최대 40자)을 제목으로 쓴다
function titleFromBody(body) {
  const line=String(body||"").split("\n").map(part=>part.trim()).find(Boolean)||"";
  return line.length>40?line.slice(0,40)+"…":line;
}
function entryTitle(form) {
  return (form.title||"").trim()?form.title:titleFromBody(form.body);
}

// 이 기기에 남아 있는 작성 중 초안 목록 (저장하지 않고 닫은 글)
function listEntryDrafts(userId, entries=[]) {
  const drafts=[];
  if(!LS) return drafts;
  let keys=[];
  try { keys=Array.from({length:LS.length},(_,i)=>LS.key(i)); } catch { return drafts; }
  keys.forEach(key=>{
    let parts;
    try { parts=JSON.parse(key); } catch { return; }
    if(!Array.isArray(parts)||parts[0]!=="wb_entry_draft"||parts[1]!==userId) return;
    const draft=readEntryDraft(key);
    if(!draft) return;
    const entryId=parts[2]??null;
    const missing=entryId!=null&&!entries.some(e=>e.id===entryId&&!e.deletedAt);
    drafts.push({key,entryId,form:draft.form,missing});
  });
  return drafts.sort((a,b)=>(a.entryId==null?0:1)-(b.entryId==null?0:1));
}

function DraftShelf({drafts,onOpen}) {
  if(!drafts.length) return null;
  return (
    <section aria-label="저장하지 않은 초안" style={{marginBottom:12,padding:"10px 12px",border:"1px solid #e2c97a",borderRadius:10,background:"#fffaf0"}}>
      <div style={{fontSize:12,fontWeight:700,color:"#7a5a00",marginBottom:6}}>✎ 저장하지 않은 초안 {drafts.length}개 <span style={{fontWeight:400,color:"#8a7440"}}>· 이 기기에만 있음</span></div>
      <div style={{display:"flex",flexDirection:"column",gap:4}}>
        {drafts.map(d=>{
          const kind=d.entryId==null?"새 기록":d.missing?"원본 삭제됨":"수정 중";
          const title=entryTitle(d.form)||"(내용 없음)";
          return <button key={d.key} type="button" onClick={()=>onOpen(d)} style={{display:"flex",gap:8,alignItems:"baseline",width:"100%",padding:"8px 6px",border:0,borderTop:"1px solid #f0e2b8",background:"transparent",textAlign:"left",cursor:"pointer",fontFamily:"inherit"}}>
            <span style={{flexShrink:0,fontSize:11,fontWeight:700,color:d.missing?"#a3281e":"#7a5a00"}}>{kind}</span>
            <span style={{flex:1,minWidth:0,fontSize:14,color:"#1a1a2e",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{title}</span>
            <span style={{flexShrink:0,fontSize:12,color:"#555"}}>이어 쓰기 ›</span>
          </button>;
        })}
      </div>
    </section>
  );
}

function EntryModal({initial,userId,cats,onSubmit,onClose}) {
  const draftKey=JSON.stringify(["wb_entry_draft",userId,initial.id??null]);
  const [restored]=useState(()=>readEntryDraft(draftKey));
  const [form,setForm]=useState(()=>restored?.form ?? {...initial, photos:initial.photos||(initial.photo?[initial.photo]:[]), attachments:initial.attachments||[]});
  const [tagInput,setTagInput]=useState(restored?.tagInput ?? "");
  const [draftStatus,setDraftStatus]=useState(restored?"restored":"");
  const [saving,setSaving]=useState(false);
  const [saveError,setSaveError]=useState("");
  const [uploading,setUploading] = useState(false);
  const latest=useRef({form,tagInput});
  const storedDraft=useRef(storageGet(LS,draftKey));
  const photoRef = useRef(null);
  const fileRef  = useRef(null);
  function updateDraft(nextForm, nextTagInput=latest.current.tagInput) {
    const draft={version:1,form:nextForm,tagInput:nextTagInput};
    latest.current=draft;
    setForm(nextForm);
    setTagInput(nextTagInput);
    // Persist on input so closing the tab does not depend on a timer or unload event.
    const serialized=JSON.stringify(draft);
    const saved=storageGet(LS,draftKey)===storedDraft.current && storageSet(LS,draftKey,serialized);
    if(saved) storedDraft.current=serialized;
    setDraftStatus(saved?"saved":"error");
  }
  const updateForm=changes=>updateDraft({...latest.current.form,...changes});
  const f=(k,v)=>updateForm({[k]:v});
  function clearDraft() {
    if(storageGet(LS,draftKey)===storedDraft.current) storageRemove(LS,draftKey);
  }
  function closeEditor() {
    if(draftStatus==="error" && !window.confirm("임시저장하지 못한 변경이 있습니다. 작성창을 닫을까요?")) return;
    onClose();
  }
  function withPendingTag(current, input) {
    const tag=input.trim().replace(/^#/,"").trim();
    const tags=current.tags||[];
    return tag&&!tags.includes(tag)?{...current,tags:[...tags,tag]}:current;
  }
  async function saveEntry() {
    if(saving||uploading||!entryTitle(latest.current.form)) return;
    if(latest.current.form.followUps?.some(a=>!a.text.trim())){setSaveError("빈 후속 조치에 내용을 입력하거나 해당 줄을 삭제해 주세요.");return;}
    setSaving(true);
    setSaveError("");
    try {
      const ready=withPendingTag(latest.current.form,latest.current.tagInput);
      await onSubmit({...ready,title:entryTitle(ready)});
      clearDraft();
      onClose();
    } catch(error) {
      setSaveError(error?.message || "저장하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  }
  const addTag=()=>{
    const {form:current,tagInput:input}=latest.current;
    updateDraft(withPendingTag(current,input),"");
  };
  async function addPhotos(files){ setUploading(true); try{ const arr=await Promise.all(Array.from(files).map(uploadPhoto)); f("photos",[...(latest.current.form.photos||[]),...arr]); } catch(e){ alert("사진 업로드 실패: "+(e?.message||e)); } finally{ setUploading(false); } }
  async function addFiles(files){ setUploading(true); try{ const atts=await Promise.all(Array.from(files).map(uploadAttachment)); f("attachments",[...(latest.current.form.attachments||[]),...atts]); } catch(e){ alert("첨부 업로드 실패: "+(e?.message||e)); } finally{ setUploading(false); } }

  const busy=saving||uploading;
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",zIndex:300,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
      <div role="dialog" aria-modal="true" aria-labelledby="entry-editor-title" style={{background:"#fff",borderRadius:"16px 16px 0 0",width:"100%",maxWidth:600,maxHeight:"92vh",display:"flex",flexDirection:"column",boxSizing:"border-box"}}>
        <div style={{padding:"10px 18px 8px",borderBottom:"1px solid #eee",flexShrink:0}}>
          <div style={{width:40,height:4,background:"#ddd",borderRadius:2,margin:"0 auto 10px"}}/>
          <div style={{display:"flex",alignItems:"baseline",justifyContent:"space-between",gap:10}}>
            <div id="entry-editor-title" style={{fontWeight:700,fontSize:16,color:"#1a1a2e"}}>{initial.id?"기록 수정":"새 기록"}</div>
            <div role="status" style={{fontSize:12,color:draftStatus==="error"?"#c0392b":"#555",textAlign:"right"}}>
              {draftStatus==="restored"?"이 기기의 초안을 복원했습니다.":draftStatus==="saved"?"이 기기에 임시저장됨":draftStatus==="error"?"임시저장 실패. 창을 닫기 전에 내용을 복사하거나 저장해 주세요.":""}
            </div>
          </div>
        </div>

        <div style={{flex:1,minHeight:0,overflowY:"auto",padding:"14px 18px 16px"}}>
        <fieldset disabled={saving} style={{border:0,minWidth:0,margin:0,padding:0}}>

        <div role="group" aria-label="기록 유형" style={{display:"flex",gap:4,padding:4,marginBottom:12,background:"#e6e6e1",borderRadius:8}}>
          {[["memo","메모"],["task","할 일"]].map(([kind,label])=>{
            const active=isTask(form)===(kind==="task");
            return <button key={kind} type="button" aria-pressed={active} onClick={()=>updateForm({kind})} style={{flex:1,padding:9,border:0,borderRadius:6,background:active?"#fff":"transparent",color:"#1a1a2e",fontWeight:700,cursor:"pointer"}}>{label}</button>;
          })}
        </div>

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
          <div><Lbl>기록일</Lbl><input type="date" aria-label="기록일" value={form.date} onChange={e=>f("date",e.target.value)} style={{width:"100%",padding:"10px 8px",border:"1px solid #ddd",borderRadius:8,fontSize:14,boxSizing:"border-box"}}/></div>
          <div><Lbl>분류</Lbl><MobSelect value={form.category} onChange={v=>f("category",v)}>
            {cats.map(c=><option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
          </MobSelect></div>
        </div>

        <Lbl>제목</Lbl>
        <input aria-label="제목" value={form.title} onChange={e=>f("title",e.target.value)} placeholder="비워 두면 내용 첫 줄로 저장"
          style={{width:"100%",padding:"11px 10px",border:"1px solid #ddd",borderRadius:8,fontSize:16,boxSizing:"border-box",marginBottom:12}}/>

        <Lbl>내용</Lbl>
        <MemoEditor initial={restored?.form ?? initial} onChange={updateForm} disabled={saving}/>
        <fieldset style={{margin:"12px 0",border:"1px solid #ddd",borderRadius:6,padding:10}}><legend>후속 조치</legend>
          {(form.followUps||[]).map(a=>{
            const change=patch=>f("followUps",latest.current.form.followUps.map(x=>x.id===a.id?{...x,...patch}:x));
            return <div key={a.id} style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:6}}>
              <input type="checkbox" aria-label="후속 조치 완료" checked={!!a.done} onChange={e=>change({done:e.target.checked})}/>
              <input aria-label="후속 조치 내용" value={a.text} placeholder="해야 할 일" style={{flex:"1 1 160px",minWidth:0}} onChange={e=>change({text:e.target.value})}/>
              <input type="date" aria-label="후속 조치 마감일" value={a.deadline||""} onChange={e=>change({deadline:e.target.value})}/>
              <button type="button" aria-label="후속 조치 삭제" onClick={()=>f("followUps",latest.current.form.followUps.filter(x=>x.id!==a.id))}>×</button>
            </div>;
          })}
          <button type="button" onClick={()=>f("followUps",[...(latest.current.form.followUps||[]),{id:uid(),text:"",done:false}])}>+ 후속 조치</button>
        </fieldset>

        <div style={{marginTop:12}}><Lbl>태그 (검색할 때 쓸 단어)</Lbl></div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:(form.tags||[]).length?8:0}}>{(form.tags||[]).map(t=><TagChip key={t} tag={t} onRemove={()=>f("tags",form.tags.filter(x=>x!==t))}/>)}</div>
        <div style={{display:"flex",gap:6,marginBottom:14}}>
          <input value={tagInput} onChange={e=>updateDraft(latest.current.form,e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.nativeEvent.isComposing){e.preventDefault();addTag();}}} placeholder="#태그 입력 후 Enter" style={{flex:1,minWidth:0,padding:"10px",border:"1px solid #ddd",borderRadius:8,fontSize:14}}/>
          <button onClick={addTag} style={{padding:"10px 14px",border:"1px solid #ddd",borderRadius:8,background:"#fff",fontSize:13,cursor:"pointer"}}>추가</button>
        </div>

        {isTask(form)&&<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
          <div><Lbl>우선순위</Lbl><MobSelect value={form.priority} onChange={v=>f("priority",v)}>{PRIS.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</MobSelect></div>
          <div><Lbl>🗓 마감기한 (선택)</Lbl><input type="date" aria-label="마감기한" value={form.deadline||""} onChange={e=>f("deadline",e.target.value)} style={{width:"100%",padding:"10px 8px",border:"1px solid #ddd",borderRadius:8,fontSize:14,boxSizing:"border-box"}}/></div>
        </div>}

        <Lbl>📷 사진 (여러 장 가능)</Lbl>
        <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:10,alignItems:"flex-start"}}>
          {(form.photos||[]).map((src,i)=>(
            <div key={i} style={{position:"relative",display:"inline-block",flexShrink:0}}>
              <img src={photoSrc(src)} style={{width:72,height:72,objectFit:"cover",borderRadius:6,border:"1px solid #ddd",display:"block"}}/>
              <button onClick={()=>f("photos",(form.photos||[]).filter((_,j)=>j!==i))}
                style={{position:"absolute",top:-7,right:-7,background:"#e74c3c",color:"#fff",border:"none",borderRadius:"50%",width:20,height:20,cursor:"pointer",fontSize:12,display:"flex",alignItems:"center",justifyContent:"center",padding:0,lineHeight:1}}>✕</button>
            </div>
          ))}
          <button onClick={()=>!uploading&&photoRef.current?.click()}
            style={{width:72,height:72,border:"2px dashed #ccc",borderRadius:6,background:"#fafafa",fontSize:24,cursor:uploading?"default":"pointer",color:"#bbb",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{uploading?<span style={{display:"inline-block",fontSize:18,animation:"spin 1s linear infinite"}}>⟳</span>:"＋"}</button>
        </div>
        <input ref={photoRef} type="file" accept="image/*" multiple style={{display:"none"}} onChange={e=>{if(e.target.files.length)addPhotos(e.target.files);e.target.value="";}}/>

        <Lbl>📎 파일 첨부 (선택)</Lbl>
        {(form.attachments||[]).length>0&&(
          <div style={{display:"flex",flexDirection:"column",gap:4,marginBottom:8}}>
            {(form.attachments||[]).map((att,i)=>(
              <div key={i} style={{display:"flex",alignItems:"center",gap:8,background:"#f5f5f5",borderRadius:7,padding:"6px 10px",border:"1px solid #eee"}}>
                <span style={{fontSize:15,flexShrink:0}}>{attachIcon(att.type)}</span>
                <span style={{flex:1,fontSize:12,color:"#444",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{att.name}</span>
                {att.size&&<span style={{fontSize:11,color:"#aaa",flexShrink:0}}>{fmtSize(att.size)}</span>}
                <button onClick={()=>f("attachments",(form.attachments||[]).filter((_,j)=>j!==i))}
                  style={{background:"none",border:"none",color:"#c0392b",cursor:"pointer",fontSize:16,flexShrink:0,padding:"0 2px"}}>✕</button>
              </div>
            ))}
          </div>
        )}
        <button onClick={()=>!uploading&&fileRef.current?.click()} style={{width:"100%",padding:"10px",border:"2px dashed #ddd",borderRadius:8,background:"#fafafa",fontSize:13,cursor:uploading?"default":"pointer",color:"#888",marginBottom:12}}>{uploading?"⟳ 업로드 중…":"📎 파일 선택 (PDF·엑셀·Word 등)"}</button>
        <input ref={fileRef} type="file" multiple style={{display:"none"}} onChange={e=>{if(e.target.files.length)addFiles(e.target.files);e.target.value="";}}/>
        </fieldset>
        </div>

        <div style={{flexShrink:0,borderTop:"1px solid #eee",padding:"10px 18px calc(12px + env(safe-area-inset-bottom))",background:"#fff"}}>
          {saveError&&<p role="alert" style={{fontSize:13,color:"#c0392b",margin:"0 0 8px"}}>{saveError}</p>}
          <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
            {draftStatus&&<button type="button" disabled={busy} onClick={()=>{if(window.confirm("작성 중인 초안을 삭제할까요?")){clearDraft();onClose();}}} style={{padding:"10px",border:0,background:"transparent",color:"#a3281e",cursor:"pointer"}}>초안 삭제</button>}
            <button onClick={closeEditor} disabled={busy} style={{flex:1,padding:"13px",border:"1px solid #ddd",borderRadius:10,background:"#fff",fontSize:15,cursor:"pointer",color:"#555"}}>닫기</button>
            <button onClick={saveEntry} disabled={busy||!entryTitle(form)} style={{flex:2,padding:"13px",border:"none",borderRadius:10,background:"#1a1a2e",color:"#fff",fontSize:15,fontWeight:700,cursor:"pointer"}}>{saving?"저장 중…":initial.id?"수정 완료":"저장"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  분류 관리 모달
// ══════════════════════════════════════════════════════════
function CatManageModal({cats,onSave,onClose}) {
  const [list,setList]       = useState(cats.map(c=>({...c})));
  const [editing,setEditing] = useState(null);
  const [newLabel,setNewLabel]= useState("");
  const [newIcon,setNewIcon]  = useState("◆");
  const [newColor,setNewColor]= useState("#2980b9");

  const upd=(id,k,v)=>setList(p=>p.map(c=>c.id===id?{...c,[k]:v}:c));
  const del=(id)=>{ if(list.length<=1){alert("최소 1개 필요");return;} if(!window.confirm("삭제 시 해당 분류 항목은 첫 번째 분류로 이동합니다."))return; setList(p=>p.filter(c=>c.id!==id)); };
  const add=()=>{ if(!newLabel.trim())return; setList(p=>[...p,{id:uid(),label:newLabel.trim(),icon:newIcon,color:newColor}]); setNewLabel("");setNewIcon("◆");setNewColor("#2980b9"); };

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",zIndex:400,display:"flex",alignItems:"flex-end",justifyContent:"center"}} onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} style={{background:"#fff",borderRadius:"16px 16px 0 0",padding:"20px 18px 36px",width:"100%",maxWidth:560,maxHeight:"88vh",overflowY:"auto",boxSizing:"border-box"}}>
        <div style={{width:40,height:4,background:"#ddd",borderRadius:2,margin:"0 auto 16px"}}/>
        <div style={{fontWeight:700,fontSize:16,color:"#1a1a2e",marginBottom:16}}>분류 관리</div>

        <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:20}}>
          {list.map(cat=>(
            <div key={cat.id} style={{border:"1px solid #eee",borderRadius:10,padding:"10px 12px",borderLeft:"4px solid "+cat.color,background:colorToBg(cat.color)+"44"}}>
              {editing===cat.id?(
                <div>
                  <div style={{marginBottom:8}}><Lbl>이름</Lbl><input value={cat.label} onChange={e=>upd(cat.id,"label",e.target.value)} style={{width:"100%",padding:"8px 10px",border:"1px solid #ddd",borderRadius:7,fontSize:14,boxSizing:"border-box"}}/></div>
                  <div style={{marginBottom:8}}><Lbl>아이콘</Lbl><div style={{display:"flex",flexWrap:"wrap",gap:5}}>{ICON_OPTIONS.map(ic=><button key={ic} onClick={()=>upd(cat.id,"icon",ic)} style={{width:34,height:34,border:cat.icon===ic?"2px solid "+cat.color:"1px solid #ddd",borderRadius:7,background:cat.icon===ic?colorToBg(cat.color):"#fff",fontSize:16,cursor:"pointer"}}>{ic}</button>)}</div></div>
                  <div style={{marginBottom:10}}><Lbl>색상</Lbl><div style={{display:"flex",gap:5,flexWrap:"wrap",alignItems:"center"}}>{COLOR_PRESETS.map(col=><div key={col} onClick={()=>upd(cat.id,"color",col)} style={{width:26,height:26,borderRadius:"50%",background:col,cursor:"pointer",border:cat.color===col?"3px solid #1a1a2e":"2px solid transparent"}}/>)}<input type="color" value={cat.color} onChange={e=>upd(cat.id,"color",e.target.value)} style={{width:26,height:26,border:"none",borderRadius:"50%",cursor:"pointer",padding:0}}/></div></div>
                  <button onClick={()=>setEditing(null)} style={{padding:"7px 16px",border:"none",borderRadius:7,background:"#1a1a2e",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer"}}>완료</button>
                </div>
              ):(
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <span style={{fontSize:18}}>{cat.icon}</span>
                  <span style={{flex:1,fontSize:14,fontWeight:600,color:cat.color}}>{cat.label}</span>
                  <button onClick={()=>setEditing(cat.id)} style={{padding:"5px 12px",border:"1px solid #ddd",borderRadius:6,background:"#fff",fontSize:12,cursor:"pointer",color:"#444"}}>수정</button>
                  <button onClick={()=>del(cat.id)} style={{padding:"5px 10px",border:"1px solid #fcc",borderRadius:6,background:"#fff",fontSize:12,cursor:"pointer",color:"#c0392b"}}>삭제</button>
                </div>
              )}
            </div>
          ))}
        </div>

        <div style={{border:"1px dashed #ccc",borderRadius:10,padding:"14px"}}>
          <div style={{fontWeight:700,fontSize:13,color:"#555",marginBottom:10}}>+ 새 분류 추가</div>
          <Lbl>이름</Lbl>
          <input value={newLabel} onChange={e=>setNewLabel(e.target.value)} placeholder="분류 이름" style={{width:"100%",padding:"9px 10px",border:"1px solid #ddd",borderRadius:7,fontSize:14,boxSizing:"border-box",marginBottom:10}}/>
          <Lbl>아이콘</Lbl>
          <div style={{display:"flex",flexWrap:"wrap",gap:5,marginBottom:10}}>{ICON_OPTIONS.map(ic=><button key={ic} onClick={()=>setNewIcon(ic)} style={{width:32,height:32,border:newIcon===ic?"2px solid #1a1a2e":"1px solid #ddd",borderRadius:7,background:newIcon===ic?"#e8e8f0":"#fff",fontSize:15,cursor:"pointer"}}>{ic}</button>)}</div>
          <Lbl>색상</Lbl>
          <div style={{display:"flex",gap:5,flexWrap:"wrap",alignItems:"center",marginBottom:14}}>{COLOR_PRESETS.map(col=><div key={col} onClick={()=>setNewColor(col)} style={{width:24,height:24,borderRadius:"50%",background:col,cursor:"pointer",border:newColor===col?"3px solid #1a1a2e":"2px solid transparent"}}/>)}<input type="color" value={newColor} onChange={e=>setNewColor(e.target.value)} style={{width:24,height:24,border:"none",borderRadius:"50%",cursor:"pointer",padding:0}}/></div>
          <button onClick={add} disabled={!newLabel.trim()} style={{width:"100%",padding:"11px",border:"none",borderRadius:9,background:newLabel.trim()?"#1a1a2e":"#ccc",color:"#fff",fontSize:14,fontWeight:700,cursor:newLabel.trim()?"pointer":"not-allowed"}}>추가</button>
        </div>

        <div style={{display:"flex",gap:10,marginTop:18}}>
          <button onClick={onClose} style={{flex:1,padding:"13px",border:"1px solid #ddd",borderRadius:10,background:"#fff",fontSize:15,cursor:"pointer",color:"#555"}}>취소</button>
          <button onClick={()=>{onSave(list);onClose();}} style={{flex:2,padding:"13px",border:"none",borderRadius:10,background:"#27ae60",color:"#fff",fontSize:15,fontWeight:700,cursor:"pointer"}}>저장</button>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  담당자 연락처 탭
// ══════════════════════════════════════════════════════════
// 담당자 탭 전용 저장 버튼 (상태 피드백 포함)
