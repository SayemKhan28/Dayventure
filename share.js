const $ = id => document.getElementById(id);
const KEY = 'fto_share';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---- fallback storage when PHP is not running ----
const lget = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (_) { return []; } };
const lset = p => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (_) {} };
function localApi(b){
  const posts = lget();
  if (b.action === 'create') {
    const p = {...b, id: Date.now().toString(36), joined: [], created: Date.now()}; delete p.action;
    posts.unshift(p); lset(posts); return {post: p};
  }
  const p = posts.find(x => x.id === b.postId); const sid = (b.sid || '').trim();
  if (!p) return {error: 'Post not found.'};
  if (!sid) return {error: 'Enter your student ID.'};
  if (p.sid.toLowerCase() === sid.toLowerCase()) return {error: 'This is your own post.'};
  if (p.joined.some(j => j.toLowerCase() === sid.toLowerCase())) return {error: 'You already joined.'};
  if (p.joined.length >= p.need) return {error: 'This post is full.'};
  p.joined.push(sid); lset(posts); return {post: p};
}
async function api(b){
  try{
    const r = await fetch('share.php', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(b)});
    const j = await r.json();
    if (r.status === 422) return j;
    if (!r.ok) throw 0;
    return j;
  }catch(_){ return localApi(b); }
}
async function list(){
  try{ const j = await (await fetch('share.php')).json(); if (!j.posts) throw 0; return j.posts; }
  catch(_){ return lget(); }
}

// ---- render ----
function card(p){
  const full = p.joined.length >= p.need;
  return `<article class="post" data-id="${esc(p.id)}">
    <h3>${esc(p.title)}</h3>
    ${p.details ? `<p>${esc(p.details)}</p>` : ''}
    <small>📍 ${esc(p.place)}</small>
    <small>🕒 ${esc(p.date)} at ${esc(p.time)}</small>
    <small>Posted by ${esc(p.name)} · ID ${esc(p.sid)}</small>
    <div class="joinrow">
      <span class="count">${p.joined.length}/${p.need} joined</span>
      <button type="button" class="join" ${full ? 'disabled' : ''} aria-label="${full ? 'Post is full' : 'I am interested'}">${full ? 'Full' : '✓'}</button>
    </div>
    <div class="askid" hidden>
      <input placeholder="Your student ID" aria-label="Your student ID">
      <button type="button" class="confirm">Confirm</button>
      <p class="err" hidden></p>
    </div>
    ${p.joined.length ? `<div class="ids"><b>Interested:</b><ul>${p.joined.map(j => `<li>${esc(j)}</li>`).join('')}</ul></div>` : ''}
  </article>`;
}
async function render(){
  const posts = await list();
  $('feed').innerHTML = posts.length ? posts.map(card).join('') : '<div class="empty">No posts yet. Be the first to share something.</div>';
}

$('feed').addEventListener('click', async e => {
  const art = e.target.closest('.post'); if (!art) return;
  if (e.target.closest('.join') && !e.target.closest('.join').disabled) {
    const box = art.querySelector('.askid'); box.hidden = !box.hidden;
    if (!box.hidden) box.querySelector('input').focus();
  }
  if (e.target.closest('.confirm')) {
    const box = art.querySelector('.askid'), err = box.querySelector('.err');
    const res = await api({action:'join', postId: art.dataset.id, sid: box.querySelector('input').value.trim()});
    if (res.error) { err.textContent = res.error; err.hidden = false; return; }
    await render();
  }
});

$('post').onclick = async () => {
  const b = {action:'create', title: $('title').value.trim(), details: $('details').value.trim(), place: $('place').value.trim(),
    date: $('date').value, time: $('time').value, need: +$('need').value, name: $('name').value.trim(), sid: $('sid').value.trim()};
  const err = $('err');
  if (!b.title || !b.place || !b.name || !b.sid || !b.date || !b.time || !(b.need >= 1 && b.need <= 20)) {
    err.textContent = 'Fill in what you are sharing, place, date, time, players needed, your name and ID.'; err.hidden = false; return;
  }
  const res = await api(b);
  if (res.error) { err.textContent = res.error; err.hidden = false; return; }
  err.hidden = true; $('title').value = ''; $('details').value = '';
  await render(); $('feed').scrollIntoView({behavior:'smooth'});
};
$('date').value = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
render();
