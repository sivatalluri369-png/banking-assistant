const schemas={
atm:{title:"ATM Inspection",intro:"Inspection particulars",fields:[
["atmLocation","ATM location / address","text",true],["atmId","ATM ID","text"],["inspectionDate","Date of inspection","date",true],["vendor","Service provider / vendor","text"],["cleanliness","Cleanliness","select",true,["Satisfactory","Needs improvement","Unsatisfactory"]],["door","ATM room door / lock","select",false,["Satisfactory","Defective","Not opening properly"]],["lighting","Lighting","select",true,["Adequate","Inadequate","Not working"]],["ac","Air conditioning","select",false,["Working","Not working","Not provided"]],["security","Security guard / CCTV","select",false,["Available and working","Partially available","Not available","Not verified"]],["cash","Cash availability / machine status","select",false,["Normal","Cash not available","Machine not operational","Not verified"]],["observations","Detailed observations","textarea",true],["action","Action required / recommendation","textarea"]]},
loan:{title:"Loan Inspection",intro:"Borrower and facility details",fields:[
["borrower","Borrower / entity name","text",true],["account","Loan account number (dummy only)","text"],["facility","Facility / loan type","text"],["inspectionDate","Date of inspection","date",true],["address","Business / unit address","textarea"],["activity","Nature of business / activity","textarea",true],["operations","Business operations","select",false,["Running normally","Partially operational","Not operational","Closed / shifted"]],["stock","Stock / inventory position","textarea"],["receivables","Book debts / receivables position","textarea"],["security","Primary / collateral security observations","textarea"],["insurance","Insurance status","select",false,["Valid","Expired","Not verified","Not applicable"]],["observations","Inspection findings","textarea",true],["recommendation","Recommendation / follow-up","textarea"]]},
edd:{title:"Enhanced Due Diligence (EDD)",intro:"Customer profile and review",fields:[
["customer","Customer name (dummy only)","text",true],["customerId","Customer ID / reference (dummy only)","text"],["reviewDate","Review date","date",true],["occupation","Occupation / nature of business","textarea",true],["relationship","Nature and purpose of banking relationship","textarea"],["expected","Expected account activity / transaction profile","textarea"],["observed","Observed transaction pattern","textarea",true],["source","Source of funds / wealth information","textarea"],["deviation","Unusual activity / deviations observed","textarea"],["risk","Risk observations","select",true,["Low","Medium","High","Pending assessment"]],["documents","Documents / information reviewed","textarea"],["conclusion","Review conclusion and recommended action","textarea",true]]},
pension:{title:"Pension Disbursement Letter",intro:"Letter particulars",fields:[
["authority","To: Pension Disbursing Authority","text",true],["branch","Bank branch name","text",true],["date","Letter date","date",true],["pensioner","Name of pensioner","text",true],["ppo","PPO number / reference","text"],["loanType","Loan facility sanctioned","text",true],["loanAmount","Loan amount (₹)","number",true],["sanctionDate","Loan sanction date","date"],["account","Loan account reference (dummy only)","text"],["request","Specific request / remarks","textarea"],["signatory","Authorised signatory designation","text"]]}
};

let current="atm", currentValues={};

const $=s=>document.querySelector(s);

function today(){return new Date().toISOString().slice(0,10)}

function openForm(key){
current=key;
currentReportId=null;
const sc=schemas[key];
currentValues={};
  inspectionPhotos=[];
renderPhotoPreviews();
$("#formTitle").textContent=sc.title;
$("#fields").innerHTML=`<h3 class="groupTitle">${sc.intro}</h3>`+sc.fields.map(f=>fieldHTML(f)).join("");
$("#editor").classList.add("open");
$("#editor").setAttribute("aria-hidden","false");
$("#progressBar").style.width="0";
$("#fields").querySelectorAll("input,select,textarea").forEach(el=>{
el.addEventListener("input",updateProgress);
el.addEventListener("change",updateProgress)
});
updateProgress()
}

function fieldHTML(f){
let [id,label,type,required,opts]=f;
let req=required?' <span style="color:#bd4b42">*</span>':'';
let control=type==="select"
?`<select id="${id}"><option value="">Select…</option>${opts.map(o=>`<option>${o}</option>`).join("")}</select>`
:type==="textarea"
?`<textarea id="${id}" placeholder="Enter ${label.toLowerCase()}…"></textarea>`
:`<input id="${id}" type="${type}" ${type==="date"?'':`placeholder="Enter ${label.toLowerCase()}…"`} ${type==="number"?'min="0" step="0.01"':''}>`;
return `<div class="field"><label for="${id}">${label}${req}</label>${control}</div>`
}

function updateProgress(){
let els=[...$("#fields").querySelectorAll("input,select,textarea")];
let filled=els.filter(e=>e.value.trim()).length;
$("#progressBar").style.width=(filled/els.length*100)+"%"
}

function collect(){
let v={};
schemas[current].fields.forEach(f=>v[f[0]]=$("#"+f[0]).value.trim());
return v
}

function readableDate(s){
if(!s)return "—";
let d=new Date(s+"T00:00:00");
return d.toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"})
}

function saveDraft(){
let values=collect();
let required=schemas[current].fields.filter(f=>f[3]);
let missing=required.filter(f=>!values[f[0]]);
if(missing.length){
toast("Please complete required fields: "+missing.map(f=>f[1]).slice(0,2).join(", "));
return
}
let drafts=JSON.parse(localStorage.getItem("bwaDrafts")||"[]");
drafts.unshift({id:Date.now(),key:current,title:schemas[current].title,when:new Date().toLocaleString(),values});
localStorage.setItem("bwaDrafts",JSON.stringify(drafts.slice(0,20)));
renderDrafts();
toast("Draft saved on this device")
}

