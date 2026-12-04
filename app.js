const services = [
 {id:"registration",name:"متطلبات تسجيل الطلاب",icon:"🎓",desc:"الوثائق والخطوات الأولية المطلوبة لإكمال تسجيل الطالب.",req:["المستمسكات الثبوتية للطالب (نسخ واضحة).","وثيقة أو تأييد دراسي حسب قناة القبول.","صور شخصية حديثة عند طلبها.","استمارة التسجيل والبيانات المطلوبة من شعبة التسجيل."]},
 {id:"authenticity",name:"صحة الصدور",icon:"📄",desc:"طلب تدقيق صحة صدور وثيقة أو كتاب رسمي.",req:["نسخة واضحة من الوثيقة أو الكتاب المراد تدقيقه.","رقم وتاريخ الوثيقة إن وجد.","اسم الجهة المصدرة.","معلومات مقدم الطلب ووسيلة التواصل."]},
 {id:"continuity",name:"تأييد استمرارية",icon:"🗓️",desc:"طلب كتاب تأييد يثبت استمرار الطالب بالدراسة.",req:["هوية الطالب الجامعية أو ما يثبت الشخصية.","الاسم الرباعي والقسم والمرحلة الدراسية.","الجهة الموجه إليها التأييد.","تحديد الغرض من طلب التأييد."]},
 {id:"grades",name:"تأييد درجات",icon:"📊",desc:"طلب تأييد أو نسخة درجات وفق ضوابط الكلية.",req:["هوية الطالب أو المستمسكات المطلوبة.","تحديد المرحلة أو المراحل الدراسية.","تحديد الجهة الموجه إليها الكتاب.","تسديد الرسوم إن كانت مقررة رسمياً."]},
 {id:"transfer",name:"النقل والاستضافة",icon:"🔁",desc:"استفسار أو تقديم طلب أولي للنقل أو الاستضافة.",req:["طلب رسمي يوضح نوع المعاملة.","المستمسكات والوثائق الدراسية المطلوبة.","موافقة الجهات المعنية حسب الضوابط.","أي مستندات إضافية تحددها شعبة التسجيل."]},
 {id:"graduation",name:"وثائق التخرج",icon:"🏅",desc:"طلب وثيقة تخرج أو متابعة إجراءات إصدارها.",req:["هوية الطالب أو مستمسك رسمي.","الاسم الكامل والقسم وسنة التخرج.","تحديد نوع الوثيقة واللغة المطلوبة.","إكمال براءة الذمة والمتطلبات التي تحددها الكلية."]}
];
const $ = s => document.querySelector(s);
const bookingsKey = "babil_demo_bookings_v3";
let selectedService = null;
let currentStudent = null;

// بيانات مصطنعة للاختبار فقط، ولا تمثل سجلات جامعة بابل أو أي جهة رسمية.
const demoStudents = {
 "20260001":{name:"طالب تجريبي أول",college:"كلية تكنولوجيا المعلومات",department:"قسم البرمجيات - المرحلة الثانية"},
 "20260002":{name:"طالب تجريبي ثانٍ",college:"كلية الهندسة",department:"قسم الهندسة المدنية - المرحلة الأولى"},
 "20260003":{name:"طالب تجريبي ثالث",college:"كلية العلوم",department:"قسم علوم الحياة - المرحلة الثالثة"}
};
const DEMO_CODE = "246810";

