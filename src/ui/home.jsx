// ══════════════════════════════════════════════════════════
//  홈 화면: 넓은 화면 사이드 메뉴, 이번 주 일정, 작은 달력
// ══════════════════════════════════════════════════════════
const WIDE_QUERY="(min-width: 900px)";
function useWide() {
  const [wide,setWide]=useState(()=>!!window.matchMedia&&window.matchMedia(WIDE_QUERY).matches);
  useEffect(()=>{
    if(!window.matchMedia) return;
    const media=window.matchMedia(WIDE_QUERY);
    const onChange=()=>setWide(media.matches);
    media.addEventListener("change",onChange);
    return ()=>media.removeEventListener("change",onChange);
  },[]);
  return wide;
}

function dayString(date) {
  return date.getFullYear()+"-"+pad(date.getMonth()+1)+"-"+pad(date.getDate());
}

// 이번 주(월~일)의 일정. 남은 할 일은 마감기한(없으면 기록일), 후속 조치는 마감기한,
// 메모와 끝난 할 일은 기록일에 놓는다. 저장 형식은 바꾸지 않는다.
function weekSchedule(entries, today) {
  const base=new Date(today+"T00:00:00");
  const monday=new Date(base);
  monday.setDate(base.getDate()-((base.getDay()+6)%7));
  const days=Array.from({length:7},(_,i)=>{
    const date=new Date(monday); date.setDate(monday.getDate()+i);
    return {date:dayString(date),label:"월화수목금토일"[i],day:date.getDate(),items:[]};
  });
  const byDate=new Map(days.map(d=>[d.date,d]));
  const add=(date,item)=>{ const day=byDate.get(date); if(day) day.items.push(item); };
  entries.forEach(entry=>{
    const openTask=isTask(entry)&&!entry.done;
    add(openTask&&entry.deadline?entry.deadline:recordDay(entry),{key:entry.id,type:openTask?"task":"record",text:entry.title,entry});
    (entry.followUps||[]).filter(a=>!a.done&&a.deadline&&(a.text||"").trim())
      .forEach(a=>add(a.deadline,{key:entry.id+":"+a.id,type:"task",text:a.text,entry}));
  });
  // 주말은 일정이 있거나 오늘일 때만 보인다
  return days.filter((d,i)=>i<5||d.items.length>0||d.date===today);
}

function weekItemStyle(item, cats) {
  if(item.type==="task") return {background:"#fbeec9",color:"#5c4200"};
  const label=cats.find(c=>c.id===item.entry.category)?.label||"";
  return label.includes("회의")?{background:"#dcefea",color:"#0c4435"}:{background:"#efeee8",color:"#20241f"};
}

function WeekStrip({entries,cats,wide,onOpen}) {
  const today=todayStr();
  const days=weekSchedule(entries,today);
  const chip=item=><button key={item.key} type="button" onClick={()=>onOpen(item.entry)} style={{display:"block",width:"100%",textAlign:"left",border:0,borderRadius:8,padding:"7px 9px",fontSize:12,lineHeight:1.45,cursor:"pointer",overflowWrap:"anywhere",fontFamily:"inherit",...weekItemStyle(item,cats)}}>{item.type==="task"?"☐ ":""}{item.text}</button>;
  return <section aria-label="이번 주 일정" style={{marginBottom:16}}>
    <h2 style={{margin:"0 0 8px",fontSize:15,color:"#173f35"}}>{"이번 주 · "+days[0].date.slice(5).replace("-",".")+" – "+days[days.length-1].date.slice(5).replace("-",".")}</h2>
    {wide?<div style={{display:"grid",gridTemplateColumns:"repeat("+days.length+",minmax(0,1fr))",gap:8}}>
      {days.map(d=><div key={d.date} style={{minHeight:104,background:d.date===today?"#fffaf0":"#fff",border:d.date===today?"2px solid #173f35":"1px solid #e8e6dd",borderRadius:12,padding:10,display:"flex",flexDirection:"column",gap:6}}>
        <strong style={{fontSize:13}}>{d.label+" "+d.day+(d.date===today?" · 오늘":"")}</strong>{d.items.map(chip)}
      </div>)}
    </div>:<div style={{background:"#fff",border:"1px solid #e8e6dd",borderRadius:12,overflow:"hidden"}}>
      {days.map(d=><div key={d.date} style={{display:"flex",gap:10,padding:"8px 10px",borderBottom:"1px solid #eeece5",background:d.date===today?"#fffaf0":"#fff"}}>
        <strong style={{width:40,flexShrink:0,fontSize:12,paddingTop:6,color:d.date===today?"#173f35":"#5a6158"}}>{d.label+" "+d.day}</strong>
        <div style={{flex:1,minWidth:0,display:"flex",flexDirection:"column",gap:5}}>{d.items.length?d.items.map(chip):<span style={{fontSize:12,color:"#5a6158",paddingTop:6}}>일정 없음</span>}</div>
      </div>)}
    </div>}
  </section>;
}