function renderDrafts(){
let d=JSON.parse(localStorage.getItem("bwaDrafts")||"[]");
$("#drafts").innerHTML=d.length
?d.map(x=>`<div class="draft"><span><b>${x.title}</b><small>${x.when}</small></span><button class="linkbtn" data-open="${x.id}">Open</button></div>`).join("")
:'<div class="empty">No saved drafts yet. Start with a template above.</div>';

$("#drafts").querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>{
let x=d.find(y=>y.id==b.dataset.open);
openForm(x.key);
Object.entries(x.values).forEach(([k,v])=>{
let el=$("#"+k);
if(el)el.value=v
});
updateProgress()
})
}

function esc(s){
return String(s||"—").replace(/[&<>"']/g,c=>({
"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[c]))
}

function buildPDF(kind){
let values=collect(),sc=schemas[current];
let required=sc.fields.filter(f=>f[3]);
let missing=required.filter(f=>!values[f[0]]);
if(missing.length){
toast("Complete required fields before generating PDF");
return
}

let rows=sc.fields.map(f=>`<tr><th>${esc(f[1])}</th><td>${esc(values[f[0]]||"—").replace(/\n/g,"<br>")}</td></tr>`).join("");
let heading=kind==="questionnaire"?"QUESTIONNAIRE & RESPONSE SHEET":sc.title.toUpperCase();
let content=kind==="questionnaire"
?`<h1>${heading}</h1><p class="subhead">${esc(sc.title)} · Generated ${new Date().toLocaleString("en-IN")}</p><table>${rows}</table>`
:professional(sc,values,rows);

let html=`<!doctype html><html><head><meta charset="utf-8"><title>${esc(sc.title)}</title><style>
@page{size:A4;margin:18mm}
body{font:11pt Arial,sans-serif;color:#172b3d}
header{border-bottom:3px solid #183d5d;padding-bottom:12px;margin-bottom:22px}
.brand{font-size:10pt;letter-spacing:1px;color:#43627c;font-weight:bold}
h1{font-size:17pt;color:#163b5b;margin:12px 0 6px}
.subhead{font-size:9pt;color:#657789;margin-bottom:20px}
table{width:100%;border-collapse:collapse;margin-top:14px}
th,td{border:1px solid #cbd5de;padding:8px;text-align:left;vertical-align:top;font-size:9.5pt;line-height:1.45}
th{width:32%;background:#f0f4f7;color:#263f55}
.para{font-size:11pt;line-height:1.75;text-align:justify}
.sign{margin-top:50px;display:flex;justify-content:space-between}
.muted{color:#647789;font-size:9pt}
.disclaimer{margin-top:26px;border-top:1px solid #d6dee5;padding-top:8px;font-size:8pt;color:#758391}
</style></head><body>
<header><div class="brand">BANKING WORK ASSISTANT · PERSONAL DRAFT</div></header>
${content}
${buildPhotoHTML()}
<div class="disclaimer">Draft generated from information entered by the user. Verify all details and obtain required approvals before official use. This prototype is not an official bank system.</div>
</body></html>`;

showPDFPreview(html,sc.title)
}

function showPDFPreview(html,title){
let old=document.getElementById("pdfPreview");
if(old)old.remove();

const wrap=document.createElement("div");
wrap.id="pdfPreview";
wrap.className="pdf-preview";
wrap.innerHTML=`<div class="pdf-toolbar">
<button type="button" class="pdf-close" id="pdfClose">Close</button>
<strong>${esc(title)}</strong>
<button type="button" class="pdf-print" id="pdfPrint">Print / Save PDF</button>
</div>
<iframe title="PDF document preview" id="pdfFrame"></iframe>
<p class="pdf-help">On iPhone, tap Print / Save PDF. In the iOS print screen, open the preview and use Share → Save to Files or another app.</p>`;

document.body.appendChild(wrap);
const frame=wrap.querySelector("#pdfFrame");
frame.srcdoc=html;

wrap.querySelector("#pdfClose").onclick=()=>wrap.remove();

wrap.querySelector("#pdfPrint").onclick=()=>{
try{
frame.contentWindow.focus();
frame.contentWindow.print()
}catch(e){
toast("Printing is unavailable in this browser. Try Safari.")
}
}
}

function professional(sc,v,rows){
if(current==="pension"){
let amt=Number(v.loanAmount||0).toLocaleString("en-IN");
return `<h1>REQUEST REGARDING PENSION DISBURSEMENT</h1>
<p class="muted">Date: ${readableDate(v.date)}</p>
<p class="para">To,<br>${esc(v.authority)}<br><br>
<b>Subject: Request not to transfer pension disbursement without obtaining No Objection Certificate from the lending bank</b></p>
<p class="para">Sir/Madam,</p>
<p class="para">This is to inform you that our branch, <b>${esc(v.branch)}</b>, has sanctioned a loan facility of <b>₹${esc(amt)}</b> to the pensioner, <b>${esc(v.pensioner)}</b>${v.ppo?`, PPO reference ${esc(v.ppo)}`:""}. The facility details are mentioned below.</p>
<table>
<tr><th>Pensioner name</th><td>${esc(v.pensioner)}</td></tr>
<tr><th>PPO reference</th><td>${esc(v.ppo)}</td></tr>
<tr><th>Loan facility</th><td>${esc(v.loanType)}</td></tr>
<tr><th>Loan amount</th><td>₹${esc(amt)}</td></tr>
<tr><th>Loan account reference</th><td>${esc(v.account)}</td></tr>
</table>
<p class="para">In view of the outstanding lending relationship, we request you not to transfer or change the pension disbursement arrangement without obtaining a No Objection Certificate from our bank, subject to applicable rules and directions. ${esc(v.request)}</p>
<p class="para">Your cooperation in this regard is requested.</p>
<p class="para">Yours faithfully,</p>
<div class="sign"><span>Branch Manager<br>${esc(v.branch)}</span><span>${esc(v.signatory||"Authorised Signatory")}</span></div>`
}

let intro=current==="atm"
?`An inspection of the ATM located at <b>${esc(v.atmLocation)}</b> was carried out on <b>${readableDate(v.inspectionDate)}</b>.`
:current==="loan"
?`An inspection of the loan borrower / business of <b>${esc(v.borrower)}</b> was carried out on <b>${readableDate(v.inspectionDate)}</b>.`
:`An Enhanced Due Diligence review in respect of <b>${esc(v.customer)}</b> was undertaken on <b>${readableDate(v.reviewDate)}</b>.`;

let obs=current==="atm"?v.observations:current==="loan"?v.observations:v.conclusion;

return `<h1>${esc(sc.title).toUpperCase()}</h1>
<p class="subhead">Date: ${readableDate(v.inspectionDate||v.reviewDate)}</p>
<p class="para">${intro}</p>
<p class="para">${current==="atm"?"The physical condition and availability of facilities were reviewed.":current==="loan"?"The business activity, operational status and available security-related information were reviewed.":"The customer profile, expected activity and observed transaction pattern were reviewed based on the information recorded."}</p>
<h3>Observations and findings</h3>
<p class="para">${esc(obs).replace(/\n/g,"<br>")}</p>
${v.recommendation||v.action?`<h3>Recommendation / action required</h3><p class="para">${esc(v.recommendation||v.action)}</p>`:""}
<h3>Inspection / review details</h3>
<table>${rows}</table>
<div class="sign"><span>Prepared by: ____________________</span><span>Verified by: ____________________</span></div>`
}

function toast(t){
let el=$("#toast");
el.textContent=t;
el.classList.add("show");
setTimeout(()=>el.classList.remove("show"),2600)
}

document.querySelectorAll(".template").forEach(b=>b.onclick=()=>openForm(b.dataset.form));

$("#close").onclick=()=>{
$("#editor").classList.remove("open");
$("#editor").setAttribute("aria-hidden","true")
};

$("#saveDraft").onclick=saveDraft;
$("#makeQuestionnaire").onclick=()=>buildPDF("questionnaire");
$("#makeReport").onclick=()=>buildPDF("report");

function reportTitle(key,values){
const candidates={
atm:["atmLocation"],
loan:["borrower"],
edd:["customer"],
pension:["pensioner"]
};
return (candidates[key]||[]).map(k=>values[k]).find(Boolean)||schemas[key].title
}

function saveCompletedReport(){
const values=collect(),sc=schemas[current];
const missing=sc.fields.filter(f=>f[3]&&!values[f[0]]);
if(missing.length){
toast("Complete required fields before saving the report");
return
}

let reports=JSON.parse(localStorage.getItem("bwaReports")||"[]");
const record={
id:currentReportId||Date.now(),
key:current,
title:sc.title,
subject:reportTitle(current,values),
savedAt:new Date().toISOString(),
values,
photos:inspectionPhotos
};

if(currentReportId){
const idx=reports.findIndex(r=>String(r.id)===String(currentReportId));
if(idx>=0)reports[idx]=record;
else reports.unshift(record)
}else{
reports.unshift(record)
}

localStorage.setItem("bwaReports",JSON.stringify(reports.slice(0,300)));
currentReportId=record.id;
renderSavedReports();
toast("Report saved on this device")
}

function renderSavedReports(filter=""){
const reports=JSON.parse(localStorage.getItem("bwaReports")||"[]");
$("#reportCount").textContent=String(reports.length).padStart(2,"0")+" REPORTS";
const q=filter.toLowerCase();

const shown=reports.filter(r=>
(r.title+" "+r.subject+" "+Object.values(r.values).join(" ")).toLowerCase().includes(q)
);

$("#savedReports").innerHTML=shown.length
?shown.map(r=>`<div class="saved-report">
<div class="saved-info"><b>${esc(r.subject)}</b><small>${esc(r.title)} · ${new Date(r.savedAt).toLocaleString("en-IN")}</small></div>
<div class="saved-actions">
<button class="linkbtn" data-edit-report="${r.id}">Open / Edit</button>
<button class="linkbtn danger" data-delete-report="${r.id}">Delete</button>
</div></div>`).join("")
:'<div class="empty">'+(reports.length?'No matching reports found.':'No saved reports yet. Save a completed form to see it here.')+'</div>';

$("#savedReports").querySelectorAll("[data-edit-report]").forEach(b=>
b.onclick=()=>openSavedReport(b.dataset.editReport)
);

$("#savedReports").querySelectorAll("[data-delete-report]").forEach(b=>
b.onclick=()=>deleteSavedReport(b.dataset.deleteReport)
)
}

function openSavedReport(id){
const reports=JSON.parse(localStorage.getItem("bwaReports")||"[]");
const record=reports.find(r=>String(r.id)===String(id));
if(!record)return;

openForm(record.key);
Object.entries(record.values).forEach(([k,v])=>{
const el=$("#"+k);
if(el)el.value=v
});
currentReportId=record.id;
inspectionPhotos=record.photos||[];
renderPhotoPreviews();
updateProgress();
toast("Saved report opened. Make changes and save again.")
}

let currentReportId=null;

function deleteSavedReport(id){
if(!confirm("Delete this saved report from this device?"))return;
const reports=JSON.parse(localStorage.getItem("bwaReports")||"[]").filter(r=>String(r.id)!==String(id));
localStorage.setItem("bwaReports",JSON.stringify(reports));
renderSavedReports($("#reportSearch").value)
}

$("#saveReport").onclick=saveCompletedReport;
$("#reportSearch").addEventListener("input",e=>renderSavedReports(e.target.value));

$("#clearDrafts").onclick=()=>{
if(confirm("Delete all drafts saved in this browser?")){
localStorage.removeItem("bwaDrafts");
renderDrafts()
}
};

if("serviceWorker"in navigator && location.protocol.startsWith("http")){
navigator.serviceWorker.register("./sw.js").catch(()=>{})
}

renderDrafts();
renderSavedReports();
// ==========================================
// VERSION 1.2 - SMART REPORT WRITER
// ==========================================

function populateSmartTargets(){
  const select=$("#smartTarget");
  if(!select)return;

  const fields=schemas[current].fields.filter(f=>f[2]==="textarea");

  select.innerHTML='<option value="">Choose a report field</option>'+
    fields.map(f=>`<option value="${f[0]}">${esc(f[1])}</option>`).join("");

  if(fields.length)select.value=fields[0][0];
}

function improveBankingText(input){
  if(!input.trim())return "";

  let text=input
    .replace(/\r/g,"")
    .replace(/[ \t]+/g," ")
    .replace(/[ \t]*\n[ \t]*/g,"\n")
    .trim();

  const lines=text.split("\n").filter(line=>line.trim());

  return lines.map(line=>{
    let sentence=line.trim();
    sentence=sentence.charAt(0).toUpperCase()+sentence.slice(1);

    if(!/[.!?]$/.test(sentence)){
      sentence+=".";
    }

    return sentence;
  }).join("\n\n");
}

function prepareBankingPrompt(){
  const notes=$("#roughNotes").value.trim();
  const target=$("#smartTarget").value;

  if(!notes){
    toast("Please enter your rough observations first.");
    return;
  }

  const field=schemas[current].fields.find(f=>f[0]===target);
  const fieldName=field?field[1]:"Professional report";

  const prompt=
`Act as an experienced Indian banking report-writing assistant.

Rewrite the following rough observations into clear, formal and professional banking language.

Report type: ${schemas[current].title}
Intended section: ${fieldName}

Rough observations:
${notes}

Instructions:
1. Use professional Indian banking terminology.
2. Correct grammar, spelling and sentence structure.
3. Maintain a neutral, factual and objective tone.
4. Do not invent facts, dates, amounts, findings or actions.
5. Do not assume any deficiency or compliance status that is not stated.
6. Preserve the original meaning.
7. Return only the improved report text.
8. If information is unclear, retain the original meaning rather than guessing.

This is dummy information for a prototype.`;

  $("#smartResult").value=prompt;

  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(prompt)
      .then(()=>toast("AI prompt copied. Paste it into ChatGPT."))
      .catch(()=>toast("Prompt prepared below. Copy it manually."));
  }else{
    toast("Prompt prepared below. Copy it manually.");
  }
}

function insertSmartText(){
  const target=$("#smartTarget").value;
  const result=$("#smartResult").value.trim();

  if(!target){
    toast("Please select a report field.");
    return;
  }

  if(!result){
    toast("Please enter the improved report text.");
    return;
  }

  const field=$("#"+target);

  if(!field){
    toast("Selected report field was not found.");
    return;
  }

  field.value=result;
  field.dispatchEvent(new Event("input",{bubbles:true}));
  field.dispatchEvent(new Event("change",{bubbles:true}));

  updateProgress();
  toast("Text inserted into your report.");
}

function runManualImprovement(){
  const notes=$("#roughNotes").value;
  if(!notes.trim()){
    toast("Please enter your rough observations first.");
    return;
  }

  $("#smartResult").value=improveBankingText(notes);
  toast("Text improved. Please review before inserting.");
}

// Populate the destination list whenever a report form is opened.
document.addEventListener("click",event=>{
  if(event.target.closest(".template") ||
     event.target.closest("[data-edit-report]")){
    setTimeout(populateSmartTargets,50);
  }
});
// ==========================================
// VERSION 1.3 - BANKING LANGUAGE INTELLIGENCE
// ==========================================

function bankingPhraseImprove(input){
  const rules=[
    [/ATM is very dusty|ATM very dusty|ATM is dusty/gi,
      "The ATM premises were found to be dusty and inadequately maintained."],

    [/ATM is very dirty|ATM very dirty|ATM dirty/gi,
      "The ATM premises were found to be unclean and inadequately maintained."],

    [/door is not opening properly|door not opening properly|door not opening/gi,
      "The ATM entrance door was not functioning properly."],

    [/no lights|lights not working|lighting not working/gi,
      "The lighting arrangements were not operational."],

    [/AC is not working|AC not working|air conditioner not working/gi,
      "The air-conditioning system was not operational."],

    [/ATM AC not working/gi,
      "The air-conditioning system at the ATM premises was not operational."],

    [/customer not responding|borrower not responding/gi,
      "The customer / borrower has not responded to the communication made by the branch."],

    [/documents not submitted|documents not given/gi,
      "The requisite documents have not been submitted to the branch."],

    [/stock not available|stock unavailable/gi,
      "The required stock was not available at the time of inspection."],

    [/business not running|unit not functioning/gi,
      "The business unit was not operational at the time of inspection."],

    [/business is closed|unit is closed/gi,
      "The business unit was found closed at the time of inspection."],

    [/insurance expired|insurance not renewed/gi,
      "The insurance policy had expired and renewal details were not available."],

    [/loan overdue|EMI overdue|instalment overdue/gi,
      "The loan account was reported to have overdue instalments."],

    [/repayment not regular|repayments not regular/gi,
      "Repayment conduct was observed to be irregular."],

    [/security documents pending|documents pending/gi,
      "The required security documents are pending submission / completion."],

    [/borrower shifted|business shifted/gi,
      "The borrower / business was reported to have shifted from the recorded location."]
  ];

  let result=input;

  rules.forEach(([pattern,replacement])=>{
    result=result.replace(pattern,replacement);
  });

  return result;
}

function runManualImprovement(){
  const input=$("#roughNotes").value.trim();
  const style=$("#writingStyle").value;

  if(!input){
    toast("Please enter your rough observations first.");
    return;
  }

  let lines=input.split(/\n+/).filter(x=>x.trim());

  let improved=lines.map(line=>{
    let text=bankingPhraseImprove(line.trim());

    text=text.charAt(0).toUpperCase()+text.slice(1);

    if(!/[.!?]$/.test(text)){
      text+=".";
    }

    return text;
  });

  let result=improved.join("\n\n");

  if(style==="concise"){
    result=result.replace(/\s+/g," ").trim();
  }

  if(style==="professional"){
    result="During the inspection / review, the following observations were recorded:\n\n"+result;
  }

  if(style==="detailed"){
    result="The inspection / review revealed the following points, which require attention:\n\n"+result;
  }

  if(style==="audit"){
    result="AUDIT / INSPECTION OBSERVATION:\n\n"+result+
      "\n\nCorrective action: The concerned officials / service provider may be advised to examine the above observations and take appropriate corrective action, wherever applicable.";
  }

  $("#smartResult").value=result;
  toast("Banking language improvement completed. Please verify the facts.");
}

function prepareBankingPrompt(){
  const notes=$("#roughNotes").value.trim();
  const target=$("#smartTarget").value;
  const style=$("#writingStyle").value;

  if(!notes){
    toast("Please enter your rough observations first.");
    return;
  }

  const field=schemas[current].fields.find(f=>f[0]===target);
  const fieldName=field?field[1]:"Professional report";

  const styleNames={
    concise:"Concise and direct",
    professional:"Formal professional banking language",
    detailed:"Detailed explanatory banking language",
    audit:"Strict audit observation language"
  };

  const prompt=
`Act as an experienced Indian banking report-writing specialist.

Rewrite the following rough observations into professional banking language.

Report type: ${schemas[current].title}
Report section: ${fieldName}
Preferred writing style: ${styleNames[style]||styleNames.professional}

Rough observations:
${notes}

IMPORTANT INSTRUCTIONS:
1. Correct grammar, spelling and sentence construction.
2. Use appropriate Indian banking terminology.
3. Maintain the selected writing style.
4. Preserve the original facts and meaning.
5. Do not invent dates, amounts, transactions, deficiencies or findings.
6. Do not assume negligence, fraud, irregularity or non-compliance unless explicitly stated.
7. Do not add corrective actions unless supported by the input.
8. If any information is unclear, retain its original meaning.
9. Return only the improved report text.

This is dummy information for testing.`;

  $("#smartResult").value=prompt;

  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(prompt)
      .then(()=>toast("AI prompt copied. Paste it into ChatGPT."))
      .catch(()=>toast("Prompt prepared. Copy it manually."));
  }else{
    toast("Prompt prepared. Copy it manually.");
  }
}

