<?php
// POST study.php  JSON {role,name,sid,email,subject,topic,date,start,minutes} -> saves + returns matches
// GET  study.php?email=you@x.com -> that person's requests with matches
header('Content-Type: application/json; charset=utf-8');
const MIN_SESSION = 15;
$dir = __DIR__ . '/data'; if (!is_dir($dir)) mkdir($dir, 0775, true);
$file = $dir . '/study.json';

function all_entries($f){ return is_file($f) ? (json_decode(file_get_contents($f), true) ?: []) : []; }
function norm($s){ return preg_replace('/\s+/', ' ', mb_strtolower(trim($s))); }
function span($e){ $s = (int)(strtotime($e['date'] . ' ' . $e['start'] . ' UTC') / 60); return [$s, $s + $e['minutes']]; }
function find_matches($e, $all){
  $out = []; [$a1, $a2] = span($e);
  foreach ($all as $x) {
    if (empty($x['date']) || empty($x['start'])) continue;
    [$b1, $b2] = span($x);
    $t = min($a2, $b2) - max($a1, $b1);   // overlapping minutes
    if ($x['role'] !== $e['role'] && norm($x['subject']) === norm($e['subject']) && $t >= MIN_SESSION)
      $out[] = $x + ['session' => $t];
  }
  return $out;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $in = json_decode(file_get_contents('php://input'), true) ?: [];
  $e = [
    'id'      => bin2hex(random_bytes(6)),
    'role'    => ($in['role'] ?? '') === 'tutor' ? 'tutor' : 'learner',
    'name'    => trim(mb_substr($in['name'] ?? '', 0, 80)),
    'sid'     => trim(mb_substr($in['sid'] ?? '', 0, 30)),
    'email'   => strtolower(trim($in['email'] ?? '')),
    'subject' => trim(mb_substr($in['subject'] ?? '', 0, 80)),
    'topic'   => trim(mb_substr($in['topic'] ?? '', 0, 160)),
    'date'    => trim($in['date'] ?? ''),
    'start'   => trim($in['start'] ?? ''),
    'minutes' => (int)($in['minutes'] ?? 0),
    'created' => time(),
  ];
  if (!$e['name'] || !$e['sid'] || !$e['subject'] || !filter_var($e['email'], FILTER_VALIDATE_EMAIL) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $e['date']) || !preg_match('/^\d{2}:\d{2}$/', $e['start']) || $e['minutes'] < 5 || $e['minutes'] > 300) {
    http_response_code(422);
    echo json_encode(['error' => 'Fill in name, ID, a valid email, course, date, start time and 5-300 minutes.']); exit;
  }
  $all = all_entries($file);
  $all[] = $e;
  file_put_contents($file, json_encode($all, JSON_UNESCAPED_UNICODE), LOCK_EX);
  echo json_encode(['entry' => $e, 'matches' => find_matches($e, $all)], JSON_UNESCAPED_UNICODE); exit;
}

$email = strtolower(trim($_GET['email'] ?? ''));
$all = all_entries($file); $items = [];
if ($email) foreach ($all as $e) if ($e['email'] === $email) $items[] = ['entry' => $e, 'matches' => find_matches($e, $all)];
echo json_encode(['items' => $items], JSON_UNESCAPED_UNICODE);
