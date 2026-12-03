"use strict";

const coachURL = ""; // Set to the verified HTTPS share link when a coach is available.
const sections = [
  {id:"journey", title:"Start here", fields:[]},
  {id:"phys",title:"Exercise Physiology",points:15,options:["vo2","fitness"]},
  {id:"bio",title:"Biomechanics",points:15,options:["torque","output"]},
  {id:"motor",title:"Motor Behavior",points:15,options:["proprioception","feedback","reaction"]},
  {id:"psych",title:"Exercise Psychology",points:15,options:["motivation","client"]},
  {id:"together",title:"Bringing It All Together",points:15,fields:[
    ["integration","Interdisciplinary integration","Choose one decision in your career or setting. Start with a specific observation from work you actually completed in EXS101. Show how at least three disciplines inform that same decision. Which observation would change your first response, and why?"],
    ["ebp","Evidence-based practice","Use that same decision, or one grounded in another specific EXS101 experience. Explain why evidence matters, what credible information you’d look for, and how the person’s needs or preferences would shape your choice. What finding would make you reconsider? A literature search and citations are unnecessary."]
  ]},
  {id:"career",title:"Career Direction and Next Steps",points:25,fields:[
    ["start","Where I started","Revisit your Career & Pathway Baseline. What path interested you, and what did you expect the day-to-day work to involve?"],
    ["now","Where I am now","Are you still interested, less interested, or still exploring? Use two specific EXS101 experiences to explain what you changed, confirmed, or still need to find out. Name what you did or noticed and how it shaped your thinking. You can refer to work already in this portfolio."],
    ["next","My next step","Name one concrete action you can take to pursue or evaluate this path. Explain how your research or one of those course experiences prompted it."]
  ]},
  {id:"review",title:"Review and export"}
];
const careerSources = [
  {id:"roleSource", title:"One job responsibility", hint:"Find the exact line in a job posting or professional career profile that describes what someone in this role does.", connection:"Which specific EXS101 experience helped you understand what this responsibility involves? Explain the connection."},
  {id:"entrySource", title:"One entry requirement", hint:"Find the exact line from an employer, educational program, or credentialing organization that lists a requirement. In your explanation, identify who sets it.", connection:"What does this requirement mean for your own path? What would you need to do or verify?"}
];
const portfolioSections = sections.filter(s=>s.id!=="review");
const versionOneOrder = ["journey","anatomy","phys","bio","motor","psych","together","review"];
const sectionNames = {"15373":"15373 · MW 9:00 AM","15374":"15374 · MW noon","15378":"15378 · TTh 1:30 PM"};
const checkLabels = [
  "My career reflection includes my starting point, two linked sources, two specific EXS101 experiences, and a next step.",
  "Each available evidence item is readable, tied to my original Canvas work, and free of private details. I described what each image shows.",
  "Each discipline I answered names a listed activity I participated in, explains a specific firsthand detail, and uses it to justify an action.",
  "My integration connects at least three disciplines to one decision grounded in my EXS101 work, and I explain what evidence could change my mind.",
  "I used the preview to check that my sections and evidence are readable.",
  "I responded to specific instructor feedback on each selected activity where I received it."
];

const $ = id => document.getElementById(id);
const has = value => typeof value === "string" && value.trim() !== "";
const draft = () => ({version:2, name:"", section:"", focus:"", exploring:false, active:0, checks:[], entries:Object.fromEntries([...portfolioSections,...careerSources].map(s=>[s.id,{images:[]}]))});
let state = draft();
let database;
let timer;
let writes = Promise.resolve();
let loading = false;
const MAX_IMAGES = 2;
const MAX_IMAGE_BYTES = 5_000_000;
const MAX_BACKUP_BYTES = 70_000_000;

function node(tag, value, parent, attrs = {}) {
  const element = document.createElement(tag);
  if (value != null) element.textContent = value;
  for (const [key, attr] of Object.entries(attrs)) element.setAttribute(key, attr);
  parent?.append(element);
  return element;
}

function status(message) { $("save-status").textContent = message; }