// Smart writer buttons
$("#manualImprove").addEventListener("click",runManualImprovement);
$("#prepareAIPrompt").addEventListener("click",prepareBankingPrompt);
$("#insertSmartText").addEventListener("click",insertSmartText);
// ==========================================
// VERSION 1.4 - BANKING PHRASE LIBRARY
// ==========================================

const bankingPhraseLibrary = {

  atm: [
    {id:"a1",name:"ATM Cleanliness",text:"The ATM premises were found to be inadequately maintained and require immediate attention towards cleanliness."},
    {id:"a2",name:"Door Condition",text:"The entrance door was not functioning properly and requires necessary repairs."},
    {id:"a3",name:"Lighting",text:"The lighting arrangements inside the ATM premises were not functioning satisfactorily."},
    {id:"a4",name:"Air Conditioning",text:"The air-conditioning system was not operational at the time of inspection."},
    {id:"a5",name:"CCTV",text:"The CCTV surveillance system requires verification to ensure proper functioning and recording."},
    {id:"a6",name:"Security Guard",text:"The availability of security personnel requires verification in accordance with the applicable arrangements."},
    {id:"a7",name:"ATM Machine",text:"The ATM machine was not operational at the time of inspection."},
    {id:"a8",name:"Notice Board",text:"The required customer information and contact details were not prominently displayed."},
    {id:"a9",name:"Dustbins",text:"Proper waste disposal arrangements were not maintained at the ATM premises."},
    {id:"a10",name:"General Maintenance",text:"The overall maintenance of the ATM premises requires improvement."}
  ],

  loan: [
    {id:"l1",name:"Business Activity",text:"The business activity was observed to be operational at the time of inspection."},
    {id:"l2",name:"Business Closed",text:"The business unit was found closed at the time of inspection. Further verification is required."},
    {id:"l3",name:"Stock Position",text:"The stock position was physically verified to the extent possible and the observations are recorded in the inspection report."},
    {id:"l4",name:"Stock Not Available",text:"The required stock was not available for verification at the time of inspection."},
    {id:"l5",name:"Insurance",text:"The validity of the insurance coverage requires verification to ensure that the secured assets are adequately covered."},
    {id:"l6",name:"Primary Security",text:"The status and condition of the primary security require verification with reference to the sanctioned facility."},
    {id:"l7",name:"Collateral Security",text:"The collateral security details require verification with reference to the available loan documents."},
    {id:"l8",name:"Borrower Not Available",text:"The borrower was not available at the business premises during the inspection."},
    {id:"l9",name:"Business Shifted",text:"The business premises were found shifted from the recorded address and further verification is required."},
    {id:"l10",name:"Documents Pending",text:"The requisite documents are pending submission and require follow-up by the branch."}
  ],

  recovery: [
    {id:"r1",name:"Overdue Instalments",text:"The loan account has overdue instalments requiring immediate follow-up for regularisation."},
    {id:"r2",name:"Borrower Follow-up",text:"The borrower was contacted by the branch regarding the outstanding dues."},
    {id:"r3",name:"Borrower Not Responding",text:"The borrower has not responded to the communication made by the branch."},
    {id:"r4",name:"Repayment Irregularity",text:"The repayment conduct of the account was observed to be irregular."},
    {id:"r5",name:"Recovery Efforts",text:"Necessary follow-up measures may be continued to improve recovery in the account."},
    {id:"r6",name:"Payment Commitment",text:"The borrower indicated an intention to regularise the outstanding dues. The commitment is subject to actual payment."},
    {id:"r7",name:"Part Payment",text:"A part payment has been received and the remaining outstanding dues require further follow-up."},
    {id:"r8",name:"Notice Follow-up",text:"The status of notices issued to the borrower requires verification and further necessary action."},
    {id:"r9",name:"Guarantor Contact",text:"The guarantor may be contacted in accordance with applicable recovery procedures."},
    {id:"r10",name:"Recovery Review",text:"The recovery position of the account requires periodic monitoring and appropriate follow-up."}
  ],

  audit: [
    {id:"u1",name:"Documentation Deficiency",text:"The relevant documentation was not available for verification at the time of audit."},
    {id:"u2",name:"Pending Documents",text:"The required documents are pending and need to be obtained and placed on record."},
    {id:"u3",name:"Record Maintenance",text:"The records require proper updating and maintenance to ensure completeness and accuracy."},
    {id:"u4",name:"Reconciliation",text:"The reconciliation of the relevant entries requires completion and verification."},
    {id:"u5",name:"Compliance Pending",text:"Compliance with the observation is pending and requires appropriate corrective action."},
    {id:"u6",name:"KYC Documents",text:"The availability and validity of the required KYC documents require verification."},
    {id:"u7",name:"Register Maintenance",text:"The relevant register was not updated up to the date of verification."},
    {id:"u8",name:"Approval Records",text:"The supporting approval records were not available for verification."},
    {id:"u9",name:"Exception Monitoring",text:"The identified exceptions require examination, documentation and appropriate follow-up."},
    {id:"u10",name:"Corrective Action",text:"The concerned officials may take appropriate corrective action and maintain supporting evidence of compliance."}
  ]
};

