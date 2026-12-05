const $ = id => document.getElementById(id);
// keep what the person typed (survives switching role or a reload)
const FIELDS = ['name','sid','email','subject','topic','date','start','minutes'], DKEY = 'fto_study_draft';
function draftSave(){
  try { const d = {role}; FIELDS.forEach(f => d[f] = $(f).value); sessionStorage.setItem(DKEY, JSON.stringify(d)); } catch (_) {}
}
function draftLoad(){
  try { const d = JSON.parse(sessionStorage.getItem(DKEY)); if (!d) return null; FIELDS.forEach(f => { if (d[f]) $(f).value = d[f]; }); return d.role; } catch (_) { return null; }
}
const MIN = 15, KEY = 'fto_study';
let role = 'learner';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => s.trim().toLowerCase().replace(/\s+/g, ' ');

function setRole(r){
  role = r; draftSave();
  $('rLearner').classList.toggle('on', r === 'learner'); $('rTutor').classList.toggle('on', r === 'tutor');
  $('rLearner').setAttribute('aria-pressed', r === 'learner'); $('rTutor').setAttribute('aria-pressed', r === 'tutor');
  $('topicLabel').textContent = r === 'learner' ? 'What do you need help with? (optional)' : 'What can you teach? (optional)';
  $('submit').textContent = r === 'learner' ? 'Find a senior to help me' : 'Post my teaching time';
}
$('rLearner').onclick = () => setRole('learner');
$('rTutor').onclick = () => setRole('tutor');

// ---- fallback storage (used when PHP is not running) ----
const localAll = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (_) { return []; } };
const toMin = e => new Date(e.date + 'T' + e.start + ':00Z').getTime() / 60000;
const hm = m => new Date(m * 60000).toISOString().slice(11, 16);
const day = m => new Date(m * 60000).toISOString().slice(0, 10);
const overlap = (a, b) => Math.min(toMin(a) + a.minutes, toMin(b) + b.minutes) - Math.max(toMin(a), toMin(b));
const matchesOf = (e, all) => all.filter(x => x.date && x.role !== e.role && norm(x.subject) === norm(e.subject) && overlap(x, e) >= MIN)
  .map(x => ({...x, session: overlap(x, e)}));

async function save(e){
  try{
    const r = await fetch('study.php', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(e)});
    const j = await r.json();
    if (r.status === 422) return j;
    if (!r.ok) throw 0;
    return j;
  }catch(_){
    const all = localAll(); const entry = {...e, id: Date.now().toString(36)};
    all.push(entry);
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (_) {}
    return {entry, matches: matchesOf(entry, all)};
  }
}
async function lookup(email){
  try{
    const r = await fetch('study.php?email=' + encodeURIComponent(email));
    return (await r.json()).items;
  }catch(_){
    const all = localAll();
    return all.filter(e => e.email === email).map(e => ({entry: e, matches: matchesOf(e, all)}));
  }
}

// ---- rendering ----
const person = p => `<div class="who"><span class="role ${p.role}">${p.role === 'tutor' ? 'Tutor' : 'Student'}</span>
  <b>${esc(p.name)}</b><small>ID: ${esc(p.sid)}</small>
  <small>Email: <a href="mailto:${esc(p.email)}">${esc(p.email)}</a></small>
  <small>Free: ${esc(p.date)} ${hm(toMin(p))}-${hm(toMin(p) + p.minutes)}${p.topic ? ' · ' + esc(p.topic) : ''}</small></div>`;

const PLACE = 'AIUB Library';
function ticket(me, other){
  const learner = me.role === 'learner' ? me : other, tutor = me.role === 'tutor' ? me : other;
  const st = Math.max(toMin(me), toMin(other)), len = overlap(me, other);
  return `<div class="ticket"><div class="head"><span>✔ Match found</span><span>${esc(me.subject)}</span></div>
    <div class="meet"><b>Subject: ${esc(me.subject)}</b>
      <small>📍 Place: ${PLACE}</small>
      <small>📅 Date: ${day(st)}</small>
      <small>🕒 Time: ${hm(st)}-${hm(st + len)} (${len} min)</small></div>${person(learner)}${person(tutor)}</div>`;
}
function summary(e){ return `${e.role === 'tutor' ? 'Teaching' : 'Learning'} ${esc(e.subject)} · ${esc(e.date)} ${hm(toMin(e))}, ${e.minutes} min`; }

function show(box, items){
  box.innerHTML = items.map(({entry, matches}) =>
    `<p class="sublabel">${summary(entry)}</p>` +
    (matches.length ? matches.map(m => ticket(entry, m)).join('')
      : `<div class="msg">No match yet. Check again later with your email.</div>`)).join('')
    || `<div class="msg">No requests found for that email.</div>`;
}

$('submit').onclick = async () => {
  const e = {role, name: $('name').value.trim(), sid: $('sid').value.trim(), email: $('email').value.trim().toLowerCase(),
    subject: $('subject').value.trim(), topic: $('topic').value.trim(), date: $('date').value, start: $('start').value, minutes: +$('minutes').value};
  const err = $('err');
  if (!e.name || !e.sid || !e.subject) { err.textContent = 'Enter your name, student ID and course.'; err.hidden = false; return; }
  if (!/^\S+@\S+\.\S+$/.test(e.email)) { err.textContent = 'Enter a valid email address.'; err.hidden = false; return; }
  if (!e.date || !e.start) { err.textContent = 'Choose the date and start time when you are free.'; err.hidden = false; return; }
  if (!(e.minutes >= 5 && e.minutes <= 300)) { err.textContent = 'Free time must be between 5 and 300 minutes.'; err.hidden = false; return; }
  err.hidden = true;
  const res = await save(e);
  if (res.error) { err.textContent = res.error; err.hidden = false; return; }
  const box = $('result');
  box.innerHTML = `<div class="msg"><b>Request posted.</b> ${summary(res.entry)}</div>`;
  show(box.appendChild(Object.assign(document.createElement('div'))), [res]);
  box.scrollIntoView({behavior:'smooth'});
};
$('look').onclick = async () => {
  const em = $('lookEmail').value.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(em)) { $('lookResult').innerHTML = '<div class="msg">Enter a valid email address.</div>'; return; }
  show($('lookResult'), await lookup(em));
};
$('date').value = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const savedRole = draftLoad();
FIELDS.forEach(f => $(f).addEventListener('input', draftSave));
setRole(savedRole === 'tutor' ? 'tutor' : 'learner');