function getBookings(){
 try { const rows=JSON.parse(localStorage.getItem(bookingsKey)||"[]"); return Array.isArray(rows)?rows:[]; }
 catch { return []; }
}
function saveBookings(items){ localStorage.setItem(bookingsKey,JSON.stringify(items)); }
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function maskExam(value){const s=String(value||"");return s.length>4?"••••"+s.slice(-4):"••••";}
function formatDate(value){
 const d=new Date(value);
 return Number.isNaN(d.getTime())?"—":d.toLocaleString("ar-IQ",{dateStyle:"short",timeStyle:"short"});
}
function queueSequence(items,unit){
 return items.filter(x=>x.unit===unit).reduce((max,x)=>{
  const n=Number(String(x.number||"").match(/Q-(\d+)/)?.[1]||0);return Math.max(max,n);
 },0)+1;
}
function nextReference(items){
 const max=items.reduce((m,x)=>Math.max(m,Number(String(x.reference||"").match(/BBL-(\d+)/)?.[1]||0)),0);
 return "BBL-"+String(max+1).padStart(6,"0");
}
function renderStudentStatus(){
 const status=$("#studentStatus"),logout=$("#studentLogout");
 if(currentStudent){
  status.textContent=`مسجل: ${currentStudent.name}`;
  logout.hidden=false;$("#studentLoginOpen").textContent="حساب الطالب";
 } else {
  status.textContent="غير مسجل الدخول";logout.hidden=true;$("#studentLoginOpen").textContent="دخول الطالب";
 }
}
function renderServices(filter=""){
 const grid=$("#serviceGrid");grid.innerHTML="";
 const q=filter.trim().toLocaleLowerCase("ar");
 const filtered=services.filter(s=>([s.name,s.desc,...s.req].join(" ")).toLocaleLowerCase("ar").includes(q));
 if(!filtered.length){grid.innerHTML='<p class="muted">ماكو نتائج مطابقة للبحث. جرّب كلمة ثانية.</p>';return;}
 filtered.forEach(s=>{
  const card=document.createElement("article");card.className="service-card";
  card.innerHTML=`<div class="service-icon">${s.icon}</div><h3>${escapeHtml(s.name)}</h3><p>${escapeHtml(s.desc)}</p><div class="card-bottom"><span>متطلبات + حجز دور</span><button type="button" aria-label="تفاصيل ${escapeHtml(s.name)}">التفاصيل ←</button></div>`;
  card.querySelector("button").addEventListener("click",()=>openService(s.id));grid.appendChild(card);
 });
}
function showModal(id){$("#"+id).hidden=false;document.body.style.overflow="hidden";}
function hideModal(id){$("#"+id).hidden=true;document.body.style.overflow="";}
function openService(id){
 selectedService=services.find(s=>s.id===id);if(!selectedService)return;
 $("#modalTitle").textContent=selectedService.name;$("#modalDescription").textContent=selectedService.desc;
 const list=$("#requirementsList");list.innerHTML="";
 selectedService.req.forEach(r=>{const li=document.createElement("li");li.textContent=r;list.appendChild(li);});
 showModal("serviceModal");
}
function openBooking(){
 if(!currentStudent){
  hideModal("serviceModal");$("#studentLoginError").textContent="سجّل دخولك أولاً حتى تتمكن من الحجز.";
  showModal("studentLoginModal");return;
 }
 $("#bookingServiceName").textContent=selectedService?selectedService.name:"";
 $("#bookingConfirmation").hidden=true;$("#bookingForm").hidden=false;$("#bookingForm").reset();
 $("#bookingStudentInfo").textContent=`حساب اختبار: ${currentStudent.name} — ${currentStudent.college}`;
 $("#bookingDepartment").value=currentStudent.department;
 hideModal("serviceModal");showModal("bookingModal");
}
function book(e){
 e.preventDefault();
 if(!currentStudent){alert("يجب تسجيل دخول الطالب أولاً.");return;}
 const data=new FormData(e.currentTarget),bookings=getBookings();
 const unit=String(data.get("unit")||"").trim();
 if(!unit){alert("يرجى اختيار الجهة.");return;}
 const duplicate=bookings.find(x=>x.examNumber===currentStudent.examNumber&&x.unit===unit&&x.service===(selectedService?.name||"خدمة جامعية")&&["waiting","called"].includes(x.status));
 if(duplicate){
  $("#bookingForm").hidden=true;
  $("#bookingConfirmation").hidden=false;
  $("#bookingConfirmation").innerHTML=`<strong>${escapeHtml(duplicate.number)}</strong>لديك حجز فعّال مسبقاً لهذه المعاملة في الجهة نفسها.<br>رقم المتابعة: <b>${escapeHtml(duplicate.reference)}</b><br>الحالة: <b>${statusLabel(duplicate.status)}</b>`;
  return;
 }
 const number="Q-"+String(queueSequence(bookings,unit)).padStart(3,"0");
 const item={
  reference:nextReference(bookings),number,studentName:currentStudent.name,
  examNumber:currentStudent.examNumber,department:currentStudent.department,unit,
  service:selectedService?selectedService.name:"خدمة جامعية",status:"waiting",
  createdAt:new Date().toISOString()
 };
 bookings.push(item);saveBookings(bookings);
 const ahead=bookings.filter(x=>x.unit===unit&&x.status==="waiting"&&x.createdAt<item.createdAt).length;
 $("#bookingForm").hidden=true;
 const box=$("#bookingConfirmation");box.hidden=false;
 box.innerHTML=`<div class="ticket-success">✓ تم تسجيل الحجز التجريبي</div><strong>${escapeHtml(number)}</strong><div>رمز المتابعة: <b>${escapeHtml(item.reference)}</b></div><div>الجهة: <b>${escapeHtml(unit)}</b></div><div>عدد الأشخاص أمامك: <b>${ahead}</b></div><div>وقت الحجز: ${formatDate(item.createdAt)}</div><small>احتفظ برمز المتابعة BBL لمراجعة حالة الحجز لاحقاً.</small>`;
 renderAdminIfOpen();
}
function statusLabel(status){
 return status==="called"?"تم الاستدعاء":status==="done"?"مكتمل":status==="cancelled"?"ملغي":"بانتظار المراجعة";
}
function lookup(reference){
 const value=reference.trim().toUpperCase();
 if(!value)return "أدخل رمز المتابعة.";
 const bookings=getBookings();
 const matches=bookings.filter(x=>x.reference?.toUpperCase()===value);
 if(!matches.length){
  if(/^Q-\d+$/i.test(value))return "رقم الدور قد يتكرر بين الجهات. استخدم رمز المتابعة الكامل الذي يبدأ بـ BBL-.";
  return "لم نعثر على هذا الحجز. تأكد من رمز المتابعة.";
 }
 const item=matches[0];
 if(item.status==="called")return `الحجز <b>${escapeHtml(item.reference)}</b> — <b>تم استدعاء دورك</b>. الجهة: ${escapeHtml(item.unit)}.`;
 if(item.status==="done")return `الحجز <b>${escapeHtml(item.reference)}</b> — <b>مكتمل</b>.`;
 if(item.status==="cancelled")return `الحجز <b>${escapeHtml(item.reference)}</b> — <b>ملغي</b>.`;
 const ahead=bookings.filter(x=>x.unit===item.unit&&x.status==="waiting"&&new Date(x.createdAt)<new Date(item.createdAt)).length;
 return `رقم الدور <b>${escapeHtml(item.number)}</b> — الجهة: <b>${escapeHtml(item.unit)}</b> — الحالة: <b>بانتظار المراجعة</b> — أمامك <b>${ahead}</b> شخص.`;
}
function renderAdmin(){
 const all=getBookings(),unitFilter=$("#adminUnitFilter").value;
 const statusFilter=$("#adminStatusFilter")?.value||"all";
 const search=($("#adminSearch")?.value||"").trim().toLocaleLowerCase("ar");
 let items=unitFilter==="all"?all:all.filter(x=>x.unit===unitFilter);
 if(statusFilter!=="all")items=items.filter(x=>x.status===statusFilter);
 if(search)items=items.filter(x=>[x.reference,x.number,x.studentName,x.service,x.department,x.unit].join(" ").toLocaleLowerCase("ar").includes(search));
 $("#totalBookings").textContent=all.length;
 $("#waitingBookings").textContent=all.filter(x=>x.status==="waiting").length;
 $("#calledBookings").textContent=all.filter(x=>x.status==="called").length;
 $("#doneBookings").textContent=all.filter(x=>x.status==="done").length;
 const tbody=$("#adminTable");tbody.innerHTML="";
 if(!items.length){tbody.innerHTML='<tr><td colspan="9" class="empty-table">لا توجد حجوزات تطابق خيارات البحث.</td></tr>';return;}
 items.sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt));
 items.forEach(x=>{
  const tr=document.createElement("tr");
  const action=x.status==="waiting"?"استدعاء":x.status==="called"?"إكمال":"—";
  tr.innerHTML=`<td><b>${escapeHtml(x.reference||"—")}</b></td><td><b>${escapeHtml(x.number)}</b></td><td>${escapeHtml(x.unit||"غير محدد")}</td><td>${escapeHtml(x.studentName)}</td><td>${escapeHtml(x.service)}</td><td>${escapeHtml(x.department||"—")}</td><td>${escapeHtml(maskExam(x.examNumber))}</td><td><span class="status ${x.status}">${statusLabel(x.status)}</span></td><td><button class="table-action" ${["done","cancelled"].includes(x.status)?"disabled":""}>${action}</button></td>`;
  const button=tr.querySelector("button");
  button.addEventListener("click",()=>{
   const rows=getBookings(),target=rows.find(y=>y.reference===x.reference);
   if(!target)return;
   target.status=target.status==="waiting"?"called":"done";
   target.updatedAt=new Date().toISOString();saveBookings(rows);renderAdmin();
  });
  tbody.appendChild(tr);
 });
}
function renderAdminIfOpen(){if(!$("#adminPanel").hidden)renderAdmin();}
function exportCsv(){
 const rows=[["رمز المتابعة","رقم الدور","الجهة","اسم الطالب","المعاملة","القسم/المرحلة","الرقم الامتحاني (مخفي)","الحالة","وقت الحجز"],
 ...getBookings().map(x=>[x.reference,x.number,x.unit,x.studentName,x.service,x.department,maskExam(x.examNumber),statusLabel(x.status),formatDate(x.createdAt)])];
 const csv="\uFEFF"+rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\n");
 const blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="babil-bookings-demo.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$("#serviceSearch").addEventListener("input",e=>renderServices(e.target.value));
$("#bookFromModal").addEventListener("click",openBooking);
$("#bookingForm").addEventListener("submit",book);
$("#lookupForm").addEventListener("submit",e=>{e.preventDefault();$("#lookupResult").innerHTML=lookup($("#lookupNumber").value);});
$("#studentLoginOpen").addEventListener("click",()=>{$("#studentLoginError").textContent="";showModal("studentLoginModal");});
$("#studentLoginForm").addEventListener("submit",e=>{
 e.preventDefault();const d=new FormData(e.currentTarget);
 const exam=String(d.get("examNumber")||"").trim(),code=String(d.get("demoCode")||"").trim();
 const record=demoStudents[exam];
 if(!record||code!==DEMO_CODE){$("#studentLoginError").textContent="تعذر التحقق. راجع بيانات الاختبار التجريبية.";return;}
 currentStudent={examNumber:exam,...record};hideModal("studentLoginModal");renderStudentStatus();
});
$("#studentLogout").addEventListener("click",()=>{currentStudent=null;renderStudentStatus();});
$("#adminOpen").addEventListener("click",()=>{$("#adminError").textContent="";showModal("adminModal");});
$("#adminForm").addEventListener("submit",e=>{
 e.preventDefault();const d=new FormData(e.currentTarget);
 if(d.get("username")==="admin"&&d.get("password")==="babil123"){
  hideModal("adminModal");$("#adminPanel").hidden=false;renderAdmin();$("#adminPanel").scrollIntoView({behavior:"smooth"});
 } else $("#adminError").textContent="بيانات الدخول غير صحيحة.";
});
$("#adminLogout").addEventListener("click",()=>{$("#adminPanel").hidden=true;window.scrollTo({top:0,behavior:"smooth"});});
$("#nextQueue").addEventListener("click",()=>{
 const rows=getBookings(),unit=$("#adminUnitFilter").value;
 const next=rows.filter(x=>x.status==="waiting"&&(unit==="all"||x.unit===unit)).sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt))[0];
 if(!next){alert("لا توجد حجوزات بانتظار الاستدعاء في الجهة المحددة.");return;}
 next.status="called";next.updatedAt=new Date().toISOString();saveBookings(rows);renderAdmin();
});
$("#adminUnitFilter").addEventListener("change",renderAdmin);
$("#adminStatusFilter")?.addEventListener("change",renderAdmin);
$("#adminSearch")?.addEventListener("input",renderAdmin);
$("#exportCsv").addEventListener("click",exportCsv);
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>hideModal(b.dataset.close)));
document.querySelectorAll(".modal-backdrop").forEach(back=>back.addEventListener("click",e=>{if(e.target===back)hideModal(back.id);}));
document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll(".modal-backdrop:not([hidden])").forEach(m=>hideModal(m.id));});
renderServices();renderStudentStatus();