function renderBankingPhrases(){

  const category=$("#phraseCategory");
  const search=$("#phraseSearch");
  const results=$("#phraseResults");

  if(!category || !search || !results)return;

  const selectedCategory=category.value;
  const query=search.value.trim().toLowerCase();

  const phrases=bankingPhraseLibrary[selectedCategory]||[];

  const filtered=phrases.filter(p=>
    (p.name+" "+p.text).toLowerCase().includes(query)
  );

  if(!filtered.length){
    results.innerHTML='<p class="hint">No matching phrases found.</p>';
    return;
  }

  results.innerHTML=filtered.map(p=>`
    <label class="phrase-item">
      <input type="checkbox" class="phrase-check" value="${p.id}">
      <span>
        <b>${esc(p.name)}</b>
        <small>${esc(p.text)}</small>
      </span>
    </label>
  `).join("");
}

function insertSelectedBankingPhrases(){

  const selected=$("#phraseResults").querySelectorAll(
    ".phrase-check:checked"
  );

  if(!selected.length){
    toast("Please select at least one phrase.");
    return;
  }

  const target=$("#smartTarget").value;

  if(!target){
    toast("Please select a report field first.");
    return;
  }

  const field=$("#"+target);

  if(!field){
    toast("Selected report field was not found.");
    return;
  }

  const category=$("#phraseCategory").value;
  const phrases=bankingPhraseLibrary[category]||[];

  const chosen=[...selected].map(cb=>
    phrases.find(p=>p.id===cb.value)
  ).filter(Boolean);

  const newText=chosen.map(p=>p.text).join("\n\n");

  field.value=field.value.trim()
    ?field.value.trim()+"\n\n"+newText
    :newText;

  field.dispatchEvent(new Event("input",{bubbles:true}));
  field.dispatchEvent(new Event("change",{bubbles:true}));

  updateProgress();

  selected.forEach(cb=>cb.checked=false);

  toast(chosen.length+" phrase(s) added to your report.");
}

