const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const F = window.THESIS_FACULTY || [];

// label = button/domain name; has = words that count as that domain in AIUB's research-interest tags
const DOMAINS = [
  {label:'Artificial Intelligence', chip:'AI', alias:['ai'], has:['artificial intelligence','deep learning','neural network','expert system','multi-agent']},
  {label:'Machine Learning', chip:'ML', alias:['ml'], has:['machine learning','deep learning']},
  {label:'Deep Learning', chip:'Deep Learning', alias:['dl'], has:['deep learning']},
  {label:'NLP', chip:'NLP', alias:['natural language processing'], has:['natural language','nlp']},
  {label:'Cyber Security', chip:'Cyber Security', alias:['cybersecurity','security','cyber'], has:['cyber','security','cryptography','encryption','authentication']},
  {label:'Data Science', chip:'Data Science', alias:['ds'], has:['data science','big data','data analytics']},
  {label:'Human Computer Interaction', chip:'HCI', alias:['hci','human-computer interaction'], has:['human computer interaction']},
  {label:'Software Engineering', chip:'Software Engineering', alias:['se','software'], has:['software','formal methods']},
  {label:'Computer Vision and Image Processing', chip:'Computer Vision and Image Processing', alias:['computer vision','image processing','cv'], has:['computer vision','image processing','pattern recognition','medical imaging']},
  {label:'Data Management Systems', chip:'Data Management Systems', alias:['database','databases','dbms'], has:['data management','database']},
  {label:'Distributed System and Grid Computing', chip:'Distributed System and Grid Computing', alias:['distributed systems','grid computing'], has:['distributed','grid computing','blockchain']},
  {label:'Internet and Web Technologies', chip:'Internet and Web Technologies', alias:['web','web technologies'], has:['web 3.0','web of things','web assembly','web technolog']},
  {label:'Computer Architecture and Compiler', chip:'Computer Architecture and Compiler', alias:['compiler','computer architecture'], has:['computer architecture','compiler']},
  {label:'Computing and Algorithm', chip:'Computing and Algorithm', alias:['algorithm','algorithms'], has:['algorithm','graph theory']},
  {label:'Data Mining', chip:'Data Mining', alias:['mining'], has:['data mining']},
  {label:'Networks and Information System', chip:'Networks and Information System', alias:['network','networks','networking'], has:['networking','mobile computing','smart cities','information system']}
];
const resolve = q => { q = q.toLowerCase().trim(); return DOMAINS.find(d => d.label.toLowerCase() === q || d.chip.toLowerCase() === q || d.alias.includes(q)); };

function search(q){
  const d = resolve(q), ql = q.toLowerCase().trim();
  const test = i => { i = i.toLowerCase(); return d ? d.has.some(w => i.includes(w)) : i.includes(ql); };
  return {d, list: F.map(f => ({f, hits: f.interests.filter(test)}))
    .filter(x => x.hits.length || (!d && x.f.name.toLowerCase().includes(ql)))
    .sort((a, b) => b.hits.length - a.hits.length || a.f.name.localeCompare(b.f.name))};
}
const card = ({f, hits}) => `<article class="fac">
  <h3>${esc(f.name)}</h3><small>${f.title ? esc(f.title) + ' · ' : ''}Computer Science, AIUB</small>
  <div class="tags">${f.interests.map(i => `<span class="${hits.includes(i) ? 'hit' : ''}">${esc(i)}</span>`).join('')}</div>
  ${f.email ? `<small>✉ <a href="mailto:${esc(f.email)}">${esc(f.email)}</a></small>` : ''}
  ${f.room ? `<small>📍 ${esc(f.room)}</small>` : ''}
</article>`;

function run(){
  const q = $('q').value.trim();
  if (!q) { $('out').innerHTML = '<div class="empty">Type a domain first, for example “Artificial Intelligence”.</div>'; return; }
  const {d, list} = search(q);
  $('out').innerHTML = list.length
    ? `<p class="sublabel">${list.length} faculty found for “${esc(q)}”</p>` + list.map(card).join('')
    : `<div class="empty">No faculty are listed under “${esc(q)}” yet. Try another domain from the buttons above.</div>`;
  $('out').scrollIntoView({behavior:'smooth'});
}
$('dom').innerHTML = DOMAINS.map(d => `<button type="button" data-q="${esc(d.label)}">${esc(d.chip)}</button>`).join('');
$('dom').onclick = e => { const q = e.target.dataset && e.target.dataset.q; if (q) { $('q').value = q; run(); } };
$('find').onclick = run;
$('q').addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
