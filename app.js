import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = id => document.getElementById(id);
const NUMBERS = [20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const CENTER=500, R={bull:19,outerBull:48,trebleIn:322,trebleOut:350,doubleIn:455,doubleOut:483};
let user=null, activeSession=null, throws=[], selectedTab="practice", currentMode="board", currentDetail=null;

const ringLabel = r => ({single_inner:"Inner single",single_outer:"Outer single",double:"Double",treble:"Treble",outer_bull:"Outer bull",bullseye:"Bullseye",miss:"Miss"})[r]||r;
const segmentScore = (segment,ring) => ring==="double"?segment*2:ring==="treble"?segment*3:ring==="outer_bull"?25:ring==="bullseye"?50:ring==="miss"?0:segment;
function polar(radius,angle){const a=(angle-90)*Math.PI/180;return [CENTER+radius*Math.cos(a),CENTER+radius*Math.sin(a)]}
function sectorPath(r1,r2,start,end){const p1=polar(r2,start),p2=polar(r2,end),p3=polar(r1,end),p4=polar(r1,start);return `M${p1[0]},${p1[1]} A${r2},${r2} 0 0 1 ${p2[0]},${p2[1]} L${p3[0]},${p3[1]} A${r1},${r1} 0 0 0 ${p4[0]},${p4[1]} Z`}
function drawBoard(svg, points=[], interactive=false){
  const pieces=[];
  pieces.push(`<circle cx="500" cy="500" r="492" fill="#111"/>`);
  for(let i=0;i<20;i++){
    const start=i*18-9,end=start+18, n=NUMBERS[i], even=i%2===0;
    const outer=even?"#202522":"#e7dfc8", inner=even?"#d7d0bb":"#202522";
    pieces.push(`<path d="${sectorPath(R.outerBull,R.trebleIn,start,end)}" fill="${inner}" stroke="#111" stroke-width="3"/>`);
    pieces.push(`<path d="${sectorPath(R.trebleOut,R.doubleIn,start,end)}" fill="${outer}" stroke="#111" stroke-width="3"/>`);
    pieces.push(`<path d="${sectorPath(R.trebleIn,R.trebleOut,start,end)}" fill="${even?"#b53e35":"#25824e"}" stroke="#111" stroke-width="3"/>`);
    pieces.push(`<path d="${sectorPath(R.doubleIn,R.doubleOut,start,end)}" fill="${even?"#b53e35":"#25824e"}" stroke="#111" stroke-width="3"/>`);
    const [tx,ty]=polar(480,(start+end)/2);
    pieces.push(`<text x="${tx}" y="${ty}" fill="#f4f0e4" font-size="43" font-weight="700" text-anchor="middle" dominant-baseline="middle">${n}</text>`);
  }
  pieces.push(`<circle cx="500" cy="500" r="${R.outerBull}" fill="#25824e" stroke="#111" stroke-width="4"/>`);
  pieces.push(`<circle cx="500" cy="500" r="${R.bull}" fill="#b53e35" stroke="#111" stroke-width="4"/>`);
  pieces.push(`<circle cx="500" cy="500" r="${R.doubleOut}" fill="none" stroke="#111" stroke-width="5"/>`);
  for(const p of points){if(p.x_norm==null||p.y_norm==null)continue;const x=p.x_norm*1000,y=p.y_norm*1000;pieces.push(`<circle cx="${x}" cy="${y}" r="13" fill="#f6d66b" stroke="#171717" stroke-width="5" opacity=".92"/>`)}
  svg.innerHTML=pieces.join("");
  svg.classList.toggle("interactive",interactive);
}
function locate(x,y){
  const dx=x-CENTER,dy=y-CENTER,rad=Math.hypot(dx,dy);
  if(rad>R.doubleOut)return {segment:null,ring:"miss",score:0,x_norm:x/1000,y_norm:y/1000};
  if(rad<=R.bull)return {segment:null,ring:"bullseye",score:50,x_norm:x/1000,y_norm:y/1000};
  if(rad<=R.outerBull)return {segment:null,ring:"outer_bull",score:25,x_norm:x/1000,y_norm:y/1000};
  let angle=(Math.atan2(dx,-dy)*180/Math.PI+360)%360;
  const index=Math.floor(((angle+9)%360)/18),segment=NUMBERS[index];
  let ring="single_inner";
  if(rad>=R.doubleIn&&rad<=R.doubleOut)ring="double";
  else if(rad>=R.trebleIn&&rad<=R.trebleOut)ring="treble";
  else if(rad>R.trebleOut)ring="single_outer";
  return {segment,ring,score:segmentScore(segment,ring),x_norm:x/1000,y_norm:y/1000};
}
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2300)}
function setMessage(id,msg){$(id).textContent=msg||""}
function showApp(){ $("authView").classList.add("hidden");$("appView").classList.remove("hidden");$("signoutBtn").classList.remove("hidden");loadHistory()}
function showAuth(){ $("authView").classList.remove("hidden");$("appView").classList.add("hidden");$("signoutBtn").classList.add("hidden")}
function populateSelects(){
  $("intendedTarget").innerHTML='<option value="">No target / free practice</option>'+Array.from({length:20},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join("")+'<option value="25">Outer bull</option><option value="50">Bullseye</option>';
  $("manualSegment").innerHTML=Array.from({length:20},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join("");
}
function switchTab(tab){
  selectedTab=tab;
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));
  $("practiceTab").classList.toggle("hidden",tab!=="practice");$("historyTab").classList.toggle("hidden",tab!=="history");
}
function switchMode(mode){
  currentMode=mode;$("boardMode").classList.toggle("hidden",mode!=="board");$("manualMode").classList.toggle("hidden",mode!=="manual");
  $("boardModeBtn").classList.toggle("selected",mode==="board");$("manualModeBtn").classList.toggle("selected",mode==="manual");
}
function updateSessionUI(){
  const n=throws.length,score=throws.reduce((s,t)=>s+t.score,0),planned=activeSession?.planned_darts||30;
  $("progressText").textContent=`${n} / ${planned} darts recorded`;$("progressBar").style.width=`${Math.min(100,n/planned*100)}%`;
  $("sessionScore").textContent=score;$("perDart").textContent=n?(score/n).toFixed(1):"0.0";$("threeDart").textContent=n?(score/n*3).toFixed(1):"0.0";
  $("undoBtn").disabled=n===0;
  drawBoard($("dartboard"),throws.filter(t=>t.x_norm!=null),true);
}
async function startSession(){
  const name=$("sessionName").value.trim()||"Practice session",planned=Number($("plannedDarts").value);
  if(!Number.isInteger(planned)||planned<1||planned>300){toast("Choose between 1 and 300 darts.");return}
  const target=$("intendedTarget").value;
  const {data,error}=await supabase.from("sessions").insert({user_id:user.id,name,planned_darts:planned,intended_segment:target?Number(target):null,status:"in_progress"}).select().single();
  if(error){toast(error.message);return}
  activeSession=data;throws=[];$("setupPanel").classList.add("hidden");$("activePanel").classList.remove("hidden");$("activeSessionTitle").textContent=name;$("lastThrow").textContent="Not recorded yet";setMessage("practiceMessage","");updateSessionUI();
}
async function saveThrow(result,method){
  if(!activeSession)return;
  const number=throws.length+1;
  const intended=$("intendedTarget").value;
  const row={session_id:activeSession.id,throw_number:number,x_norm:result.x_norm??null,y_norm:result.y_norm??null,segment:result.segment,ring:result.ring,score:result.score,input_method:method,intended_segment:intended?Number(intended):null};
  const {data,error}=await supabase.from("throws").insert(row).select().single();
  if(error){toast("Could not save dart: "+error.message);return}
  throws.push(data);$("lastThrow").textContent=`${result.segment??(result.ring==="bullseye"?"Bullseye":result.ring==="outer_bull"?"Outer bull":"Miss")} · ${ringLabel(result.ring)} · ${result.score} points`;
  updateSessionUI();
  if(throws.length===(activeSession.planned_darts))toast("Planned darts recorded. Finish the session when ready.");
}
async function undoThrow(){
  const last=throws[throws.length-1];if(!last)return;
  const {error}=await supabase.from("throws").delete().eq("id",last.id);
  if(error){toast(error.message);return}
  throws.pop();$("lastThrow").textContent=throws.length?`${throws.at(-1).segment??ringLabel(throws.at(-1).ring)} · ${throws.at(-1).score} points`:"Not recorded yet";updateSessionUI();
}
async function finishSession(){
  if(!activeSession)return;
  if(!confirm(`Finish this session with ${throws.length} darts recorded?`))return;
  const {error}=await supabase.from("sessions").update({status:"completed",completed_at:new Date().toISOString()}).eq("id",activeSession.id);
  if(error){toast(error.message);return}
  activeSession=null;throws=[];$("activePanel").classList.add("hidden");$("setupPanel").classList.remove("hidden");$("intendedTarget").value="";toast("Session saved.");loadHistory();
}
async function cancelSession(){
  if(!activeSession)return;
  if(!confirm("Delete this session and all its throws?"))return;
  const {error}=await supabase.from("sessions").delete().eq("id",activeSession.id);
  if(error){toast(error.message);return}
  activeSession=null;throws=[];$("activePanel").classList.add("hidden");$("setupPanel").classList.remove("hidden");toast("Session cancelled.");loadHistory();
}
async function loadHistory(){
  const {data,error}=await supabase.from("sessions").select("id,name,session_date,planned_darts,status").order("session_date",{ascending:false}).limit(50);
  if(error){$("historyList").innerHTML=`<p class="muted">${escapeHtml(error.message)}</p>`;return}
  if(!data.length){$("historyList").innerHTML='<p class="muted">No sessions yet. Start your first practice session.</p>';return}
  $("historyList").innerHTML=data.map(s=>`<button class="history-item" data-id="${s.id}"><span><strong>${escapeHtml(s.name||"Practice session")}</strong><small>${new Date(s.session_date).toLocaleString()} · ${s.status==="completed"?"Completed":"In progress"}</small></span><span>Open →</span></button>`).join("");
  $("historyList").querySelectorAll("[data-id]").forEach(b=>b.addEventListener("click",()=>openDetail(b.dataset.id)));
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function openDetail(id){
  const {data:session,error}=await supabase.from("sessions").select("*").eq("id",id).single();if(error){toast(error.message);return}
  const {data:rows,error:e}=await supabase.from("throws").select("*").eq("session_id",id).order("throw_number");if(e){toast(e.message);return}
  currentDetail={session,throws:rows};const total=rows.length,score=rows.reduce((a,t)=>a+t.score,0);
  $("detailTitle").textContent=session.name||"Session results";$("detailMeta").textContent=`${new Date(session.session_date).toLocaleString()} · ${total} of ${session.planned_darts} darts`;
  $("detailStats").innerHTML=[["Darts",total],["Total score",score],["3-dart avg.",total?(score/total*3).toFixed(1):"0.0"]].map(([l,v])=>`<div class="stat"><span>${l}</span><strong>${v}</strong></div>`).join("");
  drawBoard($("resultBoard"),rows.filter(t=>t.x_norm!=null));
  const counts={};rows.forEach(t=>{const key=t.ring==="miss"?"Miss":t.ring==="outer_bull"?"Outer bull":t.ring==="bullseye"?"Bullseye":`${t.ring==="single_inner"?"Inner single":t.ring==="single_outer"?"Outer single":ringLabel(t.ring)} ${t.segment}`;counts[key]=(counts[key]||0)+1});
  $("distributionText").innerHTML=`<strong>${rows.filter(t=>t.x_norm!=null).length} visual positions plotted</strong><ul>${Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<li>${escapeHtml(k)}: ${v}</li>`).join("")}</ul>`;
  $("detailPanel").classList.remove("hidden");$("detailPanel").scrollIntoView({behavior:"smooth",block:"start"});
}
function makeReport(){
  const {session,throws:rows}=currentDetail,total=rows.length,score=rows.reduce((s,t)=>s+t.score,0);
  const count={};rows.forEach(t=>count[t.ring]=(count[t.ring]||0)+1);
  return [`DART TRACKER SESSION REPORT`,`Name: ${session.name||"Practice session"}`,`Date: ${new Date(session.session_date).toISOString()}`,`Status: ${session.status}`,`Darts recorded: ${total}`,`Total score: ${score}`,`Average per dart: ${total?(score/total).toFixed(2):"0.00"}`,`Three-dart average: ${total?(score/total*3).toFixed(2):"0.00"}`,`Ring counts: ${JSON.stringify(count)}`,"","Individual throws:",...rows.map(t=>`${t.throw_number}. ${t.segment??(t.ring==="bullseye"?"Bullseye":t.ring==="outer_bull"?"Outer bull":"Miss")} | ${t.ring} | ${t.score} points | target: ${t.intended_segment??"not set"} | x: ${t.x_norm??""} | y: ${t.y_norm??""} | input: ${t.input_method}`)].join("\n");
}
async function copyReport(){if(!currentDetail)return;try{await navigator.clipboard.writeText(makeReport());setMessage("exportMessage","Report copied. Paste it into ChatGPT for analysis.");}catch{setMessage("exportMessage","Clipboard unavailable. Try CSV export instead.")}}
function downloadCSV(){
  if(!currentDetail)return;const rows=currentDetail.throws,headers=["throw_number","x_norm","y_norm","segment","ring","score","intended_segment","input_method"];
  const csv=[headers.join(","),...rows.map(t=>headers.map(h=>t[h]??"").join(","))].join("\n");
  const blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`dart-session-${currentDetail.session.id}.csv`;a.click();URL.revokeObjectURL(url);
}
async function auth(action){
  const email=$("email").value.trim(),password=$("password").value;
  if(!email||!password){setMessage("authMessage","Enter your email and password.");return}
  setMessage("authMessage","Please wait…");
  const result=action==="login"?await supabase.auth.signInWithPassword({email,password}):await supabase.auth.signUp({email,password,options:{emailRedirectTo:location.href}});
  if(result.error){setMessage("authMessage",result.error.message);return}
  if(action==="signup"&&!result.data.session){setMessage("authMessage","Account created. Check your email to confirm, then sign in.");return}
  user=result.data.user;showApp();
}
$("loginBtn").addEventListener("click",()=>auth("login"));$("signupBtn").addEventListener("click",()=>auth("signup"));
$("signoutBtn").addEventListener("click",async()=>{await supabase.auth.signOut();user=null;showAuth()});
$("startSessionBtn").addEventListener("click",startSession);$("undoBtn").addEventListener("click",undoThrow);$("finishBtn").addEventListener("click",finishSession);$("cancelBtn").addEventListener("click",cancelSession);
$("boardModeBtn").addEventListener("click",()=>switchMode("board"));$("manualModeBtn").addEventListener("click",()=>switchMode("manual"));
$("manualSaveBtn").addEventListener("click",()=>{const ring=$("manualRing").value,segment=["outer_bull","bullseye","miss"].includes(ring)?null:Number($("manualSegment").value);saveThrow({segment,ring,score:segmentScore(segment,ring)}, "manual")});
$("dartboard").addEventListener("pointerdown",e=>{if(!activeSession||currentMode!=="board")return;const svg=e.currentTarget,pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const p=pt.matrixTransform(svg.getScreenCTM().inverse());saveThrow(locate(p.x,p.y),"board")});
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.tab)));
$("refreshHistoryBtn").addEventListener("click",loadHistory);$("closeDetailBtn").addEventListener("click",()=>$("detailPanel").classList.add("hidden"));
$("copyReportBtn").addEventListener("click",copyReport);$("csvBtn").addEventListener("click",downloadCSV);
populateSelects();drawBoard($("dartboard"),[],true);drawBoard($("resultBoard"),[]);
supabase.auth.getSession().then(({data})=>{if(data.session){user=data.session.user;showApp()}else showAuth()});
supabase.auth.onAuthStateChange((_event,session)=>{if(session){user=session.user;showApp()}});
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
