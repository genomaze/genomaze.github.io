
const $=q=>document.querySelector(q), D=$('dialog'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
let data,all,seats,admin,view,filter='',timer;
const icons={Overview:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',Workshops:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4',Courses:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',Registrations:'M3 21v-2q0-5 6-5t6 5v2M9 3a4 4 0 1 1 0 8a4 4 0 1 1 0-8M16 4q6 3 0 7m1 4q5 0 5 6',Certificates:'M12 2a7 7 0 1 1 0 14a7 7 0 1 1 0-14M7 14l-1 8 6-3 6 3-1-8M9 9l2 2 4-4',Verify:'M10 3a7 7 0 1 1 0 14a7 7 0 1 1 0-14M15 15l6 6',Switch:'M3 7h17l-4-4M21 17H4l4 4'}
function icon(x){return `<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true"><path d="${icons[x]||icons.Overview}"/></svg>`}
const btn=(label,action,cls='')=>`<button type=button class="${cls}" onclick="${action}">${label}</button>`, go=(page,label,cls)=>btn(label,`jump('${page}')`,cls)
function jump(x){if(location.hash.slice(1)===x)load();else location.hash=x}
const badge=(text,cls='')=>`<span class="badge ${cls}">${esc(text)}</span>`
const date=t=>new Date(t).toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'})+' IST'
const item=i=>all.find(c=>c.id===i),my=c=>seats.find(r=>r.mine&&r.class===c.id),past=c=>Date.parse(c.starts)<=Date.now()
const meter=(n,m)=>`<div class=meter><div style="width:${100*n/m}%"></div></div>`
function toast(x){clearTimeout(timer);$('#toast').textContent=x;timer=setTimeout(()=>$('#toast').textContent='',4000)}
const client=window.makeClient('https://vigwokthqduhdnuyroxk.supabase.co','sb_publishable_tob8o1eUYNXrQ5WkuJ-sXQ_-cEjOubM',{auth:{flowType:'pkce',detectSessionInUrl:false}})
const auth=client.auth, callback=location.origin+'/'
async function request(op='read',p={}){
 if(op!=='verify'&&!(await auth.getSession()).data.session){login();throw Error('')}
 const {data:result,error}=await client.rpc('studio_app',{op,p})
 if(error?.code==='PGRST301'){await logout();throw Error('Please sign in again.')}
 if(error)throw Error(error.code==='P0001'?error.message:'Unable to load your academy. Please retry.')
 return result
}
function login(mode='signin',note=''){
 const savedEmail=$('.auth-card input[name=email]')?.value||''
 D.close();data=null;all=[];seats=[];admin=false
 const labels={signin:'Sign in',signup:'Create account',forgot:'Send recovery link',reset:'Save new password',resend:'Resend verification'}
 $('#app').innerHTML=`<section class="auth-card">
 <a href="/" class="auth-logo"><img src=primary.svg width=190 alt=GenoMaze></a>
 <form class="panel"><h1>${labels[mode]}</h1>
 ${mode==='signup'?'<label>Full name for certificates<input name=full_name autocomplete=name required maxlength=80 minlength=2></label>':''}
 ${mode==='reset'?'':'<label>Email<input name=email required type=email autocomplete=email></label>'}
 ${['forgot','resend'].includes(mode)?'':`<div class="auth-pass"><label for="password">Password</label>${mode==='signin'?btn('Forgot password?', "login('forgot')",'auth-text'):''}</div>
 <input id=password type=password required name=password minlength=${mode==='signin'?1:10} autocomplete=${mode==='signin'?'current-password':'new-password'} ${mode==='signin'?'':'placeholder="At least 10 characters"'}>`}
 <p role=status id=msg>${esc(note)}</p>
 <button class=dark>${labels[mode]}</button>
 ${mode==='signin'?`<div class="auth-divider">New to GenoMaze?</div>
 ${btn('Create account',"login('signup')",'auth-secondary')}`:
 btn('Back to sign in',"login('signin')",'auth-text auth-back')}
 </form>
 ${mode==='signin'?btn('Resend verification email',"login('resend')",'auth-text auth-resend'):''}
 </section>`
 if($('.auth-card input[name=email]'))$('.auth-card input[name=email]').value=savedEmail
 $('form').onsubmit=async e=>{
 e.preventDefault();const f=e.currentTarget,b=f.querySelector('.dark'),msg=$('#msg'),{email,password,full_name}=Object.fromEntries(new FormData(f));b.disabled=true
 try{
 if(mode==='signup'&&full_name.trim().length<2)throw Error('Enter your name for your certificate.')
 const result=await ({signin:()=>auth.signInWithPassword({email,password}),signup:()=>auth.signUp({email,password,options:{emailRedirectTo:callback,data:{full_name:full_name.trim()}}}),forgot:()=>auth.resetPasswordForEmail(email,{redirectTo:callback}),reset:()=>auth.updateUser({password}),resend:()=>auth.resend({type:'signup',email,options:{emailRedirectTo:callback}})})[mode]()
 if(result.error)throw result.error
 if(mode==='reset'){await auth.signOut();return login('signin','Password updated. Sign in again.')}
 if(result.data?.session)return jump(['Courses','Workshops'].includes(view)?view:'Overview')
 if(mode==='forgot')return login('signin','If your account exists, open the latest recovery email in this browser.')
 login('signin','Check '+email+' for “Confirm your email address”. Open the newest link before signing in. Check Spam if needed.')
 }catch(err){
 if(err.code==='email_not_confirmed'||err.message==='Email not confirmed'){
 msg.textContent='Check '+email+' for “Confirm your email address”. Open the newest link, then sign in. Check Spam if needed.'
 const resend=$('.auth-resend')
 if(resend){msg.after(resend);resend.className='auth-text';resend.textContent='Resend verification email'}
 }else msg.textContent=err.message
 }finally{b.disabled=false}}
}
async function logout(){await auth.signOut({scope:'local'});history.replaceState(null,'',location.pathname);login()}
async function start(){
 const q=new URLSearchParams(location.search)
 if(location.hash.startsWith('#access_token=')){
 const t=new URLSearchParams(location.hash.slice(1))
 history.replaceState(null,'',location.pathname)
 if(t.get('type')!=='invite')return login('signin','Sign in or request a new recovery link.')
 const {data:v,error}=await auth.setSession({access_token:t.get('access_token'),refresh_token:t.get('refresh_token')})
 if(error||!v.user?.email_confirmed_at){await auth.signOut({scope:'local'});return login('signin','Invite expired. Request a recovery link.')}
 return login('reset','Set your password for '+v.user.email)
 }
 if(q.has('code')||location.hash.includes('error=')){
 history.replaceState(null,'',location.pathname)
 const {error, data:session}=q.has('code')?await auth.exchangeCodeForSession(q.get('code')):{error:true}
 if(error)return login('signin','Link expired or opened in a different browser. Request a new link.')
 if(session.redirectType==='recovery'||session.redirectType==='PASSWORD_RECOVERY')return login('reset')
 }
 await load()
}
async function mutate(op,p,msg){try{await request(op,p);D.close();await load();toast(msg)}catch(e){if(D.open)$('#err').textContent=e.message;else toast(e.message)}}
window.onunhandledrejection=e=>toast(e.reason.message)
onhashchange=()=>load().catch(e=>toast(e.message));onresize=art
function shell(content){
let tabs=admin?Object.keys(icons).slice(0,6):['Overview','Workshops','Courses','Certificates','Verify']
$('#app').innerHTML=`<aside><img src=logo.svg alt=GenoMaze><small>${admin?'Administration':'Student portal'}</small>${tabs.map(t=>go(t,icon(t)+(t==='Verify'?'Verify ID':t),view===t?'active':'')).join('')}<div class=push></div>${btn('Sign out','logout()')}</aside><main><header><button id=toggle aria-label="Toggle menu" onclick="document.querySelector('aside').classList.toggle('show')">☰</button><img class=mobile src=primary.svg alt=GenoMaze>${badge((admin?'Admin':'Student'),'rose')}<div class=profile><span class=avatar>${esc(String(data.name||'Learner').split(' ').map(x=>x[0]).join('').slice(0,2))}</span><b>${esc(data.name)}</b></div></header><section>${content}</section></main>`;art()}
function title(t,sub='',actions=''){return `<div class=row><div><h1>${esc(t)}</h1><p>${esc(sub)}</p></div><div class=actions>${actions}</div></div>`}
function modal(t,content){D.innerHTML=`<div class=row><h2>${esc(t)}</h2>${btn('Close','D.close()')}</div>${content}<p class=error id=err role=alert></p>`;D.showModal()}
const roster=c=>go('Roster/'+c.id,'View roster →','plain')
function overview(){
let ws=all.filter(c=>c.kind==='workshop'),cs=all.filter(c=>c.kind==='course'),next=ws.filter(c=>!past(c)&&c.status==='Published').sort((a,b)=>Date.parse(a.starts)-Date.parse(b.starts))[0],reg=seats.filter(r=>item(r.class)?.kind==='workshop')
let counts=[['Registrations',reg.length,'Workshop seats'],['Courses',admin?cs.filter(c=>c.status==='Published').length:seats.length-reg.length,admin?'Published courses':'Courses joined'],['Workshops',ws.filter(c=>!past(c)&&c.status==='Published').length,'Upcoming events'],['Certificates',seats.filter(r=>r.code&&!r.revoked).length,'Active certificates']]
return title(admin?'Dashboard overview':'Welcome, '+String(data.name||'Learner').split(' ')[0],admin?'Manage teaching, attendance and credentials.':'Continue your courses and see upcoming sessions.',admin?btn('+ New workshop',"edit('workshop')",'red'):go('Courses','Browse courses →','red'))+
`<div class=grid>${counts.map(([t,n,l])=>`<div class=box><div class=row><span>${l}</span><div class=icon>${icon(t)}</div></div><strong>${n}</strong></div>`).join('')}</div>`+
(next?`<div class=hero><canvas aria-hidden=true></canvas><div><small>Next live workshop</small><h2>${esc(next.title)}</h2><p>${date(next.starts)} &nbsp; · &nbsp; ${next.count} of ${next.capacity} seats filled</p>${admin?go('Roster/'+next.id,'Manage registrations →'):go('Workshops',my(next)?'View registration →':'Register for workshop →')}</div></div>`:'')+
`<div class=split><div class=panel><div class=row><h2>${admin?'Recent registrations':'My workshops'}</h2>${go(admin?'Registrations':'Workshops','View all →','plain')}</div>${reg.slice(0,4).map(r=>`<div class=entry><span class=avatar>${esc((r.name||'Learner')[0])}</span><div><b>${esc(admin?(r.name||'Learner'):item(r.class).title)}</b><p>${esc(admin?item(r.class).title:date(item(r.class).starts))}</p></div>${badge(r.attended?'Attended':'Registered',r.attended?'green':'')}</div>`).join('')||'<p>No registrations yet.</p>'}</div><div class=panel><div class=row><h2>${admin?'Course completion':'Course progress'}</h2>${go('Courses','Courses →','plain')}</div>${cs.map(c=>{let arr=seats.filter(r=>r.class===c.id),n=admin?arr.filter(r=>r.code).length:my(c)?.step||0,m=admin?arr.length:c.total;return `<div class=entry><div><b>${esc(c.title)}</b><p>${n} / ${m} ${admin?'learners finished':'lessons finished'}</p>${meter(n,m||1)}</div></div>`}).join('')}</div></div>`}
function catalog(kind){
let w=kind==='workshop'
if(w&&!admin&&!all.some(c=>c.kind===kind))return title('Workshops','Registration opens here when a workshop is published.')
return title(view,w?'All times are in India Standard Time.':'Each lesson ends with a knowledge check.',admin?btn('+ New '+kind,`edit('${kind}')`,'red'):'')+
`<div class=cards>${all.filter(c=>c.kind===kind).map(c=>{
let s=my(c),id=c.id,actions=admin?btn('Edit',`edit('${kind}',${id})`)+(w?roster(c):btn('Duplicate',`edit('course',${id},true)`)):w?s?s.code?go('Award/'+s.id,'Certificate →'):past(c)?badge('Registered'):btn('Cancel registration',`confirmCancel(${id})`):past(c)?badge('Closed'):c.capacity<=c.count?badge('Full'):btn('Register →',`register(${id})`,'red'):s?.code?go('Award/'+s.id,'View certificate →','dark'):btn(s?'Resume lesson →':'Start course →',`study(${id})`,'dark')
return `<div class=panel><div class=row>${badge(admin?c.status:s?'Enrolled':w?'Live workshop':'Self-paced',c.status==='Published'?'green':'')}${icon(w?'Workshops':'Courses')}</div><h2>${esc(c.title)}</h2><p>${esc(c.description)}</p><b>${w?date(c.starts):c.total+' lessons'}</b><p>${w?c.count+' of '+c.capacity+' seats filled':admin?c.count+' enrolled':(s?.step||0)+' lessons completed'}</p>${w?meter(c.count,c.capacity):''}${w&&s&&c.meeting&&c.status==='Published'?'<a href="'+esc(c.meeting)+'" target="_blank" rel="noopener">Meeting link ↗</a>':''}<div class=actions>${actions}</div></div>`}).join('')}</div>`}

function field(label,n,v='',type='text',attrs=''){return `<label>${label}${type==='area'?`<textarea name="${n}" required ${attrs}>${esc(v)}</textarea>`:`<input type="${type}" name="${n}" required value="${esc(v)}" ${attrs}>`}</label>`}
function unit(l={}){return `<fieldset><legend>Lesson & quiz</legend>${field('Lesson title','lt',l.title)}${field('Lesson content','lb',l.body,'area') }${field('Question','q',l.question)}${[0,1,2].map(i=>field('Option '+(i+1),'o'+i,l.options?.[i])).join('')}<label>Correct answer<select name=correct>${[0,1,2].map(i=>`<option value="${i}" ${i==l.correct?'selected':''}>Option ${i+1}</option>`).join('')}</select></label><div class=actions>${btn('Move up','up(this)')+btn('Remove','this.closest(\'fieldset\').remove()','plain')}</div></fieldset>`}
function up(b){let f=b.closest('fieldset');if(f.previousElementSibling)f.previousElementSibling.before(f)}
function edit(kind,id,dup=false){
let c=item(id)||{},w=kind==='workshop'
modal((dup?'Duplicate ':id?'Edit ':'New ')+kind,`<form>${field('Title','title',(dup?'Copy of ':'')+(c.title||''),'text','minlength=3 maxlength=100')}${field('Description','description',c.description,'area','minlength=5 maxlength=1800')}
${w?field('Start date and time · IST','starts',c.starts?new Date(Date.parse(c.starts)+19800000).toISOString().slice(0,16):'','datetime-local')+field('Seats','capacity',c.capacity||25,'number','min=1 max=9999')+field('Meeting URL','meeting',c.meeting,'url','pattern="https://.+"'):`<p>Changing lessons after learners make progress requires a duplicate course.</p><div id=units>${(c.lessons||[{}]).map(unit).join('')}</div>${btn('+ Add lesson',"document.querySelector('#units').insertAdjacentHTML('beforeend',unit())")}`}
<label>Visibility<select name=status>${['Draft','Published','Archived'].map(x=>`<option ${x===(dup?'Draft':c.status)?'selected':''}>${x}</option>`).join('')}</select></label><p>Published items are visible to students.</p><button class=red>Save ${kind}</button></form>`)
$('form').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target),p=Object.fromEntries(f);p.kind=kind;p.id=dup?null:id;if(w)p.starts+='+05:30';p.lessons=f.getAll('lt').map((title,i)=>({title,body:f.getAll('lb')[i],question:f.getAll('q')[i],options:[0,1,2].map(j=>f.getAll('o'+j)[i]),correct:f.getAll('correct')[i]}));mutate('save',p,'Catalogue updated.')}}
function register(id){let c=item(id);modal('Confirm registration',`<p>${esc(c.title)} · ${date(c.starts)}</p><p>Reserve one seat for ${esc(data.name)}. Your registration will appear in My workshops.</p>${btn('Confirm seat',`mutate('join',{id:${id}},'Registration confirmed')`,'red')}`)}
function confirmCancel(id){modal('Release your seat?',btn('Cancel registration',`mutate('cancel',{id:${id}},'Registration cancelled')`,'red'))}
async function study(id){if(!my(item(id)))await request('join',{id});jump('Study/'+id)}
function learner(id){
let c=item(id),r=c&&my(c);if(!r)return catalog('course')
if(r.code)return award(r.id)
let l=c.lessons[r.step]
return title(c.title,'Lesson '+(r.step+1)+' of '+c.total)+meter(r.step,c.total)+`<div class=panel><h2>${esc(l.title)}</h2><div class=lesson>${esc(l.body)}</div><h3>${esc(l.question)}</h3>${l.options.map((v,k)=>btn(esc(v),`grade(${id},${r.step},${k})`,'answer')).join('')}<p id=reply role=status></p></div>`}
async function grade(id,step,choice){
let d=await request('answer',{id,step,choice});if(!d.ok){$('#reply').textContent='Try again. Review the example above.';return}
let seat=d.seats.find(r=>r.class===id&&r.mine)
if(seat.code){jump('Award/'+seat.id);toast('Course complete. Certificate issued.')}else{await load();toast('Correct. Progress saved.')}}
function confirmAction(op,id){let r=seats.find(r=>r.id===id);modal(op==='attend'?'Confirm attendance and completion of the hands-on tasks to issue the certificate?':op==='revoke'?'Revoke this certificate?':'Restore certificate?',`<p>${esc(r.name||'Learner')} · ${esc(item(r.class).title)}</p><p>${op==='attend'?'The learner can immediately download their certificate.':op==='revoke'?'The verification page will show this certificate as revoked.':'This certificate will be valid again.'}</p>${btn('Confirm',`mutate('${op}',{id:${id}},'Record updated')`,'red')}`)}
function records(cert,id){
let c=item(id)
return title(c?.title||(cert?'Certificates':'Workshop registrations'),cert?'Issue automatically on course completion or confirmed attendance.':'Search by name, email or workshop.',cert?go('Verify','Verify ID →','dark'):go('Workshops','Workshops →'))+`<div class=tools><input aria-label="Search records" placeholder="Search records" id=find oninput="rows()"><select aria-label="Status" id=status onchange="rows()"><option>All statuses</option>${(cert?['Active','Revoked']:['Registered','Attended']).map(x=>'<option>'+x+'</option>').join('')}</select></div><div class=panel id=records data-id="${id||''}" data-cert="${+cert}"></div>`}
function rows(){
const root=$('#records'),id=+root.dataset.id,isCert=+root.dataset.cert
let match=seats.map(r=>{
let c=item(r.class),status=isCert?r.revoked?'Revoked':'Active':r.attended?'Attended':'Registered'
if(!c||(id&&r.class!==id)||(isCert?!r.code:c.kind!=='workshop')||($('#status').value!=='All statuses'&&$('#status').value!==status)||![r.name,r.email,c.title,r.code].join(' ').toLowerCase().includes($('#find').value.toLowerCase()))return ''
let actions=r.code?go('Award/'+r.id,'View','plain'):''
if(admin&&isCert)actions+=btn(r.revoked?'Restore':'Revoke',`confirmAction('${r.revoked?'restore':'revoke'}',${r.id})`)
if(admin&&!isCert&&!r.attended)actions+=past(c)?btn('Mark attended',`confirmAction('attend',${r.id})`,'dark'):'<span class=stamp>Awaiting session</span>'
return `<div class=entry><div><b>${esc(r.name||'Learner')}</b><p>${esc(admin?r.email:status)}</p></div><div>${esc(r.subject||c.title)}<p>${esc(isCert?r.code:date(c.starts))}</p></div>${badge(status,['Active','Attended'].includes(status)?'green':r.revoked?'rose':'')}<span class=actions>${actions}</span></div>`
}).filter(Boolean);root.innerHTML=`<b>${match.length} matching records</b>`+match.join('')}
function award(id){
let r=seats.find(x=>x.id===id&&x.code);if(!r)return '<p>Certificate unavailable.</p>'
if(r.revoked)return title('Certificate revoked',r.code)
return `<div class=noPrint>${title('Certificate of completion',r.code,btn('Print / Save PDF','print()','dark')+go('Verify/'+r.code,'Verify ID'))}</div><div class="panel cert">${template}</div>`}
function verify(code){return title('Certificate verification','Check a certificate against the GenoMaze registry.')+`<form class=panel onsubmit="event.preventDefault();lookup()">${field('Certificate ID','code',code)}<button class=red>Verify certificate</button><div id=result role=status></div></form>`}
async function lookup(){let r=await request('verify',{code:$('input').value});$('#result').innerHTML=!r.code?'<p>No matching record.</p>':r.revoked?'<p class=error>Revoked · This certificate is no longer valid.</p>':`<div class=panel>${badge('Verified','green')}<h2>${esc(r.recipient)}</h2><p>${esc(r.subject)} · ${esc(r.issued)}</p></div>`}
async function load(){
let [page,arg]=location.hash.slice(1).split('/'),id=+arg;view=page||'Overview'

if(view==='Verify'&&!data){$('#app').innerHTML='<section><a href=/><img src=primary.svg alt=GenoMaze width=170></a>'+verify(arg||'')+'</section>';if(arg)lookup();return}
data=await request();all=data.classes;seats=data.seats;admin=data.admin
for(const c of all)if(c.title==='Python for Biological Data'&&c.description==='Summarise sample counts and spot unusual values with short scripts.')c.description='Use Python for processing biological sequences and training machine learning models on omics datasets.'
if(!admin&&['Roster','Registrations'].includes(view))view='Overview'
let content=view==='Workshops'?catalog('workshop'):view==='Courses'?catalog('course'):view==='Study'?learner(id):view==='Award'?award(id):view==='Verify'?verify(arg||''):['Certificates','Roster','Registrations'].includes(view)?records(view==='Certificates',id):overview()
shell(content);if($('#records'))rows();if($('#result')&&arg)lookup()
if($('.cert')){
 const r=seats.find(x=>x.id===id),fields=$('.cert').querySelectorAll('text')
 const workshop=item(r.class).kind==='workshop'
 const sessionDate=workshop && item(r.class).starts
 const date=sessionDate?new Date(Date.parse(sessionDate)+19800000):new Date(r.issued+'T00:00:00Z'),day=date.getUTCDate()
 const ordinal=day>10&&day<14?'ᵗʰ':({1:'ˢᵗ',2:'ⁿᵈ',3:'ʳᵈ'}[day%10]||'ᵗʰ')
 const month=date.toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})
 const kind=item(r.class).kind==='workshop'?'training program cum workshop':'self-paced course'
 const labels=['CERTIFICATE','OF COMPLETION','THIS IS TO CERTIFY THAT',r.recipient||'Learner','Has successfully completed the '+kind,'on “'+r.subject.toUpperCase()+'”',(sessionDate?'conducted on ':'on ')+day+ordinal+' '+month+'.','GENOMAZE','COURSE PROVIDER']
 fields.forEach((x,j)=>{x.textContent=labels[j]})
 for(const j of [3,4,5]){const el=fields[j],width=el.getComputedTextLength(),max=j===3?985:1060
 if(width>max){el.setAttribute('textLength',max);el.setAttribute('lengthAdjust','spacingAndGlyphs')}}
 const code=fields[8].cloneNode();code.setAttribute('x',650);code.setAttribute('font-size',16);code.textContent=r.code;$('.cert svg').append(code)
}
scrollTo(0,0)}
start().catch(e=>toast(e.message))
