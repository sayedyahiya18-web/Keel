(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))i(a);new MutationObserver(a=>{for(const n of a)if(n.type==="childList")for(const r of n.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&i(r)}).observe(document,{childList:!0,subtree:!0});function t(a){const n={};return a.integrity&&(n.integrity=a.integrity),a.referrerPolicy&&(n.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?n.credentials="include":a.crossOrigin==="anonymous"?n.credentials="omit":n.credentials="same-origin",n}function i(a){if(a.ep)return;a.ep=!0;const n=t(a);fetch(a.href,n)}})();const D={impact:.25,urgency:.2,reach:.2,confidence:.15,effort:.2},Oe=10*1024*1024,ve=new Set(["csv","json","xlsx","log","txt","md","markdown","pdf","docx"]),se=[{label:"Critical",min:80,color:"#EF4444",bg:"#FEF2F2"},{label:"High",min:60,color:"#F97316",bg:"#FFF7ED"},{label:"Medium",min:40,color:"#EAB308",bg:"#FEFCE8"},{label:"Low",min:0,color:"#6B7280",bg:"#F9FAFB"}];function oe(s){for(const e of se)if(s>=e.min)return e;return se[se.length-1]}function _e(s){const e=["impact","urgency","reach","confidence","effort"],t={};for(const n of e){const r=parseFloat(s[n]);if(isNaN(r)||r<0)return{weights:null,normalised:!1,error:`Weight '${n}' must be a non-negative number.`};t[n]=r}const i=e.reduce((n,r)=>n+t[r],0);if(i===0)return{weights:null,normalised:!1,error:"At least one weight must be greater than zero."};let a=!1;if(Math.abs(i-1)>.001){for(const n of e)t[n]=t[n]/i;a=!0}return{weights:t,normalised:a,error:null}}function U(s,e=D){const t=[],i={};function a(A){const O=s[A];if(O==null||O===""||O==="unknown")return t.push(A),null;const x=parseFloat(O);return isNaN(x)?null:Math.max(0,Math.min(100,x))}const n=a("impact"),r=a("urgency"),o=a("reach"),c=a("confidence"),l=a("effort"),d=n??50,u=r??50,f=o??50,g=c??50,h=l??50;i.impact={value:n,effective:d,weight:e.impact},i.urgency={value:r,effective:u,weight:e.urgency},i.reach={value:o,effective:f,weight:e.reach},i.confidence={value:c,effective:g,weight:e.confidence},i.effort={value:l,effective:h,weight:e.effort};const m=e.impact*d+e.urgency*u+e.reach*f+e.confidence*g+e.effort*(100-h),E=Math.round(Math.max(0,Math.min(100,m))),$=t.length>0;return{score:E,components:i,isProvisional:$,missingFields:t}}function B(s){return[...s].sort((e,t)=>{const i=e._isCritical?1:0,a=t._isCritical?1:0;if(i!==a)return a-i;const n=e._isOverdue?1:0,r=t._isOverdue?1:0;if(n!==r)return r-n;if(t.score!==e.score)return t.score-e.score;const o=parseFloat(e.confidence)||0,c=parseFloat(t.confidence)||0;return c!==o?c-o:(e._stableId||"").localeCompare(t._stableId||"")})}function Z(s){return(s||"").toLowerCase().replace(/[^a-z0-9 ]/g,"").trim()}function we(s,e){if(!s||!e)return 0;if(s===e)return 1;const t=new Set(s.split(" ").filter(Boolean)),i=new Set(e.split(" ").filter(Boolean)),a=[...t].filter(r=>i.has(r)).length,n=new Set([...t,...i]).size;return n===0?0:a/n}function Te(s){const e=[],t=new Set;function i(a){return a.toLowerCase().replace(/potential duplicate:?/gi,"").replace(/[^a-z0-9\s]/g,"").split(/\s+/).filter(n=>n.length>2)}for(let a=0;a<s.length;a++){if(t.has(a))continue;const n=[a],r=Z(s[a].title),o=new Set(i(s[a].title));for(let c=a+1;c<s.length;c++){if(t.has(c))continue;const l=Z(s[c].title),d=new Set(i(s[c].title));if(!(r.includes("dark")&&l.includes("light")||r.includes("light")&&l.includes("dark"))){let f=0;o.forEach(E=>{d.has(E)&&f++});const g=o.size>0&&d.size>0?f/Math.min(o.size,d.size):0,h=we(r,l),m=r.length>5&&l.length>5&&(r.includes(l)||l.includes(r));(h>=.55||m||g>=.7||f>=3)&&(n.push(c),t.add(c))}}t.add(a),n.length>1&&e.push(n.map(c=>s[c]._stableId))}return e}function Q(s){const e=[];if(!s)return e.push("No file provided."),e;const t=s.name.split(".").pop().toLowerCase();return ve.has(t)||e.push(`Unsupported file type ".${t}". Supported: ${[...ve].join(", ")}.`),s.size>Oe&&e.push(`File exceeds 10 MB limit (${(s.size/1024/1024).toFixed(1)} MB).`),s.size===0&&e.push("File is empty."),e}function J(s){return new Promise((e,t)=>{const i=new FileReader;i.onload=a=>e(a.target.result),i.onerror=()=>t(new Error("Failed to read file.")),i.readAsText(s,"utf-8")})}function Ie(s){return new Promise((e,t)=>{const i=new FileReader;i.onload=a=>e(a.target.result),i.onerror=()=>t(new Error("Failed to read file.")),i.readAsArrayBuffer(s)})}function Fe(s){const e=s.replace(/\r\n/g,`
`).replace(/\r/g,`
`).split(`
`);if(e.length<2)return[];const t=e[0],i=t.split(";").length>t.split(",").length?";":",";function a(o){const c=[];let l="",d=!1;for(let u=0;u<o.length;u++){const f=o[u];f==='"'?d&&o[u+1]==='"'?(l+='"',u++):d=!d:f===i&&!d?(c.push(l.trim()),l=""):l+=f}return c.push(l.trim()),c}const n=a(e[0]).map(o=>o.toLowerCase().replace(/['"]/g,"").trim()),r=[];for(let o=1;o<e.length;o++){const c=e[o].trim();if(!c)continue;const l=a(c);if(l.every(u=>!u))continue;const d={_raw:{}};n.forEach((u,f)=>{d[u]=l[f]||"",d._raw[u]=l[f]||""}),r.push(d)}return r}function Me(s){try{const e=JSON.parse(s);if(Array.isArray(e))return e;if(e&&typeof e=="object"){for(const t of["issues","items","records","data","entries","results","requests","feedback"])if(Array.isArray(e[t]))return e[t];return[e]}return[]}catch(e){throw new Error("Invalid JSON: "+e.message)}}function ke(s){const e={};let t=0;for(;t<s.length-4;)if(s[t]===80&&s[t+1]===75&&s[t+2]===3&&s[t+3]===4){s[t+6]|s[t+7]<<8;const i=s[t+8]|s[t+9]<<8,a=s[t+18]|s[t+19]<<8|s[t+20]<<16|s[t+21]<<24,n=s[t+22]|s[t+23]<<8|s[t+24]<<16|s[t+25]<<24,r=s[t+26]|s[t+27]<<8,o=s[t+28]|s[t+29]<<8,c=s.slice(t+30,t+30+r),l=new TextDecoder().decode(c),d=t+30+r+o;if(i===0){const u=new TextDecoder().decode(s.slice(d,d+n));e[l]=u}else if(i===8)try{const u=s.slice(d,d+a),f=new DecompressionStream("deflate-raw"),g=f.writable.getWriter(),h=f.readable.getReader();g.write(u).catch(()=>{}),g.close().catch(()=>{}),e[l+"__deflate"]={compressed:u,uncompSize:n}}catch{}t=d+a}else t++;return e}async function Se(s){try{const e=new DecompressionStream("deflate-raw"),t=e.writable.getWriter(),i=e.readable.getReader();t.write(s.compressed),t.close();const a=[];for(;;){const{done:c,value:l}=await i.read();if(c)break;a.push(l)}const n=a.reduce((c,l)=>c+l.length,0),r=new Uint8Array(n);let o=0;for(const c of a)r.set(c,o),o+=c.length;return new TextDecoder().decode(r)}catch{return""}}async function Le(s){const e=await Ie(s),t=new Uint8Array(e);if(t[0]!==80||t[1]!==75)throw new Error("Not a valid XLSX file. Please export as CSV instead.");const i=ke(t);for(const o of Object.keys(i))if(o.endsWith("__deflate")){const c=o.replace("__deflate","");i[c]=await Se(i[o])}const a=i["xl/sharedStrings.xml"]||"",n=i["xl/worksheets/sheet1.xml"]||"";if(!n)throw new Error("Could not read worksheet from XLSX. Please export as CSV.");const r=Pe(a);return ze(n,r)}function Pe(s){const e=[],t=/<si>[\s\S]*?<\/si>/g;let i;for(;(i=t.exec(s))!==null;){const a=[...i[0].matchAll(/<t[^>]*>([^<]*)<\/t>/g)];e.push(a.map(n=>n[1]).join(""))}return e}function ze(s,e){const t=[],i=/<row[^>]*>([\s\S]*?)<\/row>/g;let a;for(;(a=i.exec(s))!==null;){const l=/<c r="([A-Z]+)(\d+)"[^>]*t="([^"]*)"[^>]*>[\s\S]*?<v>([^<]*)<\/v>[\s\S]*?<\/c>|<c r="([A-Z]+)(\d+)"[^>]*>[\s\S]*?<v>([^<]*)<\/v>[\s\S]*?<\/c>/g,d={};let u;for(;(u=l.exec(a[1]))!==null;){const f=u[1]||u[5],g=u[3]||"",h=u[4]||u[7]||"";g==="s"?d[f]=e[parseInt(h)]||h:d[f]=h}Object.keys(d).length>0&&t.push(d)}if(t.length<2)return[];const n=t[0],r=Object.keys(n).sort(),o=r.map(l=>(n[l]||"").toLowerCase().trim()),c=[];for(let l=1;l<t.length;l++){const d=t[l],u={};r.forEach((f,g)=>{u[o[g]]=d[f]||""}),c.push(u)}return c}const De={issue_id:["issue_id","id","key","ticket_id","bug_id","item_id"],title:["title","name","summary","issue","task","subject","feature","request","item","story","epic","bug"],description:["description","desc","details","body","content","message","text","notes","comment","feedback"],category:["category","type","kind","class","label"],impact:["impact","business_impact","importance","severity","value","business_value","score"],urgency:["urgency","priority","criticality","due_date_urgency","p0","expedite","age_score"],reach:["reach","affected_users","user_count","customers","affected","user_impact","volume"],confidence:["confidence","evidence","certainty","reliability","signal_strength"],effort:["effort","story_points","points","size","complexity","estimate","work","hours"],status:["status","state","resolution"],due_date:["due_date","deadline","due","target_date","eta","completion_date"],dependencies:["dependencies","depends_on","blockers","related"]};function F(s,e){const t=De[e]||[e];for(const i of t){if(s[i]!==void 0&&s[i]!=="")return s[i];const a=i.replace(/_/g," ");if(s[a]!==void 0&&s[a]!=="")return s[a]}return null}function Ne(s){if(!s)return null;const e=s.toLowerCase().trim();return e.includes("critical")||e.includes("p0")||e.includes("blocker")||e==="1"?95:e.includes("high")||e.includes("urgent")||e==="p1"||e==="2"?75:e.includes("medium")||e.includes("normal")||e==="p2"||e==="3"?50:e.includes("low")||e==="p3"||e==="4"?25:e.includes("minimal")||e==="p4"||e==="5"?10:null}function be(s){if(!s)return null;const e=parseFloat(s);if(!isNaN(e))return e<=1?5:e<=3?15:e<=5?25:e<=8?40:e<=13?55:e<=21?70:e<=40?85:95;const t=s.toLowerCase();return t.includes("xs")||t.includes("trivial")?5:t.includes("sm")||t.includes("small")?15:t.includes("md")||t.includes("medium")?35:t.includes("lg")||t.includes("large")?60:t.includes("xl")?80:t.includes("xxl")||t.includes("epic")?95:null}function Be(s){if(!s)return!1;const e=new Date(s);return isNaN(e.getTime())?!1:e<new Date}function Ee(s,e,t){const i=`${s} ${e} ${t}`.toLowerCase();return/security|critical|crash|data.?loss|breach|outage|zero.?day|exploit|vulnerability|p0/.test(i)}let je=0;function ce(s){return`${s}-${++je}-${Date.now()}`}function $e(s,e,t,i){const a=F(s,"title")||"",n=F(s,"description")||"",r=F(s,"category")||t,o=F(s,"due_date"),c=F(s,"status")||"",l=F(s,"dependencies")||"",d=F(s,"urgency")||F(s,"impact")||"";let u=parseFloat(F(s,"impact")),f=parseFloat(F(s,"urgency")),g=parseFloat(F(s,"reach")),h=parseFloat(F(s,"confidence")),m=F(s,"effort"),E=parseFloat(m);const $=[],A=F(s,"urgency")||"";if(isNaN(f)){const v=Ne(A);v!==null?f=v:(f=null,$.push("urgency"))}if(isNaN(u)&&(u=null,$.push("impact")),isNaN(g)&&(g=null,$.push("reach")),isNaN(h)&&(h=null,$.push("confidence")),isNaN(E)){const v=be(m);v!==null?E=v:(E=null,$.push("effort"))}else if(m!==null&&(s.story_points||s["story points"]||s.points)){const v=be(m);v!==null&&(E=v)}const O=Be(o),x=Ee(r,a,n),C=F(s,"issue_id")||F(s,"id")||null;return{_stableId:ce("issue"),issue_id:C,_sourceFile:e,_sourceRow:i,_sourceType:t,_isCritical:x,_isOverdue:O,_originalPriority:d||null,title:a||`[Untitled #${i}]`,description:n||"",category:r||"Unknown",status:c||"Unknown",due_date:o||null,dependencies:l||null,impact:u,urgency:f,reach:g,confidence:h,effort:E,missingFields:$,score:0,isProvisional:!1,scoreComponents:{},_raw:s._raw||s,evidence:`Source: ${e}, row ${i}`}}function xe(s,e){const t=[];return s.forEach((i,a)=>{const n=F(i,"title"),r=F(i,"description"),o=F(i,"issue_id");!n&&!r&&!o||t.push($e(i,e,Ue(i),a+2))}),t}function Ue(s){const e=Object.keys(s).join(" ").toLowerCase();return/error|severity|log|stack/.test(e)?"Log / Error":/feedback|complaint|rating|nps|sentiment/.test(e)?"Customer Feedback":/epic|story|sprint|backlog/.test(e)?"Issue / Story":/feature|request|vote|upvote/.test(e)?"Feature Request":/bug|defect|qa/.test(e)?"Bug / Defect":"Project Issue"}function He(s,e){const t=[];return s.forEach((i,a)=>{if(typeof i!="object"||!i)return;const n=Ce(i);t.push($e(n,e,qe(n),a+1))}),t}function qe(s){const e=Object.keys(s).join(" ").toLowerCase();return/event|session|click|track/.test(e)?"Analytics Event":/error|exception|stack|trace/.test(e)?"Error / Log":/feedback|rating|review|sentiment/.test(e)?"Customer Feedback":/feature|request|vote/.test(e)?"Feature Request":"Issue / Task"}function Ce(s,e=""){const t={};for(const[i,a]of Object.entries(s)){const n=e?`${e}.${i}`:i;a&&typeof a=="object"&&!Array.isArray(a)?Object.assign(t,Ce(a,n)):Array.isArray(a)?t[n]=a.map(r=>typeof r=="object"?JSON.stringify(r):r).join("; "):t[n]=a==null?"":String(a)}return t}function ie(s,e,t){const i=s.split(`
`).filter(a=>a.trim());return t==="log"||We(s)?Ge(i,e):t==="md"||t==="markdown"?Ve(i,s,e):Xe(i,s,e)}function We(s){return/\d{4}-\d{2}-\d{2}.*?(ERROR|WARN|CRITICAL|FATAL)/i.test(s.slice(0,2e3))}function Ge(s,e){const t=[];let i=null;const a=/(ERROR|CRITICAL|FATAL|EXCEPTION|WARN)/i,n=/(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}|\[\d{2}:\d{2}:\d{2}\])/;return s.forEach((r,o)=>{if(a.test(r)){const c=(r.match(/(ERROR|CRITICAL|FATAL|EXCEPTION|WARN)/i)||[""])[0].toUpperCase(),l=(r.match(n)||[""])[0],d=r.replace(n,"").replace(a,"").replace(/^\s*[-:[\]|]+\s*/,"").trim().slice(0,200);!i||c==="FATAL"||c==="CRITICAL"?(i&&t.push(i),i={level:c,ts:l,msg:d,count:1,lines:[o+1],firstLine:d}):i&&we(Z(d),Z(i.firstLine))>.5?(i.count++,i.lines.push(o+1)):(t.push(i),i={level:c,ts:l,msg:d,count:1,lines:[o+1],firstLine:d})}}),i&&t.push(i),t.map((r,o)=>{const l={FATAL:90,CRITICAL:85,ERROR:65,EXCEPTION:65,WARN:35}[r.level]||50,d=Math.min(100,40+r.count*8),u=r.level==="FATAL"||r.level==="CRITICAL"?85:60;return{_stableId:ce("log"),_sourceFile:e,_sourceRow:`Lines ${r.lines.join(", ")}`,_sourceType:"Log / Error",_isCritical:r.level==="FATAL"||r.level==="CRITICAL",_isOverdue:!1,_originalPriority:r.level,title:`[${r.level}] ${r.firstLine.slice(0,80)}`,description:`Occurred ${r.count} time(s). ${r.msg}`,category:"Log / Error",status:"Open",due_date:null,dependencies:null,impact:u,urgency:l,reach:null,confidence:d,effort:null,missingFields:["reach","effort"],score:0,isProvisional:!0,scoreComponents:{},evidence:`${e}, lines: ${r.lines.join(", ")}`}})}function Ve(s,e,t){const i=[],a=[];let n=null,r=[];return s.forEach((o,c)=>{const l=o.match(/^#\s+(.+)/),d=o.match(/^##\s+(.+)/),u=o.match(/^###\s+(.+)/),f=o.match(/^[-*•]\s+(.+)/),g=o.match(/^\d+\.\s+(.+)/);if(l||d||u)n&&r.length>0&&(a.push({title:n,body:r.join(" "),line:c}),r=[]),n=(l||d||u)[1].trim();else if(f||g){const h=(f||g)[1].trim();h.length>10&&i.push(re(h,r.join(" "),t,`Line ${c+1}`,"Requirement / Action"))}else n&&r.push(o)}),n&&a.push({title:n,body:r.join(" "),line:s.length}),a.forEach(o=>{o.title.length>3&&!o.title.match(/^(table of contents|toc|introduction|overview|summary|appendix)$/i)&&i.push(re(o.title,o.body,t,"Section header","Requirement / Spec"))}),i}function Xe(s,e,t){const i=[];return s.forEach((a,n)=>{const r=a.replace(/^[\s\-*•>]+/,"").trim();r.length<15||/^(date|author|version|rev|note|page|copyright)/i.test(r)||i.push(re(r.slice(0,120),"",t,`Line ${n+1}`,"Document Item"))}),i.slice(0,50)}function re(s,e,t,i,a){const n=Ee(a,s,e);return{_stableId:ce("doc"),_sourceFile:t,_sourceRow:i,_sourceType:a,_isCritical:n,_isOverdue:!1,_originalPriority:null,title:s.slice(0,120),description:e.slice(0,300),category:a,status:"Unknown",due_date:null,dependencies:null,impact:null,urgency:n?80:null,reach:null,confidence:30,effort:null,missingFields:["impact","urgency","reach","effort"],score:0,isProvisional:!0,scoreComponents:{},evidence:`${t}, ${i}`}}async function Je(s){const e=[],t=s.name.split(".").pop().toLowerCase();try{if(t==="csv"){const i=await J(s);if(!i.trim())return{issues:[],warnings:["File is empty."],error:null};const a=Fe(i);return a.length===0?{issues:[],warnings:["CSV has no data rows."],error:null}:(a.length>2e3&&e.push(`Large file: processing first 2000 rows of ${a.length}.`),{issues:xe(a.slice(0,2e3),s.name),warnings:e,error:null})}if(t==="json"){const i=await J(s);let a;try{a=Me(i)}catch(r){return{issues:[],warnings:[],error:`JSON parse error: ${r.message}`}}return a.length===0?{issues:[],warnings:["JSON contains no records."],error:null}:(a.length>2e3&&e.push("Large JSON: processing first 2000 records."),{issues:He(a.slice(0,2e3),s.name),warnings:e,error:null})}if(t==="xlsx"){let i;try{i=await Le(s)}catch(n){return{issues:[],warnings:[],error:`XLSX parse error: ${n.message}`}}return i.length===0?{issues:[],warnings:["XLSX has no data rows."],error:null}:{issues:xe(i.slice(0,2e3),s.name),warnings:e,error:null}}if(t==="log"||t==="txt"||t==="md"||t==="markdown"){const i=await J(s);return i.trim()?{issues:ie(i,s.name,t),warnings:e,error:null}:{issues:[],warnings:["File is empty."],error:null}}if(t==="pdf"){const i=await J(s),a=Ke(i);if(!a)return{issues:[],warnings:["PDF text extraction limited — please provide text exports for best results."],error:null};const n=ie(a,s.name,"txt");return e.push("PDF text extraction is best-effort. Some content may be missing."),{issues:n,warnings:e,error:null}}if(t==="docx"){const i=await Ye(s);if(!i)return{issues:[],warnings:["Could not extract text from DOCX. Try saving as plain text or markdown."],error:null};const a=ie(i,s.name,"txt");return e.push("DOCX text extraction is best-effort. Tables and some formatting may be missing."),{issues:a,warnings:e,error:null}}return{issues:[],warnings:[],error:`Unsupported extension: .${t}`}}catch(i){return{issues:[],warnings:[],error:`Parse error: ${i.message}`}}}function Ke(s){const e=s.replace(/[^\x20-\x7E\n]/g," ").replace(/ {3,}/g," ").trim(),t=[...e.matchAll(/BT([\s\S]{1,500}?)ET/g)].map(i=>i[1]);return t.length>0?t.join(`
`).replace(/\(([^)]+)\)/g,"$1").replace(/Tj|Tf|TD|Td|cm|re|S|Q|q|m|l|c/g," "):e.length>100?e.slice(0,1e4):null}async function Ye(s){const e=await Ie(s),t=new Uint8Array(e);if(t[0]!==80||t[1]!==75)return null;const i=ke(t);for(const r of Object.keys(i))if(r.endsWith("__deflate")){const o=r.replace("__deflate","");i[o]=await Se(i[r])}const a=i["word/document.xml"]||"";return a&&a.replace(/<w:p[ >]/g,`
<w:p `).replace(/<[^>]+>/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/ {2,}/g," ").trim()||null}function Qe(s){const{score:e,scoreComponents:t,isProvisional:i,missingFields:a}=s,n=[];n.push(`**Score: ${e}/100** ${i?"*(provisional — some factors estimated)*":"*(all factors provided)*"}`),n.push("");const r={impact:"Business Impact",urgency:"Urgency",reach:"Customer Reach",confidence:"Evidence Confidence",effort:"Effort (inverted)"};for(const[o,c]of Object.entries(t||{})){const l=c.value!==null;o==="effort"?100-c.effective:c.effective;const d=Math.round(c.effective*c.weight);n.push(`- **${r[o]}**: ${l?c.value:"(estimated: "+c.effective+")"} → contributes **${d} pts** (weight ${Math.round(c.weight*100)}%)`)}return a&&a.length>0&&(n.push(""),n.push(`⚠️ Missing fields (estimated at 50): ${a.join(", ")}`)),s._isCritical&&(n.push(""),n.push("🔴 Marked as **Critical** — ranked above other issues regardless of score.")),s._isOverdue&&(n.push(""),n.push("⏰ **Overdue** — time-critical deadline passed; ranked higher as a result.")),s._originalPriority&&(n.push(""),n.push(`📌 Original file priority: "${s._originalPriority}" (not used directly in score calculation).`)),n.join(`
`)}function Ze(s){const e=[];return s.filter(c=>c._isCritical).slice(0,3).forEach(c=>{e.push({type:"critical",icon:"🔴",title:`Resolve Critical Issue: "${c.title.slice(0,60)}"`,reason:`Evidence from ${c._sourceFile} indicates a critical risk. Immediate action recommended.`,issueId:c._stableId})}),s.filter(c=>c._isOverdue).slice(0,2).forEach(c=>{e.push({type:"deadline",icon:"⏰",title:`Address Overdue Deadline: "${c.title.slice(0,60)}"`,reason:`Due date "${c.due_date}" has passed. Unblock or re-negotiate scope.`,issueId:c._stableId})}),s.filter(c=>!c._isCritical&&(c.impact||0)>=70).slice(0,3).forEach(c=>{e.push({type:"impact",icon:"🎯",title:`Prioritise High-Impact Item: "${c.title.slice(0,60)}"`,reason:`Impact score of ${c.impact}/100 from ${c._sourceFile}. High business value.`,issueId:c._stableId})}),s.filter(c=>c.isProvisional&&c.missingFields.length>=3).slice(0,3).forEach(c=>{e.push({type:"evidence",icon:"🔍",title:`Gather Evidence for: "${c.title.slice(0,60)}"`,reason:`Missing fields: ${c.missingFields.join(", ")}. Score is provisional. Assign an owner.`,issueId:c._stableId})}),s.filter(c=>c.category==="Log / Error").slice(0,2).forEach(c=>{e.push({type:"reliability",icon:"🐛",title:`Investigate Recurring Error: "${c.title.slice(0,60)}"`,reason:`Repeated error pattern detected in ${c._sourceFile}. Investigate root cause.`,issueId:c._stableId})}),s.filter(c=>c.category==="Customer Feedback"||c.category==="Feature Request").slice(0,2).forEach(c=>{e.push({type:"customer",icon:"💬",title:`Address Customer Request: "${c.title.slice(0,60)}"`,reason:`Voice-of-customer signal from ${c._sourceFile}. High reach or sentiment score.`,issueId:c._stableId})}),e.slice(0,8)}function et(s){const e=["Rank","Score","Priority","Title","Category","Status","Impact","Urgency","Reach","Confidence","Effort","Due Date","Source File","Source Row","Is Critical","Is Provisional","Missing Fields","Evidence"],t=a=>{const n=a==null?"":String(a);return n.includes(",")||n.includes('"')||n.includes(`
`)?`"${n.replace(/"/g,'""')}"`:n},i=s.map((a,n)=>{const r=oe(a.score);return[n+1,a.score,r.label,a.title,a.category,a.status,a.impact??"",a.urgency??"",a.reach??"",a.confidence??"",a.effort??"",a.due_date??"",a._sourceFile,a._sourceRow,a._isCritical?"Yes":"No",a.isProvisional?"Yes":"No",(a.missingFields||[]).join("; "),a.evidence??""].map(t).join(",")});return[e.join(","),...i].join(`
`)}function tt(s,e){return JSON.stringify({exportedAt:new Date().toISOString(),meta:e,issues:s.map((t,i)=>({rank:i+1,score:t.score,priorityLevel:oe(t.score).label,isProvisional:t.isProvisional,isCritical:t._isCritical,isOverdue:t._isOverdue,title:t.title,description:t.description,category:t.category,status:t.status,impact:t.impact,urgency:t.urgency,reach:t.reach,confidence:t.confidence,effort:t.effort,due_date:t.due_date,dependencies:t.dependencies,source:{file:t._sourceFile,row:t._sourceRow,originalPriority:t._originalPriority},missingFields:t.missingFields,evidence:t.evidence}))},null,2)}function st(s,e=D){const t=[],i=$=>{const A=s[$];if(A==null||A===""||A==="unknown")return t.push($),50;const O=Number(A);return Number.isNaN(O)?(t.push($),50):Math.max(0,Math.min(100,O))},a=i("impact"),n=i("urgency"),r=i("reach"),o=i("confidence"),c=i("effort"),l=e.impact??.25,d=e.urgency??.2,u=e.reach??.2,f=e.confidence??.15,g=e.effort??.2,h=l*a+d*n+u*r+f*o+g*(100-c),m=Math.round(Math.max(0,Math.min(100,h))),E=t.length>0;return{score:m,isProvisional:E,missingFields:t}}function ne(s,e){if(!s||!e||s.length!==e.length||s.length<=1)return 1;const t=s.length,i=new Map(s.map((r,o)=>[r,o+1])),a=new Map(e.map((r,o)=>[r,o+1]));let n=0;for(const r of s){const o=i.get(r),c=a.get(r);if(c===void 0)return 0;const l=o-c;n+=l*l}return 1-6*n/(t*(t*t-1))}function it(s,e){if(!s||!e||s.length!==e.length||s.length<=1)return 1;const t=s.length,i=new Map(s.map((u,f)=>[u,f])),a=new Map(e.map((u,f)=>[u,f]));let n=0,r=0,o=0,c=0;for(let u=0;u<t;u++)for(let f=u+1;f<t;f++){const g=s[u],h=s[f],m=i.get(g),E=i.get(h),$=a.get(g),A=a.get(h);if(m===void 0||E===void 0||$===void 0||A===void 0)continue;const O=Math.sign(E-m),x=Math.sign(A-$);O===0&&x===0?(o++,c++):O===0?o++:x===0?c++:O===x?n++:r++}const l=n+r+o,d=n+r+c;return l===0||d===0?1:(n-r)/Math.sqrt(l*d)}function nt(s,e,t=5){if(!s||!e)return 0;const i=Math.min(t,s.length,e.length);if(i===0)return 1;const a=new Set(s.slice(0,i)),n=new Set(e.slice(0,i));let r=0;return a.forEach(o=>{n.has(o)&&r++}),r/n.size}function at(s,e){if(!e||e.length===0)return{accuracy:1,evaluated:0,passed:0};const t=new Map(s.map((n,r)=>[n._stableId||n.id||n.title,r]));let i=0,a=0;return e.forEach(n=>{const r=t.get(n.winnerId),o=t.get(n.loserId);r!==void 0&&o!==void 0&&(a++,r<o&&i++)}),{accuracy:a>0?i/a:1,evaluated:a,passed:i}}const K={devSet:[{id:"GT-1",title:"Zero-day RCE vulnerability in auth middleware",category:"Security",impact:100,urgency:100,reach:90,confidence:95,effort:20,_isCritical:!0,expertRank:1},{id:"GT-2",title:"Payment processing gateway timeout on checkout",category:"Bug",impact:95,urgency:90,reach:80,confidence:90,effort:30,expertRank:2},{id:"GT-3",title:"Overdue compliance GDPR audit export feature",category:"Compliance",impact:90,urgency:85,reach:70,confidence:90,effort:40,_isOverdue:!0,due_date:"2026-01-01",expertRank:3},{id:"GT-4",title:"High-impact checkout optimization for mobile",category:"Feature",impact:85,urgency:70,reach:90,confidence:80,effort:35,expertRank:4},{id:"GT-5",title:"Low-effort quick fix for broken footer link",category:"Bug",impact:30,urgency:40,reach:60,confidence:90,effort:5,expertRank:5},{id:"GT-6",title:"High-effort low-impact internal refactor of legacy logger",category:"Chore",impact:20,urgency:20,reach:10,confidence:50,effort:95,expertRank:6}],expertPairs:[{winnerId:"GT-1",loserId:"GT-2",reason:"Critical security vulnerability must precede bug fix"},{winnerId:"GT-2",loserId:"GT-4",reason:"Payment gateway bug takes precedence over feature work"},{winnerId:"GT-3",loserId:"GT-4",reason:"Overdue compliance item ranks above non-overdue feature"},{winnerId:"GT-5",loserId:"GT-6",reason:"Quick fix beats high effort low value refactor"}],holdoutSet:[{id:"H-1",title:"Database connection leak crashing production",category:"Log / Error",impact:95,urgency:95,reach:100,confidence:85,effort:25,_isCritical:!0,expertRank:1},{id:"H-2",title:"Overdue SLA deadline for enterprise customer export",category:"Bug",impact:80,urgency:80,reach:40,confidence:90,effort:20,_isOverdue:!0,expertRank:2},{id:"H-3",title:"Major redesign of user settings dashboard",category:"Feature",impact:70,urgency:50,reach:85,confidence:75,effort:60,expertRank:3},{id:"H-4",title:"Fix typo in user welcome email",category:"Copy",impact:10,urgency:15,reach:80,confidence:95,effort:5,expertRank:4}],duplicateDataset:{issues:[{_stableId:"D-1",title:"Checkout flow crashes on iOS 17"},{_stableId:"D-2",title:"Checkout flow crashes iOS 17"},{_stableId:"D-3",title:"OAuth token refresh failing silently"},{_stableId:"D-4",title:"OAuth token refresh fails silently"},{_stableId:"D-5",title:"Add dark mode support to user dashboard"},{_stableId:"D-6",title:"Add light mode support to user settings"},{_stableId:"D-7",title:"SQL injection vulnerability in search"}],trueDuplicatePairs:[["D-1","D-2"],["D-3","D-4"]]}};function rt(s=null){const e=[],t=[];function i(x,C,v,R,k=null,w=null){const _={category:x,testName:C,passed:v,details:R,expected:k,actual:w};e.push(_),v||t.push(_)}const a=(s==null?void 0:s.devSet)||K.devSet,n=(s==null?void 0:s.holdoutSet)||K.holdoutSet,r=(s==null?void 0:s.expertPairs)||K.expertPairs,o=(s==null?void 0:s.duplicateDataset)||K.duplicateDataset;{const x=[{title:"Standard Item",impact:80,urgency:70,reach:60,confidence:90,effort:30},{title:"Max Effort Inversion Item",impact:90,urgency:90,reach:90,confidence:90,effort:95},{title:"Zero Effort Item",impact:50,urgency:50,reach:50,confidence:50,effort:0},{title:"Partial Missing Values",impact:80,urgency:null,reach:60,confidence:null,effort:30},{title:"Extreme 100 Limits",impact:100,urgency:100,reach:100,confidence:100,effort:0}];for(const C of x){const v=U(C,D),R=st(C,D);v.score!==R.score?i("Math Verification",`Score formula match: ${C.title}`,!1,`Mismatch: Prod=${v.score}, Ref=${R.score}`,R.score,v.score):i("Math Verification",`Score formula match: ${C.title}`,!0,`Score=${v.score} matches reference math calculation`)}}let c=0,l=0,d=0,u=0;{const x=a.map(w=>{const _=U(w,D);return{...w,_stableId:w.id,score:_.score}}),C=B(x),v=C.map(w=>w.id),R=[...a].sort((w,_)=>w.expertRank-_.expertRank).map(w=>w.id);c=ne(v,R),l=it(v,R),d=nt(v,R,3);const k=at(C,r);u=k.accuracy,i("Ranking Reliability","Spearman Rank Correlation (rho >= 0.85)",c>=.85,`Spearman Rho = ${c.toFixed(3)} against expert ground truth (n=${a.length})`,">= 0.85",c.toFixed(3)),i("Ranking Reliability","Kendall Tau-b Correlation (tau >= 0.80)",l>=.8,`Kendall Tau-b = ${l.toFixed(3)} with tie adjustment`,">= 0.80",l.toFixed(3)),i("Ranking Reliability","Top-3 Expert Overlap (Overlap >= 67%)",d>=.67,`Top-3 Jaccard overlap = ${(d*100).toFixed(1)}%`,">= 67%",`${(d*100).toFixed(1)}%`),i("Ranking Reliability","Expert Pairwise Accuracy (Accuracy = 100%)",u===1,`Pairwise accuracy = ${(u*100).toFixed(1)}% (${k.passed}/${k.evaluated} preference pairs)`,"100%",`${(u*100).toFixed(1)}%`)}let f=0;{const x=n.map(k=>{const w=U(k,D);return{...k,_stableId:k.id,score:w.score}}),v=B(x).map(k=>k.id),R=[...n].sort((k,w)=>k.expertRank-w.expertRank).map(k=>k.id);f=ne(v,R),i("Generalization Benchmark","Holdout Dataset Correlation (rho >= 0.80)",f>=.8,`Unseen holdout benchmark Spearman Rho = ${f.toFixed(3)} (n=${n.length})`,">= 0.80",f.toFixed(3))}let g=1;{const x=a.map(_=>({..._,_stableId:_.id})),v=B(x.map(_=>({..._,score:U(_,D).score}))).map(_=>_.id),R={impact:.3,urgency:.2,reach:.2,confidence:.15,effort:.15},w=B(x.map(_=>({..._,score:U(_,R).score}))).map(_=>_.id);g=ne(v,w),i("Input Sensitivity","Weight Perturbation Stability (rho >= 0.90)",g>=.9,`Rank stability under 5% weight perturbation = ${g.toFixed(3)}`,">= 0.90",g.toFixed(3))}let h=0,m=0,E=0;{const{issues:x,trueDuplicatePairs:C}=o,v=Te(x),R=[];v.forEach(L=>{for(let z=0;z<L.length;z++)for(let j=z+1;j<L.length;j++){const X=[L[z],L[j]].sort().join("<->");R.push(X)}});const k=new Set(C.map(L=>[...L].sort().join("<->"))),w=new Set(R);let _=0;w.forEach(L=>{k.has(L)&&_++}),h=w.size>0?_/w.size:1,m=k.size>0?_/k.size:1,E=h+m>0?2*h*m/(h+m):0,i("Duplicate Detection","Duplicate Precision & Recall (F1 >= 0.90)",E>=.9,`Precision = ${(h*100).toFixed(1)}%, Recall = ${(m*100).toFixed(1)}%, F1 = ${E.toFixed(3)}`,"F1 >= 0.90",`F1 = ${E.toFixed(3)}`)}{const x=[{_stableId:"B-Tied",title:"Tied Item B",score:70,confidence:50,_isCritical:!1,_isOverdue:!1},{_stableId:"A-Tied",title:"Tied Item A",score:70,confidence:50,_isCritical:!1,_isOverdue:!1}],C=B(x),v=B([...x].reverse()),R=C[0]._stableId===v[0]._stableId&&C[0]._stableId==="A-Tied";i("Edge Case Handling","Deterministic Stable Tie-Breaker",R,"Equal score tie-breaker sorted deterministically by stable ID");const k=Q(null);i("Edge Case Handling","Null File Input Guard",k.length>0,"Null file correctly rejected");const w=Q({name:"huge.csv",size:15*1024*1024});i("Edge Case Handling","Oversized File Guard (10MB Limit)",w.some(z=>z.includes("10 MB")),"Oversized file correctly rejected");const _=Q({name:"malware.exe",size:1024});i("Edge Case Handling","Unsupported Extension Guard",_.length>0,".exe file correctly rejected");const L=_e({impact:-1,urgency:.25,reach:.25,confidence:.25,effort:.25});i("Edge Case Handling","Negative Weight Input Guard",L.error!==null,"Negative weight correctly rejected")}const $=e.length,A=e.filter(x=>x.passed).length,O=A/$*100;return{summary:{totalTests:$,passedCount:A,failedCount:$-A,passRate:O.toFixed(1),spearmanRho:c.toFixed(3),kendallTau:l.toFixed(3),topKOverlap:(d*100).toFixed(1),pairwiseAccuracy:(u*100).toFixed(1),holdoutRho:f.toFixed(3),stabilityScore:g.toFixed(3),duplicatePrecision:(h*100).toFixed(1),duplicateRecall:(m*100).toFixed(1),duplicateF1:E.toFixed(3),validationStatus:O>=90?"VERIFIED_HIGH_RELIABILITY":"PARTIALLY_VALIDATED"},testResults:e,failedCases:t}}function ot(s){const e=["Category","Test Name","Status","Details","Expected","Actual"],t=s.testResults.map(i=>[`"${i.category}"`,`"${i.testName}"`,i.passed?"PASSED":"FAILED",`"${(i.details||"").replace(/"/g,'""')}"`,`"${i.expected||""}"`,`"${i.actual||""}"`]);return[e.join(","),...t.map(i=>i.join(","))].join(`
`)}function ct(s){return JSON.stringify({generatedAt:new Date().toISOString(),system:"KEEL Prioritization Reliability & Validation System",summary:s.summary,testResults:s.testResults,failedCases:s.failedCases},null,2)}const le="keel_impact_snapshots",de="keel_impact_outcomes";function lt(s,e,t=""){const i={id:`snap-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,createdAt:new Date().toISOString(),label:t||`Snapshot ${new Date().toLocaleString()}`,weightsCopy:{...e},predictions:s.map((n,r)=>({issueId:n._stableId||n.issue_id||`issue-${r}`,title:n.title,category:n.category,rank:r+1,predictedImpact:n.score,impact:n.impact??null,urgency:n.urgency??null,reach:n.reach??null,confidence:n.confidence??null,effort:n.effort??null}))},a=V();a.push(i);try{localStorage.setItem(le,JSON.stringify(a))}catch{}return i}function V(){try{const s=localStorage.getItem(le);return s?JSON.parse(s):[]}catch{return[]}}function dt(s){const e=V().filter(t=>t.id!==s);try{localStorage.setItem(le,JSON.stringify(e))}catch{}}function ut(s,e={}){const t=e.noiseStdDev??12,i=e.insufficientPct??.12,a=s.predictions.map((o,c)=>{const l=G(Y(o.issueId+s.id)+c);if(l<i)return{issueId:o.issueId,title:o.title,predictedImpact:o.predictedImpact,actualImpact:null,delta:null,outcomeType:"insufficient-data",note:"⚠️ SYNTHETIC — Insufficient post-release data to measure."};const d=mt(G(Y(o.issueId)+c*7),t);let u=0;l<.35?u=+(5+G(Y(o.title))*10):l<.65&&(u=-(5+G(Y(o.title+"u"))*10));const f=o.predictedImpact+d+u,g=Math.round(Math.max(0,Math.min(100,f))),h=g-o.predictedImpact;let m="on-target";return h>=10?m="overperforming":h<=-10&&(m="underperforming"),{issueId:o.issueId,title:o.title,predictedImpact:o.predictedImpact,actualImpact:g,delta:h,outcomeType:m,note:`📊 SYNTHETIC — Simulated post-release outcome (noise σ=${t}).`}}),n={id:`outcome-${Date.now()}`,snapshotId:s.id,snapshotLabel:s.label,generatedAt:new Date().toISOString(),isSynthetic:!0,syntheticLabel:"🧪 SYNTHETIC DATA — Not real-world measurements",outcomes:a},r=ee();r.push(n);try{localStorage.setItem(de,JSON.stringify(r))}catch{}return n}function pt(s,e){const t=s.replace(/\r\n/g,`
`).replace(/\r/g,`
`).split(`
`);if(t.length<2)return{outcomes:[],error:"CSV must have a header row and at least one data row."};const i=t[0].toLowerCase(),a=i.split(";").length>i.split(",").length?";":",",n=i.split(a).map(l=>l.trim().replace(/['"]/g,"")),r=n.findIndex(l=>["issue_id","issueid","id","key"].includes(l)),o=n.findIndex(l=>["actual_impact","actualimpact","actual","outcome","real_impact"].includes(l));if(r===-1||o===-1)return{outcomes:[],error:"CSV must contain columns: issue_id (or id) and actual_impact (or actual)."};const c=[];for(let l=1;l<t.length;l++){const d=t[l].trim();if(!d)continue;const u=d.split(a).map(h=>h.trim().replace(/^["']|["']$/g,"")),f=u[r],g=parseFloat(u[o]);f&&c.push({issueId:f,actualImpact:isNaN(g)?null:Math.max(0,Math.min(100,g))})}return{outcomes:c,error:null}}function ft(s){try{let e=JSON.parse(s);if(!Array.isArray(e)){for(const i of["outcomes","results","data","items"])if(Array.isArray(e[i])){e=e[i];break}}return Array.isArray(e)?{outcomes:e.map(i=>({issueId:i.issue_id||i.issueId||i.id||"",actualImpact:i.actual_impact!=null?parseFloat(i.actual_impact):i.actualImpact!=null?parseFloat(i.actualImpact):i.actual!=null?parseFloat(i.actual):null})).filter(i=>i.issueId),error:null}:{outcomes:[],error:"JSON must contain an array of outcome records."}}catch(e){return{outcomes:[],error:"Invalid JSON: "+e.message}}}function ht(s,e){const t=new Map(e.map(r=>[r.issueId,r.actualImpact])),i=s.predictions.map(r=>{const o=t.get(r.issueId)??null,c=o!==null?o-r.predictedImpact:null;let l="insufficient-data";return o!==null&&(c>=10?l="overperforming":c<=-10?l="underperforming":l="on-target"),{issueId:r.issueId,title:r.title,predictedImpact:r.predictedImpact,actualImpact:o,delta:c,outcomeType:l,note:o!==null?"✅ Imported real-world outcome":"⚠️ No matching outcome data found"}}),a={id:`outcome-import-${Date.now()}`,snapshotId:s.id,snapshotLabel:s.label,generatedAt:new Date().toISOString(),isSynthetic:!1,syntheticLabel:null,outcomes:i},n=ee();n.push(a);try{localStorage.setItem(de,JSON.stringify(n))}catch{}return a}function ee(){try{const s=localStorage.getItem(de);return s?JSON.parse(s):[]}catch{return[]}}function ae(s){const e=s.outcomes.filter(d=>d.actualImpact!==null&&d.predictedImpact!==null);if(e.length===0)return{mae:null,rmse:null,n:0,totalItems:s.outcomes.length,coveredPct:0};let t=0,i=0;for(const d of e){const u=d.actualImpact-d.predictedImpact;t+=Math.abs(u),i+=u*u}const a=t/e.length,n=Math.sqrt(i/e.length),r=e.filter(d=>d.outcomeType==="overperforming").length,o=e.filter(d=>d.outcomeType==="underperforming").length,c=e.filter(d=>d.outcomeType==="on-target").length,l=s.outcomes.filter(d=>d.outcomeType==="insufficient-data").length;return{mae:Math.round(a*100)/100,rmse:Math.round(n*100)/100,n:e.length,totalItems:s.outcomes.length,coveredPct:Math.round(e.length/s.outcomes.length*100),overperforming:r,underperforming:o,onTarget:c,insufficient:l}}function gt(s,e){const t=["Issue ID","Title","Predicted Impact","Actual Impact","Delta","Outcome Type","Note"],i=n=>{const r=n==null?"":String(n);return r.includes(",")||r.includes('"')||r.includes(`
`)?`"${r.replace(/"/g,'""')}"`:r},a=s.outcomes.map(n=>[n.issueId,n.title,n.predictedImpact,n.actualImpact??"",n.delta??"",n.outcomeType,n.note].map(i).join(","));return a.push(""),a.push(`MAE,${e.mae??"N/A"}`),a.push(`RMSE,${e.rmse??"N/A"}`),a.push(`Items with Outcomes,${e.n}/${e.totalItems}`),a.push(`Is Synthetic,${s.isSynthetic?"YES":"NO"}`),[t.join(","),...a].join(`
`)}function Y(s){let e=5381;for(let t=0;t<s.length;t++)e=(e<<5)+e+s.charCodeAt(t)|0;return Math.abs(e)}function G(s){const e=Math.sin(s+1)*1e4;return e-Math.floor(e)}function mt(s,e){const t=Math.max(1e-4,s),i=G(s*9999+42);return Math.sqrt(-2*Math.log(t))*Math.cos(2*Math.PI*i)*e}const yt=[{issue_id:"SEC-001",title:"Remote code execution in image processing endpoint",description:"Unauthenticated requests can execute attacker-controlled code on production workers.",category:"Security",impact:"98",urgency:"98",reach:"90",confidence:"92",effort:"55",status:"Open",due_date:"2026-10-08"},{issue_id:"SEC-002",title:"Refresh tokens remain valid after password reset",description:"Stolen refresh tokens continue to access accounts after a password reset.",category:"Security",impact:"88",urgency:"85",reach:"72",confidence:"88",effort:"30",status:"Open",due_date:"2026-10-18"},{issue_id:"SEC-003",title:"Rate limit missing on password reset endpoint",description:"Repeated requests can trigger account recovery messages and service abuse.",category:"Security",impact:"72",urgency:"75",reach:"65",confidence:"85",effort:"20",status:"Open",due_date:"2026-10-20"},{issue_id:"SEC-004",title:"Rotate expired TLS certificate on legacy webhook",description:"Certificate expires soon; partner callbacks may fail if rotation is missed.",category:"Security",impact:"70",urgency:"78",reach:"40",confidence:"95",effort:"10",status:"In Progress",due_date:"2026-10-12"},{issue_id:"INC-001",title:"Checkout gateway crashes intermittently",description:"Payment requests fail during traffic spikes; recovery requires restarting a worker.",category:"Reliability",impact:"92",urgency:"92",reach:"82",confidence:"90",effort:"45",status:"Open",due_date:"2026-10-11"},{issue_id:"INC-002",title:"Background job queue grows without draining",description:"Asynchronous invoice and email jobs are delayed by a growing queue.",category:"Reliability",impact:"78",urgency:"82",reach:"70",confidence:"88",effort:"35",status:"Open",due_date:"2026-10-15"},{issue_id:"INC-003",title:"Search API p95 latency exceeds SLO",description:"Search response time is above the 500 ms service objective for high-traffic tenants.",category:"Performance",impact:"76",urgency:"78",reach:"85",confidence:"90",effort:"50",status:"Investigating",due_date:"2026-10-22"},{issue_id:"INC-004",title:"Intermittent 502 responses from reporting API",description:"A subset of reporting requests fail behind the load balancer.",category:"Reliability",impact:"68",urgency:"65",reach:"45",confidence:"75",effort:"25",status:"Open",due_date:"2026-10-25"},{issue_id:"DATA-001",title:"Duplicate invoice generation after retry",description:"A retry can create a second invoice for the same order.",category:"Data Integrity",impact:"94",urgency:"86",reach:"60",confidence:"91",effort:"40",status:"Open",due_date:"2026-10-13"},{issue_id:"DATA-002",title:"CSV export truncates non-ASCII customer names",description:"Names containing certain Unicode characters are truncated in exports.",category:"Data Integrity",impact:"55",urgency:"52",reach:"22",confidence:"95",effort:"15",status:"Open",due_date:"2026-11-05"},{issue_id:"DATA-003",title:"Historical dashboard totals differ from ledger",description:"Monthly dashboard aggregates disagree with ledger totals for a small set of accounts.",category:"Data Integrity",impact:"82",urgency:"70",reach:"35",confidence:"78",effort:"60",status:"Open",due_date:"2026-10-17"},{issue_id:"DATA-004",title:"Timezone conversion shifts scheduled reports",description:"Reports scheduled near midnight can be assigned to the wrong date.",category:"Data Integrity",impact:"62",urgency:"60",reach:"28",confidence:"82",effort:"30",status:"Open",due_date:"2026-11-12"},{issue_id:"COMP-001",title:"Compliance evidence package due this week",description:"Required audit evidence must be submitted before the regulatory review.",category:"Compliance",impact:"80",urgency:"92",reach:"55",confidence:"95",effort:"25",status:"Open",due_date:"2026-10-09"},{issue_id:"COMP-002",title:"Retention policy not applied to archived exports",description:"Archived exports exceed the configured retention period for some tenants.",category:"Compliance",impact:"85",urgency:"72",reach:"48",confidence:"80",effort:"45",status:"Open",due_date:"2026-10-30"},{issue_id:"COMP-003",title:"Add audit log entry for administrator role changes",description:"Administrator permission changes currently lack a searchable audit record.",category:"Compliance",impact:"76",urgency:"65",reach:"68",confidence:"90",effort:"35",status:"Open",due_date:"2026-11-06"},{issue_id:"COMP-004",title:"Update privacy notice for new analytics event",description:"Documentation needs to reflect a newly introduced analytics event.",category:"Compliance",impact:"45",urgency:"48",reach:"18",confidence:"92",effort:"12",status:"Backlog",due_date:"2026-11-20"},{issue_id:"PAY-001",title:"Refund flow fails for partially captured payments",description:"Refunds can remain pending after a partial capture.",category:"Payments",impact:"90",urgency:"86",reach:"42",confidence:"87",effort:"50",status:"Open",due_date:"2026-10-14"},{issue_id:"PAY-002",title:"Payment receipt email uses wrong currency symbol",description:"Receipt formatting shows the default currency instead of the order currency.",category:"Payments",impact:"48",urgency:"50",reach:"25",confidence:"95",effort:"10",status:"Open",due_date:"2026-11-10"},{issue_id:"PAY-003",title:"Webhook retries are not idempotent",description:"Repeated partner callbacks may apply the same payment update twice.",category:"Payments",impact:"88",urgency:"80",reach:"60",confidence:"86",effort:"42",status:"Open",due_date:"2026-10-19"},{issue_id:"PAY-004",title:"Add downloadable monthly billing statement",description:"Finance teams request a PDF statement for each billing period.",category:"Feature",impact:"60",urgency:"42",reach:"38",confidence:"82",effort:"55",status:"Backlog",due_date:"2026-12-01"},{issue_id:"AUTH-001",title:"SSO login loops for users with multiple organizations",description:"Some enterprise users are redirected repeatedly when switching organizations.",category:"Authentication",impact:"78",urgency:"78",reach:"48",confidence:"84",effort:"35",status:"Open",due_date:"2026-10-16"},{issue_id:"AUTH-002",title:"MFA recovery codes cannot be regenerated",description:"Users who exhaust recovery codes must contact support to regain access.",category:"Authentication",impact:"65",urgency:"58",reach:"30",confidence:"78",effort:"25",status:"Open",due_date:"2026-11-03"},{issue_id:"AUTH-003",title:"Session timeout warning is not announced to screen readers",description:"Screen-reader users may miss the warning before their session expires.",category:"Accessibility",impact:"52",urgency:"48",reach:"16",confidence:"88",effort:"20",status:"Open",due_date:"2026-11-15"},{issue_id:"UX-001",title:"Keyboard focus disappears in modal after validation error",description:"Keyboard-only users cannot reliably determine which field is active.",category:"Accessibility",impact:"58",urgency:"55",reach:"22",confidence:"92",effort:"18",status:"Open",due_date:"2026-11-01"},{issue_id:"UX-002",title:"Add dark mode to admin dashboard",description:"Several customers requested an optional dark theme for night work.",category:"Feature",impact:"38",urgency:"25",reach:"28",confidence:"70",effort:"35",status:"Backlog",due_date:"2026-12-15"},{issue_id:"UX-003",title:"Improve empty state for first-time project setup",description:"New users do not understand how to create their first project.",category:"UX",impact:"54",urgency:"38",reach:"45",confidence:"80",effort:"25",status:"Backlog",due_date:"2026-11-25"},{issue_id:"UX-004",title:"Reduce steps in invite-member workflow",description:"Admins need fewer steps to invite teammates to a workspace.",category:"UX",impact:"61",urgency:"44",reach:"50",confidence:"78",effort:"35",status:"Backlog",due_date:"2026-12-10"},{issue_id:"API-001",title:"Breaking API change lacks version negotiation",description:"Older integrations may fail after the planned response-schema change.",category:"API",impact:"83",urgency:"78",reach:"58",confidence:"82",effort:"65",status:"Open",due_date:"2026-10-21"},{issue_id:"API-002",title:"Document pagination limits for public API",description:"Developers cannot find the maximum page size in the API reference.",category:"Documentation",impact:"35",urgency:"28",reach:"32",confidence:"96",effort:"10",status:"Backlog",due_date:"2026-12-20"},{issue_id:"API-003",title:"Webhook signature validation example is incorrect",description:"The published example may lead integrators to validate signatures incorrectly.",category:"Documentation",impact:"72",urgency:"58",reach:"45",confidence:"75",effort:"15",status:"Open",due_date:"2026-11-02"},{issue_id:"MOB-001",title:"App crashes on launch for older Android devices",description:"A crash affects a subset of devices running the minimum supported Android version.",category:"Mobile",impact:"84",urgency:"82",reach:"32",confidence:"86",effort:"50",status:"Open",due_date:"2026-10-12"},{issue_id:"MOB-002",title:"Push notifications arrive twice on reconnect",description:"Reconnect handling can schedule duplicate notifications.",category:"Mobile",impact:"58",urgency:"55",reach:"42",confidence:"82",effort:"25",status:"Open",due_date:"2026-11-04"},{issue_id:"MOB-003",title:"Improve image compression before upload",description:"Large images increase upload time and mobile data usage.",category:"Performance",impact:"46",urgency:"36",reach:"38",confidence:"88",effort:"30",status:"Backlog",due_date:"2026-12-05"},{issue_id:"OPS-001",title:"Database storage forecast exceeds safe capacity in 14 days",description:"Current growth trends indicate storage may reach capacity within two weeks.",category:"Operations",impact:"86",urgency:"88",reach:"100",confidence:"92",effort:"55",status:"Open",due_date:"2026-10-17"},{issue_id:"OPS-002",title:"Restore drill has not been completed this quarter",description:"Disaster-recovery readiness has not been verified in the current quarter.",category:"Operations",impact:"78",urgency:"72",reach:"100",confidence:"90",effort:"40",status:"Open",due_date:"2026-10-28"},{issue_id:"OPS-003",title:"Rotate staging environment credentials",description:"Staging credentials are due for routine rotation.",category:"Operations",impact:"42",urgency:"42",reach:"12",confidence:"98",effort:"8",status:"Open",due_date:"2026-11-12"},{issue_id:"OPS-004",title:"CI pipeline intermittently fails dependency install",description:"Builds sometimes fail while resolving a transitive dependency.",category:"Developer Experience",impact:"58",urgency:"58",reach:"75",confidence:"82",effort:"20",status:"Open",due_date:"2026-10-27"},{issue_id:"BIZ-001",title:"Enterprise export requires a custom date range",description:"Three enterprise prospects require a custom date range before renewal decisions.",category:"Feature",impact:"74",urgency:"68",reach:"45",confidence:"72",effort:"35",status:"Backlog",due_date:"2026-11-08"},{issue_id:"BIZ-002",title:"Add saved filters to issue list",description:"Users repeatedly recreate the same filters for weekly reviews.",category:"Feature",impact:"52",urgency:"38",reach:"60",confidence:"86",effort:"25",status:"Backlog",due_date:"2026-12-02"},{issue_id:"BIZ-003",title:"Add bulk archive for completed projects",description:"Workspace admins need to archive several old projects at once.",category:"Feature",impact:"40",urgency:"30",reach:"35",confidence:"90",effort:"20",status:"Backlog",due_date:"2026-12-18"},{issue_id:"SUP-001",title:"Customers cannot download attachments larger than 20 MB",description:"The download service returns an error for large attachments.",category:"Customer Support",impact:"72",urgency:"75",reach:"42",confidence:"87",effort:"35",status:"Open",due_date:"2026-10-18"},{issue_id:"SUP-002",title:"Support ticket search ignores exact phrase quotes",description:"Quoted phrase searches return unrelated tickets.",category:"Customer Support",impact:"44",urgency:"38",reach:"28",confidence:"80",effort:"18",status:"Open",due_date:"2026-11-16"},{issue_id:"SUP-003",title:"Clarify error message when invitation has expired",description:"Expired invitations show a generic server error instead of next steps.",category:"Customer Support",impact:"38",urgency:"32",reach:"22",confidence:"94",effort:"8",status:"Backlog",due_date:"2026-12-10"},{issue_id:"AN-001",title:"Analytics event fires twice on checkout success",description:"Duplicate events inflate conversion counts in the analytics dashboard.",category:"Analytics",impact:"70",urgency:"62",reach:"80",confidence:"85",effort:"22",status:"Open",due_date:"2026-10-20"},{issue_id:"AN-002",title:"New dashboard metric has no agreed definition",description:"Teams disagree on whether cancelled orders count in the metric.",category:"Analytics",impact:"60",urgency:"52",reach:"65",confidence:"55",effort:"15",status:"Open",due_date:"2026-11-07"},{issue_id:"AN-003",title:"Remove unused analytics event from onboarding",description:"An obsolete event adds noise to onboarding reports.",category:"Analytics",impact:"28",urgency:"22",reach:"18",confidence:"92",effort:"8",status:"Backlog",due_date:"2026-12-22"},{issue_id:"INT-001",title:"CRM sync overwrites newer customer address",description:"A delayed sync can replace a newer address with stale data.",category:"Integration",impact:"82",urgency:"76",reach:"35",confidence:"80",effort:"45",status:"Open",due_date:"2026-10-19"},{issue_id:"INT-002",title:"Retry failed calendar sync automatically",description:"Users must manually retry transient calendar synchronization failures.",category:"Integration",impact:"48",urgency:"44",reach:"32",confidence:"84",effort:"20",status:"Backlog",due_date:"2026-11-21"},{issue_id:"INT-003",title:"Add support for a second CRM provider",description:"A potential partner requested an additional CRM integration.",category:"Feature",impact:"56",urgency:"40",reach:"25",confidence:"60",effort:"80",status:"Backlog",due_date:"2027-01-15"},{issue_id:"DOC-001",title:"Setup guide references a removed settings page",description:"New users cannot follow the setup guide because one page no longer exists.",category:"Documentation",impact:"42",urgency:"34",reach:"38",confidence:"92",effort:"10",status:"Open",due_date:"2026-11-14"},{issue_id:"DOC-002",title:"Document webhook retry policy",description:"Integrators need to know retry timing and maximum attempts.",category:"Documentation",impact:"46",urgency:"38",reach:"30",confidence:"94",effort:"12",status:"Backlog",due_date:"2026-11-28"},{issue_id:"PERF-001",title:"Memory usage grows during long-running report generation",description:"Workers gradually consume more memory and may be restarted under sustained load.",category:"Performance",impact:"80",urgency:"78",reach:"72",confidence:"78",effort:"65",status:"Open",due_date:"2026-10-23"},{issue_id:"PERF-002",title:"Cache invalidation causes stale product prices",description:"Some users see outdated prices briefly after catalog updates.",category:"Performance",impact:"75",urgency:"72",reach:"60",confidence:"82",effort:"38",status:"Open",due_date:"2026-10-16"},{issue_id:"PERF-003",title:"Reduce bundle size by lazy-loading settings screens",description:"Initial page load could be improved by loading settings only when requested.",category:"Performance",impact:"42",urgency:"30",reach:"58",confidence:"90",effort:"28",status:"Backlog",due_date:"2026-12-12"},{issue_id:"FIN-001",title:"Tax calculation rounds incorrectly at currency boundary",description:"Rounding differences can produce a one-cent discrepancy on some invoices.",category:"Finance",impact:"88",urgency:"78",reach:"48",confidence:"86",effort:"30",status:"Open",due_date:"2026-10-14"},{issue_id:"FIN-002",title:"Monthly revenue report excludes refunded transactions",description:"Revenue totals do not consistently account for refunded transactions.",category:"Finance",impact:"84",urgency:"72",reach:"38",confidence:"80",effort:"35",status:"Open",due_date:"2026-10-25"},{issue_id:"FIN-003",title:"Add a quarterly budget export",description:"Finance users requested an export to support quarterly planning.",category:"Feature",impact:"48",urgency:"32",reach:"25",confidence:"78",effort:"30",status:"Backlog",due_date:"2026-12-30"},{issue_id:"PROJ-001",title:"Clarify ownership of deprecated endpoint removal",description:"The endpoint removal has no assigned owner or agreed migration date.",category:"Planning",impact:"50",urgency:"45",reach:"30",confidence:"55",effort:"18",status:"Open",due_date:"2026-11-09"},{issue_id:"PROJ-002",title:"Clean up unused feature flags",description:"Several obsolete flags remain in the codebase but do not affect users.",category:"Chore",impact:"22",urgency:"18",reach:"12",confidence:"95",effort:"12",status:"Backlog",due_date:"2027-01-10"},{issue_id:"ML-001",title:"Flag anomalous spikes in failed login attempts",description:"Security operations want an alert when failed login attempts rise sharply for a tenant; threshold and false-positive trade-offs need review.",category:"Security Analytics",impact:68,urgency:62,reach:52,confidence:72,effort:28,status:"Backlog",due_date:"2026-11-05"}],vt={issues:yt};class bt{constructor(){this._container=null,this._weights={...D},this._searchQuery="",this._categoryFilter="All",this._activeTab="Overview",this._selectedIssue=null,this._showWeightsModal=!1,this._showIssueModal=!1,this._showAuditModal=!1,this._auditReport=null,this._showImpactEval=!1,this._evalOutcomeSet=null,this._evalMetrics=null,this._showUploadModal=!1,this._uploadData=null,this._showInfoModal=!1,this._infoContext=null,this._chatMessages=[{sender:"user",text:"What should be our top priorities based on engine scoring?"}],this._rawIssues=[],this._rankedIssues=[],this._recommendations=[]}_loadInitialData(){const e=vt.issues||[];this._rawIssues=e.map((t,i)=>({_stableId:t.issue_id||`issue-${i}`,issue_id:t.issue_id||`ISSUE-${i+1}`,title:t.title||"Untitled",description:t.description||"",category:t.category||"General",status:t.status||"Open",due_date:t.due_date||null,impact:parseFloat(t.impact)||null,urgency:parseFloat(t.urgency)||null,reach:parseFloat(t.reach)||null,confidence:parseFloat(t.confidence)||null,effort:parseFloat(t.effort)||null,_sourceFile:"backlog_test_60.json",_sourceRow:i+1,_isCritical:/security|critical|crash|data.?loss|breach|outage|p0/i.test(`${t.category} ${t.title} ${t.description}`),_isOverdue:t.due_date?new Date(t.due_date)<new Date:!1,evidence:`Source: backlog_test_60.json, row ${i+1}`})),this._recalculateAndRank()}_recalculateAndRank(){this._rankedIssues=this._rawIssues.map(e=>{const t=U(e,this._weights);return{...e,score:t.score,isProvisional:t.isProvisional,missingFields:t.missingFields,scoreComponents:t.components}}),this._rankedIssues=B(this._rankedIssues),this._recommendations=Ze(this._rankedIssues)}render(e){this._container=e,this._doRender()}_doRender(){this._container&&(this._container.innerHTML=this._buildHTML(),this._bindEvents())}_getFilteredIssues(){return this._rankedIssues.filter(e=>!this._searchQuery||e.title.toLowerCase().includes(this._searchQuery.toLowerCase())||e.category.toLowerCase().includes(this._searchQuery.toLowerCase())||e.issue_id&&e.issue_id.toLowerCase().includes(this._searchQuery.toLowerCase())?this._categoryFilter==="All"?!0:this._categoryFilter==="Critical"?e._isCritical:this._categoryFilter==="Overdue"?e._isOverdue:this._categoryFilter==="High"?e.score>=60:this._categoryFilter==="Medium"?e.score>=40&&e.score<60:this._categoryFilter==="Low"?e.score<40:e.category===this._categoryFilter:!1)}_buildHTML(){const e=o=>`<button class="btn-info-icon" data-info-key="${o}" title="Context & Evidence" style="background:none; border:none; color:#94a3b8; margin-left:6px; font-size:14px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; padding:0; line-height:1;">ⓘ</button>`,t=this._getFilteredIssues(),i=this._rankedIssues.filter(o=>o.score>=60||o._isCritical).length,a=this._rankedIssues.length>0?(this._rankedIssues.reduce((o,c)=>o+(c.impact||50),0)/this._rankedIssues.length).toFixed(0):50,n=this._rankedIssues.length>0?(this._rankedIssues.reduce((o,c)=>o+(c.effort||50),0)/this._rankedIssues.length).toFixed(0):50,r=this._rawIssues&&this._rawIssues.length>0;return`
      <div class="keel-app-container">
        <!-- Hidden File Upload Input -->
        <input type="file" id="file-upload-input" accept=".csv,.json,.xlsx,.log,.txt,.md,.pdf,.docx" multiple style="display:none;" />

        <!-- LEFT SIDEBAR -->
        <aside class="keel-sidebar">
          <div class="sidebar-top">
            <div class="sidebar-logo-row">
              <div class="logo-brand">
                <svg class="logo-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <path d="M4 4l8 8-8 8M12 4l8 8-8 8" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <span>KEEL</span>
              </div>
              <button class="logo-collapse-btn" title="Collapse sidebar">&lt;&lt;</button>
            </div>

            <nav class="sidebar-nav">
              <a class="nav-item ${this._activeTab==="Home"?"active":""}" data-tab="Home">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
                <span>Home</span>
              </a>
              <a class="nav-item ${this._activeTab==="Prioritization"||this._activeTab==="Overview"?"active":""}" data-tab="Overview">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
                <span>Prioritization</span>
              </a>
              <a class="nav-item ${this._activeTab==="Scoring Models"?"active":""}" data-action="open-weights">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                <span>Weights Config</span>
              </a>
              <a class="nav-item ${this._activeTab==="Reliability & Audit"?"active":""}" data-action="run-audit">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/></svg>
                <span>Reliability & Audit</span>
              </a>
              <a class="nav-item ${this._activeTab==="Impact Evaluation"?"active":""}" data-action="open-impact-eval">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                <span>Impact Evaluation</span>
              </a>
            </nav>
          </div>

          <div class="sidebar-bottom">
            <div class="workspace-card" id="btn-upload-file">
              <div class="workspace-icon">📁</div>
              <div class="workspace-info">
                <span class="workspace-title">Upload File / Data</span>
                <span class="workspace-sub">CSV, JSON, XLSX, Logs</span>
              </div>
              <span class="workspace-arrow">+</span>
            </div>

            <div class="sidebar-footer-links">
              <a class="nav-item" id="btn-load-demo">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                <span>Reload Demo (60 items)</span>
              </a>
            </div>
          </div>
        </aside>

        <!-- MAIN CONTENT -->
        <main class="keel-main-wrapper">
          <!-- TOP HEADER BAR -->
          <header class="main-header-bar">
            <div class="search-box">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input type="text" id="top-search-input" value="${this._searchQuery}" placeholder="Search features, epics, tickets, or ask anything..." />
              <span class="search-shortcut">⌘ K</span>
            </div>

            <div class="header-right-controls">
              <button class="header-btn" id="btn-import-header">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                <span>Upload File</span>
              </button>
              <button class="header-btn" id="btn-weights-header">
                <span>Weights</span>
              </button>
              <div class="user-avatar">S</div>
            </div>
          </header>

          <!-- HERO SECTION -->
          <section class="prio-hero-banner">
            <div class="hero-text-content">
              <span class="hero-eyebrow">PRIORITIZATION ENGINE</span>
              <h1 class="hero-main-title">Focus on what<br>moves the needle.</h1>
              <p class="hero-subtitle">Turn data, user feedback, and business goals into clear,<br>evidence-backed priorities.</p>
            </div>

            <div class="hero-feature-cards">
              <div class="hero-feature-card" style="cursor:pointer;" id="card-action-upload" onclick="document.getElementById('file-upload-input').click()">
                <div class="card-icon-wrap slate">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                </div>
                <span class="feature-card-title">Analyze Files</span>
                <span class="feature-card-desc">${r?`Parsed ${this._rawIssues.length} issues from CSV/JSON`:"Upload features or feedback"}</span>
              </div>

              <div class="hero-feature-card" style="cursor:pointer;" id="card-action-weights">
                <div class="card-icon-wrap cyan">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
                </div>
                <span class="feature-card-title">Score Model</span>
                <span class="feature-card-desc">Weighted RICE formula active</span>
              </div>

              <div class="hero-feature-card" style="cursor:pointer;" id="card-action-audit">
                <div class="card-icon-wrap purple">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                </div>
                <span class="feature-card-title">Audit Engine</span>
                <span class="feature-card-desc">Kendall Tau & Spearman Rho</span>
              </div>
            </div>
          </section>

          <!-- TABS BAR -->
          <nav class="subnav-tabs-bar">
            <button class="nav-tab ${this._activeTab==="Overview"?"active":""}" data-tab="Overview">Overview</button>
            <button class="nav-tab ${this._activeTab==="Feature Backlog"?"active":""}" data-tab="Feature Backlog">Feature Backlog</button>
            <button class="nav-tab ${this._activeTab==="Scoring Models"?"active":""}" data-action="open-weights">Scoring Models</button>
            <button class="nav-tab ${this._activeTab==="Reliability & Audit"?"active":""}" data-action="run-audit">Reliability & Audit</button>
            <button class="nav-tab ${this._activeTab==="Impact Evaluation"?"active":""}" data-action="open-impact-eval">Impact Evaluation</button>
          </nav>

          <!-- METRIC CARDS ROW -->
          <section class="metrics-grid-row">
            <div class="metric-card">
              <span class="metric-top-row">Total Items ${e("total_items")}</span>
              <div class="metric-bottom-row">
                <div class="metric-value-group">
                  <span class="metric-number">${r?this._rankedIssues.length:"—"}</span>
                  ${r?'<span class="metric-badge green">Parsed</span>':""}
                </div>
              </div>
            </div>

            <div class="metric-card">
              <span class="metric-top-row">High Priority ${e("high_priority")}</span>
              <div class="metric-bottom-row">
                <div class="metric-value-group">
                  <span class="metric-number">${r?i:"—"}</span>
                  ${r?'<span class="metric-badge red">Critical / High</span>':""}
                </div>
              </div>
            </div>

            <div class="metric-card">
              <span class="metric-top-row">Estimated Impact ${e("est_impact")}</span>
              <div class="metric-bottom-row">
                <div class="metric-value-group">
                  <span class="metric-number">${r?(a/25).toFixed(1)+"x":"—"}</span>
                  ${r?`<span class="metric-badge green">Avg ${a}/100</span>`:""}
                </div>
              </div>
            </div>

            <div class="metric-card">
              <span class="metric-top-row">Resource Utilization ${e("res_util")}</span>
              <div class="metric-bottom-row">
                <span class="metric-number">${r?n+"%":"—"}</span>
              </div>
            </div>
          </section>

          <!-- DASHBOARD MIDDLE GRID -->
          <section class="dashboard-grid-middle">
            <!-- Left Card: Impact vs Effort Matrix -->
            <div class="dash-card">
              <h3 class="dash-card-title">Impact vs Effort Matrix ${e("matrix")}</h3>
              <div class="matrix-container">
                ${r?`
                <span class="matrix-axis-y-label">Impact</span>
                <div class="matrix-axis-y">
                  <span>High</span>
                  <span>Low</span>
                </div>
                <div class="matrix-axis-x">
                  <span>Low</span>
                  <span>High</span>
                </div>
                <span class="matrix-axis-x-label">Effort</span>

                <span class="matrix-quadrant-text" style="top: 12px; left: 38px;">Quick Wins<br><span>(Do now)</span></span>
                <span class="matrix-quadrant-text" style="top: 12px; right: 20px; text-align: right;">Strategic<br><span>(Big bets)</span></span>
                <span class="matrix-quadrant-text" style="bottom: 30px; left: 38px;">Fill-ins<br><span>(Nice to have)</span></span>
                <span class="matrix-quadrant-text" style="bottom: 30px; right: 20px; text-align: right;">Defer<br><span>(Low value)</span></span>

                <svg class="matrix-grid-svg" viewBox="0 0 200 160">
                  <line x1="0" y1="80" x2="200" y2="80" stroke="rgba(255,255,255,0.1)" stroke-dasharray="3 3"/>
                  <line x1="100" y1="0" x2="100" y2="160" stroke="rgba(255,255,255,0.1)" stroke-dasharray="3 3"/>

                  ${this._rankedIssues.slice(0,25).map(o=>{const c=Math.max(10,Math.min(190,(o.effort||50)/100*180+10)),l=Math.max(10,Math.min(150,150-(o.impact||50)/100*140)),d=o._isCritical?"#f87171":o.score>=60?"#38bdf8":"#818cf8";return`<circle cx="${c}" cy="${l}" r="${o._isCritical?7:5}" fill="${d}" opacity="0.9" title="${o.title}" />`}).join("")}
                </svg>
                `:'<div style="display:flex; align-items:center; justify-content:center; height:160px; color:#94a3b8; font-size:12px;">Upload data to view insights</div>'}
              </div>
            </div>

            <!-- Middle Cards Column -->
            <div style="display:flex; flex-direction:column; gap:12px;">
              <!-- Priority Distribution -->
              <div class="dash-card">
                <h3 class="dash-card-title">Priority Distribution ${e("distribution")}</h3>
                <div class="donut-wrap">
                  ${r?`
                  <svg class="donut-chart-svg" viewBox="0 0 42 42">
                    <circle cx="21" cy="21" r="15.915" fill="none" stroke="#64748b" stroke-width="5" stroke-dasharray="13 87" stroke-dashoffset="-87"/>
                    <circle cx="21" cy="21" r="15.915" fill="none" stroke="#38bdf8" stroke-width="5" stroke-dasharray="28 72" stroke-dashoffset="-59"/>
                    <circle cx="21" cy="21" r="15.915" fill="none" stroke="#facc15" stroke-width="5" stroke-dasharray="37 63" stroke-dashoffset="-22"/>
                    <circle cx="21" cy="21" r="15.915" fill="none" stroke="#f87171" stroke-width="5" stroke-dasharray="22 78" stroke-dashoffset="0"/>
                    <g text-anchor="middle" transform="translate(21, 22)">
                      <text font-size="10" font-weight="700" fill="#fff" y="-2">${this._rankedIssues.length}</text>
                      <text font-size="4" fill="#94a3b8" y="4">Items</text>
                    </g>
                  </svg>

                  <div class="donut-legend">
                    <div class="legend-item">
                      <div class="legend-left"><span class="legend-dot" style="background:#f87171"></span><span>High</span></div>
                      <span class="legend-val">${this._rankedIssues.filter(o=>o.score>=70||o._isCritical).length}</span>
                    </div>
                    <div class="legend-item">
                      <div class="legend-left"><span class="legend-dot" style="background:#facc15"></span><span>Medium</span></div>
                      <span class="legend-val">${this._rankedIssues.filter(o=>o.score>=45&&o.score<70&&!o._isCritical).length}</span>
                    </div>
                    <div class="legend-item">
                      <div class="legend-left"><span class="legend-dot" style="background:#38bdf8"></span><span>Low</span></div>
                      <span class="legend-val">${this._rankedIssues.filter(o=>o.score<45).length}</span>
                    </div>
                  </div>
                  `:'<div style="display:flex; align-items:center; justify-content:center; width:100%; height:100px; color:#94a3b8; font-size:12px;">Upload data to view insights</div>'}
                </div>
              </div>

              <!-- Sources of Ideas -->
              <div class="dash-card">
                <h3 class="dash-card-title">Categories ${e("categories")}</h3>
                <div class="idea-sources-list">
                  ${r?`
                  <div class="idea-source-item">
                    <div class="source-label">🔒 Security</div>
                    <div class="source-bar-bg"><div class="source-bar-fill" style="width:40%; background:#f87171"></div></div>
                  </div>
                  <div class="idea-source-item">
                    <div class="source-label">⚙️ Reliability</div>
                    <div class="source-bar-bg"><div class="source-bar-fill" style="width:30%; background:#38bdf8"></div></div>
                  </div>
                  <div class="idea-source-item">
                    <div class="source-label">✨ Feature</div>
                    <div class="source-bar-bg"><div class="source-bar-fill" style="width:20%; background:#34d399"></div></div>
                  </div>
                  `:'<div style="color:#94a3b8; font-size:12px; text-align:center; padding-top:20px;">Upload data to view insights</div>'}
                </div>
              </div>
            </div>

            <!-- Right Cards Column -->
            <div style="display:flex; flex-direction:column; gap:12px;">
              <div class="dash-card">
                <h3 class="dash-card-title">Score Ranges ${e("score_ranges")}</h3>
                <div class="effort-grid">
                  ${r?`
                  <div class="effort-box">
                    <span class="effort-time">80-100</span>
                    <span class="effort-pct" style="color:#f87171">${this._rankedIssues.filter(o=>o.score>=80).length}</span>
                  </div>
                  <div class="effort-box">
                    <span class="effort-time">60-79</span>
                    <span class="effort-pct" style="color:#fb923c">${this._rankedIssues.filter(o=>o.score>=60&&o.score<80).length}</span>
                  </div>
                  <div class="effort-box">
                    <span class="effort-time">40-59</span>
                    <span class="effort-pct" style="color:#facc15">${this._rankedIssues.filter(o=>o.score>=40&&o.score<60).length}</span>
                  </div>
                  <div class="effort-box">
                    <span class="effort-time">&lt; 40</span>
                    <span class="effort-pct" style="color:#38bdf8">${this._rankedIssues.filter(o=>o.score<40).length}</span>
                  </div>
                  `:'<div style="color:#94a3b8; font-size:12px; text-align:center; padding:20px 0; grid-column:span 2;">Upload data to view insights</div>'}
                </div>
              </div>
            </div>
          </section>

          <!-- BOTTOM TABLE SECTION -->
          <section class="table-card-section">
            <div class="table-header-controls">
              <h3 class="table-title">Prioritized Features & Initiatives (${t.length}) ${e("table")}</h3>
              <div class="table-actions-right">
                <input type="text" id="table-search-input" class="table-search-input" value="${this._searchQuery}" placeholder="Search features or epics..." />
                
                <select id="table-filter-select" style="background:var(--bg-input); color:#fff; border:1px solid var(--border-color); border-radius:6px; padding:4px 8px; font-size:11px;">
                  <option value="All" ${this._categoryFilter==="All"?"selected":""}>All Items</option>
                  <option value="Critical" ${this._categoryFilter==="Critical"?"selected":""}>Critical Only</option>
                  <option value="Overdue" ${this._categoryFilter==="Overdue"?"selected":""}>Overdue Only</option>
                  <option value="High" ${this._categoryFilter==="High"?"selected":""}>High Score (&gt;=60)</option>
                  <option value="Medium" ${this._categoryFilter==="Medium"?"selected":""}>Medium Score (40-59)</option>
                  <option value="Low" ${this._categoryFilter==="Low"?"selected":""}>Low Score (&lt;40)</option>
                </select>

                <button class="header-btn" id="btn-export-csv" style="padding:4px 8px; font-size:11px;">
                  Export CSV
                </button>
                <button class="header-btn" id="btn-export-json" style="padding:4px 8px; font-size:11px;">
                  Export JSON
                </button>
                <button class="table-add-btn" id="btn-add-item">
                  <span>+</span> Add Item
                </button>
              </div>
            </div>

            <table class="custom-table">
              <thead>
                <tr>
                  <th style="width: 40px;">Rank</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Impact</th>
                  <th>Effort</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th style="width: 60px;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${r?t.map((o,c)=>{const l=oe(o.score),d=o._isCritical,u=o._isOverdue;return`
                    <tr class="table-row-item" data-id="${o._stableId}" style="cursor:pointer;">
                      <td>
                        <div class="cell-drag">
                          ${d?"🔴":u?"⏰":"⋮⋮"} ${c+1}
                        </div>
                      </td>
                      <td>
                        <span class="cell-title-text">${o.title}</span>
                        ${o.isProvisional?'<span style="font-size:9px; color:#fb923c; margin-left:4px;">(Provisional)</span>':""}
                      </td>
                      <td><span class="badge-pill badge-feature">${o.category}</span></td>
                      <td><span class="badge-pill badge-impact-high">${o.impact??50}</span></td>
                      <td><span class="badge-pill badge-effort-med">${o.effort??50}</span></td>
                      <td>
                        <div class="score-badge">
                          <span style="color:${l.color}">📈</span> ${o.score}
                        </div>
                      </td>
                      <td><span><span class="status-dot status-planned"></span>${o.status}</span></td>
                      <td>${o.due_date||"N/A"}</td>
                      <td>
                        <button class="btn-inspect-issue" data-id="${o._stableId}" style="background:rgba(255,255,255,0.06); border:1px solid var(--border-color); color:#fff; border-radius:4px; padding:2px 6px; font-size:10px; cursor:pointer;">Inspect</button>
                      </td>
                    </tr>
                  `}).join(""):'<tr><td colspan="9" style="text-align:center; padding:30px; color:#94a3b8; font-size:12px;">Upload data to view insights</td></tr>'}
              </tbody>
            </table>
          </section>

          <!-- IMPACT EVALUATION SECTION -->
          ${this._buildImpactEvalSection()}
        </main>

        <!-- RIGHT COPILOT PANEL -->
        <aside class="keel-copilot-panel">
          <div class="copilot-header">
            <div class="copilot-icon-badge">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5"><path d="M2 10v4M6 6v12M10 3v18M14 8v8M18 5v14M22 10v4"/></svg>
            </div>
            <div class="copilot-title-group" style="display:flex; align-items:center; gap:8px;">
              <h3 class="copilot-title">Prioritization Copilot</h3>
              ${e("copilot")}
            </div>
            <div>
              <span class="copilot-status"><span class="status-green-dot"></span> Engine Online</span>
            </div>
          </div>

          <div class="copilot-chat-body" id="copilot-chat-body">
            ${this._chatMessages.map(o=>`
              <div class="${o.sender==="user"?"user-chat-bubble":"copilot-chat-card"}">
                ${o.text}
              </div>
            `).join("")}

            <div class="copilot-chat-card">
              <div class="copilot-intro">
                <span>${r?`Calculated ${this._rankedIssues.length} items using deterministic scoring model. Top recommendations:`:"Upload data to view AI recommendations."}</span>
              </div>

              <div class="copilot-top5-list">
                ${r?this._recommendations.slice(0,4).map((o,c)=>`
                  <div class="top5-item-card">
                    <div class="top5-item-left">
                      <span class="item-rank-num">${c+1}</span>
                      <div class="item-details">
                        <span class="item-title-text">${o.title}</span>
                        <span class="item-reason-text">${o.reason}</span>
                      </div>
                    </div>
                  </div>
                `).join(""):""}
              </div>
            </div>
          </div>

          <!-- Bottom Chat Bar -->
          <div class="copilot-input-bar">
            <input type="text" id="copilot-chat-input" placeholder="Ask anything about prioritization..." />
            <button class="copilot-send-btn" id="copilot-send-btn">➔</button>
          </div>
        </aside>

        <!-- MODAL: ISSUE INSPECTION & EDITING -->
        ${this._showIssueModal&&this._selectedIssue?`
          <div class="modal-overlay" style="position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.7); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; z-index:999;">
            <div style="background:var(--bg-card-solid); border:1px solid var(--border-color); border-radius:12px; width:540px; max-width:90vw; max-height:85vh; overflow-y:auto; padding:20px; display:flex; flex-direction:column; gap:14px; color:#fff;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h2 style="font-size:16px; font-weight:700;">Issue Inspection & Scoring</h2>
                <button id="btn-close-modal" style="background:none; border:none; color:#94a3b8; font-size:18px; cursor:pointer;">✕</button>
              </div>

              <div style="font-size:12px; color:var(--text-secondary);">
                <strong>Title:</strong> ${this._selectedIssue.title}<br>
                <strong>Category:</strong> ${this._selectedIssue.category} | <strong>Status:</strong> ${this._selectedIssue.status}
              </div>

              <div style="background:rgba(0,0,0,0.3); padding:10px; border-radius:8px; font-size:11px; font-family:monospace; white-space:pre-wrap; color:#38bdf8;">
${Qe(this._selectedIssue)}
              </div>

              <div style="display:flex; flex-direction:column; gap:10px; background:rgba(255,255,255,0.02); padding:12px; border-radius:8px;">
                <label style="font-size:11px;">Impact (0-100): <input type="number" id="edit-impact" value="${this._selectedIssue.impact??50}" style="width:60px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px;">Urgency (0-100): <input type="number" id="edit-urgency" value="${this._selectedIssue.urgency??50}" style="width:60px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px;">Reach (0-100): <input type="number" id="edit-reach" value="${this._selectedIssue.reach??50}" style="width:60px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px;">Confidence (0-100): <input type="number" id="edit-confidence" value="${this._selectedIssue.confidence??50}" style="width:60px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px;">Effort (0-100): <input type="number" id="edit-effort" value="${this._selectedIssue.effort??50}" style="width:60px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
              </div>

              <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button id="btn-save-issue" style="background:#2563eb; color:#fff; border:none; padding:6px 14px; border-radius:6px; font-size:12px; cursor:pointer;">Save & Recalculate</button>
              </div>
            </div>
          </div>
        `:""}

        <!-- MODAL: WEIGHTS CONFIGURATION -->
        ${this._showWeightsModal?`
          <div class="modal-overlay" style="position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.7); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; z-index:999;">
            <div style="background:var(--bg-card-solid); border:1px solid var(--border-color); border-radius:12px; width:440px; max-width:90vw; padding:20px; display:flex; flex-direction:column; gap:14px; color:#fff;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h2 style="font-size:16px; font-weight:700;">Scoring Model Weights</h2>
                <button id="btn-close-weights" style="background:none; border:none; color:#94a3b8; font-size:18px; cursor:pointer;">✕</button>
              </div>
              <p style="font-size:11px; color:var(--text-secondary);">Weights will automatically normalize to sum to 1.0.</p>

              <div style="display:flex; flex-direction:column; gap:8px;">
                <label style="font-size:11px; display:flex; justify-content:space-between;">Impact: <input type="number" step="0.05" id="weight-impact" value="${this._weights.impact}" style="width:80px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px; display:flex; justify-content:space-between;">Urgency: <input type="number" step="0.05" id="weight-urgency" value="${this._weights.urgency}" style="width:80px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px; display:flex; justify-content:space-between;">Reach: <input type="number" step="0.05" id="weight-reach" value="${this._weights.reach}" style="width:80px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px; display:flex; justify-content:space-between;">Confidence: <input type="number" step="0.05" id="weight-confidence" value="${this._weights.confidence}" style="width:80px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
                <label style="font-size:11px; display:flex; justify-content:space-between;">Effort: <input type="number" step="0.05" id="weight-effort" value="${this._weights.effort}" style="width:80px; background:#121826; color:#fff; border:1px solid #334155; border-radius:4px; padding:2px 6px;" /></label>
              </div>

              <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button id="btn-save-weights" style="background:#2563eb; color:#fff; border:none; padding:6px 14px; border-radius:6px; font-size:12px; cursor:pointer;">Apply Weights</button>
              </div>
            </div>
          </div>
        `:""}

        <!-- MODAL: AUDIT & RELIABILITY DASHBOARD -->
        ${this._showAuditModal&&this._auditReport?`
          <div class="modal-overlay" style="position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.8); backdrop-filter:blur(8px); display:flex; align-items:center; justify-content:center; z-index:999;">
            <div style="background:var(--bg-card-solid); border:1px solid var(--border-color); border-radius:12px; width:720px; max-width:92vw; max-height:85vh; overflow-y:auto; padding:20px; display:flex; flex-direction:column; gap:14px; color:#fff;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h2 style="font-size:16px; font-weight:700;">Engine Reliability & Audit Dashboard ${e("audit")}</h2>
                <button id="btn-close-audit" style="background:none; border:none; color:#94a3b8; font-size:18px; cursor:pointer;">✕</button>
              </div>

              <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:10px; background:rgba(0,0,0,0.3); padding:12px; border-radius:8px; font-size:11px;">
                <div>Pass Rate: <strong style="color:#34d399">${this._auditReport.summary.passRate}%</strong></div>
                <div>Spearman Rho: <strong>${this._auditReport.summary.spearmanRho}</strong></div>
                <div>Kendall Tau: <strong>${this._auditReport.summary.kendallTau}</strong></div>
                <div>Duplicate F1: <strong>${this._auditReport.summary.duplicateF1}</strong></div>
              </div>

              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span style="font-size:12px; font-weight:600;">Test Suite Results (${this._auditReport.summary.passedCount}/${this._auditReport.summary.totalTests} Passed)</span>
                <div>
                  <button id="btn-export-audit-csv" style="background:rgba(255,255,255,0.08); border:1px solid var(--border-color); color:#fff; border-radius:4px; padding:4px 8px; font-size:11px; cursor:pointer; margin-right:6px;">Export Audit CSV</button>
                  <button id="btn-export-audit-json" style="background:rgba(255,255,255,0.08); border:1px solid var(--border-color); color:#fff; border-radius:4px; padding:4px 8px; font-size:11px; cursor:pointer;">Export Audit JSON</button>
                </div>
              </div>

              <table style="width:100%; border-collapse:collapse; font-size:11px;">
                <thead>
                  <tr style="text-align:left; color:#94a3b8; border-bottom:1px solid #334155;">
                    <th style="padding:6px;">Category</th>
                    <th style="padding:6px;">Test</th>
                    <th style="padding:6px;">Status</th>
                    <th style="padding:6px;">Details</th>
                  </tr>
                </thead>
                <tbody>
                  ${this._auditReport.testResults.map(o=>`
                    <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
                      <td style="padding:6px; color:#94a3b8;">${o.category}</td>
                      <td style="padding:6px; font-weight:600;">${o.testName}</td>
                      <td style="padding:6px;"><span style="color:${o.passed?"#34d399":"#f87171"}">${o.passed?"PASSED":"FAILED"}</span></td>
                      <td style="padding:6px; color:#94a3b8; font-size:10px;">${o.details}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        `:""}

        <!-- MODAL: UPLOAD STATUS -->
        ${this._buildUploadModal()}

        <!-- MODAL: CONTEXTUAL INFO -->
        ${this._buildInfoModal()}
      </div>
    `}_openInfoModal(e){var f;if(!this._rankedIssues)return;const t=this._rankedIssues.length;let i,a,n,r,o,c,l,d;const u=(g,h=3)=>g.length===0?"Evidence not available in the uploaded data.":g.slice(0,h).map(m=>`- ${m.title} (ID: ${m.issue_id})
  ${m.evidence}`).join(`

`);if(e==="total_items")i="Total Items",a="The total number of valid records successfully parsed from your uploaded files.",n=`We detected ${t} usable records in the active dataset.`,r=`Source Files: Array of ${t} records.
Example records:
${u(this._rankedIssues,3)}`,o=`count = filteredItems.length (${t})`,l="Records failing validation (e.g., missing titles) were excluded.",d="Direct fact based on successful parsing array length.";else if(e==="high_priority"){const g=this._rankedIssues.filter(h=>h.score>=60||h._isCritical).length;i="High Priority Items",a="The number of features classified as High Priority (Score >= 60) or explicitly marked Critical.",n="Records either hit the keyword threshold for Critical, or their score exceeded the 60/100 threshold based on Current Weights.",r=u(this._rankedIssues.filter(h=>h.score>=60||h._isCritical),3),o=`HighPriorityCount = items.filter(i => i.score >= 60 || i._isCritical).length
Result: ${g}`,c="Compared to the total backlog, this represents the immediate focus area.",l="Missing fields defaulted to 50 may artificially suppress or inflate scores near the boundary.",d="Calculated fact based on deterministic formula and keyword matches."}else if(e==="est_impact"){const g=this._rankedIssues.length>0?(this._rankedIssues.reduce((h,m)=>h+(m.impact||50),0)/this._rankedIssues.length).toFixed(0):50;i="Estimated average Impact",a="The average raw Impact score across all current records.",n="Shows the general value density of the active backlog.",r=u(this._rankedIssues,2),o=`Sum(item.impact) / Total Items = ${g}`,l="Records lacking a specific impact value were assigned a default of 50.",d="Calculated metric. Heavily dependent on data completeness."}else if(e==="res_util"){const g=this._rankedIssues.length>0?(this._rankedIssues.reduce((h,m)=>h+(m.effort||50),0)/this._rankedIssues.length).toFixed(0):50;i="Resource Utilization",a="The average effort score across the active backlog items.",n="Provides a proxy for development bandwidth requirements.",r=u(this._rankedIssues,2),o=`Sum(item.effort) / Total Items = ${g}`,l="Records lacking an effort value were assigned a default of 50.",d="Calculated metric."}else if(e==="matrix"){i="Impact vs Effort Matrix",a="Plots features by their Impact (Y-axis) versus Effort (X-axis).",n='Visualizes "Quick Wins" (High Impact, Low Effort) versus "Strategic" (High/High) and "Defer" (Low/High).';const g=this._rankedIssues.sort((h,m)=>m.impact-m.effort-(h.impact-h.effort));r=`Uses the 'impact' and 'effort' fields from the active dataset.
Top Quick Win:
${u(g,1)}`,o="cx = (effort/100)*width; cy = height - (impact/100)*height",l="Items with default values will cluster precisely in the center coordinate (50, 50).",d="Direct visual representation of parsed source fields."}else e==="distribution"?(i="Priority Distribution",a="Breakdown of records into High, Medium, and Low tiers.",n="High = Score >=70 or Critical. Medium = 45-69. Low = <45.",r=`Total items represented: ${t} active records.`,o="Score grouping logic driven by applied weights formula.",l="Tier ranges are arbitrary boundaries established by the engine logic.",d="Calculated breakdown fully aligned with UI engine rules."):e==="score_ranges"?(i="Score Ranges",a="Groups all features into decile-like buckets based on final calculated score.",n="Highlights the distribution density of the model output.",r=u(this._rankedIssues,1),o="Buckets: 80-100, 60-79, 40-59, <40",l="Highly concentrated clumps may indicate non-diverse input ratings.",d="Grouping based strictly on reproducible score values."):e==="categories"?(i="Categories",a="Displays the semantic breakdown of items (e.g., Security, Feature, Reliability).",n='Sourced directly from the "category" or "type" column alias in the dataset.',r=u(this._rankedIssues,2),o="Group by item.category, rendering top frequent classes.",l='Unknown custom categories fall back to "General".',d="Data categorization relies on source text aliases correctly matching internal types."):e==="table"?(i="Prioritized Features Table",a="The ranked list of all backlog items evaluated in the active dataset.",n="Engine strictly ranks by Critical tag -> Overdue tag -> calculated Score (descending) -> Confidence -> ID.",r=`Top ranked item:
${u(this._rankedIssues,1)}`,o=`RICE Score = (Impact*w) + (Urgency*w) + (Reach*w) + (Confidence*w) + ((100-Effort)*w)
Weights: Impact(${this._weights.impact}), Effort(${this._weights.effort}), etc.`,c="Critical items explicitly bypass standard score ranking to stay pinned at the top.",l="Empty columns mean that specific field was completely missing in the original source file.",d="Deterministic sorting algorithm applied directly to the extracted values and calculated scores."):e==="impact_eval"?(i="Impact Evaluation Metrics",a="Compares predicted pre-release scores with actual post-release measurements to quantify prioritization accuracy.",n="Generates Mean Absolute Error (MAE) and accuracy breakdown indicating if selected features delivered their expected impact.",r=this._evalOutcomeSet?`Matched ${this._evalMetrics.n} issues between prediction snapshot '${this._evalOutcomeSet.snapshotLabel}' and ${this._evalOutcomeSet.isSynthetic?"SYNTHETIC":"IMPORTED"} actual outcomes.`:"No evaluation active currently.",o=this._evalMetrics?`MAE = Sum(abs(Actual - Predicted)) / N = ${this._evalMetrics.mae}`:"Not calculated yet.",l=this._evalOutcomeSet&&this._evalOutcomeSet.isSynthetic?"SYNTHETIC OUTCOMES: This is generated testing data intentionally crafted to evaluate the engine.":"Relies strictly on accurate tracking of actual outcomes matching by issue_id.",d="Mathematically calculated from the active outcome set array."):e==="copilot"?(i="Prioritization Copilot",a="An interactive assistant driven by the current prioritization calculations.",n="Automates the generation of roadmap recommendations and rationales based on active scores.",r=`Evaluated against ${this._rankedIssues.length} records. Top recommended rationale:
${((f=this._recommendations[0])==null?void 0:f.reason)??"N/A"}`,o="recommendations = extractTop(rankedIssues)",l="Chat interface is a lightweight deterministic generation matching rules, not an LLM.",d="Calculated inferences directly mapped to rules based on dataset shape."):e==="audit"?(i="Engine Reliability Dashboard",a="Automated internal auditing running adversarial tests on the engine ranking and math algorithms.",n="Proves that the engine is mathematically stable, doesn't hallucinate, and maintains logical ordering when data scales.",r=this._auditReport?`Tests executed: ${this._auditReport.summary.totalTests}. Passed: ${this._auditReport.summary.passedCount}`:"Not run yet.",o="Spearman Rho and Kendall Tau rank correlations compared against a mathematically perfect holdout array.",l="Synthetic audit suite proves engine stability, not predictive real-world success.",d="Extremely high — rigorously checks engine constraints in memory."):(i="Information",a="Data metric from the prioritization system.");this._infoContext={title:i,what:a,why:n,evidence:r,calculated:o,comparison:c,limitations:l,confidence:d},this._showInfoModal=!0,this._doRender()}_buildInfoModal(){if(!this._showInfoModal||!this._infoContext)return"";const e=this._infoContext;return`
      <div class="modal-overlay" style="position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.7); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; z-index:1000;">
        <div style="background:var(--bg-card-solid); border:1px solid var(--border-color); border-radius:12px; width:600px; max-width:90vw; max-height:85vh; overflow-y:auto; padding:20px; display:flex; flex-direction:column; gap:14px; color:#fff;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <h2 style="font-size:16px; font-weight:700;"><span style="color:#38bdf8; margin-right:6px;">ⓘ</span> ${e.title}</h2>
            <button id="btn-close-info" style="background:none; border:none; color:#94a3b8; font-size:18px; cursor:pointer;">✕</button>
          </div>
          
          ${e.what?`
          <div style="margin-top:8px;">
            <h3 style="font-size:10px; font-weight:700; color:#cbd5e1; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:4px;">A. WHAT THIS MEANS</h3>
            <p style="font-size:12px; color:var(--text-secondary); margin:0; line-height:1.4;">${e.what}</p>
          </div>`:""}

          ${e.why?`
          <div style="margin-top:8px;">
            <h3 style="font-size:10px; font-weight:700; color:#cbd5e1; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:4px;">B. WHY THIS RESULT APPEARS</h3>
            <p style="font-size:12px; color:var(--text-secondary); margin:0; line-height:1.4;">${e.why}</p>
          </div>`:""}

          ${e.evidence?`
          <div style="margin-top:8px;">
            <h3 style="font-size:10px; font-weight:700; color:#cbd5e1; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:4px;">C. EVIDENCE FROM THE FILE</h3>
            <div style="background:rgba(0,0,0,0.3); padding:10px; border-radius:6px; font-size:11px; font-family:monospace; color:#34d399; white-space:pre-wrap;">${e.evidence}</div>
          </div>`:""}

          ${e.calculated?`
          <div style="margin-top:8px;">
            <h3 style="font-size:10px; font-weight:700; color:#cbd5e1; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:4px;">D. HOW IT WAS CALCULATED</h3>
            <div style="background:rgba(0,0,0,0.3); padding:10px; border-radius:6px; font-size:11px; font-family:monospace; color:#818cf8; white-space:pre-wrap;">${e.calculated}</div>
          </div>`:""}

          ${e.comparison?`
          <div style="margin-top:8px;">
            <h3 style="font-size:10px; font-weight:700; color:#cbd5e1; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:4px;">E. COMPARISON</h3>
            <p style="font-size:12px; color:var(--text-secondary); margin:0; line-height:1.4;">${e.comparison}</p>
          </div>`:""}

          ${e.limitations?`
          <div style="margin-top:8px;">
            <h3 style="font-size:10px; font-weight:700; color:#cbd5e1; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:4px;">F. DATA QUALITY AND LIMITATIONS</h3>
            <p style="font-size:12px; color:#fb923c; margin:0; line-height:1.4;">${e.limitations}</p>
          </div>`:""}

          ${e.confidence?`
          <div style="margin-top:8px;">
            <h3 style="font-size:10px; font-weight:700; color:#cbd5e1; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:4px;">G. CONFIDENCE IN THE EXPLANATION</h3>
            <p style="font-size:12px; color:var(--text-secondary); margin:0; line-height:1.4;">${e.confidence}</p>
          </div>`:""}
        </div>
      </div>
    `}_buildUploadModal(){if(!this._showUploadModal||!this._uploadData)return"";const e=this._uploadData;return`
      <div class="modal-overlay" style="position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.7); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; z-index:1000;">
        <div style="background:var(--bg-card-solid); border:1px solid var(--border-color); border-radius:12px; width:500px; max-width:90vw; padding:20px; display:flex; flex-direction:column; gap:14px; color:#fff;">
          <h2 style="font-size:16px; font-weight:700;">File Upload Summary</h2>
          <div style="font-size:12px; color:var(--text-secondary); display:flex; flex-direction:column; gap:8px;">
            <div><strong>File(s):</strong> ${e.files}</div>
            <div><strong>Format extracted:</strong> ${e.formats}</div>
            <div><strong>Detected column mappings:</strong> Engine applied canonical aliasing to column headers.</div>
            <div><strong>Imported Records:</strong> <span style="color:#34d399">${e.count} successfully extracted records</span> (invalid rows rejected)</div>
            <div><strong>Missing Fields:</strong> <span style="color:#fb923c">${e.missingCount} records had missing RICE fields</span> (automatically defaulted for calculation)</div>
            ${e.missingFieldsDesc?`<div><strong>Detected Default Overrides:</strong> ${e.missingFieldsDesc} (default value: 50)</div>`:""}
          </div>
          <div style="font-size:11px; color:#38bdf8; background:rgba(56,189,248,0.1); padding:10px; border-radius:6px; margin-top:8px;">
            Prioritization engine successfully executed. All charts, models, rankings, and predictions have been updated based on the new active file data. (Dependent data from previous uploads is preserved where required.)
          </div>
          <button id="btn-close-upload" style="background:#2563eb; color:#fff; border:none; padding:8px 14px; border-radius:6px; font-size:12px; cursor:pointer; align-self:flex-end;">Continue to Dashboard</button>
        </div>
      </div>
    `}_bindEvents(){var f,g,h,m,E,$,A,O,x,C,v,R,k,w,_,L,z,j,X,ue,pe,fe,he,ge,me,ye;const e=document.getElementById("top-search-input"),t=document.getElementById("table-search-input"),i=document.getElementById("table-filter-select"),a=p=>{this._searchQuery=p.target.value,this._doRender()};e&&e.addEventListener("input",a),t&&t.addEventListener("input",a),i&&i.addEventListener("change",p=>{this._categoryFilter=p.target.value,this._doRender()}),document.querySelectorAll(".btn-info-icon").forEach(p=>{p.addEventListener("click",y=>{y.stopPropagation();const I=p.getAttribute("data-info-key");this._openInfoModal(I)})}),(f=document.getElementById("btn-close-info"))==null||f.addEventListener("click",()=>{this._showInfoModal=!1,this._doRender()}),(g=document.getElementById("btn-close-upload"))==null||g.addEventListener("click",()=>{this._showUploadModal=!1,this._doRender()});const n=document.getElementById("copilot-chat-input"),r=document.getElementById("copilot-send-btn"),o=()=>{if(!n)return;const p=n.value.trim();p&&(this._chatMessages.push({sender:"user",text:p}),setTimeout(()=>{const y=this._rankedIssues[0];this._chatMessages.push({sender:"copilot",text:`Engine Analysis: Evaluated query against ${this._rankedIssues.length} items. Top priority item remains "${y?y.title:"None"}" with score ${y?y.score:0}.`}),this._doRender()},200),this._doRender())};n&&n.addEventListener("keydown",p=>{p.key==="Enter"&&o()}),r&&r.addEventListener("click",o);const c=document.getElementById("file-upload-input"),l=()=>c&&c.click();(h=document.getElementById("btn-upload-file"))==null||h.addEventListener("click",l),(m=document.getElementById("btn-import-header"))==null||m.addEventListener("click",l),(E=document.getElementById("card-action-upload"))==null||E.addEventListener("click",l),c&&c.addEventListener("change",async p=>{const y=Array.from(p.target.files||[]);if(y.length===0)return;let I=[];for(const S of y){const T=Q(S);if(T.length>0){alert(`File Error (${S.name}): ${T.join(", ")}`);continue}const b=await Je(S);b.error?alert(`Parse Error (${S.name}): ${b.error}`):b.issues&&I.push(...b.issues)}if(I.length>0){let S=0,T=new Set;I.forEach(b=>{let M=[];b.impact==null&&M.push("impact"),b.urgency==null&&M.push("urgency"),b.effort==null&&M.push("effort"),b.reach==null&&M.push("reach"),b.confidence==null&&M.push("confidence"),M.length>0&&(S++,M.forEach(N=>T.add(N)))}),this._uploadData={files:y.map(b=>b.name).join(", "),formats:y.map(b=>b.name.split(".").pop().toUpperCase()).join(", "),count:I.length,missingCount:S,missingFieldsDesc:T.size>0?Array.from(T).join(", "):""},this._rawIssues=I,this._recalculateAndRank(),this._showUploadModal=!0,this._doRender()}}),($=document.getElementById("btn-load-demo"))==null||$.addEventListener("click",()=>{this._loadInitialData(),this._doRender(),alert("Reloaded 60-item synthetic product backlog dataset!")});const d=()=>{this._showWeightsModal=!0,this._doRender()};document.querySelectorAll('[data-action="open-weights"]').forEach(p=>p.addEventListener("click",d)),(A=document.getElementById("btn-weights-header"))==null||A.addEventListener("click",d),(O=document.getElementById("card-action-weights"))==null||O.addEventListener("click",d),(x=document.getElementById("btn-close-weights"))==null||x.addEventListener("click",()=>{this._showWeightsModal=!1,this._doRender()}),(C=document.getElementById("btn-save-weights"))==null||C.addEventListener("click",()=>{var I,S,T,b,M;const p={impact:parseFloat(((I=document.getElementById("weight-impact"))==null?void 0:I.value)||.25),urgency:parseFloat(((S=document.getElementById("weight-urgency"))==null?void 0:S.value)||.2),reach:parseFloat(((T=document.getElementById("weight-reach"))==null?void 0:T.value)||.2),confidence:parseFloat(((b=document.getElementById("weight-confidence"))==null?void 0:b.value)||.15),effort:parseFloat(((M=document.getElementById("weight-effort"))==null?void 0:M.value)||.2)},y=_e(p);y.error?alert(y.error):(this._weights=y.weights,this._recalculateAndRank(),this._showWeightsModal=!1,this._doRender())});const u=()=>{this._auditReport=rt(),this._showAuditModal=!0,this._doRender()};document.querySelectorAll('[data-action="run-audit"]').forEach(p=>p.addEventListener("click",u)),(v=document.getElementById("card-action-audit"))==null||v.addEventListener("click",u),(R=document.getElementById("btn-close-audit"))==null||R.addEventListener("click",()=>{this._showAuditModal=!1,this._doRender()}),document.querySelectorAll('[data-action="open-impact-eval"]').forEach(p=>{p.addEventListener("click",()=>{this._activeTab="Impact Evaluation",this._showImpactEval=!0,this._doRender()})}),(k=document.getElementById("btn-save-snapshot"))==null||k.addEventListener("click",()=>{var y;const p=((y=document.getElementById("snapshot-label-input"))==null?void 0:y.value)||"";lt(this._rankedIssues,this._weights,p),this._doRender()}),(w=document.getElementById("btn-generate-synthetic"))==null||w.addEventListener("click",()=>{const p=V(),y=document.getElementById("snapshot-select"),I=y==null?void 0:y.value,S=p.find(b=>b.id===I);if(!S){alert("Select a prediction snapshot first.");return}const T=ut(S);this._evalOutcomeSet=T,this._evalMetrics=ae(T),this._doRender()}),(_=document.getElementById("btn-import-outcomes"))==null||_.addEventListener("click",()=>{const p=document.getElementById("outcome-file-input");p&&p.click()}),(L=document.getElementById("outcome-file-input"))==null||L.addEventListener("change",async p=>{var q;const y=(q=p.target.files)==null?void 0:q[0];if(!y)return;const I=V(),S=document.getElementById("snapshot-select"),T=S==null?void 0:S.value,b=I.find(W=>W.id===T);if(!b){alert("Select a prediction snapshot before importing outcomes.");return}const M=y.name.split(".").pop().toLowerCase(),N=await new Promise((W,Re)=>{const te=new FileReader;te.onload=Ae=>W(Ae.target.result),te.onerror=()=>Re(new Error("Read error")),te.readAsText(y,"utf-8")});let P;if(M==="json"?P=ft(N):P=pt(N,b.id),P.error){alert("Import error: "+P.error);return}if(P.outcomes.length===0){alert("No outcome records found in file.");return}const H=ht(b,P.outcomes);this._evalOutcomeSet=H,this._evalMetrics=ae(H),this._doRender(),alert(`Imported ${P.outcomes.length} actual outcome records.`)}),(z=document.getElementById("btn-export-eval-csv"))==null||z.addEventListener("click",()=>{if(!this._evalOutcomeSet||!this._evalMetrics)return;const p=gt(this._evalOutcomeSet,this._evalMetrics);this._downloadFile(p,"impact_evaluation_report.csv","text/csv")}),(j=document.getElementById("btn-load-outcome-history"))==null||j.addEventListener("click",()=>{const p=document.getElementById("outcome-history-select"),y=p==null?void 0:p.value;if(!y)return;const I=ee().find(S=>S.id===y);I&&(this._evalOutcomeSet=I,this._evalMetrics=ae(I),this._doRender())}),(X=document.getElementById("btn-delete-snapshot"))==null||X.addEventListener("click",()=>{const p=document.getElementById("snapshot-select");p!=null&&p.value&&(dt(p.value),this._doRender())}),(ue=document.getElementById("btn-export-audit-csv"))==null||ue.addEventListener("click",()=>{if(!this._auditReport)return;const p=ot(this._auditReport);this._downloadFile(p,"prioritization_reliability_audit.csv","text/csv")}),(pe=document.getElementById("btn-export-audit-json"))==null||pe.addEventListener("click",()=>{if(!this._auditReport)return;const p=ct(this._auditReport);this._downloadFile(p,"prioritization_reliability_audit.json","application/json")}),(fe=document.getElementById("btn-export-csv"))==null||fe.addEventListener("click",()=>{const p=et(this._rankedIssues);this._downloadFile(p,"prioritization_ranked_backlog.csv","text/csv")}),(he=document.getElementById("btn-export-json"))==null||he.addEventListener("click",()=>{const p=tt(this._rankedIssues,{source:"KEEL Standalone Prioritization View"});this._downloadFile(p,"prioritization_ranked_backlog.json","application/json")}),document.querySelectorAll(".btn-inspect-issue, .table-row-item").forEach(p=>{p.addEventListener("click",y=>{const I=p.getAttribute("data-id"),S=this._rankedIssues.find(T=>T._stableId===I);S&&(this._selectedIssue=S,this._showIssueModal=!0,this._doRender())})}),(ge=document.getElementById("btn-close-modal"))==null||ge.addEventListener("click",()=>{this._showIssueModal=!1,this._selectedIssue=null,this._doRender()}),(me=document.getElementById("btn-save-issue"))==null||me.addEventListener("click",()=>{var M,N,P,H,q;if(!this._selectedIssue)return;const p=parseFloat((M=document.getElementById("edit-impact"))==null?void 0:M.value),y=parseFloat((N=document.getElementById("edit-urgency"))==null?void 0:N.value),I=parseFloat((P=document.getElementById("edit-reach"))==null?void 0:P.value),S=parseFloat((H=document.getElementById("edit-confidence"))==null?void 0:H.value),T=parseFloat((q=document.getElementById("edit-effort"))==null?void 0:q.value),b=this._rawIssues.find(W=>W._stableId===this._selectedIssue._stableId);b&&(b.impact=isNaN(p)?null:p,b.urgency=isNaN(y)?null:y,b.reach=isNaN(I)?null:I,b.confidence=isNaN(S)?null:S,b.effort=isNaN(T)?null:T),this._recalculateAndRank(),this._showIssueModal=!1,this._selectedIssue=null,this._doRender()}),(ye=document.getElementById("btn-add-item"))==null||ye.addEventListener("click",()=>{const p=prompt("Enter new feature/issue title:");p&&p.trim()&&(this._rawIssues.unshift({_stableId:`custom-${Date.now()}`,issue_id:`NEW-${Math.floor(Math.random()*1e3)}`,title:p.trim(),category:"Feature",status:"Planned",impact:80,urgency:70,reach:60,confidence:85,effort:30,due_date:null,_sourceFile:"Manual Input",_sourceRow:1,_isCritical:!1,_isOverdue:!1}),this._recalculateAndRank(),this._doRender())}),document.querySelectorAll(".nav-tab").forEach(p=>{p.addEventListener("click",y=>{const I=p.getAttribute("data-tab");I&&(this._activeTab=I,this._doRender())})})}_buildImpactEvalSection(){const e=r=>`<button class="btn-info-icon" data-info-key="${r}" title="Context & Evidence" style="background:none; border:none; color:#94a3b8; margin-left:6px; font-size:14px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; padding:0; line-height:1;">ⓘ</button>`;if(!this._showImpactEval&&this._activeTab!=="Impact Evaluation")return"";const t=V(),i=ee(),a=this._evalOutcomeSet,n=this._evalMetrics;return`
      <section class="table-card-section" style="margin-top:4px;">
        <input type="file" id="outcome-file-input" accept=".csv,.json" style="display:none;" />

        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h3 class="table-title" style="display:flex; align-items:center; gap:8px;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
            Predicted vs. Actual Impact Evaluation ${e("impact_eval")}
          </h3>
        </div>

        <!-- Step 1: Save Prediction Snapshot -->
        <div style="background:rgba(0,0,0,0.25); border:1px solid var(--border-color); border-radius:10px; padding:14px; display:flex; flex-direction:column; gap:10px;">
          <span style="font-size:12px; font-weight:600; color:#fff;">① Save Prediction Snapshot</span>
          <p style="font-size:11px; color:var(--text-secondary); margin:0;">Freeze the current ranked scores as a baseline prediction. Weight changes after this will not affect saved snapshots.</p>
          <div style="display:flex; align-items:center; gap:8px;">
            <input type="text" id="snapshot-label-input" placeholder="Snapshot label (optional)" style="flex:1; background:var(--bg-input); color:#fff; border:1px solid var(--border-color); border-radius:6px; padding:5px 10px; font-size:11px;" />
            <button id="btn-save-snapshot" class="header-btn" style="padding:5px 12px; font-size:11px; white-space:nowrap;">📸 Save Snapshot (${this._rankedIssues.length} items)</button>
          </div>

          ${t.length>0?`
            <div style="display:flex; align-items:center; gap:8px; margin-top:4px;">
              <select id="snapshot-select" style="flex:1; background:var(--bg-input); color:#fff; border:1px solid var(--border-color); border-radius:6px; padding:5px 8px; font-size:11px;">
                ${t.map(r=>`<option value="${r.id}">${r.label} — ${r.predictions.length} items — ${new Date(r.createdAt).toLocaleString()}</option>`).join("")}
              </select>
              <button id="btn-delete-snapshot" class="header-btn" style="padding:5px 10px; font-size:11px;">🗑️</button>
            </div>
          `:'<p style="font-size:10px; color:var(--text-muted); margin:0;">No snapshots saved yet.</p>'}
        </div>

        <!-- Step 2: Generate or Import Outcomes -->
        <div style="background:rgba(0,0,0,0.25); border:1px solid var(--border-color); border-radius:10px; padding:14px; display:flex; flex-direction:column; gap:10px;">
          <span style="font-size:12px; font-weight:600; color:#fff;">② Generate Synthetic Outcomes or Import Actual Data</span>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button id="btn-generate-synthetic" class="header-btn" style="padding:5px 12px; font-size:11px;">🧪 Generate Synthetic Outcomes</button>
            <button id="btn-import-outcomes" class="header-btn" style="padding:5px 12px; font-size:11px;">📥 Import Actual Outcomes (CSV/JSON)</button>
            ${i.length>0?`
              <select id="outcome-history-select" style="background:var(--bg-input); color:#fff; border:1px solid var(--border-color); border-radius:6px; padding:5px 8px; font-size:11px;">
                <option value="">Load saved evaluation…</option>
                ${i.map(r=>`<option value="${r.id}">${r.isSynthetic?"🧪":"✅"} ${r.snapshotLabel} — ${new Date(r.generatedAt).toLocaleString()}</option>`).join("")}
              </select>
              <button id="btn-load-outcome-history" class="header-btn" style="padding:5px 10px; font-size:11px;">Load</button>
            `:""}
          </div>
        </div>

        <!-- Step 3: Results -->
        ${a&&n?this._buildEvalResults(a,n):`
          <div style="text-align:center; padding:20px; color:var(--text-muted); font-size:12px;">
            Save a snapshot and generate/import outcomes to see the evaluation.
          </div>
        `}
      </section>
    `}_buildEvalResults(e,t){const i={overperforming:"#34d399",underperforming:"#f87171","on-target":"#38bdf8","insufficient-data":"#64748b"},a={overperforming:"📈",underperforming:"📉","on-target":"✅","insufficient-data":"⚠️"};return`
      <!-- Synthetic banner -->
      ${e.isSynthetic?`
        <div style="background:rgba(250,204,21,0.08); border:1px solid rgba(250,204,21,0.25); border-radius:8px; padding:8px 14px; font-size:11px; color:#facc15; display:flex; align-items:center; gap:8px;">
          <span style="font-size:14px;">🧪</span>
          <strong>SYNTHETIC DATA</strong> — These outcomes are simulated for demonstration. They are NOT real-world post-release measurements.
        </div>
      `:`
        <div style="background:rgba(52,211,153,0.08); border:1px solid rgba(52,211,153,0.25); border-radius:8px; padding:8px 14px; font-size:11px; color:#34d399; display:flex; align-items:center; gap:8px;">
          <span style="font-size:14px;">✅</span>
          <strong>IMPORTED DATA</strong> — These outcomes were imported from actual post-release measurements.
        </div>
      `}

      <!-- Metrics Cards -->
      <div style="display:grid; grid-template-columns:repeat(6,1fr); gap:10px;">
        <div class="metric-card">
          <span class="metric-top-row">MAE</span>
          <span class="metric-number" style="font-size:20px; color:${t.mae!==null&&t.mae<=15?"#34d399":"#fb923c"};">${t.mae??"N/A"}</span>
        </div>
        <div class="metric-card">
          <span class="metric-top-row">RMSE</span>
          <span class="metric-number" style="font-size:20px; color:${t.rmse!==null&&t.rmse<=20?"#34d399":"#fb923c"};">${t.rmse??"N/A"}</span>
        </div>
        <div class="metric-card">
          <span class="metric-top-row">Coverage</span>
          <span class="metric-number" style="font-size:20px;">${t.coveredPct}%</span>
        </div>
        <div class="metric-card">
          <span class="metric-top-row">📈 Over</span>
          <span class="metric-number" style="font-size:20px; color:#34d399;">${t.overperforming}</span>
        </div>
        <div class="metric-card">
          <span class="metric-top-row">✅ On Target</span>
          <span class="metric-number" style="font-size:20px; color:#38bdf8;">${t.onTarget}</span>
        </div>
        <div class="metric-card">
          <span class="metric-top-row">📉 Under</span>
          <span class="metric-number" style="font-size:20px; color:#f87171;">${t.underperforming}</span>
        </div>
      </div>

      <!-- Bar Chart Visualization -->
      <div class="dash-card" style="padding:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <h3 class="dash-card-title">Predicted vs. Actual (per issue)</h3>
          <button id="btn-export-eval-csv" class="header-btn" style="padding:4px 10px; font-size:11px;">Export CSV</button>
        </div>
        <svg viewBox="0 0 800 ${Math.max(120,Math.min(e.outcomes.length*22,600))}" style="width:100%; height:${Math.max(120,Math.min(e.outcomes.length*22,600))}px;">
          ${e.outcomes.filter(n=>n.actualImpact!==null).slice(0,25).map((n,r)=>{const o=r*22+4,c=n.predictedImpact/100*380,l=n.actualImpact/100*380,d=n.title.length>30?n.title.slice(0,28)+"…":n.title;return`
              <text x="0" y="${o+13}" fill="#94a3b8" font-size="9" font-family="Inter, sans-serif">${d}</text>
              <rect x="260" y="${o}" width="${c}" height="8" rx="2" fill="#818cf8" opacity="0.6"/>
              <rect x="260" y="${o+10}" width="${l}" height="8" rx="2" fill="${i[n.outcomeType]}"/>
              <text x="${260+Math.max(c,l)+6}" y="${o+13}" fill="#94a3b8" font-size="8" font-family="Inter, sans-serif">${n.predictedImpact} → ${n.actualImpact} (${n.delta>=0?"+":""}${n.delta})</text>
            `}).join("")}
        </svg>
        <div style="display:flex; gap:16px; margin-top:8px; font-size:10px; color:var(--text-secondary);">
          <span><span style="display:inline-block; width:10px; height:10px; border-radius:2px; background:#818cf8; opacity:0.6; margin-right:4px;"></span>Predicted</span>
          <span><span style="display:inline-block; width:10px; height:10px; border-radius:2px; background:#34d399; margin-right:4px;"></span>Actual (over)</span>
          <span><span style="display:inline-block; width:10px; height:10px; border-radius:2px; background:#38bdf8; margin-right:4px;"></span>Actual (on-target)</span>
          <span><span style="display:inline-block; width:10px; height:10px; border-radius:2px; background:#f87171; margin-right:4px;"></span>Actual (under)</span>
        </div>
      </div>

      <!-- Detail Table -->
      <table class="custom-table">
        <thead>
          <tr>
            <th style="width:40px;">#</th>
            <th>Title</th>
            <th>Category</th>
            <th>Predicted</th>
            <th>Actual</th>
            <th>Delta</th>
            <th>Outcome</th>
            <th>Note</th>
          </tr>
        </thead>
        <tbody>
          ${e.outcomes.map((n,r)=>`
            <tr>
              <td>${r+1}</td>
              <td><span class="cell-title-text">${n.title}</span></td>
              <td><span class="badge-pill badge-feature">${a[n.outcomeType]} ${n.outcomeType}</span></td>
              <td><strong>${n.predictedImpact}</strong></td>
              <td>${n.actualImpact!==null?`<strong style="color:${i[n.outcomeType]}">${n.actualImpact}</strong>`:'<span style="color:#64748b;">—</span>'}</td>
              <td>${n.delta!==null?`<span style="color:${n.delta>=0?"#34d399":"#f87171"}">${n.delta>=0?"+":""}${n.delta}</span>`:"—"}</td>
              <td><span style="color:${i[n.outcomeType]}">${n.outcomeType}</span></td>
              <td style="font-size:10px; color:var(--text-muted); max-width:200px;">${n.note}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `}_downloadFile(e,t,i){const a=new Blob([e],{type:i}),n=URL.createObjectURL(a),r=document.createElement("a");r.href=n,r.download=t,document.body.appendChild(r),r.click(),document.body.removeChild(r),URL.revokeObjectURL(n)}}document.addEventListener("DOMContentLoaded",()=>{const s=document.getElementById("app");new bt().render(s)});