$("#phraseCategory").addEventListener("change",renderBankingPhrases);
$("#phraseSearch").addEventListener("input",renderBankingPhrases);
$("#insertSelectedPhrases").addEventListener("click",insertSelectedBankingPhrases);

renderBankingPhrases();
// ==========================================
// VERSION 1.5 - INSPECTION PHOTO MANAGEMENT
// ==========================================

let inspectionPhotos = [];

function renderPhotoPreviews(){
  const box=$("#photoPreview");
  if(!box)return;

  if(!inspectionPhotos.length){
    box.innerHTML='<p class="hint">No photographs uploaded yet.</p>';
    return;
  }

  box.innerHTML=inspectionPhotos.map((photo,index)=>`
    <div class="photo-card">
      <img src="${photo.data}" alt="Inspection photograph ${index+1}">
      <div class="photo-caption">
        <input type="text"
          value="${esc(photo.caption)}"
          data-photo-caption="${index}"
          placeholder="Enter photo caption">
        <button type="button"
          class="linkbtn danger"
          data-remove-photo="${index}">Remove</button>
      </div>
    </div>
  `).join("");

  box.querySelectorAll("[data-photo-caption]").forEach(el=>{
    el.addEventListener("input",()=>{
      inspectionPhotos[Number(el.dataset.photoCaption)].caption=el.value;
    });
  });

  box.querySelectorAll("[data-remove-photo]").forEach(btn=>{
    btn.addEventListener("click",()=>{
      inspectionPhotos.splice(Number(btn.dataset.removePhoto),1);
      renderPhotoPreviews();
      toast("Photograph removed.");
    });
  });
}