function MiniMonth({entries,cats,selectedDate,onSelectDate,onOpen}) {
  const today=todayStr();
  const [month,setMonth]=useState(()=>(selectedDate||today).slice(0,7));
  const [year,number]=month.split("-").map(Number);
  const first=new Date(year,number-1,1).getDay();
  const total=new Date(year,number,0).getDate();
  const used=new Set(entries.map(recordDay));
  const picked=selectedDate?entries.filter(e=>recordDay(e)===selectedDate).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)):[];
  const move=delta=>{setMonth(dayString(new Date(year,number-1+delta,1)).slice(0,7));onSelectDate("");};
  const arrow={width:32,height:32,border:0,borderRadius:8,background:"#f1efe7",cursor:"pointer"};
  return <section aria-label="작은 달력" style={{background:"#fff",border:"1px solid #e8e6dd",borderRadius:12,padding:14}}>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
      <button aria-label="작은 달력 이전 달" onClick={()=>move(-1)} style={arrow}>‹</button>
      <strong style={{fontSize:13}}>{year+"년 "+number+"월"}</strong>
      <button aria-label="작은 달력 다음 달" onClick={()=>move(1)} style={arrow}>›</button>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(7,minmax(0,1fr))",gap:3,textAlign:"center",fontSize:12}}>
      {["일","월","화","수","목","금","토"].map(w=><span key={w} style={{color:"#5a6158",padding:"2px 0"}}>{w}</span>)}
      {Array.from({length:first},(_,i)=><span key={"blank"+i}/>)}
      {Array.from({length:total},(_,i)=>{
        const date=month+"-"+pad(i+1);
        return <button key={date} aria-label={date+" 기록 보기"} aria-pressed={date===selectedDate} onClick={()=>onSelectDate(date===selectedDate?"":date)} style={{border:date===selectedDate?"2px solid #173f35":"2px solid transparent",borderRadius:7,padding:"4px 0",cursor:"pointer",fontSize:12,background:date===today?"#f2c14e":used.has(date)?"#dcefea":"transparent",fontWeight:date===today?800:400}}>{i+1}</button>;
      })}
    </div>
    {!selectedDate?<div style={{fontSize:11,color:"#5a6158",marginTop:8}}>색칠된 날은 기록이 있는 날 · 누르면 아래에 표시</div>
    :<div style={{marginTop:12,borderTop:"1px solid #eeece5",paddingTop:10}}>
      <div style={{fontSize:12,fontWeight:700,marginBottom:6}}>{fmtRecordDay(selectedDate)+" · "+picked.length+"건"}</div>
      {picked.length===0&&<div style={{fontSize:12,color:"#5a6158"}}>작성한 기록이 없습니다.</div>}
      <div style={{display:"flex",flexDirection:"column",gap:6,maxHeight:260,overflowY:"auto"}}>
        {picked.map(e=>{const cat=cats.find(c=>c.id===e.category);return <button key={e.id} type="button" onClick={()=>onOpen(e)} style={{display:"block",width:"100%",flexShrink:0,textAlign:"left",border:"1px solid #e8e6dd",borderRadius:8,background:"#fff",padding:"7px 9px",cursor:"pointer",fontFamily:"inherit"}}>
          <span style={{display:"flex",alignItems:"center",gap:5,fontSize:11,color:"#5a6158"}}><span aria-hidden="true" style={{width:8,height:8,borderRadius:2,background:cat?.color||"#888",flexShrink:0}}/>{cat?.label}</span>
          <span style={{display:"block",fontSize:13,fontWeight:700,color:"#173f35",overflowWrap:"anywhere"}}>{e.title}</span>
          <span style={{display:"block",fontSize:12,color:"#777",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{notePreview(e)}</span>
        </button>;})}
      </div>
    </div>}
  </section>;
}

function SideNav({tab,cats,catFilter,todoCount,syncLabel,onNew,onMeeting,onTab,onCalendar,onCategory,onSync,onMenu}) {
  const item=active=>({display:"flex",alignItems:"center",gap:8,width:"100%",minHeight:40,padding:"0 12px",border:0,borderRadius:9,textAlign:"left",cursor:"pointer",fontSize:14,fontFamily:"inherit",background:active?"#fff":"transparent",color:active?"#173f35":"#fff",fontWeight:active?700:400});
  return <aside style={{width:220,flexShrink:0,position:"sticky",top:0,height:"100vh",overflowY:"auto",boxSizing:"border-box",background:"#173f35",color:"#fff",padding:"20px 12px",display:"flex",flexDirection:"column",gap:4}}>
    <div style={{fontSize:18,fontWeight:700,padding:"0 12px 14px"}}>업무수첩</div>
    <button onClick={onNew} style={{minHeight:44,border:0,borderRadius:10,background:"#f2c14e",color:"#20241f",fontWeight:700,fontSize:14,cursor:"pointer"}}>+ 새 기록</button>
    <button onClick={onMeeting} style={{minHeight:42,border:"1px solid #6f9488",borderRadius:10,background:"transparent",color:"#fff",fontSize:14,cursor:"pointer",margin:"4px 0 12px"}}>회의내용 옮겨적기</button>
    <button aria-current={tab==="list"&&catFilter==="all"?"page":undefined} onClick={()=>onCategory("all")} style={item(tab==="list"&&catFilter==="all")}>홈 · 전체 기록</button>
    <button aria-current={tab==="actions"?"page":undefined} onClick={()=>onTab("actions")} style={item(tab==="actions")}><span style={{flex:1}}>할 일</span>{todoCount>0&&<span style={{background:"#c0392b",color:"#fff",borderRadius:10,padding:"1px 7px",fontSize:11}}>{todoCount}</span>}</button>
    <button aria-current={tab==="date"?"page":undefined} onClick={onCalendar} style={item(tab==="date")}>달력</button>
    <button aria-current={tab==="tag"?"page":undefined} onClick={()=>onTab("tag")} style={item(tab==="tag")}>태그</button>
    <button aria-current={tab==="contact"?"page":undefined} onClick={()=>onTab("contact")} style={item(tab==="contact")}>담당자</button>
    <div style={{fontSize:12,color:"#b9d0c9",padding:"14px 12px 2px"}}>분류</div>
    {cats.map(c=><button key={c.id} onClick={()=>onCategory(c.id)} style={{...item(tab==="list"&&catFilter===c.id),minHeight:32}}><span aria-hidden="true" style={{width:10,height:10,borderRadius:3,background:c.color,border:"1px solid #fff",flexShrink:0}}/>{c.label}</button>)}
    <div style={{marginTop:"auto",paddingTop:14,display:"flex",flexDirection:"column",gap:4}}>
      <button onClick={onSync} aria-label="저장 상태 및 동기화 진단 보기" style={item(false)}>{syncLabel}</button>
      <button onClick={onMenu} style={item(false)}>☰ 설정 · 엑셀 · 로그아웃</button>
    </div>
  </aside>;
}
