
const $=q=>document.querySelector(q), D=$('dialog'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
let data,all,seats,admin,view,filter='',timer,userEmail='',claims=[],claimsReady=true,payFilter='pending',quizzes=[],quizzesReady=true,quizTimer=null,activeQuiz=null,quizResult=null;
const PAYMENT_CONFIG={recipientEmail:'genomaze8@gmail.com',workshopFee:'79',upiId:'',payeeName:'GenoMaze',formEndpoint:''};
function getClaim(classId,email=userEmail){const wanted=String(email||'').trim().toLowerCase();return claims.find(c=>+c.class_id===+classId&&(!admin||!wanted||String(c.email||'').trim().toLowerCase()===wanted))||null}
function certificatePaymentStatus(r){const cl=getClaim(r.class,r.email);return r.revoked?'Revoked':cl?.status==='approved'?'Issued · payment approved':cl?.status==='pending'?'Payment pending review':cl?.status==='rejected'?'Payment rejected':'Payment not submitted'}
async function fetchClaims(){
  const {data:rows,error}=await client.rpc('gm_list_payments')
  if(error){claims=[];claimsReady=false;return}
  claims=Array.isArray(rows)?rows:[];claimsReady=true
}
const SEED_QUIZZES=[{
  id:-1,
  title:'Git and GitHub for Reproducible Analysis',
  description:'Check your understanding of commits, collaboration, merge conflicts, reproducibility and software releases.',
  level:'medium',
  pass_mark:9,
  marks_per_question:1,
  time_limit_minutes:20,
  shuffle_options:true,
  show_explanations:true,
  status:'Draft',
  total:15,
  questions:[
    {question:'What is the main difference between Git and GitHub?',options:['Git hosts shared copies online, while GitHub records history only on your computer','Git records project history, while GitHub hosts a shared copy for collaboration','Git is used only for Python files, while GitHub is used for every other file type','Git reviews pull requests, while GitHub creates the local staging area'],correct:1,explanation:'Git keeps history on your computer and works offline. GitHub hosts a shared copy where teams review changes.'},
    {question:'What does git add scripts/summary.py do?',options:['Uploads the script to GitHub','Saves a permanent snapshot in the history','Stages the current version of the script for the next commit','Creates a new branch containing the script'],correct:2,explanation:'git add places the selected content in the staging area. git commit then records it.'},
    {question:'You stage a script, then edit it again. You run git commit without any other step. Which version is committed?',options:['The version that was staged','The latest version in the working folder','Both versions, as two separate commits','Neither version, because Git cancels the commit'],correct:0,explanation:'Git commits the staged content. Run git add again to include later edits.'},
    {question:'Which command shows the changes that are staged for the next commit?',options:['git log --oneline','git remote -v','git branch --show-current','git diff --staged'],correct:3,explanation:'git diff --staged lets you review what will go into the next commit.'},
    {question:'A file is already tracked by Git. You then add its name to .gitignore. What happens?',options:['Git deletes the file from your computer','The file stays tracked and remains in the history','The file is removed from all earlier commits','The file is moved to approved storage'],correct:1,explanation:'Ignore rules apply to untracked files. They do not remove files already tracked or clean the history.'},
    {question:'You accidentally commit a password and push it to GitHub. What should you do immediately?',options:['Revoke or rotate the password','Add the file to .gitignore and continue','Delete the file in a new commit and continue','Create a new branch without the file'],correct:0,explanation:'Treat a leaked secret as exposed. Ignoring or deleting the file does not remove it from earlier history.'},
    {question:'Which item is most suitable to keep in the Git repository?',options:['Raw sequencing files','Restricted participant data','A small synthetic test input','Large generated outputs'],correct:2,explanation:'Scripts, documentation and small synthetic test inputs belong in Git. Large or restricted data belongs in approved storage.'},
    {question:'In git push -u origin main, what is origin?',options:['The first commit in the repository','The branch you are currently editing','The username of the repository owner','The local name for the remote GitHub URL'],correct:3,explanation:'origin is the name your local repository uses for the remote URL. main is the branch being pushed.'},
    {question:'What does git pull --ff-only do if the local and remote histories have diverged?',options:['Overwrites your local commits with the remote ones','Stops without merging, so you can inspect the histories','Creates a merge commit automatically','Pushes your local commits to GitHub first'],correct:1,explanation:'The option allows only a fast-forward. If histories differ on both sides, Git stops.'},
    {question:'What does git fetch origin do?',options:['Merges remote changes into your current branch','Uploads your current branch to GitHub','Downloads remote updates without changing your working files','Deletes uncommitted changes before updating'],correct:2,explanation:'Fetch updates references such as origin/main. Merging is a separate step.'},
    {question:'Partner B is on show-units and runs git merge origin/main, which causes a conflict. In the conflicted file, what appears between <<<<<<< HEAD and =======?',options:['The version from B’s current branch','The version that A merged into main','The version from before either partner edited','The version Git recommends keeping'],correct:0,explanation:'HEAD is the current branch, here show-units. The other side comes from origin/main.'},
    {question:'After editing a conflicted file to the agreed version and removing the markers, what should you do next?',options:['Run git merge --abort to save the resolution','Run git push straight away without committing','Delete the branch and open a new pull request','Test the script, then stage and commit the resolution'],correct:3,explanation:'Verify the output, then use git add and git commit to complete the merge before pushing.'},
    {question:'What is the best way to check that a partner can reproduce your project?',options:['Run the script again in your own project folder','Have the partner clone it fresh and follow the README','Send the partner a screenshot of your output','Check that your latest commit has a clear message'],correct:1,explanation:'A fresh clone reveals missing instructions and dependencies on untracked local files.'},
    {question:'What is a Git tag such as v1.0.0 used for?',options:['To hide a commit from collaborators','To start an independent line of new work','To give a specific commit a memorable name','To assign a DOI without using an archive'],correct:2,explanation:'A tag names a commit. A GitHub release builds on a tag, and Zenodo can archive the release and assign a DOI.'},
    {question:'You want to cite the exact software version that produced your result. Which should you use?',options:['The Zenodo version DOI','The Zenodo concept DOI','The GitHub repository URL','The name of the main branch'],correct:0,explanation:'A version DOI identifies one archived version. The concept DOI refers to the project across all versions.'}
  ]
}];
async function fetchQuizzes(){
  const {data:rows,error}=await client.rpc('gm_list_quizzes')
  if(error){quizzes=admin?SEED_QUIZZES:[];quizzesReady=admin?!0:!1;return}
  quizzes=Array.isArray(rows)?rows:[];quizzesReady=true
  if(admin&&!quizzes.some(q=>q.title===SEED_QUIZZES[0].title))quizzes=[...quizzes,...SEED_QUIZZES]
}
const quizById=id=>quizzes.find(q=>+q.id===+id)
function clearQuizTimer(){if(quizTimer){clearInterval(quizTimer);quizTimer=null}}
const icons={Overview:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',Workshops:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4',Courses:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',Quizzes:'M9 11l3 3 8-8M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',Payments:'M3 6h18v12H3zM3 10h18M7 15h4',Registrations:'M3 21v-2q0-5 6-5t6 5v2M9 3a4 4 0 1 1 0 8a4 4 0 1 1 0-8M16 4q6 3 0 7m1 4q5 0 5 6',Certificates:'M12 2a7 7 0 1 1 0 14a7 7 0 1 1 0-14M7 14l-1 8 6-3 6 3-1-8M9 9l2 2 4-4',Verify:'M10 3a7 7 0 1 1 0 14a7 7 0 1 1 0-14M15 15l6 6',Switch:'M3 7h17l-4-4M21 17H4l4 4'}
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
 if(op!=='verify'){const session=(await auth.getSession()).data.session;if(!session){login();throw Error('')}userEmail=session.user?.email||userEmail}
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
async function logout(){clearQuizTimer();claims=[];quizzes=[];activeQuiz=null;quizResult=null;userEmail='';claimsReady=true;quizzesReady=true;payFilter='pending';await auth.signOut({scope:'local'});history.replaceState(null,'',location.pathname);login()}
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
let tabs=admin?['Overview','Workshops','Courses','Quizzes','Payments','Registrations','Certificates','Verify']:['Overview','Workshops','Courses','Quizzes','Certificates','Verify']
const pendingCount=admin?claims.filter(c=>c.status==='pending').length:0
const tabLabel=t=>t==='Verify'?'Verify ID':t==='Certificates'&&!admin?'My Certificates':t==='Payments'&&pendingCount?`Payments<span class=nav-count>${pendingCount}</span>`:t
const isActive=t=>view===t||(t==='Certificates'&&['Certify','Payment'].includes(view))||(t==='Quizzes'&&['Quiz','QuizPreview','QuizEdit'].includes(view))
$('#app').innerHTML=`<aside><img src=logo.svg alt=GenoMaze><small>${admin?'Administration':'Student portal'}</small>${tabs.map(t=>go(t,icon(t)+tabLabel(t),isActive(t)?'active':'')).join('')}<div class=push></div>${btn('Sign out','logout()')}</aside><main><header><button id=toggle aria-label="Toggle menu" onclick="document.querySelector('aside').classList.toggle('show')">☰</button><img class=mobile src=primary.svg alt=GenoMaze>${badge((admin?'Admin':'Student'),'rose')}<div class=profile><span class=avatar>${esc(String(data.name||'Learner').split(' ').map(x=>x[0]).join('').slice(0,2))}</span><b>${esc(data.name)}</b></div></header><section>${content}</section></main>`;art()}
function title(t,sub='',actions=''){return `<div class=row><div><h1>${esc(t)}</h1><p>${esc(sub)}</p></div><div class=actions>${actions}</div></div>`}
function modal(t,content){D.innerHTML=`<div class=row><h2>${esc(t)}</h2>${btn('Close','D.close()')}</div>${content}<p class=error id=err role=alert></p>`;D.showModal()}
const roster=c=>go('Roster/'+c.id,'View roster →','plain')
function overview(){
let ws=all.filter(c=>c.kind==='workshop'),cs=all.filter(c=>c.kind==='course'),next=ws.filter(c=>!past(c)&&c.status==='Published').sort((a,b)=>Date.parse(a.starts)-Date.parse(b.starts))[0],reg=seats.filter(r=>item(r.class)?.kind==='workshop')
let counts=[['Registrations',reg.length,'Workshop seats'],['Courses',admin?cs.filter(c=>c.status==='Published').length:seats.length-reg.length,admin?'Published courses':'Courses joined'],['Workshops',ws.filter(c=>!past(c)&&c.status==='Published').length,'Upcoming events'],['Certificates',seats.filter(r=>r.code&&!r.revoked&&getClaim(r.class,r.email)?.status==='approved').length,'Payment approved']]
const pendingPay=admin?claims.filter(c=>c.status==='pending').length:0
const pendingBar=admin&&pendingPay?`<div class=pay-alert><div><b>${pendingPay} payment${pendingPay===1?'':'s'} waiting for approval</b><p>Match each UTR against your PhonePe/UPI history and approve to unlock the learner’s certificate.</p></div>${go('Payments','Review payments →','red')}</div>`:''
return title(admin?'Dashboard overview':'Welcome, '+String(data.name||'Learner').split(' ')[0],admin?'Manage teaching, payments, attendance and credentials.':'Continue your courses and see upcoming sessions.',admin?btn('+ New workshop',"edit('workshop')",'red'):go('Courses','Browse courses →','red'))+pendingBar+
`<div class=grid>${counts.map(([t,n,l])=>`<div class=box><div class=row><span>${l}</span><div class=icon>${icon(t)}</div></div><strong>${n}</strong></div>`).join('')}</div>`+
(next?`<div class=hero><canvas aria-hidden=true></canvas><div><small>Next live workshop</small><h2>${esc(next.title)}</h2><p>${date(next.starts)} &nbsp; · &nbsp; ${next.count} of ${next.capacity} seats filled</p>${admin?go('Roster/'+next.id,'Manage registrations →'):go('Workshops',my(next)?'View registration →':'Register for workshop →')}</div></div>`:'')+
`<div class=split><div class=panel><div class=row><h2>${admin?'Recent registrations':'My workshops'}</h2>${go(admin?'Registrations':'Workshops','View all →','plain')}</div>${reg.slice(0,4).map(r=>`<div class=entry><span class=avatar>${esc((r.name||'Learner')[0])}</span><div><b>${esc(admin?(r.name||'Learner'):item(r.class).title)}</b><p>${esc(admin?item(r.class).title:date(item(r.class).starts))}</p></div>${badge(r.attended?'Attended':'Registered',r.attended?'green':'')}</div>`).join('')||'<p>No registrations yet.</p>'}</div><div class=panel><div class=row><h2>${admin?'Course completion':'Course progress'}</h2>${go('Courses','Courses →','plain')}</div>${cs.map(c=>{let arr=seats.filter(r=>r.class===c.id),n=admin?arr.filter(r=>r.code).length:my(c)?.step||0,m=admin?arr.length:c.total;return `<div class=entry><div><b>${esc(c.title)}</b><p>${n} / ${m} ${admin?'learners finished':'lessons finished'}</p>${meter(n,m||1)}</div></div>`}).join('')}</div></div>`}
function catalog(kind){
let w=kind==='workshop'
if(w&&!admin&&!all.some(c=>c.kind===kind))return title('Workshops','Registration opens here when a workshop is published.')
return title(view,w?'All times are in India Standard Time.':'Each lesson ends with a knowledge check.',admin?btn('+ New '+kind,`edit('${kind}')`,'red'):'')+
`<div class=cards>${all.filter(c=>c.kind===kind).map(c=>{
let s=my(c),id=c.id,cl=s&&getClaim(id,s.email||userEmail),actions=admin?btn('Edit',`edit('${kind}',${id})`)+(w?roster(c):btn('Duplicate',`edit('course',${id},true)`)):w?s?s.code?go(cl?.status==='approved'?'Award/'+s.id:cl?.status==='pending'?'Certificates':'Quizzes',cl?.status==='approved'?'View certificate →':cl?.status==='pending'?'Pending · My Certificates →':cl?.status==='rejected'?'Resubmit UTR →':'Get certificate →',cl?.status==='approved'?'dark':'red'):past(c)?badge('Registered'):btn('Cancel registration',`confirmCancel(${id})`):past(c)?badge('Closed'):c.capacity<=c.count?badge('Full'):btn('Join free →',`register(${id})`,'red'):s?.code?go(cl?.status==='approved'?'Award/'+s.id:cl?.status==='pending'?'Certificates':'Quizzes',cl?.status==='approved'?'View certificate →':cl?.status==='pending'?'Pending · My Certificates →':cl?.status==='rejected'?'Resubmit UTR →':'Get certificate →',cl?.status==='approved'?'dark':'red'):btn(s?'Resume lesson →':'Start free course →',`study(${id})`,'dark')
return `<div class=panel><div class=row>${badge(admin?c.status:s?(s.code?'Completed':'Enrolled'):'Free',admin?(c.status==='Published'?'green':''):(s?'green':'green'))}${icon(w?'Workshops':'Courses')}</div><h2>${esc(c.title)}</h2><p>${esc(c.description)}</p><b>${w?date(c.starts):c.total+' lessons · Free'}</b><p>${w?c.count+' of '+c.capacity+' seats filled':admin?c.count+' enrolled':(s?.step||0)+' lessons completed'}</p>${w?meter(c.count,c.capacity):''}${w&&s&&c.meeting&&c.status==='Published'?'<a href="'+esc(c.meeting)+'" target="_blank" rel="noopener">Meeting link ↗</a>':''}<div class=actions>${actions}</div></div>`}).join('')}</div>`}

function field(label,n,v='',type='text',attrs=''){return `<label>${label}${type==='area'?`<textarea name="${n}" required ${attrs}>${esc(v)}</textarea>`:`<input type="${type}" name="${n}" required value="${esc(v)}" ${attrs}>`}</label>`}
function unit(l={}){return `<fieldset><legend>Lesson & quiz</legend>${field('Lesson title','lt',l.title)}${field('Lesson content','lb',l.body,'area') }${field('Question','q',l.question)}${[0,1,2].map(i=>field('Option '+(i+1),'o'+i,l.options?.[i])).join('')}<label>Correct answer<select name=correct>${[0,1,2].map(i=>`<option value="${i}" ${i==l.correct?'selected':''}>Option ${i+1}</option>`).join('')}</select></label><div class=actions>${btn('Move up','up(this)')+btn('Remove','this.closest(\'fieldset\').remove()','plain')}</div></fieldset>`}
function up(b){let f=b.closest('fieldset');if(f.previousElementSibling)f.previousElementSibling.before(f)}
function edit(kind,id,dup=false){
let c=item(id)||{},w=kind==='workshop'
modal((dup?'Duplicate ':id?'Edit ':'New ')+kind,`<form>${field('Title','title',(dup?'Copy of ':'')+(c.title||''),'text','minlength=3 maxlength=100')}${field('Description','description',c.description,'area','minlength=5 maxlength=1800')}
${w?field('Start date and time · IST','starts',c.starts?new Date(Date.parse(c.starts)+19800000).toISOString().slice(0,16):'','datetime-local')+field('Seats','capacity',c.capacity||25,'number','min=1 max=9999')+field('Meeting URL','meeting',c.meeting,'url','pattern="https://.+"'):`<p>Changing lessons after learners make progress requires a duplicate course.</p><div id=units>${(c.lessons||[{}]).map(unit).join('')}</div>${btn('+ Add lesson',"document.querySelector('#units').insertAdjacentHTML('beforeend',unit())")}`}
<label>Visibility<select name=status>${['Draft','Published','Archived'].map(x=>`<option ${x===(dup?'Draft':c.status)?'selected':''}>${x}</option>`).join('')}</select></label><p>Published items are visible to students.</p><button class=red>Save ${kind}</button></form>`)
$('form').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target),p=Object.fromEntries(f);p.kind=kind;p.id=dup?null:id;if(w)p.starts+='+05:30';p.lessons=f.getAll('lt').map((title,i)=>({title,body:f.getAll('lb')[i],question:f.getAll('q')[i],options:[0,1,2].map(j=>f.getAll('o'+j)[i]),correct:f.getAll('correct')[i]}));mutate('save',p,'Catalogue updated.')}}
function register(id){let c=item(id);modal('Join free workshop',`<p><strong>${esc(c.title)}</strong> · ${date(c.starts)}</p><p>Reserve a <strong>free</strong> seat for ${esc(data.name)}. No payment is required to join. After completing the session and quiz, you can unlock an optional verifiable certificate for <strong>₹79</strong>.</p>${btn('Confirm free seat',`mutate('join',{id:${id}},'Free seat reserved!')`,'red')}`)}
function confirmCancel(id){modal('Release your seat?',btn('Cancel registration',`mutate('cancel',{id:${id}},'Registration cancelled')`,'red'))}
async function study(id){if(!my(item(id)))await request('join',{id});jump('Study/'+id)}
function learner(id){
let c=item(id),r=c&&my(c);if(!r)return catalog('course')
if(r.code){const cl=getClaim(id,r.email||userEmail);return cl?.status==='approved'?award(r.id):certifyView(id)}
let l=c.lessons[r.step]
return title(c.title,'Lesson '+(r.step+1)+' of '+c.total)+meter(r.step,c.total)+`<div class=panel><h2>${esc(l.title)}</h2><div class=lesson>${esc(l.body)}</div><h3>${esc(l.question)}</h3>${l.options.map((v,k)=>btn(esc(v),`grade(${id},${r.step},${k})`,'answer')).join('')}<p id=reply role=status></p></div>`}
async function grade(id,step,choice){
let d=await request('answer',{id,step,choice});if(!d.ok){$('#reply').textContent='Try again. Review the example above.';return}
let seat=d.seats.find(r=>r.class===id&&r.mine)
if(seat.code){jump('Certify/'+id);toast('Quiz passed! Unlock your certificate for ₹79.')}else{await load();toast('Correct. Progress saved.')}}
function confirmAction(op,id){let r=seats.find(r=>r.id===id);modal(op==='attend'?'Confirm attendance and completion of the hands-on tasks to issue the certificate?':op==='revoke'?'Revoke this certificate?':'Restore certificate?',`<p>${esc(r.name||'Learner')} · ${esc(item(r.class).title)}</p><p>${op==='attend'?'The learner can immediately download their certificate.':op==='revoke'?'The verification page will show this certificate as revoked.':'This certificate will be valid again.'}</p>${btn('Confirm',`mutate('${op}',{id:${id}},'Record updated')`,'red')}`)}
function records(cert,id){
let c=item(id)
return title(c?.title||(cert?'Certificates':'Workshop registrations'),cert?'Certificate IDs are not proof of payment. A PDF is available only after payment approval.':'Search by name, email or workshop.',cert?go('Verify','Verify ID →','dark'):go('Workshops','Workshops →'))+`<div class=tools><input aria-label="Search records" placeholder="Search records" id=find oninput="rows()"><select aria-label="Status" id=status onchange="rows()"><option>All statuses</option>${(cert?['Issued · payment approved','Payment pending review','Payment rejected','Payment not submitted','Revoked']:['Registered','Attended']).map(x=>'<option>'+x+'</option>').join('')}</select></div><div class=panel id=records data-id="${id||''}" data-cert="${+cert}"></div>`}
function rows(){
const root=$('#records'),id=+root.dataset.id,isCert=+root.dataset.cert
let match=seats.map(r=>{
let c=item(r.class),claim=getClaim(r.class,r.email),status=isCert?certificatePaymentStatus(r):r.attended?'Attended':'Registered'
if(!c||(id&&r.class!==id)||(isCert?!r.code:c.kind!=='workshop')||($('#status').value!=='All statuses'&&$('#status').value!==status)||![r.name,r.email,c.title,r.code].join(' ').toLowerCase().includes($('#find').value.toLowerCase()))return ''
let actions=isCert?(claim?.status==='approved'&&!r.revoked?go('Award/'+r.id,'View certificate','plain'):go('Payments','Review payment','plain')):r.code?go('Award/'+r.id,'View','plain'):''
if(admin&&isCert&&claim?.status==='approved')actions+=btn(r.revoked?'Restore':'Revoke',`confirmAction('${r.revoked?'restore':'revoke'}',${r.id})`)
if(admin&&!isCert&&!r.attended)actions+=past(c)?btn('Mark attended',`confirmAction('attend',${r.id})`,'dark'):'<span class=stamp>Awaiting session</span>'
const detail=isCert?(claim?.status==='approved'&&!r.revoked?r.code:'Certificate locked until payment approval'):date(c.starts)
return `<div class=entry><div><b>${esc(r.name||'Learner')}</b><p>${esc(admin?r.email:status)}</p></div><div>${esc(r.subject||c.title)}<p>${esc(detail)}</p></div>${badge(status,status==='Issued · payment approved'||status==='Attended'?'green':status==='Revoked'||status==='Payment rejected'?'rose':'amber')}<span class=actions>${actions}</span></div>`
}).filter(Boolean);root.innerHTML=`<b>${match.length} matching records</b>`+match.join('')}
function award(id){
let r=seats.find(x=>x.id===id&&x.code);if(!r)return '<p>Certificate unavailable.</p>'
if(r.revoked)return title('Certificate revoked',r.code)
if(getClaim(r.class,r.email||userEmail)?.status!=='approved')return title('Certificate not issued','The certificate becomes available after the payment is approved.',admin?go('Payments','Review payment →','red'):go('Certificates','Back to My Certificates'))
return `<div class=noPrint>${title('Certificate of completion',r.code,btn('Print / Save PDF','print()','dark')+go('Verify/'+r.code,'Verify ID'))}</div><div class="panel cert">${template}</div>`}
function verify(code){return title('Certificate verification','Check a certificate against the GenoMaze registry.')+`<form class=panel onsubmit="event.preventDefault();lookup()">${field('Certificate ID','code',code)}<button class=red>Verify certificate</button><div id=result role=status></div></form>`}
async function lookup(){let r=await request('verify',{code:$('input').value});$('#result').innerHTML=!r.code?'<p>No matching record.</p>':r.revoked?'<p class=error>Revoked · This certificate is no longer valid.</p>':`<div class=panel>${badge('Verified','green')}<h2>${esc(r.recipient)}</h2><p>${esc(r.subject)} · ${esc(r.issued)}</p></div>`}
function myCertificates(){
const earned=seats.filter(r=>r.code&&!r.revoked&&item(r.class))
for(const q of quizzes.filter(q=>q.best_attempt?.passed&&item(q.id)))if(!earned.some(r=>+r.class===+q.id))earned.push({id:null,class:q.id,code:null,revoked:false})
const cards=earned.map(r=>{
const c=item(r.class),cl=getClaim(c.id,userEmail),approved=cl?.status==='approved',pending=cl?.status==='pending',rejected=cl?.status==='rejected'
const pill=approved&&r.code?badge('Verified & issued','green'):approved?badge('Approved · issuing','amber'):pending?badge('Payment pending review','amber'):rejected?badge('Payment rejected','rose'):badge('Quiz passed · payment needed','rose')
const titleText=cl?.class_title||c.title
const summary=pending?`Certificate Claim — ${titleText}\nFull Name: ${cl.name}\nEmail: ${cl.email}\nAmount Paid: ₹${cl.amount}\nPayment reference: ${cl.utr}`:''
const mailHref=pending?`mailto:${PAYMENT_CONFIG.recipientEmail}?subject=${encodeURIComponent(`Certificate Claim: ${titleText} (${cl.name})`)}&body=${encodeURIComponent(summary+'\n\n(Optional: attach your payment screenshot)')}`:''
return `<article class="panel cert-item">
<div class=row>${pill}<span class=meta>${esc(c.kind==='workshop'?'Workshop':'Course')}</span></div>
<h2>${esc(c.title)}</h2>
${pending?`<p class=cert-meta>Payment reference: <code>${esc(cl.utr)}</code> · Amount: <strong>₹${esc(cl.amount)}</strong> · Awaiting admin approval.</p><div class=actions><a class=dark href="${mailHref}">Send email proof ↗</a><button type=button class=plain data-copy="${esc(summary)}" onclick="copyText(this.dataset.copy,this)">Copy details</button></div>`
:approved&&r.code?`<p class=cert-meta>Certificate ID: <code>${esc(r.code)}</code></p><div class=actions>${go('Award/'+r.id,'View & Download PDF →','dark')}${go('Verify/'+r.code,'Verify ID')}</div>`
:approved?`<p class=cert-meta>Your payment is approved. Your workshop certificate is being issued; refresh this page shortly.</p>`
:rejected?`<p class=cert-meta>${esc(cl.note||'We could not verify payment reference '+cl.utr+'. Please double-check your receipt and resubmit.')}</p><div class=actions>${go('Certify/'+c.id,'Resubmit payment reference →','red')}</div>`
:`<p class=cert-meta>Your assessment is complete. Submit your payment reference and wait for admin approval before your certificate is issued.</p><div class=actions>${go('Certify/'+c.id,'Submit payment →','red')}</div>`}
</article>`}).join('')
return title('My Certificates','Pass the assessment, submit payment, then download your certificate after admin approval.',go('Verify','Verify ID →'))+
(!claimsReady?`<div class=panel><p>Payment tracking is not connected in Supabase. Please try again later or email <a href="mailto:${PAYMENT_CONFIG.recipientEmail}" class=inline-link>${PAYMENT_CONFIG.recipientEmail}</a>.</p></div>`:'')+
(cards?`<div class=cert-grid>${cards}</div>`:`<div class="panel empty-state"><h2>No certificate available yet</h2><p>Pass the workshop quiz to start your certificate claim.</p><div class=actions>${go('Quizzes','Open quizzes →','red')}${go('Workshops','Workshops →')}</div></div>`)}
async function copyText(text,el){try{await navigator.clipboard.writeText(text);const prev=el.textContent;el.textContent='Copied ✓';setTimeout(()=>el.textContent=prev,2000)}catch{toast('Copy manually from the summary')}}
function certifyView(id){
const qItem=quizById(id)
const c=item(id)||(qItem?{id:qItem.id,title:qItem.title,kind:'workshop'}:all.find(x=>x.kind==='workshop'||x.kind==='course'))
if(!c)return myCertificates()
const cl=getClaim(c.id,userEmail),s=my(c)
const passed=!!qItem?.best_attempt?.passed||!!s?.code
const stepBack=go('Certificates','← Back to My Certificates','plain')
if(!passed)return title('Pass the quiz first','Complete the workshop quiz before submitting a certificate payment claim.',go('Quiz/'+id,'Open workshop quiz →','red')+go('Certificates','Back to My Certificates'))
if(cl?.status==='approved'&&s?.code)return award(s.id)
if(cl?.status==='approved'&&!s?.code)return title('Payment approved','Your certificate is being issued. Refresh this page shortly.',stepBack)+`<div class="panel empty-state"><p>Your payment is approved, but the certificate record has not arrived yet. Please refresh in a moment. If it remains unavailable, contact <a href="mailto:${PAYMENT_CONFIG.recipientEmail}" class=inline-link>${PAYMENT_CONFIG.recipientEmail}</a>.</p></div>`
const pending=cl?.status==='pending',rejected=cl?.status==='rejected'
return `<div class=pay-wrap>${stepBack}
<div class=cert-banner>
<span class=check-circle><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></span>
<div><small>Congratulations — Completed</small><h1>${esc(c.title)}</h1><p>Your learning is free. Unlock your official, verifiable GenoMaze certificate for a one-time fee of <strong>₹${PAYMENT_CONFIG.workshopFee}</strong>.</p></div>
<div class=price-tag>₹${PAYMENT_CONFIG.workshopFee}</div>
</div>
${rejected?`<div class=pay-reject-note><b>Previous UTR could not be verified:</b> ${esc(cl.note||'Please double-check your UPI receipt and submit the correct UTR.')}</div>`:''}
<div class=pay-grid>
<div class=pay-qr>
<div class=pay-fee>Scan &amp; pay ₹${PAYMENT_CONFIG.workshopFee}</div>
<img src="../payment-qr.png?v=clean" width="543" height="543" alt="GenoMaze UPI QR code">
<p class=pay-payee>GenoMaze UPI</p>
<p class=pay-sub>PhonePe · GPay · Paytm · Any UPI app</p>
<div class=pay-qr-actions>
<a id=upi-deep-link class=red href=# style="display:none;width:100%">Pay ₹${PAYMENT_CONFIG.workshopFee} with UPI app ↗</a>
<a class=pay-qr-link href="../payment-qr.png" download="GenoMaze-UPI-QR.png">Download UPI QR ↓</a>
</div>
<div class="wise-payment" aria-labelledby="wise-payment-title">
<div class="wise-payment-heading"><span class="wise-mark" aria-hidden="true">W</span><div><span class="wise-kicker">International payments</span><h3 id="wise-payment-title">Pay with Wise</h3></div></div>
<img class="wise-qr" src="../assets/wise-payment-qr.png" width="564" height="564" alt="GenoMaze Wise payment QR code">
<p class="wise-instructions">Scan with the Wise app. Send the equivalent of <strong>₹${PAYMENT_CONFIG.workshopFee}</strong> in your currency, then confirm the recipient shown in Wise before paying.</p>
<a class="pay-qr-link" href="../assets/wise-payment-qr.png" download="GenoMaze-Wise-QR.png">Download Wise QR ↓</a>
</div>
</div>
<div class="panel pay-card">
<h2>Complete certification</h2>
<div class=order-box><span>${esc(c.title)}</span><strong>₹${PAYMENT_CONFIG.workshopFee}</strong></div>
<div class=attendee-chip><div><span>Issuing to</span><b>${esc(cl?.name||data.name||'Learner')}</b> · ${esc(cl?.email||userEmail||'')}</div><button type=button class=edit-link onclick="toggleDetails()">Edit</button></div>
<form id=claim-form class=pay-form data-class-id="${c.id}" data-title="${esc(c.title)}" data-kind="${esc(c.kind||'course')}" ${pending?'hidden':''}>
<div id=extra-fields class=pay-row hidden>
<label>Full name *<input id=cert-name name=name type=text required value="${esc(cl?.name||data.name||'')}" placeholder="Exact spelling for certificate"></label>
<label>Email address *<input id=cert-email name=email type=email required value="${esc(cl?.email||userEmail||'')}" placeholder="you@example.com"></label>
</div>
<label>UTR / Transaction Reference ID *<input id=cert-utr name=utr type=text required minlength=8 maxlength=22 pattern="[A-Za-z0-9]{8,22}" value="${rejected?'':esc(cl?.utr||'')}" placeholder="12-digit UPI reference number"><span class=pay-hint>After paying ₹${PAYMENT_CONFIG.workshopFee}, enter the UPI UTR or Wise transfer reference from your receipt.</span></label>
<button id=claim-submit class=red type=submit>${rejected?'Resubmit':'Submit'} payment (₹${PAYMENT_CONFIG.workshopFee}) →</button>
</form>
<div id=claim-status class=pay-status ${pending?'':'hidden'}></div>
<p class=pay-footnote>Every UTR is verified against our UPI statement before issuing your certificate on <strong>My Certificates</strong> (usually within 24 hours). <a href="#Courses" class=inline-link>Maybe later</a></p>
</div>
</div></div>`}
function toggleDetails(){const el=$('#extra-fields');if(el)el.hidden=!el.hidden}
function renderClaimStatus(status,d){
const titleText=d.class_title||d.workshop||''
const summary=`Certificate Claim — ${titleText}\nFull Name: ${d.name}\nEmail: ${d.email}\nAmount Paid: ₹${d.amount}\nUTR / Ref ID: ${d.utr}`
const subject=encodeURIComponent(`Certificate Claim: ${titleText} (${d.name})`)
const body=encodeURIComponent(summary+'\n\n(Optional: attach your payment screenshot)')
status.className='pay-status';status.hidden=false
status.innerHTML='<h3>Payment submitted — pending verification</h3><p>Your claim is saved and now visible in the GenoMaze Admin queue. You can also send your screenshot by email for faster approval.</p><pre class=pay-summary></pre>'
status.querySelector('.pay-summary').textContent=summary
const actions=document.createElement('div');actions.className='pay-status-actions'
const mail=document.createElement('a');mail.className='red';mail.href=`mailto:${PAYMENT_CONFIG.recipientEmail}?subject=${subject}&body=${body}`;mail.textContent='Send email proof ↗'
const copy=document.createElement('button');copy.type='button';copy.className='pay-copy';copy.textContent='Copy details';copy.onclick=()=>copyText(summary,copy)
const mine=go('Certificates','Go to My Certificates →','dark')
actions.append(mail,copy);status.append(actions);status.insertAdjacentHTML('beforeend','<div class=status-next>'+mine+'</div>')}
function initPayment(){
const f=$('#claim-form'),status=$('#claim-status'),submitBtn=$('#claim-submit')
if(!f)return
const cid=+f.dataset.classId,titleText=f.dataset.title,kind=f.dataset.kind,existing=getClaim(cid,userEmail)
if(!f.name.value.trim()||!f.email.value.trim()){const extra=$('#extra-fields');if(extra)extra.hidden=false}
if(existing?.status==='pending')renderClaimStatus(status,existing)
if(PAYMENT_CONFIG.upiId){const u=new URLSearchParams({pa:PAYMENT_CONFIG.upiId,pn:PAYMENT_CONFIG.payeeName,cu:'INR',am:PAYMENT_CONFIG.workshopFee,tn:'GenoMaze Certificate'});const link=$('#upi-deep-link');link.href='upi://pay?'+u.toString();link.style.display='inline-flex'}
f.onsubmit=async e=>{
e.preventDefault();if(!f.name.value.trim()||!f.email.value.trim()){const extra=$('#extra-fields');if(extra)extra.hidden=false}if(!f.reportValidity())return
submitBtn.disabled=true;submitBtn.textContent='Submitting…'
try{
  const {data:row,error}=await client.rpc('gm_submit_payment',{p_class_id:cid,p_class_title:titleText,p_class_kind:kind,p_name:f.name.value.trim(),p_email:f.email.value.trim(),p_utr:f.utr.value.trim()})
  if(error)throw Error(error.message||'Could not save payment claim. Please try again.')
  claims=[row,...claims.filter(c=>+c.class_id!==cid)]
  claimsReady=true;f.hidden=true
  renderClaimStatus(status,row)
  toast('Payment claim submitted! Pending admin verification.')
}catch(err){toast(err.message)}
finally{submitBtn.disabled=false;submitBtn.textContent='Submit payment (₹'+PAYMENT_CONFIG.workshopFee+') →'}}}
function adminPayments(){
if(!claimsReady){
  return title('Payments','Verify UPI UTR claims and unlock learner certificates.')+
  `<div class="panel empty-state"><h2>Supabase setup required</h2><p>Run <code>supabase/payment_claims.sql</code> in your Supabase Dashboard → SQL Editor to enable live payment claims and approvals.</p><div class=actions>${btn('Retry connection','load()','red')}</div></div>`
}
const pending=claims.filter(c=>c.status==='pending').length
const approved=claims.filter(c=>c.status==='approved').length
const rejected=claims.filter(c=>c.status==='rejected').length
const revenue=claims.filter(c=>c.status==='approved').reduce((s,c)=>s+(+c.amount||0),0)
const counts=[['Pending',pending,'Awaiting check'],['Approved',approved,'Certificates unlocked'],['Rejected',rejected,'Needs resubmit'],['Revenue','₹'+revenue,'Verified UPI']]
return title('Payments','Verify each 12-digit UTR against your PhonePe/UPI statement before approving.',btn('Refresh','load()'))+
`<div class=grid>${counts.map(([t,n,l])=>`<div class=box><div class=row><span>${l}</span><div class=icon>${icon(t==='Approved'?'Certificates':'Payments')}</div></div><strong>${n}</strong></div>`).join('')}</div>`+
`<div class=pay-toolbar><div class=pay-pills>${['pending','approved','rejected','all'].map(k=>`<button type=button data-filter="${k}" class="pay-pill ${payFilter===k?'active':''}" onclick="payFilter='${k}';renderPaymentRows()">${k[0].toUpperCase()+k.slice(1)} (${k==='all'?claims.length:claims.filter(c=>c.status===k).length})</button>`).join('')}</div><input aria-label="Search payments" placeholder="Search name, email, class or UTR" id=pay-find oninput="renderPaymentRows()"></div>`+
`<div class=panel id=pay-rows></div>`}
function renderPaymentRows(){
const root=$('#pay-rows');if(!root)return
document.querySelectorAll('.pay-pill').forEach(p=>p.classList.toggle('active',p.dataset.filter===payFilter))
const q=($('#pay-find')?.value||'').toLowerCase().trim()
const list=claims.filter(c=>{
  if(payFilter!=='all'&&c.status!==payFilter)return false
  if(!q)return true
  return [c.name,c.email,c.class_title,c.utr,c.note].join(' ').toLowerCase().includes(q)
})
if(!list.length){root.innerHTML=`<p class=pay-empty>No ${payFilter==='all'?'':payFilter+' '}payment claims match your filter.</p>`;return}
root.innerHTML=`<b class=pay-count>${list.length} payment${list.length===1?'':'s'}</b>`+list.map(c=>{
  const st=c.status==='approved'?badge('Approved','green'):c.status==='rejected'?badge('Rejected','rose'):badge('Pending','amber')
  const when=c.created_at?new Date(c.created_at).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'})+' IST':''
  const actions=c.status==='pending'
    ?btn('Approve & issue','reviewPayment('+c.id+",'approved')",'red')+btn('Reject','openReject('+c.id+')')
    :c.status==='approved'
    ?btn('Move to pending','openResetPayment('+c.id+')','plain')
    :btn('Approve anyway','reviewPayment('+c.id+",'approved')",'dark')
  return `<div class=pay-admin-row>
    <div class=pay-admin-main><b>${esc(c.name)}</b><p>${esc(c.email)}</p></div>
    <div class=pay-admin-class><b>${esc(c.class_title)}</b><p>${esc(c.class_kind==='workshop'?'Workshop':'Course')}${when?' · '+esc(when):''}</p></div>
    <div class=pay-admin-utr><code>${esc(c.utr)}</code><button type=button class=plain data-copy="${esc(c.utr)}" onclick="copyText(this.dataset.copy,this)">Copy UTR</button></div>
    <div class=pay-admin-amt><strong>₹${esc(c.amount)}</strong>${st}</div>
    <div class=pay-admin-actions>${actions}</div>
    ${c.note?`<p class=pay-admin-note>Note: ${esc(c.note)}</p>`:''}
  </div>`}).join('')}