function resizeInspectionPhoto(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();

    reader.onload=()=>{
      const img=new Image();

      img.onload=()=>{
        const maxSide=1200;
        const scale=Math.min(1,maxSide/Math.max(img.width,img.height));

        const canvas=document.createElement("canvas");
        canvas.width=Math.round(img.width*scale);
        canvas.height=Math.round(img.height*scale);

        const ctx=canvas.getContext("2d");
        ctx.drawImage(img,0,0,canvas.width,canvas.height);

        resolve(canvas.toDataURL("image/jpeg",0.72));
      };

      img.onerror=()=>reject(new Error("Unable to read image."));
      img.src=reader.result;
    };

    reader.onerror=()=>reject(new Error("Unable to load file."));
    reader.readAsDataURL(file);
  });
}

async function handleInspectionPhotos(event){
  const files=Array.from(event.target.files||[]);
  const remaining=5-inspectionPhotos.length;

  if(files.length>remaining){
    toast("Maximum five photographs are allowed. Only the available slots will be used.");
  }

  const selected=files.slice(0,remaining);

  for(const file of selected){
    if(!file.type.startsWith("image/")){
      toast("Please select image files only.");
      continue;
    }

    try{
      const data=await resizeInspectionPhoto(file);

      inspectionPhotos.push({
        data,
        caption:"Photograph "+(inspectionPhotos.length+1)
      });

      renderPhotoPreviews();

    }catch(error){
      toast("Unable to process one of the photographs.");
    }
  }

  event.target.value="";
}

