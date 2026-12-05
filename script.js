const $ = id => document.getElementById(id);
let money = false, DATA = null;

function setMoney(on){
  money = on;
  $('withMoney').classList.toggle('on', on); $('noMoney').classList.toggle('on', !on);
  $('withMoney').setAttribute('aria-pressed', on); $('noMoney').setAttribute('aria-pressed', !on);
  $('budgetWrap').hidden = !on;
}
function setTime(v){ v = Math.max(5, Math.min(300, +v || 5)); $('time').value = v; $('slider').value = Math.min(v,180); }

$('noMoney').onclick = () => setMoney(false);
$('withMoney').onclick = () => setMoney(true);
$('slider').oninput = e => setTime(e.target.value);
$('time').oninput = e => { $('slider').value = Math.min(+e.target.value || 5, 180); };
$('quick').onclick = e => { if (e.target.dataset.m) { setTime(e.target.dataset.m); run(); } };
$('go').onclick = () => run();

// Try PHP backend first; fall back to data.json filtering if PHP is not running.
async function query(time, budget){
  try{
    const r = await fetch(`api.php?time=${time}&budget=${budget}`);
    if(!r.ok) throw 0;
    return await r.json();
  }catch(_){
    if(!DATA){ try{ DATA = await (await fetch('data.json')).json(); }catch(_){ DATA = window.FTO_DATA; } }
    return {
      activities: DATA.activities.filter(a => time >= a.min),
      canteen: (budget>=100 && budget<=300 && time>=DATA.canteen.min) ? DATA.canteen : null,
      restaurants: DATA.restaurants.filter(r => budget>0 && time>=r.min && budget>=r.low)
    };
  }
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const card = (ic, t, l1, l2, pill, cls='') =>
  `<div class="card ${cls}"><div class="ic" aria-hidden="true">${ic}</div><div><b>${esc(t)}</b><small>${esc(l1)}</small>${l2?`<small>${esc(l2)}</small>`:''}<span class="pill">${esc(pill)}</span></div></div>`;

async function run(first){
  try{ await render(first); }catch(err){ $('results').innerHTML = '<div class="empty">Something went wrong. Reload the page and try again.</div>'; console.error(err); }
}
async function render(first){
  const time = +$('time').value || 0;
  const budget = money ? (+$('budget').value || 0) : 0;
  const d = await query(time, budget);
  let h = `<div class="group"><h3>Free · ${time} min</h3>`;
  h += d.activities.length
    ? d.activities.map(a => card(a.icon, a.name, a.place, a.note, a.tag)).join('')
    : `<div class="empty">Under 10 minutes is short. Try a walk or a breath of fresh air.</div>`;
  h += '</div>';
  if(money){
    h += `<div class="group"><h3>Eat · BDT ${budget}</h3>`;
    if(d.canteen) h += card(d.canteen.icon, d.canteen.name, d.canteen.place, d.canteen.note, 'BDT 100-300', 'food');
    if(d.restaurants.length){
      h += d.restaurants.map(r => card('🍽', r.name, `${r.area} · ${r.dist}`, r.food + (r.rating ? ` · ★ ${r.rating}` : ''), `from BDT ${r.low}${r.est ? ' (est.)' : ''} · needs ${r.min} min`, 'food')).join('');
    }
    if(!d.canteen && !d.restaurants.length)
      h += `<div class="empty">Nothing fits that time and budget. Try more minutes or a budget of BDT 100 or more.</div>`;
    h += '</div>';
  }
  $('results').innerHTML = h;
  if(!first) $('results').scrollIntoView({behavior:'smooth'});
}
run(true);