async function reviewPayment(id,status,note=null){
  try{
    const {error}=await client.rpc('gm_review_payment',{p_claim_id:id,p_status:status,p_note:note})
    if(error)throw Error(error.message)
    if(D.open)D.close()
    await load()
    toast(status==='approved'?'Payment approved — certificate unlocked!':status==='rejected'?'Payment rejected. Learner can resubmit a payment reference.':'Payment moved back to pending.')
  }catch(e){if(D.open&&$('#err'))$('#err').textContent=e.message;else toast(e.message)}}
function openReject(id){
  const c=claims.find(x=>x.id===id);if(!c)return
  modal('Reject payment claim',`<p><strong>${esc(c.name)}</strong> · UTR <code>${esc(c.utr)}</code> (₹${esc(c.amount)})</p><form onsubmit="event.preventDefault();reviewPayment(${id},'rejected',this.note.value)"><label>Reason shown to learner (optional)<textarea name=note maxlength=240 placeholder="e.g. UTR not found in PhonePe statement. Please check your receipt and resubmit."></textarea></label><button class=red>Reject claim</button></form>`)}
function openResetPayment(id){
  const c=claims.find(x=>x.id===id);if(!c)return
  modal('Move payment back to pending?',`<p><strong>${esc(c.name)}</strong> · ${esc(c.class_title)}</p><p>The learner’s certificate download will be locked again until you re-approve.</p>${btn('Move to pending',`reviewPayment(${id},'pending')`,'red')}`)}