function buildPhotoHTML(){
  if(!inspectionPhotos.length)return "";

  const images=inspectionPhotos.map((photo,index)=>`
    <div class="report-photo">
      <img src="${photo.data}" alt="Inspection photograph ${index+1}">
      <p>Photograph ${index+1}: ${esc(photo.caption||"Inspection photograph")}</p>
    </div>
  `).join("");

  return `
    <div class="photo-report-section">
      <h2>Inspection Photographs</h2>
      <div class="report-photo-grid">${images}</div>
    </div>
  `;
}

$("#photoUpload").addEventListener("change",handleInspectionPhotos);

renderPhotoPreviews();


// ==========================================
// VERSION 1.6 - CANARA BANK RATE READY RECKONER
// ==========================================

const RATE_STORAGE_KEY = "bwaCanaraRatesV16";
const DEFAULT_RLLR = 8.00;

const loanRateMaster = {
  housing: {
    title: "Housing Loan",
    columns: ["Up to ₹50 lakh", "Above ₹50–100 lakh", "Above ₹100–250 lakh", "Above ₹250 lakh"],
    rows: [
      {name:"PRIME", spreads:[-0.70,-0.75,-0.80,-0.80]},
      {name:"CRG 1", spreads:[-0.70,-0.75,-0.80,-0.80]},
      {name:"CRG 2", spreads:[-0.30,-0.35,-0.40,-0.40]},
      {name:"CRG 3", spreads:[0.50,0.50,0.50,0.40]},
      {name:"CRG 4", spreads:[2.00,1.90,1.80,1.70]}
    ]
  },
  fourWheeler: {
    title: "Vehicle Loan – 4 Wheeler",
    columns: ["Up to ₹15 lakh", "Above ₹15 lakh"],
    rows: [
      {name:"PRIME", spreads:[-0.05,-0.45]},
      {name:"CRG 1", spreads:[0.05,-0.35]},
      {name:"CRG 2", spreads:[0.30,-0.10]},
      {name:"CRG 3", spreads:[0.70,0.30]},
      {name:"CRG 4", spreads:[2.70,2.30]}
    ]
  },
  twoWheeler: {
    title: "Vehicle Loan – 2 Wheeler",
    columns: ["Women", "Others"],
    rows: [
      {name:"CRG 1", spreads:[2.10,2.15]},
      {name:"CRG 2", spreads:[2.25,2.30]},
      {name:"CRG 3", spreads:[5.25,5.30]},
      {name:"CRG 4", spreads:[7.00,7.00]}
    ]
  },
  budget: {
    title: "Canara Budget – Personal Loan",
    columns: ["CRG 1", "CRG 2", "CRG 3", "CRG 4"],
    rows: [
      {name:"Prime – Salary", spreads:[1.70,2.70,2.70,6.70]},
      {name:"Prime – Non-salary", spreads:[2.70,2.70,2.70,6.70]},
      {name:"Delight – Salary", spreads:[2.70,2.70,2.70,null]}
    ]
  }
};

