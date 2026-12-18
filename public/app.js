
/* FlowBoard frontend — Developed by Haris Khan */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ICONS={
dash:'<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
board:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="M15 3v10"/>',
users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
bell:'<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
search:'<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
plus:'<path d="M5 12h14"/><path d="M12 5v14"/>',
cal:'<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/>',
clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
msg:'<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/>',
activity:'<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
chart:'<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
check:'<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',
x:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
arrow:'<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
layers:'<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
zap:'<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"/>',
target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
trend:'<path d="M16 7h6v6"/><path d="m22 7-8.5 8.5-5-5L2 17"/>',
logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
trash:'<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
flag:'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
userPlus:'<path d="M2 21a8 8 0 0 1 13.292-6"/><circle cx="10" cy="8" r="5"/><path d="M16 19h6"/><path d="M19 16v6"/>',
folder:'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
gear:'<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
edit:'<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
paperclip:'<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
list:'<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
};
const ic=(n,cls='')=>`<span class="ic ${cls}"><svg viewBox="0 0 24 24">${ICONS[n]||''}</svg></span>`;
const AV_COLORS=['#E85D26','#1F6F5B','#B7791F','#7A4E2D','#33526B','#8C3B2E','#4E6B3A','#5B4A8A'];
const avColor=name=>AV_COLORS[[...String(name||'?')].reduce((a,c)=>a+c.charCodeAt(0),0)%AV_COLORS.length];
const initials=name=>String(name||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const avatar=(u,size)=>u?`<span class="avatar" title="${esc(u.name)}" style="background:${avColor(u.name)}${size?`;width:${size}px;height:${size}px;font-size:${Math.round(size*.34)}px`:''}">${esc(initials(u.name))}</span>`:'';
const logoHtml=`<span class="logo"><span class="logo-mark"><i></i><i></i><i></i></span>FlowBoard</span>`;
const fmtDate=d=>{if(!d)return'';const t=new Date(d+'T00:00:00');return isNaN(t)?esc(d):t.toLocaleDateString('en-GB',{day:'numeric',month:'short'})};
const timeAgo=iso=>{const s=(Date.now()-new Date(iso))/1e3;if(s<60)return'just now';if(s<3600)return Math.floor(s/60)+'m ago';if(s<86400)return Math.floor(s/3600)+'h ago';return Math.floor(s/86400)+'d ago'};
const todayStr=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
/* Markdown-lite: escape first (no XSS), then bold/italic/code/safe links. */
const md=raw=>esc(raw)
  .replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>')
  .replace(/(^|[^*])\*([^*]+)\*/g,'$1<i>$2</i>')
  .replace(/`([^`]+)`/g,'<code>$1</code>')
  .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
  .replace(/@([a-z0-9_.-]{3,30})/gi,'<b class="mention">@$1</b>')
  .replace(/\n/g,'<br>');
let toastTimer;
function toast(msg,actionLabel,actionFn){const t=$('#toast');t.innerHTML='';
  const span=document.createElement('span');span.textContent=msg;t.appendChild(span);
  if(actionLabel&&actionFn){const b=document.createElement('button');b.className='toast-action';b.textContent=actionLabel;
    b.onclick=()=>{t.classList.remove('show');actionFn()};t.appendChild(b)}
  t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),actionLabel?6000:3200)}

document.documentElement.dataset.theme=localStorage.getItem('fb_theme')||'light';
const state={token:localStorage.getItem('fb_token')||'',user:null,view:'dashboard',projectId:null,board:null,
  filters:{q:'',priority:'',assignee:'',label:'',due:'',sort:'manual'},activityQ:'',activityType:'',activityShowAll:false,unread:0,projectSearch:'',calOffset:0,teamSearch:'',boardMode:'board',selectMode:false,selected:new Set(),presence:[],pollTimer:null,templates:null};
async function api(path,opts={}){
  const res=await fetch(path,{method:opts.method||'GET',headers:{'Content-Type':'application/json',
    ...(state.token?{Authorization:'Bearer '+state.token}:{})},
    body:opts.body?JSON.stringify(opts.body):undefined});
  const data=await res.json().catch(()=>({}));
  if(!res.ok)throw new Error(data.error||'Something went wrong.');
  return data;
}

function currentTheme(){return document.documentElement.dataset.theme||'light'}
async function setTheme(theme,save=true){
  document.documentElement.dataset.theme=theme;localStorage.setItem('fb_theme',theme);
  if(save&&state.user){try{await saveSettings({...(state.user.settings||{}),theme})}catch(e){}}
  if(state.user)renderApp();else renderLanding();
}
function themeBtn(){return `<button class="icon-btn bell-btn theme-toggle" title="Toggle dark / light theme" onclick="setTheme(currentTheme()==='dark'?'light':'dark')">${ic(currentTheme()==='dark'?'sun':'moon')}</button>`}
async function acceptPendingInvite(){
  const code=localStorage.getItem('fb_invite');if(!code||!state.user)return false;
  try{const d=await api('/api/invites/accept',{method:'POST',body:{code}});
    localStorage.removeItem('fb_invite');toast(`Joined ${d.project.name}`);state.projectId=d.project.id;state.view='board';return true;
  }catch(e){localStorage.removeItem('fb_invite');toast(e.message);return false}
}
/* ================= Landing ================= */
function renderLanding(){
  $('#root').innerHTML=`
  <header class="topbar"><div class="topbar-in">${logoHtml}
    <nav class="nav-links"><a href="#features">Features</a><a href="#how">How it works</a><a href="#why">Why FlowBoard</a></nav>
    <div style="display:flex;gap:10px;align-items:center">${themeBtn()}<button class="btn ghost sm" onclick="renderAuth('login')">Sign in</button>
    <button class="btn accent sm" onclick="renderAuth('register')">Get started</button></div>
  </div></header>
  <section class="hero">
    <div class="rise">
      <span class="eyebrow">Project management, minus the chaos</span>
      <h1>Work, <em>beautifully</em> organised.</h1>
      <p class="lead">FlowBoard gives your team one calm place to plan projects, move tasks across a Kanban board, assign owners, set priorities and deadlines — and actually finish things.</p>
      <div class="hero-cta">
        <button class="btn accent" onclick="renderAuth('register')">Start free ${ic('arrow')}</button>
        <a class="btn ghost" href="#board-preview">See the board</a>
      </div>
      <div class="hero-note">
        <span>${ic('check')} No credit card</span><span>${ic('check')} Set up in a minute</span><span>${ic('check')} Works on any device</span>
      </div>
    </div>
    <div class="hero-visual rise">
      <img src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1400&q=80" alt="Team planning a project together">
      <div class="float-card fc2"><h4>Website Launch</h4><p>Progress this week</p>
        <div class="progress" style="margin-top:10px"><i style="width:68%"></i></div>
        <p style="margin-top:7px;font-weight:700;color:var(--teal)">68% complete</p></div>
      <div class="float-card fc1"><div style="display:flex;gap:10px;align-items:center">
        <span class="avatar" style="background:#E85D26">HK</span>
        <div><h4>Landing page design</h4><p>Moved to In Progress · due Fri</p></div></div></div>
    </div>
  </section>
  <div class="marquee"><div class="marquee-track">${('<span>Kanban boards</span><span>·</span><span>Task assignment</span><span>·</span><span>Priorities &amp; deadlines</span><span>·</span><span>Comments</span><span>·</span><span>Team activity</span><span>·</span><span>Notifications</span><span>·</span>').repeat(2)}</div></div>
  <section class="section" id="features">
    <div class="section-head"><span class="eyebrow">Features</span>
      <h2>Everything a small team needs. Nothing it doesn't.</h2>
      <p>Built for students, freelancers and small teams who want Trello-style clarity without the clutter.</p></div>
    <div class="feature-grid">
      ${[['board','#FBE3D8','#C94A18','Kanban boards','Drag tasks from To Do to Done across four clear columns. On mobile, tap to move — no fiddly dragging.'],
         ['users','#DDEEE7','#1F6F5B','Team collaboration','Invite members by email link or username, assign tasks to the right person and keep everyone in the loop.'],
         ['flag','#F6EBCB','#8A5E10','Priorities & due dates','High, medium or low — with deadlines that flag themselves red when they slip.'],
         ['msg','#E4E9F2','#33526B','Comments on every task','Discuss the work where the work lives, not in a lost chat thread.'],
         ['bell','#F3E2DC','#8C3B2E','Smart notifications','Assignments, comments, column moves — plus deadline reminders before tasks slip.'],
         ['chart','#E7EFE0','#4E6B3A','Dashboard & charts','Completion rate, workload by priority and recent activity — your whole workspace at a glance.']]
        .map(([i,bg,fg,t,d])=>`<div class="feature"><div class="ficon" style="background:${bg};color:${fg}">${ic(i)}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}
    </div>
  </section>
  <section class="section" id="board-preview" style="padding-top:10px">
    <div class="section-head"><span class="eyebrow">The board</span>
      <h2>One glance tells you where everything stands.</h2>
      <p>Priorities, owners, deadlines, subtasks, attachments and checklist progress live on every card — drag, drop, done.</p></div>
    <div class="board-preview">
      ${[['To Do','#8A8171',[['API integration testing','Ali · due in 4 days',20],['Fix mobile navigation','Haris · High priority',0]]],
         ['In Progress','#E85D26',[['Landing page design','Haris · checklist 2/3',66],['SEO meta & sitemap','Sara · due in 6 days',40]]],
         ['Review','#B7791F',[['Launch announcement','Sara · awaiting feedback',85]]],
         ['Done','#3FA98A',[['Project setup & repo','Haris · shipped',100],['Crash reporting','Haris · shipped',100]]]]
        .map(([col,color,cards])=>`<div class="bp-col"><h5><span class="col-dot" style="background:${color}"></span>${col}</h5>
          ${cards.map(([t,d,pc])=>`<div class="bp-card">${t}<p>${d}</p><div class="progress"><i style="width:${pc}%"></i></div></div>`).join('')}</div>`).join('')}
    </div>
  </section>
  <section class="section" id="how" style="padding-top:10px"><div class="split">
    <img src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1400&q=80" alt="Team collaborating around a table">
    <div><span class="eyebrow">How it works</span>
      <h2 class="serif" style="font-size:clamp(28px,3.6vw,40px);margin:12px 0 10px;line-height:1.15">From messy to managed in three steps</h2>
      <div class="step"><span class="step-num">01</span><div><h4>Create a project</h4><p>Name it, describe the goal, pick a colour. Your board is ready instantly.</p></div></div>
      <div class="step"><span class="step-num">02</span><div><h4>Add tasks &amp; people</h4><p>Break the work into tasks, assign owners, set priorities and due dates.</p></div></div>
      <div class="step"><span class="step-num">03</span><div><h4>Move, comment, ship</h4><p>Drag cards as work progresses. Activity and notifications keep the team synced.</p></div></div>
    </div></div>
  </section>
  <section class="section" id="why" style="padding-top:10px">
    <div class="cta-band"><h2>Your next project deserves<br>a <em>calmer</em> board.</h2>
      <p>Join with the demo account or create your own workspace in under a minute.</p>
      <button class="btn accent" onclick="renderAuth('register')">Create free account ${ic('arrow')}</button></div>
  </section>
  <footer class="site"><div class="footer-in">${logoHtml}
    <p>FlowBoard — CodeAlpha Full Stack Internship · Project Management Tool</p>
    <p>Developed by <b>Haris Khan</b></p></div></footer>`;
  window.scrollTo(0,0);
}

/* ================= Auth ================= */
function renderAuth(mode,resetToken){
  const isLogin=mode==='login', isForgot=mode==='forgot', isReset=mode==='reset';
  const title=isLogin?'Welcome back':isForgot?'Forgot your password?':isReset?'Set a new password':'Create your workspace';
  const sub=isLogin?'Sign in to pick up right where your team left off.'
    :isForgot?'Enter the email you signed up with and we will send you a secure reset link. It expires in 30 minutes.'
    :isReset?'Choose a new password for your account. This link can be used once.'
    :'Free forever for small teams. Your first board takes a minute.';
  $('#root').innerHTML=`<div class="auth-wrap">
    <div class="auth-side"><img src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=80" alt="Modern workspace">
      <div class="veil"></div><div class="quote"><h2>“The board is the plan.<br>The plan is the board.”</h2>
      <p>One workspace for your projects, tasks, deadlines and team — designed to stay out of your way.</p></div></div>
    <div class="auth-main"><div class="auth-card rise">
      <button class="back-link" onclick="renderLanding()">← Back to home</button>
      <div style="margin-top:22px">${logoHtml}</div>
      <h2>${title}</h2>
      <p class="sub">${sub}</p>
      <div id="auth-error"></div>
      <form id="auth-form">
        ${mode==='register'?`<div class="field"><label>Full name</label><input name="name" required placeholder="e.g. Haris Khan" autocomplete="name"></div>
        <div class="form-row"><div class="field"><label>Username</label><input name="username" required placeholder="your username" autocomplete="username"></div>
        <div class="field"><label>Email</label><input name="email" type="email" required placeholder="you@email.com" autocomplete="email"></div></div>`:''}
        ${isLogin?`<div class="field"><label>Username or email</label><input name="login" required placeholder="your username" autocomplete="username"></div>`:''}
        ${isForgot?`<div class="field"><label>Email</label><input name="email" type="email" required placeholder="you@email.com" autocomplete="email"></div>`:''}
        ${isReset?`<div class="field"><label>New password</label><input name="password" type="password" required minlength="6" placeholder="••••••••" autocomplete="new-password"></div>
        <div class="field"><label>Confirm new password</label><input name="confirm" type="password" required minlength="6" placeholder="••••••••" autocomplete="new-password"></div>`:''}
        ${isLogin||mode==='register'?`<div class="field"><label>Password</label><input name="password" type="password" required minlength="6" placeholder="••••••••" autocomplete="${isLogin?'current-password':'new-password'}"></div>`:''}
        ${isLogin?`<div class="forgot-row"><button type="button" onclick="renderAuth('forgot')">Forgot password?</button></div>`:''}
        <button class="btn accent" id="auth-submit" style="width:100%;justify-content:center;padding:13px" type="submit">${isLogin?'Sign in':isForgot?'Send reset link':isReset?'Reset password':'Create account'} ${ic('arrow')}</button>
      </form>
      <p class="auth-switch">${isLogin?`New to FlowBoard? <button onclick="renderAuth('register')">Create an account</button>`
        :isForgot||isReset?`Remembered it? <button onclick="renderAuth('login')">Back to sign in</button>`
        :`Already have an account? <button onclick="renderAuth('login')">Sign in</button>`}</p>
    </div></div></div>`;
  const showError=msg=>{$('#auth-error').innerHTML=`<div class="error-box">${esc(msg)}</div>`};
  if(isReset){
    api('/api/auth/reset-password/validate',{method:'POST',body:{token:resetToken||''}})
      .then(d=>{if(!d.valid){showError('This reset link is invalid or has expired. Please request a new one.');const b=$('#auth-submit');if(b)b.disabled=true}})
      .catch(()=>{});
  }
  $('#auth-form').onsubmit=async e=>{
    e.preventDefault();
    const fd=Object.fromEntries(new FormData(e.target));
    const btn=$('#auth-submit');btn.disabled=true;
    try{
      if(isForgot){
        const data=await api('/api/auth/forgot-password',{method:'POST',body:{email:fd.email}});
        let html=`<div class="success-box">${esc(data.message)}</div>`;
        if(data.devResetLink)
          html+=`<div class="warn-box">Local development only — email is not sent here. <a href="${esc(data.devResetLink)}">Open your reset link</a></div>`;
        else if(!data.emailConfigured)
          html+=`<div class="warn-box">Heads up: password reset email is not configured on this server yet (RESEND_API_KEY / EMAIL_FROM), so no email can be delivered right now. Please contact the workspace admin.</div>`;
        $('#auth-error').innerHTML=html;
        e.target.reset();
      }else if(isReset){
        if(fd.password!==fd.confirm){showError('Passwords do not match.');btn.disabled=false;return}
        await api('/api/auth/reset-password',{method:'POST',body:{token:resetToken||'',newPassword:fd.password}});
        toast('Password updated — sign in with your new password');
        renderAuth('login');
      }else{
        const data=await api(isLogin?'/api/auth/login':'/api/auth/register',{method:'POST',body:fd});
        state.token=data.token;state.user=data.user;localStorage.setItem('fb_token',data.token);
        toast(`Welcome${isLogin?' back':''}, ${data.user.name.split(' ')[0]}!`);
        if(await acceptPendingInvite()){renderApp()}else enterApp();
      }
    }catch(err){showError(err.message)}
    finally{const b=$('#auth-submit');if(b)b.disabled=false}
  };
  window.scrollTo(0,0);
}
async function logout(){
  try{await api('/api/auth/logout',{method:'POST'})}catch(e){}
  state.token='';state.user=null;localStorage.removeItem('fb_token');renderLanding();
}

/* ================= App shell ================= */
const NAV=[['dashboard','Dashboard','dash'],['projects','Projects','folder'],['board','Board','board'],['calendar','Calendar','cal'],['team','Team','users'],['settings','Settings','gear']];
function enterApp(){state.view=state.user&&state.user.role==='admin'?'admin':'dashboard';renderApp()}
async function refreshUnread(){
  try{const d=await api('/api/notifications');state.unread=d.notifications.filter(n=>!n.read).length;
    $$('.bell-dot').forEach(el=>el.classList.toggle('hidden',!state.unread));}catch(e){}
}
function renderApp(){
  const u=state.user,isAdmin=u.role==='admin';
  const nav=[...NAV,...(isAdmin?[['admin','Admin','shield']]:[])];
  $('#root').innerHTML=`<div class="app">
    <aside class="sidebar">${logoHtml}
      <div class="side-label">Workspace</div>
      ${nav.map(([v,label,icon])=>`<button class="side-item ${state.view===v?'active':''}" onclick="go('${v}')">${ic(icon)}${label}</button>`).join('')}
      <div class="side-label">Quick actions</div>
      <button class="side-item" onclick="openProjectModal()">${ic('plus')}New project</button>
      <button class="side-item" onclick="openNotifications()">${ic('bell')}Notifications${state.unread?`<span class="badge">${state.unread}</span>`:''}</button>
      <div class="side-user">${avatar(u,38)}<div class="who"><b>${esc(u.name)}</b><span>${esc(u.email)}</span></div>
        <button class="icon-btn" title="Sign out" onclick="logout()">${ic('logout')}</button></div>
    </aside>
    <main class="main" id="main"><div class="skeleton-wrap" aria-label="Loading"><div class="skeleton sk-title"></div><div class="skeleton-grid">${'<div class="skeleton sk-card"></div>'.repeat(4)}</div><div class="skeleton sk-panel"></div></div></main>
    <nav class="mobile-nav" style="--mn-cols:${nav.length}" aria-label="Main">
      ${nav.map(([v,label,icon])=>`<button class="${state.view===v?'active':''}" aria-label="${label}" aria-current="${state.view===v?'page':'false'}" onclick="go('${v}')"><span class="mn-ic">${ic(icon)}</span><span class="mn-label">${label==='Dashboard'?'Home':label}</span></button>`).join('')}
    </nav></div>`;
  refreshUnread();
  applyPrefs();({dashboard:viewDashboard,projects:viewProjects,board:viewBoard,calendar:viewCalendar,team:viewTeam,settings:viewSettings,admin:viewAdmin}[state.view]||viewDashboard)();
}
function go(view){stopBoardPolling();state.view=view;renderApp()}
function stopBoardPolling(){if(state.pollTimer){clearInterval(state.pollTimer);state.pollTimer=null}}
function applyPrefs(){
  const st=(state.user&&state.user.settings)||{};
  if(st.accent)document.documentElement.style.setProperty('--accent',st.accent);
  document.body.classList.toggle('compact',!!st.compact);
  const theme=st.theme||localStorage.getItem('fb_theme')||'light';
  document.documentElement.dataset.theme=theme;localStorage.setItem('fb_theme',theme);
}
function headHtml(title,sub,actions=''){
  return `<div class="main-head"><div><h2>${title}</h2><p>${sub}</p></div>
    <div class="head-actions">${actions}
    ${themeBtn()}
    <button class="btn ghost sm" title="Search everything" onclick="openGlobalSearch()">${ic('search')} Search <span class="kbd">Ctrl K</span></button>
    <button class="icon-btn bell-btn" title="Notifications" onclick="openNotifications()">${ic('bell')}<span class="bell-dot ${state.unread?'':'hidden'}"></span></button>
    </div></div>`;
}
const COL_COLORS={'To Do':'#8A8171','In Progress':'#E85D26','Review':'#B7791F','Done':'#1F6F5B'};
const PRI_COLORS={High:'#E85D26',Medium:'#B7791F',Low:'#1F6F5B'};
function donut(parts){
  const total=parts.reduce((a,p)=>a+p.count,0)||1;let acc=0;const R=52,C=2*Math.PI*R;
  const segs=parts.map(p=>{const frac=p.count/total;const s=`<circle cx="70" cy="70" r="${R}" fill="none" stroke="${PRI_COLORS[p.priority]}" stroke-width="17" stroke-dasharray="${frac*C} ${C}" stroke-dashoffset="${-acc*C}" transform="rotate(-90 70 70)"/>`;acc+=frac;return s}).join('');
  return `<svg width="140" height="140" viewBox="0 0 140 140">${segs}<text x="70" y="66" text-anchor="middle" font-family="Fraunces,serif" font-size="26" font-weight="700" fill="#1A1712">${total===1&&parts.every(p=>!p.count)?0:total}</text><text x="70" y="86" text-anchor="middle" font-size="10.5" fill="#8A8171" font-weight="700">OPEN TASKS</text></svg>`;
}
function projectCard(p){
  return `<div class="project-card rise" style="--pc:${esc(p.color||'#E85D26')}" onclick="openBoard('${p.id}')">
    <span class="chip">${p.doneCount}/${p.taskCount} tasks done</span>${p.status?` <span class="chip ${p.status==='At risk'?'overdue':p.status==='Completed'?'low':'medium'}">${esc(p.status)}</span>`:''}${p.dueDate?` <span class="chip">Due ${fmtDate(p.dueDate)}</span>`:''}
    <h3>${esc(p.name)}</h3><p>${esc(p.description||'No description yet.')}</p>
    <div class="progress" style="margin-top:14px"><i style="width:${p.progress}%"></i></div>
    <div class="project-meta"><span class="avatar-stack">${p.members.slice(0,4).map(m=>avatar(m,28)).join('')}</span>
    <span>${p.progress}% complete</span></div></div>`;
}
function taskRow(t){
  const overdue=t.dueDate&&t.dueDate<todayStr()&&t.column!=='Done';
  return `<div class="list-row">${avatar(t.assignee,34)}<div class="grow"><b>${esc(t.title)}</b>
    <p>${esc(t.projectName||'')} · ${esc(t.column)}${t.dueDate?` · due ${fmtDate(t.dueDate)}`:''}</p></div>
    <span class="chip ${overdue?'overdue':t.priority.toLowerCase()}">${overdue?'Overdue':esc(t.priority)}</span></div>`;
}

/* ================= Dashboard ================= */
async function viewDashboard(){
  const d=await api('/api/dashboard');const s=d.stats;
  const maxCol=Math.max(1,...d.byColumn.map(c=>c.count));
  $('#main').innerHTML=`
  ${headHtml(`Good to see you, ${esc(state.user.name.split(' ')[0])}.`,'Here is what is happening across your projects today.',
    `<button class="btn accent" onclick="openProjectModal()">${ic('plus')} New project</button>`)}
  <div class="stat-grid">
    ${[['folder','#FBE3D8','#C94A18','Active projects',s.projects,`${s.totalTasks} tasks in total`],
       ['check','#DDEEE7','#1F6F5B','Completion',s.completion+'%',`${s.doneTasks} of ${s.totalTasks} tasks done`],
       ['zap','#F6EBCB','#8A5E10','In progress',s.inProgress,`${s.myOpen} open tasks assigned to you`],
       ['clock','#F8DCD8','#C0392B','Overdue',s.overdue,s.overdue?'Needs attention today':'All deadlines on track']]
      .map(([i,bg,fg,l,v,sub])=>`<div class="stat rise"><div class="s-top"><span class="s-label">${l}</span>
        <span class="s-icon" style="background:${bg};color:${fg}">${ic(i)}</span></div>
        <div class="s-value">${v}</div><div class="s-sub">${sub}</div></div>`).join('')}
  </div>
  ${onboardingHtml(d)}
  <div class="panel-grid">
    <div class="panel"><h3>Tasks by status</h3><p class="p-sub">Where work is sitting right now, across all your projects.</p>
      ${d.byColumn.map(c=>`<div class="bar-row"><span>${c.column}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${c.count/maxCol*100}%;background:${COL_COLORS[c.column]}"></div></div>
        <span>${c.count}</span></div>`).join('')}
      <h3 style="margin-top:26px">Your projects</h3><p class="p-sub">Tap a project to open its board.</p>
      ${d.projects.length?d.projects.map(p=>`<div class="list-row" style="cursor:pointer" onclick="openBoard('${p.id}')">
        <span style="width:12px;height:12px;border-radius:4px;background:${esc(p.color||'#E85D26')};margin-top:4px;flex:none"></span>
        <div class="grow"><b>${esc(p.name)}</b><div class="progress" style="margin-top:8px;max-width:340px"><i style="width:${p.progress}%"></i></div></div>
        <b class="serif" style="font-size:17px">${p.progress}%</b></div>`).join('')
        :'<p style="color:var(--ink2);font-size:14px">No projects yet — create your first one.</p>'}
    </div>
    <div>
      <div class="panel" style="margin-bottom:16px"><h3>Open work by priority</h3><p class="p-sub">What needs attention first.</p>
        <div class="donut-wrap">${donut(d.byPriority)}
          <div class="legend">${d.byPriority.map(p=>`<div><i style="background:${PRI_COLORS[p.priority]}"></i>${p.priority} · <b>${p.count}</b></div>`).join('')}</div></div></div>
      <div class="panel"><h3>Recent activity</h3><p class="p-sub">Latest moves from your team.</p>
        ${d.activity.length?d.activity.slice(0,6).map(a=>`<div class="list-row">${avatar(a.user,32)}
          <div class="grow"><p style="font-size:13.5px;color:var(--ink)">${esc(a.text)}</p>
          <p>${esc(a.projectName||'')} · ${timeAgo(a.createdAt)}</p></div></div>`).join('')
          :'<p style="color:var(--ink2);font-size:14px">Nothing yet.</p>'}</div>
    </div>
  </div>
  <div class="panel-grid">
    <div class="panel"><h3>Due in the next 7 days</h3><p class="p-sub">Deadlines coming up across your projects.</p>
      ${d.dueSoon&&d.dueSoon.length?d.dueSoon.map(taskRow).join(''):'<p style="color:var(--ink2);font-size:14px">No deadlines this week. Enjoy the calm.</p>'}</div>
    <div class="panel"><h3>Team activity this week</h3><p class="p-sub">Board events per day, last 7 days.</p>
      <div class="week-chart">${(d.weekActivity||[]).map(w=>{const mx=Math.max(1,...d.weekActivity.map(x=>x.count));
        return `<div class="week-col"><b>${w.count||''}</b><div class="week-bar" style="height:${Math.max(6,w.count/mx*78)}px"></div><span>${w.day}</span></div>`}).join('')}</div></div>
  </div>
  <div class="panel"><h3>Assigned to you</h3><p class="p-sub">Your open tasks, soonest deadline first.</p>
    ${d.myTasks.length?d.myTasks.map(taskRow).join(''):'<p style="color:var(--ink2);font-size:14px">All clear — nothing assigned to you right now.</p>'}
  </div>
  <p style="text-align:center;color:var(--ink3);font-size:12.5px;margin-top:34px">FlowBoard · Developed by <b style="color:var(--ink2)">Haris Khan</b></p>`;
}

/* ================= Projects ================= */
async function viewProjects(){
  const d=await api('/api/projects');
  const q=state.projectSearch.toLowerCase();
  const list=d.projects.filter(p=>!q||p.name.toLowerCase().includes(q)||(p.description||'').toLowerCase().includes(q));
  $('#main').innerHTML=`
  ${headHtml('Projects','Every workspace you are part of. Open one to see its board.',
    `<label class="search-box">${ic('search')}<input placeholder="Search projects…" value="${esc(state.projectSearch)}" oninput="state.projectSearch=this.value;viewProjectsKeepFocus(this)"></label>
     <button class="btn accent" onclick="openProjectModal()">${ic('plus')} New project</button>`)}
  ${list.length?`<div class="project-grid">${list.map(projectCard).join('')}</div>`
    :`<div class="panel empty"><h3>${q?'No matches':'No projects yet'}</h3>
       <p>${q?'Try a different search term.':'Start from a template or create a blank project and invite your team.'}</p>
       <button class="btn accent" onclick="openProjectModal()">${ic('plus')} Create project</button>
       ${q?'':templateCardsHtml()}</div>`}`;
}
function viewProjectsKeepFocus(input){
  const pos=input.selectionStart;
  viewProjects().then(()=>{const el=$('.search-box input');if(el){el.focus();el.setSelectionRange(pos,pos)}});
}

/* ================= Board ================= */
async function openBoard(projectId){state.projectId=projectId;state.view='board';renderApp()}
async function viewBoard(){
  if(!state.projectId){
    const d=await api('/api/projects');
    if(d.projects.length){state.projectId=d.projects[0].id}
    else{$('#main').innerHTML=headHtml('Board','')+`<div class="panel empty"><h3>No project selected</h3>
      <p>Create a project first — its Kanban board will appear here.</p>
      <button class="btn accent" onclick="openProjectModal()">${ic('plus')} Create project</button>${templateCardsHtml()}</div>`;return}
  }
  const d=await api('/api/projects/'+state.projectId);
  state.board=d;
  renderBoard();
  startBoardPolling();
}
/* Client-side filtering: typing never refetches the board. */
let boardFilterTimer=null;
function boardFilterChanged(input){
  clearTimeout(boardFilterTimer);
  boardFilterTimer=setTimeout(()=>{
    const pos=input?input.selectionStart:null;
    renderBoard();
    if(input){const el=$('.board-tools .search-box input');if(el){el.focus();el.setSelectionRange(pos,pos)}}
  },160);
}
function activityFilterChanged(input){
  clearTimeout(boardFilterTimer);
  boardFilterTimer=setTimeout(()=>{
    const pos=input.selectionStart;renderBoard();
    const el=$('.activity-tools .search-box input');if(el){el.focus();el.setSelectionRange(pos,pos)}
  },160);
}
function renderBoard(){
  const d=state.board;if(!d)return;
  const p=d.project,f=state.filters;
  const canEdit=['member','owner'].includes(d.myRole);
  const isOwner=d.myRole==='owner';
  const labels=[...new Set(d.tasks.flatMap(t=>t.labels||[]))].sort();
  let tasks=d.tasks.filter(t=>{
    const q=f.q.toLowerCase();
    const done=!!t.completedAt;
    const dueOk=!f.due||(f.due==='overdue'&&t.dueDate&&t.dueDate<todayStr()&&!done)||
      (f.due==='today'&&t.dueDate===todayStr())||
      (f.due==='week'&&t.dueDate&&t.dueDate>=todayStr()&&t.dueDate<=new Date(Date.now()+7*864e5).toISOString().slice(0,10)&&!done)||
      (f.due==='none'&&!t.dueDate);
    return (!q||t.title.toLowerCase().includes(q)||(t.description||'').toLowerCase().includes(q)||(t.labels||[]).join(' ').toLowerCase().includes(q)||(t.assignees||[]).some(a=>a.name.toLowerCase().includes(q)))&&
    (!f.priority||t.priority===f.priority)&&(!f.assignee||(t.assigneeIds||[t.assigneeId]).includes(f.assignee))&&
    (!f.label||(t.labels||[]).includes(f.label))&&dueOk});
  if(f.sort==='due')tasks=[...tasks].sort((a,b)=>String(a.dueDate||'9999').localeCompare(String(b.dueDate||'9999')));
  if(f.sort==='priority'){const w={High:0,Medium:1,Low:2};tasks=[...tasks].sort((a,b)=>w[a.priority]-w[b.priority])}
  if(f.sort==='title')tasks=[...tasks].sort((a,b)=>a.title.localeCompare(b.title));
  if(f.sort==='manual')tasks=[...tasks].sort((a,b)=>(a.position||0)-(b.position||0));
  const colDefs=d.columnDefs||d.columns.map((name,i)=>({id:'col_'+i,name,wipLimit:0}));
  $('#main').innerHTML=`
  ${headHtml(esc(p.name),esc(p.description||''),
    `${isOwner?`<button class="btn ghost" onclick="openProjectEditModal()">${ic('edit')} Edit project</button>`:''}
     <button class="btn ghost" onclick="openMemberModal()">${ic('userPlus')} Members</button>
     ${canEdit?`<button class="btn accent" onclick="openTaskModal(null,'${esc(d.columns[0])}')">${ic('plus')} New task</button>`:''}`)}
  <div class="board-tools">
    <label class="search-box">${ic('search')}<input id="board-search" placeholder="Search tasks… ( / )" value="${esc(f.q)}" oninput="state.filters.q=this.value;boardFilterChanged(this)"></label>
    <select onchange="state.filters.priority=this.value;renderBoard()">
      <option value="">All priorities</option>${['High','Medium','Low'].map(x=>`<option ${f.priority===x?'selected':''}>${x}</option>`).join('')}</select>
    <select onchange="state.filters.assignee=this.value;renderBoard()">
      <option value="">Everyone</option>${p.members.map(m=>`<option value="${m.id}" ${f.assignee===m.id?'selected':''}>${esc(m.name)}</option>`).join('')}</select>
    <select onchange="state.filters.label=this.value;renderBoard()">
      <option value="">All labels</option>${labels.map(l=>`<option ${f.label===l?'selected':''}>${esc(l)}</option>`).join('')}</select>
    <select onchange="state.filters.due=this.value;renderBoard()">
      <option value="">Any due date</option>
      ${[['overdue','Overdue'],['today','Due today'],['week','Due this week'],['none','No due date']].map(([v,l])=>`<option value="${v}" ${f.due===v?'selected':''}>${l}</option>`).join('')}</select>
    <select onchange="state.filters.sort=this.value;renderBoard()">
      ${[['manual','Sort: board order'],['due','Sort: due date'],['priority','Sort: priority'],['title','Sort: title']].map(([v,l])=>`<option value="${v}" ${f.sort===v?'selected':''}>${l}</option>`).join('')}</select>
    ${(f.q||f.priority||f.assignee||f.label||f.due)?`<button class="btn ghost sm" onclick="state.filters={q:'',priority:'',assignee:'',label:'',due:'',sort:'manual'};renderBoard()">Clear filters</button>`:''}
    <span style="font-size:13px;color:var(--ink2);font-weight:700">${tasks.length} of ${d.tasks.length} tasks</span>
    <span class="avatar-stack presence-stack" title="Online now">${(state.presence.length?state.presence:p.members).map(m=>`<span class="presence-wrap">${avatar(m,30)}${state.presence.some(x=>x.id===m.id)?'<i class="presence-dot"></i>':''}</span>`).join('')}</span>
    <span style="font-size:13px;color:var(--ink2);font-weight:600">${p.doneCount}/${p.taskCount} done · ${p.progress}% · ${esc(d.myRole||'member')}</span>
  </div>
  <div class="board-actions">
    <div class="seg">
      <button class="${state.boardMode==='board'?'on':''}" onclick="state.boardMode='board';renderBoard()">${ic('board')} Board</button>
      <button class="${state.boardMode==='timeline'?'on':''}" onclick="state.boardMode='timeline';renderBoard()">${ic('chart')} Timeline</button>
    </div>
    <button class="btn ghost sm" onclick="downloadExport('csv')">${ic('download')} Export CSV</button>
    <button class="btn ghost sm" onclick="downloadExport('html')">${ic('download')} Print / PDF</button>
    ${canEdit?`<button class="btn ghost sm ${state.selectMode?'accent':''}" onclick="state.selectMode=!state.selectMode;state.selected.clear();renderBoard()">${ic('check')} ${state.selectMode?'Done selecting':'Select'}</button>`:''}
    <button class="btn ghost sm" onclick="openTrash()">${ic('trash')} Trash</button>
    ${isOwner?`<button class="btn ghost sm" onclick="addColumn()">${ic('plus')} Add column</button>
    <button class="btn danger sm" style="margin-left:auto" onclick="deleteProject()">${ic('trash')} Delete project</button>`:''}
  </div>
  ${state.selectMode&&state.selected.size?`<div class="bulk-bar"><b>${state.selected.size} selected</b>
    <select id="bulk-column">${d.columns.map(c=>`<option>${esc(c)}</option>`).join('')}</select>
    <button class="btn accent sm" onclick="bulkAction('move')">Move</button>
    <select id="bulk-assignee">${p.members.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select>
    <button class="btn ghost sm" onclick="bulkAction('assign')">Assign</button>
    <button class="btn danger sm" onclick="bulkAction('delete')">Move to trash</button></div>`:''}
  ${state.boardMode==='timeline'?timelineHtml(tasks):`
  <div class="board" style="--cols:${colDefs.length}">
    ${colDefs.map((col,ci)=>{const colTasks=tasks.filter(t=>t.column===col.name);
      const overWip=col.wipLimit&&colTasks.length>col.wipLimit;return `
    <div class="column" data-col="${esc(col.name)}" ondragover="event.preventDefault();this.classList.add('drag-over')"
         ondragleave="this.classList.remove('drag-over')" ondrop="dropTask(event,'${esc(col.name)}')">
      <div class="col-head"><span class="col-dot" style="background:${COL_COLORS[col.name]||'#8A8171'}"></span><h4>${esc(col.name)}</h4>
        <span class="col-count ${overWip?'wip-over':''}" title="${col.wipLimit?'WIP limit '+col.wipLimit:''}">${colTasks.length}${col.wipLimit?'/'+col.wipLimit:''}</span>
        ${isOwner?`<span class="col-menu">
          ${ci>0?`<button title="Move column left" onclick="moveColumn('${col.id}',-1)">‹</button>`:''}
          ${ci<colDefs.length-1?`<button title="Move column right" onclick="moveColumn('${col.id}',1)">›</button>`:''}
          <button title="Rename / WIP limit" onclick="editColumn('${col.id}')">${ic('edit')}</button>
          <button title="Delete column" onclick="deleteColumn('${col.id}','${esc(col.name)}')">${ic('trash')}</button></span>`:''}
      </div>
      ${colTasks.length?colTasks.map(t=>taskCard(t,d.columns)).join(''):'<p class="col-empty">No tasks here yet.<br>Drag a card in or add one below.</p>'}
      ${canEdit?`<button class="add-task-btn" onclick="openTaskModal(null,'${esc(col.name)}')">${ic('plus')} Add task</button>`:''}
    </div>`}).join('')}
  </div>`}
  <div class="panel" style="margin-top:6px"><h3>Project activity history</h3><p class="p-sub">Full history of this project — search or filter by type.</p>
    <div class="activity-tools">
      <label class="search-box" style="flex:1">${ic('search')}<input placeholder="Search activity…" value="${esc(state.activityQ)}" oninput="state.activityQ=this.value;activityFilterChanged(this)"></label>
      <select onchange="state.activityType=this.value;renderBoard()">
        <option value="">All activity</option>
        ${[['task','Tasks'],['member','Members'],['general','General']].map(([v,l])=>`<option value="${v}" ${state.activityType===v?'selected':''}>${l}</option>`).join('')}
      </select>
    </div>
    <div class="timeline">${(()=>{
      const aq=state.activityQ.toLowerCase();
      const list=d.activity.filter(a=>(!state.activityType||(a.type||'general')===state.activityType)&&(!aq||a.text.toLowerCase().includes(aq)));
      const shown=state.activityShowAll?list:list.slice(0,10);
      return list.length?shown.map(a=>`<div class="list-row">${avatar(a.user,32)}
        <div class="grow"><p style="font-size:13.5px;color:var(--ink)">${esc(a.text)}</p>
        <p>${a.user?esc(a.user.name)+' · ':''}${new Date(a.createdAt).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Karachi'})} · ${timeAgo(a.createdAt)}</p></div>
        <span class="chip">${esc(a.type||'general')}</span></div>`).join('')+
        (list.length>10?`<button class="btn ghost sm" style="margin-top:12px" onclick="state.activityShowAll=!state.activityShowAll;renderBoard()">${state.activityShowAll?'Show less':'Show all '+list.length+' events'}</button>`:'')
        :'<p style="color:var(--ink2);font-size:14px">No activity matches.</p>';
    })()}</div></div>`;
  initTouchDrag();
}
function timelineHtml(tasks){
  const dated=tasks.filter(t=>t.startDate||t.dueDate);
  if(!dated.length)return `<div class="panel empty"><h3>No dates yet</h3><p>Add a start or due date to tasks and they will appear on the timeline.</p></div>`;
  const times=dated.flatMap(t=>[t.startDate,t.dueDate].filter(Boolean)).sort();
  const min=new Date(times[0]+'T00:00:00'),max=new Date(times[times.length-1]+'T00:00:00');
  const span=Math.max(1,(max-min)/864e5);
  const pct=d=>Math.min(100,Math.max(0,(new Date(d+'T00:00:00')-min)/864e5/span*100));
  return `<div class="panel timeline-panel"><h3>Timeline</h3><p class="p-sub">${fmtDate(times[0])} → ${fmtDate(times[times.length-1])} · Asia/Karachi dates</p>
  ${dated.sort((a,b)=>String(a.startDate||a.dueDate).localeCompare(String(b.startDate||b.dueDate))).map(t=>{
    const from=t.startDate||t.dueDate,to=t.dueDate||t.startDate;
    const left=pct(from),width=Math.max(3,pct(to)-left);
    return `<div class="gantt-row"><span class="gantt-label" title="${esc(t.title)}">${esc(t.title)}</span>
      <div class="gantt-track"><div class="gantt-bar ${t.completedAt?'done':''}" style="left:${left}%;width:${width}%;background:${PRI_COLORS[t.priority]}"
        title="${esc(t.column)} · ${fmtDate(from)} → ${fmtDate(to)}" onclick="openTaskModal('${t.id}')"></div></div>
      <span class="gantt-date">${fmtDate(to)}</span></div>`}).join('')}</div>`;
}
function startBoardPolling(){
  stopBoardPolling();
  const tick=async()=>{
    if(state.view!=='board'||!state.projectId||!state.board)return;
    try{
      const d=await api(`/api/projects/${state.projectId}/presence`,{method:'POST'});
      const presenceChanged=JSON.stringify(d.online.map(u=>u.id))!==JSON.stringify(state.presence.map(u=>u.id));
      state.presence=d.online;
      if(d.boardVersion!==(state.board.boardVersion||1)){
        if($('#overlay')||document.activeElement&&document.activeElement.id==='board-search')return; // don't yank UI mid-edit
        const fresh=await api('/api/projects/'+state.projectId);
        state.board=fresh;renderBoard();toast('Board updated by a teammate');
      }else if(presenceChanged){
        const stack=$('.presence-stack');
        if(stack)stack.innerHTML=state.presence.map(m=>`<span class="presence-wrap">${avatar(m,30)}<i class="presence-dot"></i></span>`).join('');
      }
    }catch(e){}
  };
  tick();
  state.pollTimer=setInterval(tick,5000);
}
function taskCard(t,columns){
  const idx=columns.indexOf(t.column);
  const overdue=t.dueDate&&t.dueDate<todayStr()&&!t.completedAt;
  const cl=t.checklist||[],clDone=cl.filter(c=>c.done).length;
  const subs=t.subtasks||[],subsDone=subs.filter(x=>x.done).length;
  const atts=t.attachments||[];
  const blockers=(t.dependsOn||[]).map(x=>state.board.tasks.find(y=>y.id===x)).filter(b=>b&&!b.completedAt);
  const assignees=t.assignees&&t.assignees.length?t.assignees:(t.assignee?[t.assignee]:[]);
  return `<article class="task-card ${state.selected.has(t.id)?'selected':''}" style="--pri:${PRI_COLORS[t.priority]}" draggable="true"
    onclick="if(!suppressCardClick)${state.selectMode?`toggleSelect('${t.id}')`:`openTaskModal('${t.id}')`}"
    ondragstart="event.dataTransfer.setData('text/plain','${t.id}');this.classList.add('dragging')"
    ondragend="this.classList.remove('dragging')"
    ondragover="event.preventDefault();this.classList.add('drop-target')"
    ondragleave="this.classList.remove('drop-target')"
    ondrop="dropOnCard(event,'${t.id}','${esc(t.column)}')">
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
      ${state.selectMode?`<input type="checkbox" ${state.selected.has(t.id)?'checked':''} onclick="event.stopPropagation();toggleSelect('${t.id}')">`
        :`<span class="drag-handle" data-drag-handle="${t.id}" title="Drag to move (touch friendly)" onclick="event.stopPropagation()">⠿</span>`}
      <span class="chip ${t.priority.toLowerCase()}">${ic('flag')} ${esc(t.priority)}</span>
      ${(t.labels||[]).map(l=>`<span class="label-chip">${esc(l)}</span>`).join('')}
      ${t.recurrence?`<span class="label-chip" title="Repeats ${esc(t.recurrence)}">↻ ${esc(t.recurrence)}</span>`:''}
      ${blockers.length?`<span class="chip overdue" title="Blocked by ${esc(blockers.map(b=>b.title).join(', '))}">Blocked</span>`:''}
    </div>
    <h5>${esc(t.title)}</h5>
    ${t.description?`<p>${esc(t.description.replace(/[*`#]/g,''))}</p>`:''}
    ${cl.length?`<div class="check-progress">${ic('check')} Checklist ${clDone}/${cl.length}<div class="progress"><i style="width:${clDone/cl.length*100}%"></i></div></div>`:''}
    ${subs.length?`<div class="check-progress">${ic('list')} Subtasks ${subsDone}/${subs.length}<div class="progress"><i style="width:${subsDone/subs.length*100}%"></i></div></div>`:''}
    <div class="task-foot">
      <span class="assignee-tag"><span class="avatar-stack">${assignees.slice(0,3).map(a=>avatar(a,26)).join('')}</span>${esc(assignees.length?assignees[0].name.split(' ')[0]+(assignees.length>1?' +'+(assignees.length-1):''):'Unassigned')}</span>
      ${atts.length?`<span style="display:inline-flex;gap:4px;align-items:center" title="${atts.length} attachment(s)">${ic('paperclip')} ${atts.length}</span>`:''}
      ${(t.estimateHours||t.loggedHours)?`<span title="Logged / estimate hours">${ic('clock')} ${t.loggedHours||0}/${t.estimateHours||0}h</span>`:''}
      ${t.dueDate?`<span class="${overdue?'chip overdue':''}" style="display:inline-flex;gap:4px;align-items:center">${ic('cal')} ${fmtDate(t.dueDate)}</span>`:''}
      ${t.comments&&t.comments.length?`<span style="display:inline-flex;gap:4px;align-items:center">${ic('msg')} ${t.comments.length}</span>`:''}
      <span class="spacer"></span>
      <span class="move-btns">
        ${idx>0?`<button title="Move to ${esc(columns[idx-1])}" onclick="event.stopPropagation();moveTask('${t.id}','${esc(columns[idx-1])}')">‹</button>`:''}
        ${idx<columns.length-1?`<button title="Move to ${esc(columns[idx+1])}" onclick="event.stopPropagation();moveTask('${t.id}','${esc(columns[idx+1])}')">›</button>`:''}
      </span>
    </div></article>`;
}
function toggleSelect(id){state.selected.has(id)?state.selected.delete(id):state.selected.add(id);renderBoard()}
let suppressCardClick=false;
function initTouchDrag(){
  $$('[data-drag-handle]').forEach(handle=>{
    handle.addEventListener('touchstart',e=>{
      const card=handle.closest('.task-card');if(!card)return;
      const taskId=handle.dataset.dragHandle;
      const touch=e.touches[0],rect=card.getBoundingClientRect();
      const clone=card.cloneNode(true);clone.classList.add('touch-clone');
      clone.style.width=rect.width+'px';clone.style.left=rect.left+'px';clone.style.top=rect.top+'px';
      document.body.appendChild(clone);card.classList.add('touch-dragging');
      const offX=touch.clientX-rect.left,offY=touch.clientY-rect.top;
      let targetCol=null;
      const move=ev=>{
        ev.preventDefault();const t=ev.touches[0];
        const boardEl=$('.board');
        if(boardEl){const br=boardEl.getBoundingClientRect();
          if(t.clientX<br.left+44)boardEl.scrollLeft-=14;
          else if(t.clientX>br.right-44)boardEl.scrollLeft+=14;}
        if(t.clientY<70)window.scrollBy(0,-10);
        else if(t.clientY>innerHeight-90)window.scrollBy(0,10);
        clone.style.left=(t.clientX-offX)+'px';clone.style.top=(t.clientY-offY)+'px';
        clone.style.display='none';
        const el=document.elementFromPoint(t.clientX,t.clientY);
        clone.style.display='';
        const col=el&&el.closest?el.closest('.column'):null;
        $$('.column').forEach(c=>c.classList.toggle('drag-over',c===col));
        targetCol=col?col.dataset.col:null;
      };
      const end=()=>{
        document.removeEventListener('touchmove',move);document.removeEventListener('touchend',end);
        clone.remove();card.classList.remove('touch-dragging');
        $$('.column').forEach(c=>c.classList.remove('drag-over'));
        suppressCardClick=true;setTimeout(()=>suppressCardClick=false,350);
        const t=state.board&&state.board.tasks.find(x=>x.id===taskId);
        if(targetCol&&t&&t.column!==targetCol)moveTask(taskId,targetCol);
      };
      document.addEventListener('touchmove',move,{passive:false});
      document.addEventListener('touchend',end);
    },{passive:true});
  });
}
async function moveTask(taskId,column){
  const t=state.board&&state.board.tasks.find(x=>x.id===taskId);
  try{const d=await api('/api/tasks/'+taskId,{method:'PATCH',body:{column,version:t?t.version:undefined}});
    toast(d.spawnedTaskId?`Moved to ${column} — next recurring task created`:`Moved to ${column}`);viewBoard()}
  catch(e){toast(e.message);viewBoard()}
}
function dropTask(e,column){
  e.preventDefault();e.currentTarget.classList.remove('drag-over');
  const taskId=e.dataTransfer.getData('text/plain');
  const t=state.board&&state.board.tasks.find(x=>x.id===taskId);
  if(!taskId||!t)return;
  if(t.column!==column)moveTask(taskId,column);
  else reorderInColumn(taskId,column,null);
}
function dropOnCard(e,targetId,column){
  e.preventDefault();e.stopPropagation();e.currentTarget.classList.remove('drop-target');
  const taskId=e.dataTransfer.getData('text/plain');
  if(!taskId||taskId===targetId)return;
  reorderInColumn(taskId,column,targetId);
}
async function reorderInColumn(taskId,column,beforeId){
  const colTasks=state.board.tasks.filter(t=>t.column===column&&t.id!==taskId)
    .sort((a,b)=>(a.position||0)-(b.position||0)).map(t=>t.id);
  const at=beforeId?colTasks.indexOf(beforeId):colTasks.length;
  colTasks.splice(at<0?colTasks.length:at,0,taskId);
  try{await api(`/api/projects/${state.projectId}/tasks/reorder`,{method:'POST',body:{column,orderedIds:colTasks}});
    viewBoard()}
  catch(e){toast(e.message);viewBoard()}
}
async function bulkAction(action){
  const body={ids:[...state.selected],action};
  if(action==='move')body.column=$('#bulk-column').value;
  if(action==='assign')body.assigneeId=$('#bulk-assignee').value;
  try{const d=await api(`/api/projects/${state.projectId}/tasks/bulk`,{method:'POST',body});
    toast(`${d.count} task(s) updated`);state.selected.clear();state.selectMode=false;viewBoard()}
  catch(e){toast(e.message)}
}
async function downloadExport(kind){
  try{
    const res=await fetch(`/api/projects/${state.projectId}/export.${kind}`,
      {headers:{Authorization:'Bearer '+state.token}});
    if(!res.ok)throw new Error('Export failed.');
    const blob=await res.blob();
    if(kind==='html'){window.open(URL.createObjectURL(blob),'_blank');return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download=(state.board.project.name||'flowboard')+'-tasks.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    toast('CSV downloaded');
  }catch(e){toast(e.message)}
}
async function addColumn(){
  const name=prompt('New column name:');if(!name||!name.trim())return;
  const wip=prompt('WIP limit (0 = no limit):','0');
  try{await api(`/api/projects/${state.projectId}/columns`,{method:'POST',body:{name:name.trim(),wipLimit:Number(wip)||0}});
    toast('Column added');viewBoard()}catch(e){toast(e.message)}
}
async function editColumn(colId){
  const col=(state.board.columnDefs||[]).find(c=>c.id===colId);if(!col)return;
  const name=prompt('Column name:',col.name);if(name===null)return;
  const wip=prompt('WIP limit (0 = no limit):',String(col.wipLimit||0));if(wip===null)return;
  try{await api(`/api/projects/${state.projectId}/columns/${colId}`,{method:'PATCH',body:{name:name.trim(),wipLimit:Number(wip)||0}});
    toast('Column updated');viewBoard()}catch(e){toast(e.message)}
}
async function deleteColumn(colId,name){
  if(!confirm(`Delete column "${name}"? Its tasks move to the first column.`))return;
  try{await api(`/api/projects/${state.projectId}/columns/${colId}`,{method:'DELETE'});
    toast('Column deleted');viewBoard()}catch(e){toast(e.message)}
}
async function moveColumn(colId,dir){
  const cols=[...(state.board.columnDefs||[])];
  const i=cols.findIndex(c=>c.id===colId),j=i+dir;
  if(i<0||j<0||j>=cols.length)return;
  [cols[i],cols[j]]=[cols[j],cols[i]];
  try{await api(`/api/projects/${state.projectId}/columns/reorder`,{method:'POST',body:{order:cols.map(c=>c.id)}});
    viewBoard()}catch(e){toast(e.message)}
}
async function openTrash(){
  try{
    const d=await api(`/api/projects/${state.projectId}/trash`);
    openModal(`${modalHead('Trash',esc(d.note))}
    ${d.tasks.length?d.tasks.map(t=>`<div class="list-row"><div class="grow"><b>${esc(t.title)}</b>
      <p>${esc(t.column)} · deleted ${timeAgo(t.deletedAt)}</p></div>
      <button class="btn ghost sm" onclick="restoreTask('${t.id}')">Restore</button>
      <button class="btn danger sm" onclick="permanentDeleteTask('${t.id}')">Delete forever</button></div>`).join('')
      :'<div class="empty"><h3>Trash is empty</h3><p>Deleted tasks wait here for 30 days.</p></div>'}
    <div class="modal-actions"><button class="btn ghost" onclick="closeModal()">Close</button></div>`,true);
  }catch(e){toast(e.message)}
}
async function restoreTask(id){
  try{await api(`/api/tasks/${id}/restore`,{method:'POST'});toast('Task restored');closeModal();viewBoard()}
  catch(e){toast(e.message)}
}
async function permanentDeleteTask(id){
  if(!confirm('Permanently delete this task? This cannot be undone.'))return;
  try{await api(`/api/tasks/${id}/permanent`,{method:'DELETE'});toast('Deleted forever');openTrash()}
  catch(e){toast(e.message)}
}
async function deleteProject(){
  if(!confirm('Delete this project and all its tasks? This cannot be undone.'))return;
  try{await api('/api/projects/'+state.projectId,{method:'DELETE'});state.projectId=null;toast('Project deleted');go('projects')}
  catch(e){toast(e.message)}
}

/* ================= Team ================= */
async function viewTeam(){
  const [usersD,projectsD]=await Promise.all([api('/api/users'),api('/api/projects')]);
  const memberIds=new Set();projectsD.projects.forEach(p=>p.members.forEach(m=>memberIds.add(m.id)));
  const people=usersD.users.filter(u=>memberIds.has(u.id)||u.id===state.user.id);
  $('#main').innerHTML=`
  ${headHtml('Team','People across your projects. Add members from any project board.',
    `<button class="btn accent" onclick="go('projects')">${ic('folder')} Open projects</button>`)}
  <div class="team-grid">${people.map(u=>{
    const ps=projectsD.projects.filter(p=>p.memberIds.includes(u.id));
    return `<div class="member-card rise">${avatar(u,58)}<h4>${esc(u.name)}${u.id===state.user.id?' (you)':''}</h4>
      <p>@${esc(u.username)} · ${esc(u.email)}</p>
      ${u.role==='admin'?'<span class="chip high" style="margin-top:9px">Admin</span>':''}
      <div class="member-stats"><span><b>${ps.length}</b>Projects</span>
      <span><b>${ps.reduce((a,p)=>a+p.taskCount,0)}</b>Team tasks</span></div>
      <p style="margin-top:14px">${ps.map(p=>esc(p.name)).join(' · ')||'No projects yet'}</p></div>`}).join('')}
  </div>`;
}

/* ================= Admin ================= */
async function viewAdmin(){
  let d;
  try{d=await api('/api/admin/overview')}
  catch(e){$('#main').innerHTML=headHtml('Admin','')+`<div class="panel empty"><h3>Admin only</h3><p>${esc(e.message)}</p></div>`;return}
  const s=d.stats,maxCol=Math.max(1,...d.byColumn.map(c=>c.count));
  $('#main').innerHTML=`
  ${headHtml('Admin dashboard','Workspace overview for the owner. Storage: <b>'+esc(d.storage)+'</b>.',
    `<button class="btn ghost" onclick="go('dashboard')">${ic('dash')} My workspace</button>`)}
  <div class="stat-grid">
    ${[['users','#FBE3D8','#C94A18','Registered users',s.users,'Accounts on FlowBoard'],
       ['folder','#DDEEE7','#1F6F5B','Projects',s.projects,'Across all teams'],
       ['check','#F6EBCB','#8A5E10','Tasks',s.tasks,`${s.doneTasks} completed`],
       ['clock','#F8DCD8','#C0392B','Overdue tasks',s.overdue,`${s.comments} comments posted`]]
      .map(([i,bg,fg,l,v,sub])=>`<div class="stat rise"><div class="s-top"><span class="s-label">${l}</span>
        <span class="s-icon" style="background:${bg};color:${fg}">${ic(i)}</span></div>
        <div class="s-value">${v}</div><div class="s-sub">${sub}</div></div>`).join('')}
  </div>
  <div class="panel-grid">
    <div class="panel"><h3>All users</h3><p class="p-sub">Every registered account.</p>
      <div class="table-wrap"><table><tr><th>User</th><th>Role</th><th>Projects</th><th>Tasks</th><th></th></tr>
      ${d.users.map(u=>`<tr><td><div style="display:flex;gap:10px;align-items:center">${avatar(u,30)}
        <div><b>${esc(u.name)}</b><div style="color:var(--ink2);font-size:12px">${esc(u.email)}</div></div></div></td>
        <td><span class="chip ${u.role==='admin'?'high':''}">${esc(u.role)}</span></td>
        <td>${u.projectCount}</td><td>${u.taskCount}</td>
        <td>${u.role!=='admin'?`<button class="btn danger sm" onclick="adminDeleteUser('${u.id}','${esc(u.name)}')">Remove</button>`:''}</td></tr>`).join('')}
      </table></div></div>
    <div class="panel"><h3>Tasks by status</h3><p class="p-sub">Whole-workspace workload.</p>
      ${d.byColumn.map(c=>`<div class="bar-row"><span>${c.column}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${c.count/maxCol*100}%;background:${COL_COLORS[c.column]}"></div></div>
        <span>${c.count}</span></div>`).join('')}
      <h3 style="margin-top:24px">Privacy note</h3><p class="p-sub">Admin dashboard shows workspace totals and account management only. To see a board, join that project as a member.</p>
    </div>
  </div>
  <div class="panel"><h3>Projects (aggregate)</h3><p class="p-sub">Privacy: admin sees counts only — project names and contents stay with their members.</p>
    <div class="table-wrap"><table><tr><th>Project</th><th>Members</th><th>Progress</th><th>Created</th><th></th></tr>
    ${d.projects.map((p,i)=>`<tr><td><b>Project ${i+1}</b></td>
      <td>${p.memberCount}</td>
      <td style="min-width:130px"><div class="progress"><i style="width:${p.progress}%"></i></div>
        <span style="font-size:12px;color:var(--ink2)">${p.doneCount}/${p.taskCount} · ${p.progress}%</span></td>
      <td>${p.createdAt?new Date(p.createdAt).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—'}</td>
      <td><button class="btn danger sm" onclick="adminDeleteProject('${p.id}','Project ${i+1}')">Delete</button></td></tr>`).join('')}
    </table></div></div>
  <p style="text-align:center;color:var(--ink3);font-size:12.5px;margin-top:34px">FlowBoard Admin · Developed by <b style="color:var(--ink2)">Haris Khan</b></p>`;
}
async function adminDeleteUser(id,name){
  if(!confirm(`Remove user "${name}"? They will lose access to their projects.`))return;
  try{await api('/api/admin/users/'+id,{method:'DELETE'});toast('User removed');viewAdmin()}catch(e){toast(e.message)}
}
async function adminDeleteProject(id,name){
  if(!confirm(`Delete project "${name}" and all its tasks?`))return;
  try{await api('/api/admin/projects/'+id,{method:'DELETE'});toast('Project deleted');viewAdmin()}catch(e){toast(e.message)}
}

/* ================= Modals ================= */
function openModal(html,wide){
  closeModal();
  const o=document.createElement('div');o.className='overlay';o.id='overlay';
  o.innerHTML=`<div class="modal ${wide?'wide':''}">${html}</div>`;
  o.onclick=e=>{if(e.target===o)closeModal()};
  document.body.appendChild(o);
}
function closeModal(){const o=$('#overlay');if(o)o.remove()}
const modalHead=(t,sub='')=>`<div class="modal-head"><div><h3>${t}</h3>${sub?`<p>${sub}</p>`:''}</div>
  <button class="icon-btn" onclick="closeModal()">${ic('x')}</button></div>`;

const PROJECT_COLORS=['#E85D26','#1F6F5B','#B7791F','#33526B','#8C3B2E','#4E6B3A'];
let pickedColor=PROJECT_COLORS[0];
let pickedTemplate='';
function openProjectModal(templateKey){
  pickedColor=PROJECT_COLORS[0];pickedTemplate=templateKey||'';
  openModal(`${modalHead('New project','Start blank or from a template — you can invite the team next.')}
  <div class="template-row">
    ${[['','Blank project','Your own columns: To Do → Done'],
       ['software-sprint','Software Sprint','Backlog → In Progress → Review → Done'],
       ['marketing-campaign','Marketing Campaign','Ideas → Creating → Scheduled → Published'],
       ['personal-goals','Personal Goals','To Do → Doing → Done']]
      .map(([k,t,d])=>`<button type="button" class="template-card ${pickedTemplate===k?'sel':''}" data-template="${k}"
        onclick="pickedTemplate='${k}';$$('.template-card').forEach(x=>x.classList.toggle('sel',x.dataset.template===pickedTemplate))">
        <b>${t}</b><span>${d}</span></button>`).join('')}
  </div>
  <form id="project-form">
    <div class="field"><label>Project name</label><input name="name" required placeholder="e.g. Website Launch" autofocus></div>
    <div class="field"><label>Description</label><textarea name="description" placeholder="What is this project about? What does done look like?"></textarea></div>
    <div class="form-row"><div class="field"><label>Deadline</label><input name="dueDate" type="date"></div>
    <div class="field"><label>Status</label><select name="status"><option>Active</option><option>At risk</option><option>On hold</option><option>Completed</option></select></div></div>
    <div class="field"><label>Colour</label><div class="color-row">
      ${PROJECT_COLORS.map((c,i)=>`<button type="button" class="color-dot ${i===0?'sel':''}" style="background:${c}" onclick="pickedColor='${c}';$$('.color-dot').forEach(x=>x.classList.remove('sel'));this.classList.add('sel')"></button>`).join('')}
    </div></div>
    <div class="modal-actions"><button type="button" class="btn ghost" onclick="closeModal()">Cancel</button>
    <button class="btn accent" type="submit">Create project</button></div>
  </form>`);
  $('#project-form').onsubmit=async e=>{
    e.preventDefault();const fd=Object.fromEntries(new FormData(e.target));
    try{const d=await api('/api/projects',{method:'POST',body:{...fd,color:pickedColor,template:pickedTemplate||undefined}});
      closeModal();toast('Project created');openBoard(d.project.id)}
    catch(err){toast(err.message)}
  };
}
async function openMemberModal(){
  const p=state.board.project;
  const canManage=p.ownerId===state.user.id;
  let invites=[];
  try{invites=(await api(`/api/projects/${p.id}/invites`)).invites}catch(e){}
  const pending=invites.filter(x=>x.status==='pending');
  openModal(`${modalHead('Members & invites','Add an existing user, or generate an email invite link for someone new.')}
  <div style="margin-bottom:16px">${p.members.map(m=>`<div class="list-row">${avatar(m,34)}
    <div class="grow"><b>${esc(m.name)}</b><p>@${esc(m.username)} · ${esc(m.email)}</p></div>
    ${m.id===p.ownerId?'<span class="chip high">Owner</span>':`<span class="chip">${esc((p.memberRoles||{})[m.id]||'member')}</span>
      ${canManage?`<select onchange="changeMemberRole('${m.id}',this.value)" title="Project role" style="border:1px solid var(--line);border-radius:9px;padding:6px;background:var(--card);color:var(--ink)">
        ${['viewer','commenter','member'].map(r=>`<option value="${r}" ${((p.memberRoles||{})[m.id]||'member')===r?'selected':''}>${r}</option>`).join('')}</select>`:''}
      ${(canManage||m.id===state.user.id)?`<button class="btn danger sm" onclick="removeMember('${m.id}')">${m.id===state.user.id&&!canManage?'Leave':'Remove'}</button>`:''}`}</div>`).join('')}</div>
  ${canManage?`<form id="member-form"><div class="field"><label>Add existing user (username or email)</label>
    <input name="usernameOrEmail" required placeholder="e.g. ali or ali@example.com"></div>
    <div class="field"><label>Role</label><select name="role">
      <option value="member">Member — can edit tasks</option>
      <option value="commenter">Commenter — can comment only</option>
      <option value="viewer">Viewer — read only</option></select></div>
    <div class="modal-actions" style="margin-top:0"><button class="btn accent" type="submit">${ic('userPlus')} Add member</button></div></form>
  <div style="border-top:1px solid var(--line);margin-top:22px;padding-top:20px">
    <h3 class="serif" style="font-size:19px">Invite by email</h3>
    <p style="font-size:13px;color:var(--ink2);margin:5px 0 14px;line-height:1.6">FlowBoard emails a secure invite link (valid 7 days) when email is configured; you can also copy and send it yourself. They must sign in with the invited email address to join.</p>
    <form id="invite-form"><div class="field"><label>Email address</label>
      <input name="email" type="email" required placeholder="teammate@example.com"></div>
      <div class="field"><label>Role</label><select name="role">
        <option value="member">Member — can edit tasks</option>
        <option value="commenter">Commenter — can comment only</option>
        <option value="viewer">Viewer — read only</option></select></div>
      <button class="btn" type="submit">${ic('link')} Generate invite link</button></form>
    <div id="invite-result"></div>`:'<p style="font-size:13px;color:var(--ink2);line-height:1.6">Only the project owner can add members or create invite links.</p>'}
    ${pending.length?`<h4 style="font-size:13px;margin:20px 0 10px;text-transform:uppercase;letter-spacing:.08em;color:var(--ink3)">Pending invites</h4>
      ${pending.map(x=>`<div class="list-row"><span class="ic" style="color:var(--accent)">${ic('link')}</span>
        <div class="grow"><b>${esc(x.email)}</b><p>Expires ${new Date(x.expiresAt).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</p></div>
        <button class="btn ghost sm" onclick="copyInvite('${x.code}')">Copy link</button>
        <button class="btn danger sm" onclick="revokeInvite('${x.id}')">Revoke</button></div>`).join('')}`:''}
  </div>
  <div class="modal-actions"><button type="button" class="btn ghost" onclick="closeModal()">Done</button></div>`,true);
  if($('#member-form'))$('#member-form').onsubmit=async e=>{
    e.preventDefault();const fd=Object.fromEntries(new FormData(e.target));
    try{await api(`/api/projects/${p.id}/members`,{method:'POST',body:fd});
      toast('Member added');closeModal();viewBoard()}
    catch(err){toast(err.message)}
  };
  if($('#invite-form'))$('#invite-form').onsubmit=async e=>{
    e.preventDefault();const fd=Object.fromEntries(new FormData(e.target));
    try{
      const d=await api(`/api/projects/${p.id}/invites`,{method:'POST',body:fd});
      const link=location.origin+'/?invite='+d.invite.code;
      const mail=`mailto:${encodeURIComponent(fd.email)}?subject=${encodeURIComponent('Join my FlowBoard project: '+p.name)}&body=${encodeURIComponent('Hi! Join my project "'+p.name+'" on FlowBoard:\n\n'+link+'\n\nThe link is valid for 7 days. Sign in or create a free account and you will join automatically.')}`;
      $('#invite-result').innerHTML=`<div class="invite-link-box"><input id="invite-link" readonly value="${esc(link)}">
        <button class="btn accent sm" onclick="copyInvite('${d.invite.code}')">${ic('link')} Copy</button>
        <a class="btn ghost sm" href="${mail}">Send by email</a></div>
        <p style="font-size:12.5px;color:var(--teal);font-weight:700;margin-top:9px">${d.emailSent?`Invite email sent to ${esc(fd.email)}.`:`Invite created for ${esc(fd.email)} — email could not be sent from the server, so copy the link or open your email app.`}</p>`;
      toast('Invite link created');
    }catch(err){toast(err.message)}
  };
}
async function copyInvite(code){
  const link=location.origin+'/?invite='+code;
  try{await navigator.clipboard.writeText(link);toast('Invite link copied')}
  catch(e){const el=$('#invite-link');if(el){el.select();document.execCommand('copy');toast('Invite link copied')}else toast(link)}
}
async function revokeInvite(id){
  if(!confirm('Revoke this invite link?'))return;
  try{await api(`/api/projects/${state.projectId}/invites/${id}`,{method:'DELETE'});toast('Invite revoked');openMemberModal()}
  catch(e){toast(e.message)}
}
let modalSubtasks=[],modalAttachments=[];
function openTaskModal(taskId,column){
  const board=state.board;if(!board)return;
  const t=taskId?board.tasks.find(x=>x.id===taskId):null;
  const p=board.project;
  modalSubtasks=t?JSON.parse(JSON.stringify(t.subtasks||[])):[];
  modalAttachments=t?JSON.parse(JSON.stringify(t.attachments||[])):[];
  openModal(`${modalHead(t?'Task details':'New task',esc(p.name))}
  <form id="task-form">
    <div class="field"><label>Title</label><input name="title" required value="${esc(t?t.title:'')}" placeholder="What needs to be done?" autofocus></div>
    <div class="field"><label>Description <span style="font-weight:600;color:var(--ink3)">(markdown-lite: **bold**, *italic*, \`code\`, [link](https://…))</span></label>
      <textarea name="description" placeholder="Details, links, acceptance criteria…">${esc(t?t.description:'')}</textarea>
      ${t&&t.description?`<div class="md-preview">${md(t.description)}</div>`:''}</div>
    <div class="form-row">
      <div class="field"><label>Status</label><select name="column">
        ${board.columns.map(c=>`<option ${((t?t.column:column)===c)?'selected':''}>${c}</option>`).join('')}</select></div>
      <div class="field"><label>Priority</label><select name="priority">
        ${['High','Medium','Low'].map(x=>`<option ${(t?t.priority:'Medium')===x?'selected':''}>${x}</option>`).join('')}</select></div>
    </div>
    <div class="field"><label>Assignees (tick one or more)</label><div class="assignee-picker">
      ${p.members.map(m=>{const on=t?(t.assigneeIds||[t.assigneeId]).includes(m.id):m.id===state.user.id;
        return `<label class="assignee-check"><input type="checkbox" name="assigneeIds" value="${m.id}" ${on?'checked':''}>${avatar(m,24)} ${esc(m.name)}</label>`}).join('')}
    </div></div>
    <div class="form-row">
      <div class="field"><label>Start date</label><input name="startDate" type="date" value="${esc(t?t.startDate||'':'')}"></div>
      <div class="field"><label>Due date</label><input name="dueDate" type="date" value="${esc(t?t.dueDate||'':'')}"></div>
    </div>
    <div class="form-row">
      <div class="field"><label>Recurrence</label><select name="recurrence">
        ${[['','Does not repeat'],['daily','Daily'],['weekly','Weekly'],['monthly','Monthly']]
          .map(([v,l])=>`<option value="${v}" ${(t?t.recurrence||'':'')===v?'selected':''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label>Blocked by</label><select name="dependsOn" multiple size="3">
        ${board.tasks.filter(x=>!t||x.id!==t.id).map(x=>`<option value="${x.id}" ${t&&(t.dependsOn||[]).includes(x.id)?'selected':''}>${esc(x.title)} (${esc(x.column)})</option>`).join('')}
      </select></div>
    </div>
    <div class="form-row">
      <div class="field"><label>Estimate (hours)</label><input name="estimateHours" type="number" min="0" step="0.5" value="${t?t.estimateHours||0:0}"></div>
      <div class="field"><label>Logged time (hours)</label><input name="loggedHours" type="number" min="0" step="0.5" value="${t?t.loggedHours||0:0}"></div>
    </div>
    <div class="field"><label>Checklist (one step per line, prefix [x] when done)</label>
      <textarea name="checklist" placeholder="[x] Plan the work&#10;Build / draft&#10;Review & ship">${esc(t?(t.checklist||[]).map(c=>(c.done?'[x] ':'')+c.text).join('\n'):'')}</textarea></div>
    <div class="field"><label>Labels (comma separated)</label>
      <input name="labels" value="${esc(t?(t.labels||[]).join(', '):'')}" placeholder="Design, Bug, Frontend"></div>
    <div class="field"><label>Subtasks</label><div id="subtask-list"></div>
      <div class="inline-add"><input id="subtask-input" placeholder="Add a subtask and press Add…" autocomplete="off">
      <button type="button" class="btn ghost sm" onclick="addModalSubtask()">${ic('plus')} Add subtask</button></div></div>
    <div class="field"><label>Attachments (max 8 files, about 3 MB each)</label><div id="attach-list"></div>
      <input type="file" id="attach-input" multiple style="margin-top:8px">
      <p style="font-size:12px;color:var(--ink3);margin-top:7px">Files download through a permission-checked link; board payloads carry metadata only, never file bytes.</p></div>
    <div class="modal-actions">
      ${t?`<button type="button" class="btn danger" style="margin-right:auto" onclick="deleteTask('${t.id}')">${ic('trash')} Delete task</button>`:''}
      <button type="button" class="btn ghost" onclick="closeModal()">Cancel</button>
      <button class="btn accent" type="submit">${t?'Save changes':'Create task'}</button>
    </div>
  </form>
  ${t?`<div style="margin-top:26px;border-top:1px solid var(--line);padding-top:20px">
    <h3 class="serif" style="font-size:19px">Comments (${t.comments.length})</h3>
    <div id="comments">${t.comments.map(c=>commentHtml(c)).join('')||'<p style="color:var(--ink2);font-size:13.5px;padding:10px 0">No comments yet — start the discussion.</p>'}</div>
    <form class="comment-form" id="comment-form">${avatar(state.user,34)}
      <input name="text" required placeholder="Write a comment… (@username to mention)" autocomplete="off">
      <button class="btn accent sm" type="submit">Post</button></form></div>`:''}`,true);
  renderModalSubtasks();renderModalAttachments();
  $('#attach-input').onchange=e=>addModalAttachments(e.target.files);
  $('#subtask-input').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addModalSubtask()}};
  $('#task-form').onsubmit=async e=>{
    e.preventDefault();const fd=Object.fromEntries(new FormData(e.target));
    fd.labels=fd.labels.split(',').map(s=>s.trim()).filter(Boolean);
    fd.checklist=String(fd.checklist||'').split('\n').map(line=>{const done=/^\[x\]\s*/i.test(line.trim());
      return {text:line.trim().replace(/^\[x\]\s*/i,'').replace(/^\[ \]\s*/,''),done}}).filter(c=>c.text);
    fd.subtasks=modalSubtasks;fd.attachments=modalAttachments;
    fd.assigneeIds=[...e.target.querySelectorAll('input[name=assigneeIds]:checked')].map(x=>x.value);
    if(!fd.assigneeIds.length)fd.assigneeIds=[state.user.id];
    fd.assigneeId=fd.assigneeIds[0];
    fd.dependsOn=[...e.target.querySelector('select[name=dependsOn]').selectedOptions].map(x=>x.value);
    fd.estimateHours=Number(fd.estimateHours)||0;fd.loggedHours=Number(fd.loggedHours)||0;
    if(t)fd.version=t.version;
    try{
      if(t)await api('/api/tasks/'+t.id,{method:'PATCH',body:fd});
      else await api(`/api/projects/${p.id}/tasks`,{method:'POST',body:fd});
      closeModal();toast(t?'Task updated':'Task created');viewBoard();
    }catch(err){toast(err.message)}
  };
  const cf=$('#comment-form');
  if(cf)cf.onsubmit=async e=>{
    e.preventDefault();const fd=Object.fromEntries(new FormData(e.target));
    try{const d=await api(`/api/tasks/${t.id}/comments`,{method:'POST',body:fd});
      const box=$('#comments');
      if(box.querySelector('p'))box.innerHTML='';
      box.insertAdjacentHTML('beforeend',commentHtml(d.comment));
      e.target.reset();toast('Comment posted');
      const fresh=await api('/api/projects/'+state.projectId);state.board=fresh;
    }catch(err){toast(err.message)}
  };
}
const commentHtml=c=>`<div class="comment">${avatar(c.user,34)}<div><b>${esc(c.user?c.user.name:'Unknown')}</b>
  <time>${timeAgo(c.createdAt)}</time><p>${md(c.text)}</p></div></div>`;
function renderModalSubtasks(){
  const box=$('#subtask-list');if(!box)return;
  const members=(state.board&&state.board.project.members)||[];
  box.innerHTML=modalSubtasks.length?modalSubtasks.map((x,i)=>`<div class="subtask-row ${x.done?'done':''}">
    <input type="checkbox" ${x.done?'checked':''} onchange="modalSubtasks[${i}].done=this.checked;renderModalSubtasks()">
    <span class="st-title">${esc(x.title)}</span>
    <select onchange="modalSubtasks[${i}].assigneeId=this.value" title="Subtask assignee" style="border:1px solid var(--line);border-radius:9px;padding:6px;background:var(--card);color:var(--ink);max-width:130px">
      <option value="">Unassigned</option>${members.map(m=>`<option value="${m.id}" ${x.assigneeId===m.id?'selected':''}>${esc(m.name)}</option>`).join('')}</select>
    <input type="date" value="${esc(x.dueDate||'')}" onchange="modalSubtasks[${i}].dueDate=this.value" title="Subtask due date" style="border:1px solid var(--line);border-radius:9px;padding:6px;background:var(--card);color:var(--ink)">
    <button type="button" class="icon-btn" title="Delete subtask" onclick="modalSubtasks.splice(${i},1);renderModalSubtasks()">${ic('trash')}</button>
  </div>`).join(''):'<p style="font-size:13px;color:var(--ink3);padding:4px 0">No subtasks yet — break this task into smaller steps.</p>';
}
function addModalSubtask(){
  const input=$('#subtask-input');const title=input.value.trim();if(!title)return;
  modalSubtasks.push({id:'st'+Date.now()+Math.floor(Math.random()*999),title,done:false,assigneeId:'',dueDate:''});
  input.value='';renderModalSubtasks();input.focus();
}
const fmtSize=b=>b>1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB';
function renderModalAttachments(){
  const box=$('#attach-list');if(!box)return;
  box.innerHTML=modalAttachments.length?modalAttachments.map((a,i)=>`<div class="attach-row">
    <span class="ic" style="color:var(--accent)">${ic('paperclip')}</span>
    ${a.dataUrl?`<a href="${esc(a.dataUrl)}" download="${esc(a.name)}" rel="noopener">${esc(a.name)}</a>`
      :`<button type="button" class="attach-link" onclick="downloadAttachment('${a.id}','${esc(a.name)}')" title="Download ${esc(a.name)}">${esc(a.name)}</button>`}
    <small>${fmtSize(a.size||0)}</small>
    <button type="button" class="icon-btn" title="Remove attachment" onclick="modalAttachments.splice(${i},1);renderModalAttachments()">${ic('trash')}</button>
  </div>`).join(''):'<p style="font-size:13px;color:var(--ink3);padding:4px 0">No files attached yet.</p>';
}
async function addModalAttachments(files){
  for(const file of [...files]){
    if(modalAttachments.length>=8){toast('Maximum 8 attachments per task');break}
    if(file.size>3.2*1024*1024){toast(`"${file.name}" is too large (max about 3 MB)`);continue}
    const dataUrl=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)});
    modalAttachments.push({id:'at'+Date.now()+Math.floor(Math.random()*9999),name:file.name,type:file.type||'application/octet-stream',size:file.size,dataUrl});
  }
  renderModalAttachments();
  const input=$('#attach-input');if(input)input.value='';
}
async function deleteTask(taskId){
  if(!confirm('Move this task to trash? You can restore it for 30 days.'))return;
  try{await api('/api/tasks/'+taskId,{method:'DELETE'});closeModal();viewBoard();
    toast('Task moved to trash','Undo',async()=>{
      try{await api(`/api/tasks/${taskId}/restore`,{method:'POST'});toast('Task restored');viewBoard()}
      catch(e){toast(e.message)}})}
  catch(e){toast(e.message)}
}
async function downloadAttachment(id,name){
  try{
    const res=await fetch('/api/attachments/'+id,{headers:{Authorization:'Bearer '+state.token}});
    if(!res.ok)throw new Error('Download failed or no access.');
    const blob=await res.blob();const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  }catch(e){toast(e.message)}
}
async function changeMemberRole(userId,role){
  try{await api(`/api/projects/${state.projectId}/members/${userId}`,{method:'PATCH',body:{role}});
    toast('Role updated to '+role);viewBoard()}
  catch(e){toast(e.message)}
}

/* ================= Notifications ================= */
async function openNotifications(){
  const d=await api('/api/notifications');
  closeDrawer();
  const el=document.createElement('div');el.className='drawer';el.id='drawer';
  el.innerHTML=`<div class="modal-head"><div><h3>Notifications</h3><p>Assignments, comments and board moves.</p></div>
    <button class="icon-btn" style="background:var(--card);border:1px solid var(--line)" onclick="closeDrawer()">${ic('x')}</button></div>
    ${d.notifications.length?'<button class="btn ghost sm" style="margin-bottom:14px" onclick="clearNotifications()">Clear all</button>':''}
    ${d.notifications.length?d.notifications.map(n=>`<button class="notif ${n.read?'':'unread'}" onclick="notificationClick('${n.type||''}','${n.projectId||''}','${n.inviteCode||''}')">
      <span class="ic" style="color:var(--accent);margin-top:2px">${ic(n.type==='deadline'?'clock':n.type==='invite'?'userPlus':'bell')}</span>
      <div><p>${esc(n.text)}</p><time>${timeAgo(n.createdAt)}${n.projectId?' · tap to open project':''}</time></div></button>`).join('')
      :'<div class="empty"><h3>All caught up</h3><p>No notifications yet.</p></div>'}`;
  document.body.appendChild(el);
  await api('/api/notifications/read',{method:'POST'});state.unread=0;refreshUnread();
}
async function notificationClick(type,projectId,inviteCode){
  closeDrawer();
  if(type==='invite'&&inviteCode){
    try{const d=await api('/api/invites/accept',{method:'POST',body:{code:inviteCode}});
      toast(`Joined ${d.project.name}`);openBoard(d.project.id);return;
    }catch(e){toast(e.message)}
  }
  if(projectId)openBoard(projectId);
}
function closeDrawer(){const d=$('#drawer');if(d)d.remove()}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeModal();closeDrawer()}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&state.user){e.preventDefault();openGlobalSearch();return}
  if(!state.user||e.ctrlKey||e.metaKey||e.altKey)return;
  const tag=(document.activeElement||{}).tagName;
  if(['INPUT','TEXTAREA','SELECT'].includes(tag)||document.activeElement.isContentEditable)return;
  if(e.key==='?'){e.preventDefault();openShortcutsHelp()}
  else if(e.key==='/'){e.preventDefault();
    const el=$('#board-search')||$('.search-box input');if(el)el.focus();else openGlobalSearch()}
  else if(e.key.toLowerCase()==='n'){e.preventDefault();
    if(state.view==='board'&&state.board&&['member','owner'].includes(state.board.myRole))openTaskModal(null,state.board.columns[0]);
    else openProjectModal()}
});
function openShortcutsHelp(){
  openModal(`${modalHead('Keyboard shortcuts','Work faster on FlowBoard.')}
  <div class="shortcut-list">
    ${[['N','New task (on a board) / new project'],['/','Focus search'],['Ctrl + K','Global search'],
       ['?','This help'],['Esc','Close dialog']]
      .map(([k,d])=>`<div class="list-row"><span class="kbd big">${k}</span><div class="grow"><p style="color:var(--ink);font-size:14px">${d}</p></div></div>`).join('')}
  </div>
  <div class="modal-actions"><button class="btn accent" onclick="closeModal()">Done</button></div>`);
}
function templateCardsHtml(){
  return `<div class="template-row" style="margin-top:18px;text-align:left">
    ${[['software-sprint','Software Sprint','Backlog → Done, starter tickets included'],
       ['marketing-campaign','Marketing Campaign','Ideas → Published'],
       ['personal-goals','Personal Goals','Simple To Do → Doing → Done']]
      .map(([k,t,d])=>`<button type="button" class="template-card" onclick="openProjectModal('${k}')"><b>${t}</b><span>${d}</span></button>`).join('')}
  </div>`;
}
function onboardingHtml(d){
  const o=d.onboarding||{};
  if(localStorage.getItem('fb_onboarding_done'))return '';
  const steps=[[o.hasProject,'Create your first project (templates make it one click)'],
    [o.hasTask,'Add a task with an assignee and due date'],
    [o.hasTeammate,'Invite a teammate by email'],
    [o.hasDone,'Move a task to Done']];
  if(steps.every(([done])=>done))return '';
  const doneCount=steps.filter(([done])=>done).length;
  return `<div class="panel onboarding"><div style="display:flex;justify-content:space-between;gap:12px;align-items:start">
    <div><h3>Get started with FlowBoard</h3><p class="p-sub">${doneCount} of ${steps.length} done — a minute to set up your workspace.</p></div>
    <button class="icon-btn" title="Dismiss" onclick="localStorage.setItem('fb_onboarding_done','1');viewDashboard()">${ic('x')}</button></div>
    <div class="progress" style="margin:10px 0 14px"><i style="width:${doneCount/steps.length*100}%"></i></div>
    ${steps.map(([done,label])=>`<div class="onboard-step ${done?'done':''}"><span class="onboard-check">${done?ic('check'):''}</span><span>${label}</span></div>`).join('')}
    ${!o.hasProject?templateCardsHtml():''}
  </div>`;
}


/* ================= Calendar ================= */
async function viewCalendar(){
  const d=await api('/api/calendar');
  const base=new Date();base.setDate(1);base.setMonth(base.getMonth()+state.calOffset);
  const year=base.getFullYear(),month=base.getMonth();
  const firstDow=(new Date(year,month,1).getDay()+6)%7;
  const daysInMonth=new Date(year,month+1,0).getDate();
  const cells=[];
  for(let i=0;i<firstDow;i++)cells.push(null);
  for(let day=1;day<=daysInMonth;day++)cells.push(day);
  while(cells.length%7)cells.push(null);
  const byDate={};
  d.tasks.forEach(t=>{(byDate[t.dueDate]=byDate[t.dueDate]||[]).push(t)});
  const monthName=base.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
  const upcoming=d.tasks.filter(t=>!t.completedAt&&t.dueDate>=todayStr())
    .sort((a,b)=>a.dueDate.localeCompare(b.dueDate)).slice(0,8);
  $('#main').innerHTML=`
  ${headHtml('Calendar','Every deadline across your projects, in one view.',
    `<button class="btn ghost" onclick="state.calOffset--;viewCalendar()">‹ Prev</button>
     <button class="btn ghost" onclick="state.calOffset=0;viewCalendar()">Today</button>
     <button class="btn ghost" onclick="state.calOffset++;viewCalendar()">Next ›</button>`)}
  <div class="panel" style="margin-bottom:16px">
    <h3 style="font-size:22px;margin-bottom:16px">${monthName}</h3>
    <div class="cal-grid">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<div class="cal-dow">${x}</div>`).join('')}
    ${cells.map(day=>{
      if(!day)return '<div class="cal-day other"></div>';
      const key=`${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
      const list=byDate[key]||[];
      return `<div class="cal-day ${key===todayStr()?'today':''}"><div class="dnum">${day}</div>
        ${list.slice(0,3).map(t=>`<button class="cal-task ${t.completedAt?'done':''}" style="--pc:${esc(t.projectColor||'#E85D26')}"
          title="${esc(t.title)} · ${esc(t.projectName||'')}" onclick="openBoard('${t.projectId}')">${esc(t.title)}</button>`).join('')}
        ${list.length>3?`<span class="cal-more">+${list.length-3} more</span>`:''}</div>`;
    }).join('')}</div>
  </div>
  <div class="panel"><h3>Upcoming deadlines</h3><p class="p-sub">Soonest first. Tap a task's project to open its board.</p>
    ${upcoming.length?upcoming.map(t=>`<div class="list-row" style="cursor:pointer" onclick="openBoard('${t.projectId}')">${avatar(t.assignee,34)}
      <div class="grow"><b>${esc(t.title)}</b><p>${esc(t.projectName||'')} · ${esc(t.column)} · due ${fmtDate(t.dueDate)}</p></div>
      <span class="chip ${t.priority.toLowerCase()}">${esc(t.priority)}</span></div>`).join('')
      :'<p style="color:var(--ink2);font-size:14px">No upcoming deadlines.</p>'}
  </div>`;
}

/* ================= Settings ================= */
function viewSettings(){
  const u=state.user,st=u.settings||{accent:'#E85D26',notifications:true,compact:false};
  $('#main').innerHTML=`
  ${headHtml('Settings','Your profile, password and workspace preferences.')}
  <div class="settings-grid">
    <div class="panel"><h3>Profile</h3><p class="p-sub">How your team sees you on boards and comments.</p>
      <div style="display:flex;gap:16px;align-items:center;margin-bottom:20px">${avatar(u,64)}
        <div><b style="font-size:18px">${esc(u.name)}</b><p style="color:var(--ink2);font-size:13px">@${esc(u.username)} · ${esc(u.email)}${u.role==='admin'?' · Admin':''}</p></div></div>
      <form id="profile-form">
        <div class="form-row"><div class="field"><label>Full name</label><input name="name" required value="${esc(u.name)}"></div>
        <div class="field"><label>Username</label><input name="username" required value="${esc(u.username)}"></div></div>
        <div class="form-row"><div class="field"><label>Email</label><input name="email" type="email" required value="${esc(u.email)}"></div>
        <div class="field"><label>Job title</label><input name="title" value="${esc(u.title||'')}" placeholder="e.g. Full Stack Developer"></div></div>
        <div class="field"><label>Bio</label><textarea name="bio" placeholder="A short line about you…">${esc(u.bio||'')}</textarea></div>
        <button class="btn accent" type="submit">Save profile</button>
      </form>
    </div>
    <div>
      <div class="panel" style="margin-bottom:16px"><h3>Preferences</h3><p class="p-sub">Make FlowBoard feel like yours.</p>
        <div class="field"><label>Accent colour</label><div class="accent-row">
          ${['#E85D26','#1F6F5B','#33526B','#8C3B2E','#B7791F','#5B4A8A'].map(c=>
            `<button type="button" class="color-dot ${st.accent===c?'sel':''}" style="background:${c}" title="${c}" onclick="setAccent('${c}')"></button>`).join('')}
        </div></div>
        <div class="field"><label>Theme</label>
          <div class="seg">
            <button type="button" class="${currentTheme()==='light'?'on':''}" onclick="setTheme('light')">${ic('sun')} Light</button>
            <button type="button" class="${currentTheme()==='dark'?'on':''}" onclick="setTheme('dark')">${ic('moon')} Dark</button>
          </div></div>
        <div class="toggle-row"><div><b>Notifications</b><p>Assignments, comments and board moves.</p></div>
          <button class="switch ${st.notifications?'on':''}" onclick="togglePref('notifications')" aria-label="Toggle notifications"></button></div>
        <div class="toggle-row"><div><b>Deadline reminders</b><p>Get notified before tasks assigned to you are due, and when they slip.</p></div>
          <button class="switch ${st.deadlineReminders!==false?'on':''}" onclick="togglePref('deadlineReminders')" aria-label="Toggle deadline reminders"></button></div>
        <div class="field" style="margin-top:14px"><label>Remind me</label>
          <select id="reminder-days" onchange="setReminderDays(this.value)" style="width:100%;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:11px 13px;color:var(--ink)">
            ${[[0,'On the due date'],[1,'1 day before'],[2,'2 days before'],[3,'3 days before'],[7,'7 days before']].map(([v,l])=>`<option value="${v}" ${Number(st.reminderDays??2)===v?'selected':''}>${l}</option>`).join('')}
          </select></div>
        <button class="btn ghost sm" onclick="checkRemindersNow()">${ic('bell')} Check deadlines now</button>
        <div class="toggle-row"><div><b>Compact layout</b><p>Tighter cards and panels for dense boards.</p></div>
          <button class="switch ${st.compact?'on':''}" onclick="togglePref('compact')" aria-label="Toggle compact layout"></button></div>
      </div>
      <div class="panel" style="margin-bottom:16px"><h3>Change password</h3><p class="p-sub">Use at least 6 characters.</p>
        <form id="password-form">
          <div class="field"><label>Current password</label><input name="currentPassword" type="password" required autocomplete="current-password"></div>
          <div class="field"><label>New password</label><input name="newPassword" type="password" required minlength="6" autocomplete="new-password"></div>
          <button class="btn" type="submit">Update password</button>
        </form></div>
      <div class="panel" style="margin-bottom:16px"><h3>Session</h3><p class="p-sub">Sign out of FlowBoard on this device.</p>
        <button class="btn ghost" onclick="logout()">${ic('logout')} Sign out</button></div>
      ${u.role!=='admin'?`<div class="panel"><h3>Danger zone</h3><p class="p-sub">Delete your account and leave all projects. This cannot be undone.</p>
        <button class="btn danger" onclick="deleteAccount()">${ic('trash')} Delete my account</button></div>`:''}
    </div>
  </div>`;
  $('#profile-form').onsubmit=async e=>{
    e.preventDefault();const fd=Object.fromEntries(new FormData(e.target));
    try{const d=await api('/api/me',{method:'PATCH',body:{...fd,settings:state.user.settings}});
      state.user=d.user;toast('Profile saved');renderApp()}
    catch(err){toast(err.message)}
  };
  $('#password-form').onsubmit=async e=>{
    e.preventDefault();const fd=Object.fromEntries(new FormData(e.target));
    try{await api('/api/me/password',{method:'POST',body:fd});e.target.reset();toast('Password updated')}
    catch(err){toast(err.message)}
  };
}
async function saveSettings(settings){
  const u=state.user;
  const d=await api('/api/me',{method:'PATCH',body:{name:u.name,username:u.username,email:u.email,title:u.title||'',bio:u.bio||'',settings}});
  state.user=d.user;applyPrefs();
}
async function setAccent(c){
  try{await saveSettings({...(state.user.settings||{}),accent:c});toast('Accent updated');viewSettings()}
  catch(e){toast(e.message)}
}
async function togglePref(key){
  const st={...(state.user.settings||{})};st[key]=!st[key];
  try{await saveSettings(st);viewSettings()}catch(e){toast(e.message)}
}
async function setReminderDays(v){
  try{await saveSettings({...(state.user.settings||{}),reminderDays:Number(v)});toast('Reminder timing saved')}
  catch(e){toast(e.message)}
}
async function checkRemindersNow(){
  try{const d=await api('/api/reminders/run',{method:'POST'});
    toast(d.created?`${d.created} deadline reminder(s) created`:'No new deadline reminders');refreshUnread()}
  catch(e){toast(e.message)}
}
async function deleteAccount(){
  if(!confirm('Delete your FlowBoard account permanently?'))return;
  try{await api('/api/me',{method:'DELETE'});state.token='';state.user=null;localStorage.removeItem('fb_token');renderLanding()}
  catch(e){toast(e.message)}
}

/* ================= Global search ================= */
function openGlobalSearch(){
  openModal(`${modalHead('Search FlowBoard','Projects, tasks and people across your workspace.')}
    <label class="search-box" style="width:100%;margin-bottom:16px">${ic('search')}
      <input id="global-q" placeholder="Type to search…" autocomplete="off"></label>
    <div id="global-results"><p style="color:var(--ink2);font-size:14px">Start typing — results appear instantly.</p></div>`,true);
  const input=$('#global-q');input.focus();
  let timer;
  input.oninput=()=>{
    clearTimeout(timer);
    timer=setTimeout(async()=>{
      const q=input.value.trim();const box=$('#global-results');
      if(!q){box.innerHTML='<p style="color:var(--ink2);font-size:14px">Start typing — results appear instantly.</p>';return}
      try{
        const d=await api('/api/search?q='+encodeURIComponent(q));
        box.innerHTML=
          (d.projects.length?'<p class="eyebrow" style="margin:8px 0">Projects</p>'+d.projects.map(p=>
            `<button class="search-result" onclick="closeModal();openBoard('${p.id}')"><span style="width:12px;height:12px;border-radius:4px;background:${esc(p.color||'#E85D26')}"></span>
             <span class="grow" style="flex:1"><b>${esc(p.name)}</b><br><small style="color:var(--ink2)">${p.doneCount}/${p.taskCount} tasks · ${p.progress}%</small></span></button>`).join(''):'')+
          (d.tasks.length?'<p class="eyebrow" style="margin:14px 0 8px">Tasks</p>'+d.tasks.map(t=>
            `<button class="search-result" onclick="closeModal();openBoard('${t.projectId}')">${avatar(t.assignee,32)}
             <span style="flex:1"><b>${esc(t.title)}</b><br><small style="color:var(--ink2)">${esc(t.projectName||'')} · ${esc(t.column)}${t.dueDate?' · due '+fmtDate(t.dueDate):''}</small></span>
             <span class="chip ${t.priority.toLowerCase()}">${esc(t.priority)}</span></button>`).join(''):'')+
          (d.people.length?'<p class="eyebrow" style="margin:14px 0 8px">People</p>'+d.people.map(u=>
            `<div class="search-result">${avatar(u,32)}<span style="flex:1"><b>${esc(u.name)}</b><br>
             <small style="color:var(--ink2)">@${esc(u.username)} · ${esc(u.email)}</small></span></div>`).join(''):'')+
          (!d.projects.length&&!d.tasks.length&&!d.people.length?'<p style="color:var(--ink2);font-size:14px">No matches found.</p>':'');
      }catch(e){box.innerHTML=`<div class="error-box">${esc(e.message)}</div>`}
    },220);
  };
}
async function clearNotifications(){
  try{await api('/api/notifications/clear',{method:'POST'});state.unread=0;closeDrawer();toast('Notifications cleared');refreshUnread()}
  catch(e){toast(e.message)}
}
async function removeMember(userId){
  if(!confirm('Remove this member from the project?'))return;
  try{await api(`/api/projects/${state.projectId}/members/${userId}`,{method:'DELETE'});
    toast('Member removed');closeModal();viewBoard()}
  catch(e){toast(e.message)}
}
function openProjectEditModal(){
  const p=state.board.project;pickedColor=p.color||PROJECT_COLORS[0];
  openModal(`${modalHead('Edit project','Name, goal, deadline and status.')}
  <form id="project-edit-form">
    <div class="field"><label>Project name</label><input name="name" required value="${esc(p.name)}"></div>
    <div class="field"><label>Description</label><textarea name="description">${esc(p.description||'')}</textarea></div>
    <div class="form-row"><div class="field"><label>Deadline</label><input name="dueDate" type="date" value="${esc(p.dueDate||'')}"></div>
    <div class="field"><label>Status</label><select name="status">
      ${['Active','At risk','On hold','Completed'].map(x=>`<option ${(p.status||'Active')===x?'selected':''}>${x}</option>`).join('')}</select></div></div>
    <div class="field"><label>Colour</label><div class="color-row">
      ${PROJECT_COLORS.map(c=>`<button type="button" class="color-dot ${pickedColor===c?'sel':''}" style="background:${c}" onclick="pickedColor='${c}';$$('.color-dot').forEach(x=>x.classList.remove('sel'));this.classList.add('sel')"></button>`).join('')}
    </div></div>
    <div class="modal-actions"><button type="button" class="btn ghost" onclick="closeModal()">Cancel</button>
    <button class="btn accent" type="submit">Save project</button></div>
  </form>`);
  $('#project-edit-form').onsubmit=async e=>{
    e.preventDefault();const fd=Object.fromEntries(new FormData(e.target));
    try{await api('/api/projects/'+p.id,{method:'PATCH',body:{...fd,color:pickedColor}});
      closeModal();toast('Project updated');viewBoard()}
    catch(err){toast(err.message)}
  };
}

/* ================= Boot ================= */
(async()=>{
  const resetToken=new URLSearchParams(location.search).get('reset');
  if(resetToken){history.replaceState({},'',location.pathname);renderAuth('reset',resetToken);return}
  const inviteCode=new URLSearchParams(location.search).get('invite');
  if(inviteCode){localStorage.setItem('fb_invite',inviteCode);history.replaceState({},'',location.pathname)}
  if(state.token){
    try{const d=await api('/api/me');state.user=d.user;
      if(await acceptPendingInvite()){renderApp()}else enterApp();return}
    catch(e){state.token='';localStorage.removeItem('fb_token')}
  }
  renderLanding();
  if(inviteCode){
    try{const d=await api('/api/invites/'+inviteCode);
      toast(`Invite: join "${d.invite.projectName}" — sign in or create an account to accept.`);
      renderAuth('register');
    }catch(e){localStorage.removeItem('fb_invite');toast(e.message)}
  }
})();