function quizzesCatalog(){
if(!quizzesReady){
  return title('Quizzes','Assessments with 4-option MCQs, timer, pass mark and explanations.')+
  `<div class="panel empty-state"><h2>Supabase setup required</h2><p>${admin?'Run <code>supabase/quizzes.sql</code> in your Supabase Dashboard → SQL Editor to enable standalone quizzes and seed “Git and GitHub for Reproducible Analysis” as a Draft.':'Quizzes are not available right now. Please check back soon.'}</p>${admin?`<div class=actions>${btn('Retry connection','load()','red')}</div>`:''}</div>`
}
if(!quizzes.length){
  return title('Quizzes','Check your understanding and unlock certification after passing.',admin?go('QuizEdit','+ New quiz','red'):'')+
  `<div class="panel empty-state"><h2>No quizzes yet</h2><p>${admin?'Create your first quiz using the button above.':'No published quizzes are available yet.'}</p></div>`
}
return title('Quizzes',admin?'Create, edit and preview drafts before publishing. Learners only see Published quizzes.':'Timed assessments · Pass to unlock your certificate.',admin?go('QuizEdit','+ New quiz','red'):'')+
`<div class=cards>${quizzes.map(q=>{
  const best=q.best_attempt,cl=getClaim(q.id,userEmail),tot=q.total*q.marks_per_question,pct=tot?Math.round((q.pass_mark/tot)*100):0
  const pill=admin?badge(q.status,q.status==='Published'?'green':q.status==='Draft'?'amber':''):cl?.status==='approved'?badge('Certified','green'):best?.passed?badge('Passed · '+Math.round((best.score/best.total)*100)+'%','green'):badge(q.level,'')
  const actions=admin
    ?go('QuizEdit/'+q.id,'Edit','dark')+go('QuizPreview/'+q.id,'Preview →')+(q.status==='Published'?btn('Set Draft',`setQuizStatus(${q.id},'Draft')`):btn('Publish',`setQuizStatus(${q.id},'Published')`,'red'))
    :best?.passed
      ?(cl?.status==='approved'?go('Certificates','My Certificates →','dark'):go('Certify/'+q.id,'Get certificate →','red'))+go('Quiz/'+q.id,'Retake quiz')
      :go('Quiz/'+q.id,best?'Retake quiz →':'Start quiz →','red')
  return `<div class=panel>
    <div class=row>${pill}${icon('Quizzes')}</div>
    <h2>${esc(q.title)}</h2>
    <p>${esc(q.description)}</p>
    <b>${q.total} questions · ${q.time_limit_minutes} min · Pass ${pct}%</b>
    <p>${esc(q.level[0].toUpperCase()+q.level.slice(1))} level · ${q.marks_per_question} mark each · No negative marking</p>
    <div class=actions>${actions}</div>
  </div>`
}).join('')}</div>`}
async function setQuizStatus(id,status){
  if(+id<0){toast('Add your Admin email to public.gm_admins in Supabase to publish.');return}
  try{
    const {error}=await client.rpc('gm_set_quiz_status',{p_quiz_id:id,p_status:status})
    if(error)throw Error(error.message)
    await load()
    toast('Quiz status updated to '+status+'.')
  }catch(e){toast(e.message)}
}
function quizPreview(id){
  const q=quizById(id)
  if(!admin||!q)return quizzesCatalog()
  const letters=['A','B','C','D'],tot=q.total*q.marks_per_question,pct=tot?Math.round((q.pass_mark/tot)*100):0
  return title(q.title,`${q.status} preview · ${q.total} questions · Level: ${q.level} · Pass: ${pct}% · ${q.time_limit_minutes} min · ${q.shuffle_options?'Shuffle options':'Fixed order'}`,go('Quizzes','← Back to Quizzes')+go('QuizEdit/'+q.id,'Edit quiz','dark')+(q.status==='Published'?btn('Set Draft',`setQuizStatus(${q.id},'Draft')`):btn('Publish quiz',`setQuizStatus(${q.id},'Published')`,'red')))+
  `<div class=quiz-list>${q.questions.map((item,i)=>`<div class="panel quiz-q">
    <div class=row><span class=quiz-num>Question ${i+1}</span>${badge('1 mark','')}</div>
    <h3>${esc(item.question)}</h3>
    <ul class=quiz-opts>${item.options.map((opt,j)=>`<li class="${j===item.correct?'is-correct':''}"><b>${letters[j]||j+1}.</b><span>${esc(opt)}</span>${j===item.correct?badge('Correct','green'):''}</li>`).join('')}</ul>
    <p class=quiz-exp><strong>Explanation:</strong> ${esc(item.explanation||'')}</p>
  </div>`).join('')}</div>`
}
function quizQuestionBlock(it={},idx=0){
  const opts=Array.isArray(it.options)?it.options:['','','',''],letters=['A','B','C','D']
  return `<fieldset class=quiz-edit-q>
    <legend>Question ${idx+1}</legend>
    <label>Question text *<textarea name=qq required placeholder="Enter the question">${esc(it.question||'')}</textarea></label>
    <div class=quiz-edit-opts>${[0,1,2,3].map(j=>`<label>Option ${letters[j]} *<input name="qo${j}" required value="${esc(opts[j]||'')}" placeholder="Option ${letters[j]}"></label>`).join('')}</div>
    <div class=pay-row>
      <label>Correct answer *<select name=qc>${[0,1,2,3].map(j=>`<option value="${j}" ${+it.correct===j?'selected':''}>Option ${letters[j]}</option>`).join('')}</select></label>
      <label>Explanation *<input name=qe required value="${esc(it.explanation||'')}" placeholder="Why this answer is correct"></label>
    </div>
    <div class=actions>${btn('Move up','moveQuizQ(this,-1)')}${btn('Move down','moveQuizQ(this,1)')}${btn('Remove','removeQuizQ(this)','plain')}</div>
  </fieldset>`
}
function renumberQuizQ(){document.querySelectorAll('#quiz-questions-list .quiz-edit-q legend').forEach((el,i)=>el.textContent='Question '+(i+1))}
function addQuizQ(){
  const list=$('#quiz-questions-list');if(!list)return
  list.insertAdjacentHTML('beforeend',quizQuestionBlock({},list.children.length))
  renumberQuizQ()
  list.lastElementChild?.querySelector('textarea')?.focus()
}
function moveQuizQ(b,dir){
  const f=b.closest('fieldset'),sib=dir<0?f.previousElementSibling:f.nextElementSibling
  if(!sib)return
  if(dir<0)sib.before(f);else sib.after(f)
  renumberQuizQ()
}
function removeQuizQ(b){
  const list=$('#quiz-questions-list')
  if(list&&list.children.length<=1){toast('Keep at least 1 question.');return}
  b.closest('fieldset')?.remove();renumberQuizQ()
}
function quizEditor(id){
  const q=(id&&quizById(id))||{title:'',description:'',level:'medium',pass_mark:1,marks_per_question:1,time_limit_minutes:20,shuffle_options:true,show_explanations:true,status:'Draft',questions:[{}]}
  return title(q.id?'Edit quiz':'New quiz','Add or edit questions, options, correct answers and explanations.',go('Quizzes','← Back to Quizzes'))+
  `<form id=quiz-editor-form data-id="${q.id||''}">
    <div class=panel>
      <h2>Quiz details &amp; settings</h2>
      <label>Title *<input name=title required minlength=3 maxlength=160 value="${esc(q.title)}" placeholder="e.g. Git and GitHub for Reproducible Analysis"></label>
      <label>Description<textarea name=description maxlength=600 placeholder="Short summary shown to learners">${esc(q.description||'')}</textarea></label>
      <div class=quiz-settings-grid>
        <label>Level<select name=level>${['beginner','medium','advanced'].map(l=>`<option value="${l}" ${q.level===l?'selected':''}>${l[0].toUpperCase()+l.slice(1)}</option>`).join('')}</select></label>
        <label>Marks per question<input name=marks type=number min=1 max=100 required value="${q.marks_per_question||1}"></label>
        <label>Pass mark<input name=pass_mark type=number min=1 max=500 required value="${q.pass_mark||1}"></label>
        <label>Time limit (min)<input name=time_limit type=number min=1 max=180 required value="${q.time_limit_minutes||20}"></label>
        <label>Visibility<select name=status>${['Draft','Published','Archived'].map(s=>`<option ${q.status===s?'selected':''}>${s}</option>`).join('')}</select></label>
      </div>
      <div class=quiz-toggles>
        <label class=quiz-check><input type=checkbox name=shuffle ${q.shuffle_options!==false?'checked':''}><span>Shuffle question options for learners</span></label>
        <label class=quiz-check><input type=checkbox name=explain ${q.show_explanations!==false?'checked':''}><span>Show correct answers and explanations after submission</span></label>
      </div>
    </div>
    <div id=quiz-questions-list class=quiz-list style="margin-top:18px">${(q.questions?.length?q.questions:[{}]).map((it,i)=>quizQuestionBlock(it,i)).join('')}</div>
    <div class="panel quiz-submit-bar" style="margin-top:18px">
      ${btn('+ Add question','addQuizQ()','dark')}
      <div class=actions>${go('Quizzes','Cancel')}<button type=submit id=quiz-save-btn class=red>Save quiz →</button></div>
    </div>
  </form>`
}
async function saveQuizEditor(e){
  e.preventDefault()
  const f=e.currentTarget,b=$('#quiz-save-btn')
  if(!f.reportValidity())return
  const blocks=[...f.querySelectorAll('.quiz-edit-q')]
  const questions=blocks.map(bl=>({
    question:bl.querySelector('textarea[name=qq]').value.trim(),
    options:[0,1,2,3].map(j=>bl.querySelector(`input[name=qo${j}]`).value.trim()),
    correct:+bl.querySelector('select[name=qc]').value,
    explanation:bl.querySelector('input[name=qe]').value.trim()
  }))
  const rawId=f.dataset.id?+f.dataset.id:null
  const payload={
    p_id:rawId&&rawId>0?rawId:null,
    p_title:f.title.value.trim(),
    p_description:f.description.value.trim(),
    p_level:f.level.value,
    p_pass_mark:+f.pass_mark.value,
    p_marks_per_question:+f.marks.value,
    p_time_limit_minutes:+f.time_limit.value,
    p_shuffle_options:f.shuffle.checked,
    p_show_explanations:f.explain.checked,
    p_status:f.status.value,
    p_questions:questions
  }
  b.disabled=true;b.textContent='Saving…'
  try{
    const {error}=await client.rpc('gm_save_quiz',payload)
    if(error)throw Error(error.message)
    await load()
    jump('Quizzes')
    toast('Quiz saved!')
  }catch(err){toast(err.message)}
  finally{b.disabled=false;b.textContent='Save quiz →'}
}
function shuffleArray(arr){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function quizRunner(id){
  const q=quizById(id)
  if(!q)return quizzesCatalog()
  if(quizResult&&+quizResult.quiz_id===+q.id)return quizResultView(q,quizResult)
  if(!activeQuiz||+activeQuiz.id!==+q.id){
    activeQuiz={
      id:q.id,
      deadline:Date.now()+q.time_limit_minutes*60*1000,
      answers:Array(q.total).fill(null),
      order:q.questions.map(it=>{
        const idx=it.options.map((_,j)=>j)
        return q.shuffle_options?shuffleArray(idx):idx
      })
    }
  }
  const letters=['A','B','C','D'],tot=q.total*q.marks_per_question,pct=tot?Math.round((q.pass_mark/tot)*100):0
  return `<div class=quiz-header>
    <div><h1>${esc(q.title)}</h1><p>${q.total} questions · Pass ${pct}% · ${q.marks_per_question} mark each · No negative marking</p></div>
    <div class=quiz-timer id=quiz-timer aria-live=polite>${formatRemaining(activeQuiz.deadline-Date.now())}</div>
  </div>
  <form id=quiz-form class=quiz-list>
    ${q.questions.map((it,i)=>{
      const ord=activeQuiz.order[i]
      return `<div class="panel quiz-q">
        <div class=row><span class=quiz-num>Question ${i+1} of ${q.total}</span></div>
        <h3>${esc(it.question)}</h3>
        <div class=quiz-choices>${ord.map((origIdx,pos)=>`<label class=quiz-choice><input type=radio name="q${i}" value="${origIdx}" ${activeQuiz.answers[i]===origIdx?'checked':''} onchange="activeQuiz.answers[${i}]=${origIdx}"><span><b>${letters[pos]||pos+1}.</b> ${esc(it.options[origIdx])}</span></label>`).join('')}</div>
      </div>`
    }).join('')}
    <div class="panel quiz-submit-bar">
      <p>Review your answers before submitting. Unanswered questions score 0.</p>
      <div class=actions>${btn('Cancel',"clearQuizTimer();activeQuiz=null;jump('Quizzes')")}<button type=submit id=quiz-submit class=red>Submit quiz →</button></div>
    </div>
  </form>`
}
function formatRemaining(ms){const s=Math.max(0,Math.floor(ms/1000));const m=Math.floor(s/60);const r=s%60;return String(m).padStart(2,'0')+':'+String(r).padStart(2,'0')}
function startQuizTimer(){
  clearQuizTimer()
  const el=$('#quiz-timer'),f=$('#quiz-form')
  if(!el||!activeQuiz)return
  const tick=()=>{
    const left=activeQuiz.deadline-Date.now()
    el.textContent=formatRemaining(left)
    el.classList.toggle('low',left<=120000)
    if(left<=0){clearQuizTimer();toast('Time is up — submitting your quiz.');if(f)submitQuiz(activeQuiz.id)}
  }
  tick()
  quizTimer=setInterval(tick,1000)
}
async function submitQuiz(id){
  if(!activeQuiz||+activeQuiz.id!==+id)return
  clearQuizTimer()
  const b=$('#quiz-submit');if(b){b.disabled=true;b.textContent='Grading…'}
  try{
    const {data:res,error}=await client.rpc('gm_submit_quiz',{p_quiz_id:+id,p_answers:activeQuiz.answers})
    if(error)throw Error(error.message)
    quizResult=res;activeQuiz=null
    await load()
    toast(res.passed?'Passed! Score: '+res.score+'/'+res.total:'Submitted. Score: '+res.score+'/'+res.total)
  }catch(e){toast(e.message);if(b){b.disabled=false;b.textContent='Submit quiz →'}}
}
function quizResultView(q,res){
  const letters=['A','B','C','D']
  return title(q.title,res.passed?'Congratulations — you passed!':'Score below pass mark. Review the explanations and try again.',go('Quizzes','← All Quizzes')+(res.passed?go('Certify/'+q.id,'Get certificate · ₹'+PAYMENT_CONFIG.workshopFee+' →','red'):btn('Retake quiz →',`quizResult=null;activeQuiz=null;load()`,'red')))+
  `<div class="cert-banner ${res.passed?'':'quiz-fail'}">
    <span class=check-circle>${res.passed?'✓':'!'}</span>
    <div><small>${res.passed?'Quiz passed':'Not passed yet'}</small><h1>You scored ${res.score} out of ${res.total}</h1><p>Pass mark: ${res.pass_mark}/${res.total}.${res.passed?' You can now unlock your official verifiable GenoMaze certificate for ₹'+PAYMENT_CONFIG.workshopFee+'.':''}</p></div>
    <div class=price-tag>${res.score}/${res.total}</div>
  </div>
  <div class=quiz-list>${(res.review||[]).map((r,i)=>`<div class="panel quiz-q">
    <div class=row><span class=quiz-num>Question ${i+1}</span>${badge(r.ok?'Correct · +1':'Incorrect · 0',r.ok?'green':'rose')}</div>
    <h3>${esc(r.question)}</h3>
    <ul class=quiz-opts>${(r.options||[]).map((opt,j)=>{
      const cls=j===r.correct?'is-correct':(j===r.selected&&!r.ok?'is-wrong':'')
      const tag=j===r.correct?badge('Correct answer','green'):(j===r.selected&&!r.ok?badge('Your answer','rose'):'')
      return `<li class="${cls}"><b>${letters[j]||j+1}.</b><span>${esc(opt)}</span>${tag}</li>`
    }).join('')}</ul>
    ${r.explanation?`<p class=quiz-exp><strong>Explanation:</strong> ${esc(r.explanation)}</p>`:''}
  </div>`).join('')}</div>`
}
async function load(){
clearQuizTimer()
let [page,arg]=location.hash.slice(1).split('/'),id=+arg;view=page||'Overview'

if(view==='Verify'&&!data){$('#app').innerHTML='<section><a href=/><img src=primary.svg alt=GenoMaze width=170></a>'+verify(arg||'')+'</section>';if(arg)lookup();return}
data=await request();all=data.classes;seats=data.seats;admin=data.admin
await Promise.all([fetchClaims(),fetchQuizzes()])
for(const c of all)if(c.title==='Python for Biological Data'&&c.description==='Summarise sample counts and spot unusual values with short scripts.')c.description='Use Python for processing biological sequences and training machine learning models on omics datasets.'
if(!admin&&['Roster','Registrations','Payments','QuizPreview','QuizEdit'].includes(view))view='Overview'
let content=view==='Workshops'?catalog('workshop'):view==='Courses'?catalog('course'):view==='Quizzes'?quizzesCatalog():view==='QuizPreview'&&admin?quizPreview(id):view==='QuizEdit'&&admin?quizEditor(id):view==='Quiz'?quizRunner(id):view==='Payments'&&admin?adminPayments():(view==='Certify'||view==='Payment')?certifyView(id):view==='Study'?learner(id):view==='Award'?award(id):view==='Verify'?verify(arg||''):view==='Certificates'&&!admin?myCertificates():['Certificates','Roster','Registrations'].includes(view)?records(view==='Certificates',id):overview()
shell(content);if($('#records'))rows();if($('#pay-rows'))renderPaymentRows();if($('#result')&&arg)lookup();if($('#claim-form'))initPayment();if($('#quiz-editor-form'))$('#quiz-editor-form').onsubmit=saveQuizEditor;if($('#quiz-form')){$('#quiz-form').onsubmit=e=>{e.preventDefault();submitQuiz(activeQuiz.id)};startQuizTimer()}
if($('.cert')){
 const r=seats.find(x=>x.id===id),fields=$('.cert').querySelectorAll('text')
 const workshop=item(r.class).kind==='workshop'
 const sessionDate=workshop && item(r.class).starts
 const date=sessionDate?new Date(Date.parse(sessionDate)+19800000):new Date(r.issued+'T00:00:00Z'),day=date.getUTCDate()
 const ordinal=day>10&&day<14?'ᵗʰ':({1:'ˢᵗ',2:'ⁿᵈ',3:'ʳᵈ'}[day%10]||'ᵗʰ')
 const month=date.toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})
 const kind=item(r.class).kind==='workshop'?'training program cum workshop':'self-paced course'
 const labels=['CERTIFICATE','OF COMPLETION','THIS IS TO CERTIFY THAT',r.recipient||'Learner','Has successfully completed the '+kind,'on “'+r.subject.toUpperCase()+'”',(sessionDate?'conducted on ':'on ')+day+ordinal+' '+month+'.','Abhijit Fule','COURSE INSTRUCTOR']
 fields.forEach((x,j)=>{x.textContent=labels[j]})
 for(const j of [3,4,5]){const el=fields[j],width=el.getComputedTextLength(),max=j===3?985:1060
 if(width>max){el.setAttribute('textLength',max);el.setAttribute('lengthAdjust','spacingAndGlyphs')}}
 const code=fields[8].cloneNode();code.setAttribute('x',650);code.setAttribute('font-size',16);code.textContent=r.code;$('.cert svg').append(code)
}
scrollTo(0,0)}
start().catch(e=>toast(e.message))