const fixedLoanRates = [
  const fixedLoanRates = [
  {
    title: "Education Loan",
    rows: [
      ["Up to ₹7.50 lakh", 2.00],
      ["Above ₹7.50 lakh – India", 1.60],
      ["Above ₹7.50 lakh – Abroad", 1.25]
    ]
  },
  {
    title: "Canara Pension Loan",
    rows: [
      ["All eligible categories", "RLLR + 2.75%"]
    ]
  }
];

function getCurrentRLLR(){
  const stored=Number(localStorage.getItem(RATE_STORAGE_KEY+"_rllr"));
  return Number.isFinite(stored)&&stored>0?stored:DEFAULT_RLLR;
}

function formatRate(value){
  return Number(value).toFixed(2)+"%";
}

function rateAttr(value){
  return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

function renderLoanRateTables(){
  const host=$("#loanRateTables");
  if(!host)return;
  const rllr=getCurrentRLLR();
  const input=$("#rllrInput");
  if(input)input.value=rllr.toFixed(2);

  let markup="";
  Object.values(loanRateMaster).forEach(product=>{
    markup+=`<div class="rate-table-block">
      <h4>${esc(product.title)}</h4>
      <div class="rate-table-wrap"><table class="loan-rate-table">
        <thead><tr><th>Category</th>${product.columns.map(c=>`<th>${esc(c)}</th>`).join("")}</tr></thead>
        <tbody>${product.rows.map(row=>`<tr><th>${esc(row.name)}</th>${row.spreads.map(spread=>`<td>${spread===null?"Not eligible":formatRate(rllr+spread)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table></div></div>`;
  });

  markup+=fixedLoanRates.map(product=>`<div class="rate-table-block">
    <h4>${esc(product.title)}</h4>
    <div class="rate-table-wrap"><table class="loan-rate-table">
      <thead><tr><th>Loan category</th><th>Interest rate</th></tr></thead>
      <tbody>${product.rows.map(row=>{
        const value=product.title==="Canara Pension Loan"?formatRate(rllr+2.75):row[1];
        return `<tr><th>${esc(row[0])}</th><td>${value}</td></tr>`;
      }).join("")}</tbody>
    </table></div></div>`).join("");

  host.innerHTML=markup;
}

if($("#rllrInput")){
  $("#rllrInput").value=getCurrentRLLR().toFixed(2);
  $("#rllrInput").addEventListener("change",()=>{
    const value=Number($("#rllrInput").value);
    if(Number.isFinite(value)&&value>0&&value<=30){
      localStorage.setItem(RATE_STORAGE_KEY+"_rllr",String(value));
      renderLoanRateTables();
    }
  });
}

const defaultDepositRows = [
  {type:"Domestic Term",tenure:"",callable:"",nonCallable:""},
  {type:"NRE Term",tenure:"",callable:"",nonCallable:""},
  {type:"NRO Term",tenure:"",callable:"",nonCallable:""}
];

function getDepositRows(){
  try{
    const saved=JSON.parse(localStorage.getItem(RATE_STORAGE_KEY+"_deposits")||"null");
    return Array.isArray(saved)?saved:defaultDepositRows.map(x=>({...x}));
  }catch(e){
    return defaultDepositRows.map(x=>({...x}));
  }
}

let depositRateRows=getDepositRows();

function renderDepositRows(){
  const body=$("#depositRateRows");
  if(!body)return;
  body.innerHTML=depositRateRows.map((row,index)=>`
    <tr>
      <td><select data-deposit-type="${index}">
        <option ${row.type==="Domestic Term"?"selected":""}>Domestic Term</option>
        <option ${row.type==="NRE Term"?"selected":""}>NRE Term</option>
        <option ${row.type==="NRO Term"?"selected":""}>NRO Term</option>
      </select></td>
      <td><input type="text" data-deposit-tenure="${index}" value="${rateAttr(row.tenure)}" placeholder="e.g. 1 year"></td>
      <td><input type="number" min="0" max="20" step="0.01" data-deposit-callable="${index}" value="${rateAttr(row.callable)}" placeholder="%"></td>
      <td><input type="number" min="0" max="20" step="0.01" data-deposit-noncallable="${index}" value="${rateAttr(row.nonCallable)}" placeholder="%"></td>
      <td><button type="button" class="linkbtn danger" data-delete-deposit="${index}">Remove</button></td>
    </tr>`).join("");

  body.querySelectorAll("[data-deposit-type]").forEach(el=>el.addEventListener("change",()=>{
    depositRateRows[Number(el.dataset.depositType)].type=el.value;
  }));
  body.querySelectorAll("[data-deposit-tenure]").forEach(el=>el.addEventListener("input",()=>{
    depositRateRows[Number(el.dataset.depositTenure)].tenure=el.value;
  }));
  body.querySelectorAll("[data-deposit-callable]").forEach(el=>el.addEventListener("input",()=>{
    depositRateRows[Number(el.dataset.depositCallable)].callable=el.value;
  }));
  body.querySelectorAll("[data-deposit-noncallable]").forEach(el=>el.addEventListener("input",()=>{
    depositRateRows[Number(el.dataset.depositNoncallable)].nonCallable=el.value;
  }));
  body.querySelectorAll("[data-delete-deposit]").forEach(el=>el.addEventListener("click",()=>{
    depositRateRows.splice(Number(el.dataset.deleteDeposit),1);
    renderDepositRows();
  }));
}

$("#addDepositRow")?.addEventListener("click",()=>{
  depositRateRows.push({type:"Domestic Term",tenure:"",callable:"",nonCallable:""});
  renderDepositRows();
});

$("#saveDepositRates")?.addEventListener("click",()=>{
  localStorage.setItem(RATE_STORAGE_KEY+"_deposits",JSON.stringify(depositRateRows));
  toast("Deposit rates saved on this device.");
});

$("#resetDepositRates")?.addEventListener("click",()=>{
  if(!confirm("Reset the deposit rate table? This will clear the rates saved on this device."))return;
  depositRateRows=defaultDepositRows.map(x=>({...x}));
  localStorage.removeItem(RATE_STORAGE_KEY+"_deposits");
  renderDepositRows();
  toast("Deposit rate table reset.");
});

renderLoanRateTables();
renderDepositRows();