function openDraft() {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open("exs101-professional-portfolio",1);
    request.onupgradeneeded = () => request.result.createObjectStore("drafts");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

function stored(mode, action) {
  return new Promise((resolve,reject) => {
    const tx = database.transaction("drafts",mode);
    const request = action(tx.objectStore("drafts"));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}

function save() {
  clearTimeout(timer);
  timer=undefined;
  if (!database) return;
  const snapshot = structuredClone(state);
  writes = writes.catch(()=>{}).then(()=>stored("readwrite", table=>table.put(snapshot,"current")));
  writes.then(()=>status("Saved in this browser."),()=>status("Local saving failed. Download a JSON backup to keep your work."));
}

function changed() {
  renderStatus();
  if (database) {
    clearTimeout(timer);
    timer = setTimeout(save,200);
  }
}
document.addEventListener("visibilitychange",()=>{ if (document.hidden && timer) save(); });
window.addEventListener("pagehide",()=>{ if (timer) save(); });

const canvasOrigin = "https://learn.maricopa.edu";

function canvasLink(value) {
  const trimmed = value?.trim() || "";
  const urlText = trimmed.startsWith("/courses/") ? canvasOrigin+trimmed : trimmed;
  const normalized = /^learn\.maricopa\.edu\//i.test(urlText) ? "https://"+urlText : urlText;
  try {
    const url = new URL(normalized);
    if (url.origin !== canvasOrigin || url.username || url.password) return "";
    const coursePath = /^\/courses\/\d+\/(?:assignments\/\d+(?:\/submissions(?:\/\d+)?)?|modules\/items\/\d+|grades(?:\/\d+)?)\/?$/;
    if (!coursePath.test(url.pathname)) return "";
    // Export the Canvas page without query parameters or fragments.
    return url.origin + url.pathname;
  } catch { return ""; }
}

function focus() { return state.focus.trim() || (state.exploring ? "a role you’re exploring" : "your intended profession"); }
function geometryPrompt(text) { return `In ${focus()}, ${text[0].toLowerCase()}${text.slice(1)}`; }

function assignmentTitle(key) {
  const titles = course.choices[key]?.titles;
  if (!titles) return "";
  if (state.section) return titles[state.section];
  if (new Set(Object.values(titles)).size === 1) return titles["15373"];
  return key === "vo2" ? "VO₂max and Wingate Lab" : "Fitness Physiological Assessment Lab";
}

function sourceURL(value) {
  const trimmed = value?.trim() || "";
  const bareDomain = /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?=[:/?#]|$)/i;
  try {
    const url = new URL(bareDomain.test(trimmed) ? "https://"+trimmed : trimmed);
    return ["https:","http:"].includes(url.protocol) && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}

function linkField(parent,label,hint,value,update,normalize,error) {
  const input = field(parent,label,hint,value,update,"text");
  input.inputMode = "url";
  const message = node("p",null,input.parentElement,{id:input.id+"-error",class:"hint",role:"status"});
  input.setAttribute("aria-describedby",input.id+"-hint "+message.id);
  const validate = () => {
    const invalid = has(input.value) && !normalize(input.value);
    message.textContent = invalid ? error : "";
    if (invalid) input.setAttribute("aria-invalid","true");
    else input.removeAttribute("aria-invalid");
  };
  input.addEventListener("blur",validate);
  input.addEventListener("input",()=>{
    if (message.textContent) validate();
  });
  validate();
}

function sectionStatus(s) {
  const entry = state.entries[s.id];
  if (s.options) {
    if (!s.options.includes(entry.choice)) return entry.noWork ? "No listed activity completed" : "Choose a class activity";
    if (!entry.images.length && !has(entry.excerpt)) {
      return has(entry.concept) && has(entry.apply) ? "Responses entered · evidence missing" : "Missing evidence";
    }
    const usableLinkOrNote = course.choices[entry.choice].inClass || canvasLink(entry.link) || entry.linkIssue;
    return usableLinkOrNote && entry.images.every(image=>has(image.caption)&&has(image.description)) && has(entry.concept) && has(entry.apply) ? "Complete" : "Incomplete";
  }
  if (!s.fields) return state.checks.filter(Boolean).length === checkLabels.length ? "Complete" : "Incomplete";
  if (s.id==="career" && !careerSources.every(({id})=>{
    const source=state.entries[id];
    return sourceURL(source.url) && has(source.connection) && (has(source.excerpt) || source.images.some(image=>has(image.description)));
  })) return "Incomplete";
  const identity = s.id !== "journey" || has(state.name) && state.section && (state.exploring || has(state.focus));
  return identity && s.fields.every(([key])=>has(entry[key])) ? "Complete" : "Incomplete";
}

function renderStatus() {
  const mobile = $("mobile-section");
  if (mobile) mobile.value = String(state.active);
  for (const [index,s] of sections.entries()) {
    if (mobile?.options[index]) mobile.options[index].textContent = s.title + " · " + sectionStatus(s);
    const badge = $("status-"+s.id);
    if (!badge) continue;
    const text = sectionStatus(s);
    badge.textContent = text;
    badge.classList.toggle("missing",text.toLowerCase().includes("missing evidence"));
    const button = badge.parentElement;
    if (index === state.active) button.setAttribute("aria-current","step");
    else button.removeAttribute("aria-current");
  }
}

function go(index, moveFocus = true) {
  state.active = index;
  render();
  changed();
  if (moveFocus) $("editor").focus();
}

function field(parent, label, hint, value, update, type = "textarea") {
  const id = "field-" + parent.querySelectorAll(".field").length + "-" + parent.id;
  const container = node("div",null,parent,{class:"field"});
  node("label",label,container,{for:id});
  const attrs = {id};
  if (hint) {
    attrs["aria-describedby"] = id+"-hint";
    node("p",hint,container,{class:"hint",id:id+"-hint"});
  }
  if (type !== "textarea") attrs.type = type;
  const input = node(type === "textarea" ? type : "input",null,container,attrs);
  input.value = value || "";
  input.addEventListener("input",()=>{ update(input.value); changed(); });
  return input;
}

function select(parent,id,label,options,current,update) {
  const container = node("div",null,parent,{class:"field"});
  node("label",label,container,{for:id});
  const input = node("select",null,container,{id});
  for (const [key,title] of options) node("option",title,input,{value:key});
  input.value = current || "";
  input.addEventListener("change",()=>{ update(input.value); changed(); });
  return input;
}

function checkbox(parent,label,checked,update) {
  const wrapper = node("label",null,parent);
  const box = node("input",null,wrapper,{type:"checkbox"});
  box.checked = Boolean(checked);
  node("span",label,wrapper);
  box.addEventListener("change",()=>{ update(box.checked); changed(); });
  return box;
}

function references(parent, slugs) {
  const box = node("details",null,parent,{class:"help"});
  node("summary","Canvas reference pages",box);
  if (!state.section) {
    node("p","Select your Canvas section in My Career Journey to open these pages.",box);
  }
  if (state.section) node("a","Open your Canvas modules",box,{href:`https://learn.maricopa.edu/courses/${course.sections[state.section]}/modules`,target:"_blank",rel:"noopener noreferrer"});
  const list = node("ul",null,box);
  for (const slug of slugs) {
    const li = node("li",null,list);
    const title = course.refs[slug];
    if (state.section) node("a",title,li,{href:`https://learn.maricopa.edu/courses/${course.sections[state.section]}/pages/${encodeURIComponent(slug)}`,target:"_blank",rel:"noopener noreferrer"});
    else li.textContent = title;
  }
}

function button(parent,label,action,primary=false) {
  const b = node("button",label,parent,{type:"button"});
  if (primary) b.className = "primary";
  b.addEventListener("click",action);
  return b;
}

async function asImage(file) {
  if (file.size > 25_000_000 || !["image/png","image/jpeg","image/webp"].includes(file.type)) throw Error("Choose a PNG, JPEG, or WebP image under 25 MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1,2400/Math.max(image.naturalWidth,image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height = Math.max(1,Math.round(image.naturalHeight*scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const data = canvas.toDataURL("image/jpeg",.93);
    if (data.length > MAX_IMAGE_BYTES) throw Error("That image is too large. Crop to the visible evidence and try again.");
    return {id:crypto.randomUUID(),data,caption:"",description:""};
  } finally { URL.revokeObjectURL(url); }
}

function guide(parent, label, help) {
  const details = node("details",null,parent,{class:"help prompt-help"});
  node("summary",label,details);
  node("p",help,details);
}

function evidence(parent,section) {
  const entry = state.entries[section.id];
  const box = node("fieldset",null,parent,{class:"evidence",id:"evidence-"+section.id});
  node("legend","Evidence from your activity",box);
  node("p","One item is enough. Remove other people’s names, grades, account details, and unrelated private information.",box,{class:"hint"});
  if (section.options) field(box,"Paste a short text excerpt (optional)",
    "Use this in place of an image. Copy a few lines from your original submission, such as two labeled values with units or a short observation.",
    entry.excerpt,v=>{entry.excerpt=v;}).maxLength=1500;
  node("p","For an image, use a cropped screenshot or photo in PNG, JPEG, or WebP. Keep the labels, units, or movement detail you discuss in view.",box,{class:"hint"});
  const message = node("p",null,box,{role:"status",class:"hint"});
  if (entry.images.length<MAX_IMAGES) {
    node("label","Add evidence image",box,{for:"image-upload"});
    const file = node("input",null,box,{id:"image-upload",type:"file",accept:"image/png,image/jpeg,image/webp"});
    file.addEventListener("change",async()=>{
      if (!file.files[0]) return;
      const originalChoice = entry.choice;
      file.disabled = true;
      try {
        const image = await asImage(file.files[0]);
        if (state.entries[section.id] !== entry || entry.choice !== originalChoice || entry.images.length>=MAX_IMAGES) return;
        entry.images.push(image);
        save();
        renderStatus();
        if (box.isConnected) { render(); $("evidence-"+section.id).querySelector("button").focus(); }
      } catch (error) { message.textContent = error.message || "Could not read the image."; }
      finally { file.disabled=false;file.value=""; }
    });
  }
  for (const [i,image] of entry.images.entries()) {
    node("h3","Evidence " + (i+1),box);
    const preview = node("img",null,box,{src:image.data,alt:image.description||"Your evidence image"});
    field(box,"Image caption", "Name the task or result shown.", image.caption,v=>{image.caption=v;},"text").maxLength=180;
    const description = field(box,"What the image shows","Describe the important values, pattern, or action for a reader who cannot see the image.", image.description,v=>{image.description=v;preview.alt=v||"Your evidence image";});
    description.rows=2;
    description.maxLength=600;
    button(box,"Remove evidence "+(i+1),()=>{
      entry.images.splice(i,1);
      save();
      render();
      $("editor").focus();
    });
  }
}

function renderCareerSource(parent,{id,title,hint,connection}) {
  const entry=state.entries[id];
  const box=node("fieldset",null,parent,{class:"evidence",id});
  node("legend",title,box);
  node("p",hint,box,{class:"hint"});
  linkField(box,"Direct web link","Paste the link to the page where you found this information.",entry.url,v=>{entry.url=v;},sourceURL,"Paste a web address, such as https://example.org/career.");
  field(box,"Exact excerpt (or add a screenshot below)","Copy only the relevant words from the source.",entry.excerpt,v=>{entry.excerpt=v;}).rows=2;
  const image=entry.images[0];
  if (image) {
    const preview=node("img",null,box,{src:image.data,alt:image.description||"Screenshot of career source"});
    field(box,"What the screenshot shows","Describe the exact detail you want the reader to notice.",image.description,v=>{image.description=v;preview.alt=v||"Screenshot of career source";}).rows=2;
    button(box,"Remove screenshot",()=>{entry.images=[];save();render();$(id+"-upload").focus();});
  } else {
    node("label","Add cropped screenshot",box,{for:id+"-upload"});
    const input=node("input",null,box,{id:id+"-upload",type:"file",accept:"image/png,image/jpeg,image/webp"});
    const message=node("p",null,box,{role:"status",class:"hint"});
    input.addEventListener("change",async()=>{
      if (!input.files[0]) return;
      input.disabled=true;
      try {
        const screenshot=await asImage(input.files[0]);
        if (state.entries[id]!==entry) return;
        entry.images=[screenshot];
        save();
        renderStatus();
        if (box.isConnected) {render();$(id).querySelector("button").focus();}
      } catch(error) {message.textContent=error.message || "Could not read the image.";}
      finally {input.disabled=false;input.value="";}
    });
  }
  field(box,"My connection to this finding",connection,entry.connection,v=>{entry.connection=v;}).rows=3;
}

function renderDiscipline(parent,s) {
  const entry = state.entries[s.id];
  const choice = s.options.includes(entry.choice) ? course.choices[entry.choice] : null;
  node("p","Use a specific result, observation, or exchange from your own work in this activity. If you did none of the listed activities, choose the last option to skip this section.",parent,{class:"hint",id:"reflection-activity-hint"});
  const picker = select(parent,"assignment","Choose an activity you completed to use in your reflection",[["","Select an activity"],...s.options.map(key=>[key,assignmentTitle(key)]),["none","I did not complete any listed activity — skip this section"]],entry.choice || (entry.noWork?"none":""),value=>{
    if (entry.choice && entry.choice!==value && (entry.images.length || has(entry.excerpt) || has(entry.link) || entry.linkIssue || has(entry.feedback))) {
      if (!confirm("Changing activities clears the evidence, Canvas link, and feedback reflection for this section. Your explanations stay in your draft. Review them so they match the activity you select.")) { picker.value=entry.choice;return; }
      entry.images=[]; entry.excerpt=""; entry.link=""; entry.linkIssue=false; entry.feedback="";
    }
    entry.noWork=value==="none";
    entry.choice=value==="none"?"":value;
    render();
    $("assignment").focus();
    save();
  });
  picker.setAttribute("aria-describedby","reflection-activity-hint");
  if (!choice) {
    if (entry.noWork) {
      node("p","You’ve skipped this section. You can move on without entering answers or evidence. Your portfolio will show that you did not complete a listed activity.",parent,{class:"notice",id:"activity-skipped"});
      picker.setAttribute("aria-describedby","reflection-activity-hint activity-skipped");
    }
    return;
  }
  node("p","Base both answers on a specific detail from your own work in the selected activity. If you completed it but have no eligible evidence, leave evidence blank. You can still earn up to 10 of 15 points for conceptual understanding and professional application.",parent,{class:"hint"});
  if (choice.inClass) {
    field(parent,"Evidence: Describe your client and your team’s work",
      "In a few sentences or bullets, describe the fictional client and one goal or barrier they shared. Tell us what your team asked, discussed, or suggested in response. Use a specific detail you remember from class. This written account is your evidence. You can paraphrase. No screenshot or Canvas submission link is needed.",
      entry.excerpt,v=>{entry.excerpt=v;}).maxLength=1500;
  } else {
    const details = node("details",null,parent,{class:"help"});
    node("summary","How to copy your Canvas link",details);
    node("p","In Canvas, open Grades and select this assignment. With your submitted work visible, copy the address from your browser. If Canvas gives you an assignment, module item, or Grades page instead, you can paste that link. If you can’t copy a usable link, check the box so your instructor can locate your work by assignment name.",details);
    linkField(parent,"Canvas link for your work","Paste the Maricopa Canvas submission, assignment, module item, or Grades page.",entry.link,v=>{entry.link=v;},canvasLink,
      "This link could not be recognized. Try the assignment page in your browser, or use the checkbox below and continue.");
    checkbox(node("div",null,parent,{class:"checks"}),"I can’t provide a direct Canvas submission link.",entry.linkIssue,v=>{entry.linkIssue=v;});
    evidence(parent,s);
  }
  references(parent,choice.refs);
  field(parent,"What happened, and what concept helps explain it?",choice.concept+" Briefly explain what this detail changed or confirmed about your understanding.",entry.concept,v=>{entry.concept=v;});
  field(parent,"What would you do in this role, and why?",geometryPrompt(choice.apply)+" Connect your decision to the specific detail from this activity.",entry.apply,v=>{entry.apply=v;});
  field(parent,"How would you use instructor feedback?",
    "If you received a specific comment or rubric note, respond to one point in one or two sentences. What does it help you understand, and what would you keep doing or change on a similar task? Leave this blank if you received no specific feedback. You don’t need to revise or resubmit the original work.",
    entry.feedback,v=>{entry.feedback=v;}).rows=3;
  guide(parent,"Need a starting point for your feedback response?",
    "Try: My instructor pointed out ___. On a similar task, I would keep doing or change ___ because ___.");
  guide(parent,"Need help connecting this to a role?",
    "Pick one person and one situation. Try: In this setting, I would ___ because ___. Name a specific action you’d take and connect it to your reasoning.");
}

function renderReview(parent) {
  const box = node("fieldset",null,parent,{class:"checks"});
  node("legend","Final self-review",box);
  node("p","Use these checks to review your work. You can preview and export with unchecked items or missing evidence.",box,{class:"hint"});
  checkLabels.forEach((label,i)=>checkbox(box,label,state.checks[i],v=>{state.checks[i]=v;}));
  const skipped = portfolioSections.filter(s=>s.options && state.entries[s.id].noWork && !state.entries[s.id].choice);
  const incomplete = portfolioSections.filter(s=>sectionStatus(s)!=="Complete" && !skipped.includes(s));
  if (skipped.length) node("p","Skipped sections will appear in the portfolio without responses: "+skipped.map(s=>s.title).join(", ")+".",parent,{class:"hint"});
  if (incomplete.length) node("p",incomplete.map(s=>s.title+" ("+sectionStatus(s).toLowerCase()+")").join(" · ")+". You can still export your portfolio.",parent,{class:"notice"});
  const actions = node("div",null,parent,{class:"actions"});
  button(actions,"Preview portfolio",()=>{
    const preview = $("preview");
    preview.hidden=!preview.hidden;
    if (!preview.hidden) { buildDocument(preview); preview.focus(); }
  });
  button(actions,"Print / Save as PDF",async()=>{
    const target = $("printout");
    buildDocument(target);
    await Promise.all(Array.from(target.images || target.querySelectorAll("img"),image=>image.decode().catch(()=>{})));
    window.print();
  },true);
  node("p","Preview your portfolio, then choose Print / Save as PDF. In the print dialog, select Save as PDF and Letter paper. Use a full browser tab or desktop Chrome or Edge for page numbers. Open the saved PDF, check your evidence and available Canvas links, then upload the PDF to Canvas.",parent,{class:"hint"});
  node("article",null,parent,{id:"preview",class:"document",tabindex:"-1",hidden:"", "aria-label":"Portfolio document preview"});
}

function render() {
  const s = sections[state.active], entry = state.entries[s.id], parent = $("editor");
  parent.replaceChildren();
  node("h2",s.title,parent);
  if (s.points) node("p",s.points+" points · Aim for a few specific sentences per response.",parent,{class:"hint"});
  if (s.id === "journey") {
    field(parent,"Student name",null,state.name,v=>{state.name=v;},"text");
    select(parent,"course-section","Canvas section",[["","Select your section"],...Object.entries(sectionNames)],state.section,v=>{state.section=v;});
    checkbox(node("div",null,parent,{class:"checks"}),"I’m undecided or exploring.",state.exploring,v=>{state.exploring=v;});
    field(parent,"Career focus or role you want to explore","You can stay undecided. Think from the perspective of a role or setting that interests you, such as a community fitness program or a sports team.",state.focus,v=>{state.focus=v;},"text");
    node("p","Use your baseline to jog your memory. You do not need to upload or link it.",parent,{class:"hint"});
    const coaching = node("details",null,parent,{class:"help"});
    node("summary","Professional reasoning coach questions",coaching);
    const prompts = node("ul",null,coaching);
    for (const q of ["What specific detail would help a reader see what happened?","Which course concept explains that detail, and how?","Who is involved in the professional situation, what would you do, and what justifies that decision?"]) node("li",q,prompts);
    if (coachURL) node("a","Open the optional Professional Reasoning Coach",coaching,{href:coachURL,target:"_blank",rel:"noopener noreferrer"});
    if (coachURL) node("p","Use a de-identified summary. Keep private Canvas links and evidence in your portfolio.",coaching);
  }
  if (s.fields) for (const [key,label,hint] of s.fields) {
    field(parent,label,hint,entry[key],v=>{entry[key]=v;});
    if (s.id==="career" && key==="start") {
      for (const source of careerSources) renderCareerSource(parent,source);
    }
  }
  if (s.id === "together") guide(parent,"Check whether your disciplines work together",
    "Ask: If I changed what I learned from the first discipline, would it change what I do with the others? Explain that connection in your situation.");
  if (s.options) renderDiscipline(parent,s);
  if (s.id === "review") renderReview(parent);
  const actions = node("div",null,parent,{class:"actions"});
  if (state.active>0) button(actions,"Previous section",()=>go(state.active-1));
  if (state.active<sections.length-1) button(actions,"Next section",()=>go(state.active+1),true);
  renderStatus();
}

function buildDocument(target) {
  target.className = "document";
  target.replaceChildren();
  const head = node("header",null,target);
  node("h1","Final Professional Portfolio",head);
  node("p",state.name.trim()||"Student name missing",head);
  const career = state.focus.trim() || (state.exploring?"Undecided / exploring":"Career focus missing");
  node("p","EXS101 · "+career+(state.exploring&&has(state.focus)?" (exploring)":""),head);
  function figure(parent,image) {
    const el = node("figure",null,parent);
    node("img",null,el,{src:image.data,alt:image.description || "Student evidence image"});
    const caption = node("figcaption",null,el);
    if (has(image.caption)) node("p",image.caption,caption);
    if (has(image.description)) node("p",image.description,caption);
  }
  function answer(parent,label,value) {
    node("h3",label,parent);
    node("p",has(value)?value.trim():"Response missing.",parent);
  }
  for (const s of portfolioSections.filter(s=>s.id!=="journey")) {
    const part = node("section",null,target);
    node("h2",s.title,part);
    const entry = state.entries[s.id];
    if (s.options) {
      if (!s.options.includes(entry.choice)) {
        node("p",entry.noWork ? "No listed activity completed." : "No listed activity selected.",part,{class:"missing"});
        continue;
      }
      node("p",assignmentTitle(entry.choice),part,{class:"source"});
      if (!course.choices[entry.choice].inClass) {
        const link = canvasLink(entry.link);
        if (link) node("a","Open in Canvas (sign-in required)",part,{href:link});
        if (entry.linkIssue) node("p","Direct-link limitation reported. Locate the original work in Canvas using the assignment name.",part);
        else if (!link) node("p",has(entry.link)?"Canvas link could not be used. Locate the original work by assignment name.":"Canvas link missing.",part);
      }
      if (!entry.images.length && !has(entry.excerpt)) node("p","Evidence missing.",part,{class:"missing"});
      else {
        if (has(entry.excerpt)) {
          node("h3",course.choices[entry.choice].inClass ? "Client and team activity" : "Evidence excerpt",part);
          node("p",entry.excerpt.trim(),part);
        }
        for (const image of entry.images) figure(part,image);
      }
      answer(part,"Conceptual understanding",entry.concept);
      answer(part,"Professional application",entry.apply);
      if (has(entry.feedback)) answer(part,"My response to instructor feedback",entry.feedback);
    } else {
      for (const [key,label] of s.fields) {
        answer(part,label,entry[key]);
        if (s.id!=="career" || key!=="start") continue;
        for (const {id,title} of careerSources) {
          const source=state.entries[id];
          node("h3",title,part);
          const link=sourceURL(source.url);
          if (link) node("a","Open source: "+title,part,{href:link,rel:"noopener noreferrer"});
          else node("p",has(source.url)?"Source link could not be used.":"Source link missing.",part);
          if (has(source.excerpt)) node("blockquote",source.excerpt,part);
          for (const image of source.images) figure(part,image);
          if (!has(source.excerpt) && !source.images.length) node("p","Evidence missing.",part);
          answer(part,"What this means for my career exploration",source.connection);
        }
      }
    }
  }
}

function validateBackup(raw) {
  if (![1,2].includes(raw?.version) || !raw.entries || typeof raw.entries!=="object") throw Error("This is not a supported EXS101 portfolio backup.");
  const next = draft();
  const str = value => typeof value==="string" ? value : "";
  next.name=str(raw.name); next.focus=str(raw.focus); next.exploring=raw.exploring===true;
  if (Object.hasOwn(course.sections,raw.section)) next.section=raw.section;
  if (Number.isInteger(raw.active)) {
    const previous = raw.version===1 ? versionOneOrder[raw.active] : sections[raw.active]?.id;
    const index = sections.findIndex(s=>s.id===previous);
    if (index>=0) next.active=index;
  }
  if (raw.version===2) next.checks=checkLabels.map((_,i)=>raw.checks?.[i]===true);
  for (const s of [...portfolioSections,...careerSources]) {
    const item = raw.entries[s.id] || {}, entry = next.entries[s.id];
    if (Array.isArray(item.images)) {
      if (item.images.length>MAX_IMAGES) throw Error("This backup exceeds the image limit.");
      entry.images=item.images.map(image=>{
        if (!image || !/^[a-z0-9-]{1,80}$/i.test(image.id) || typeof image.data!=="string" || image.data.length>MAX_IMAGE_BYTES || !/^data:image\/jpeg;base64,[A-Za-z\d+/]+=*$/.test(image.data)) throw Error("This backup contains an invalid evidence image.");
        return {id:image.id,data:image.data,caption:str(image.caption),description:str(image.description)};
      });
    }
    const keys = s.fields?.map(([key])=>key) ?? (s.options ? ["link","concept","apply","excerpt","feedback"] : ["url","excerpt","connection"]);
    for (const key of keys) entry[key]=str(item[key]);
    if (s.options?.includes(item.choice)) entry.choice=item.choice;
    entry.noWork=item.noWork===true;
    entry.linkIssue=item.linkIssue===true;
  }
  if (raw.version===1) {
    const journey = raw.entries.journey || {};
    next.entries.career.start=str(journey.start);
    next.entries.career.now=[str(journey.now),str(journey.influence)].filter(has).join("\n\n");
    next.entries.career.next=str(raw.entries.together?.next);
  }
  return next;
}

function download() {
  const url=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:"application/json"}));
  const anchor=node("a",null,document.body,{href:url,download:"EXS101-Portfolio-Backup.json"});
  anchor.click();
  anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30_000);
}

async function start() {
  for (const [index,s] of sections.entries()) {
    const b=button($("sections"),s.title,()=>go(index));
    node("span",null,b,{id:"status-"+s.id,class:"status"});
  }
  const mobile = $("mobile-section");
  if (mobile) {
    sections.forEach((s,index)=>node("option",s.title,mobile,{value:index}));
    mobile.addEventListener("change",()=>go(Number(mobile.value)));
  }
  const file=$("restore-file");
  $("backup").addEventListener("click",download);
  $("restore").addEventListener("click",()=>file.click());
  $("reset").addEventListener("click",()=>{
    if (loading || !confirm("Start over and replace the draft in this browser? Download a backup first if you want to keep it.")) return;
    state=draft(); go(0); save();
  });
  file.addEventListener("change",async()=>{
    const selected=file.files[0];
    file.value="";
    if (!selected || loading) return;
    loading=true;
    try {
      if (selected.size>MAX_BACKUP_BYTES) throw Error("This backup exceeds the file size limit.");
      const next=validateBackup(JSON.parse(await selected.text()));
      await Promise.all(Object.values(next.entries).flatMap(e=>e.images).map(async evidence=>{
        const img=new Image();
        img.src=evidence.data;
        await img.decode();
      }));
      if (!confirm("Replace the current draft with this JSON backup?")) return;
      state=next;
      go(state.active);
      save();
      if (!database) status("Backup restored for this visit. Download a new backup before closing.");
    } catch (error) { status("Backup could not be loaded. Current work was kept. "+error.message); }
    finally { loading=false; }
  });
  try {
    database=await openDraft();
    const saved=await stored("readonly",table=>table.get("current"));
    if (saved) state=validateBackup(saved);
    status(saved?"Restored your draft from this browser.":"Drafts autosave in this browser.");
  } catch {
    database=null;
    status("Local saving is unavailable. Download JSON backups to keep your work.");
  }
  render();
}
start();
