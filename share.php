<?php
// GET  share.php                                  -> all posts (newest first)
// POST share.php {action:"create", ...post}       -> new post
// POST share.php {action:"join", postId, sid}     -> add the person's ID to a post
header('Content-Type: application/json; charset=utf-8');
$dir = __DIR__ . '/data'; if (!is_dir($dir)) mkdir($dir, 0775, true);
$file = $dir . '/share.json';
$posts = is_file($file) ? (json_decode(file_get_contents($file), true) ?: []) : [];
function fail($m){ http_response_code(422); echo json_encode(['error' => $m]); exit; }
function save($f, $p){ file_put_contents($f, json_encode($p, JSON_UNESCAPED_UNICODE), LOCK_EX); }

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $in = json_decode(file_get_contents('php://input'), true) ?: [];
  if (($in['action'] ?? '') === 'create') {
    $p = [
      'id' => bin2hex(random_bytes(6)),
      'title' => trim(mb_substr($in['title'] ?? '', 0, 80)),
      'details' => trim(mb_substr($in['details'] ?? '', 0, 240)),
      'place' => trim(mb_substr($in['place'] ?? '', 0, 80)),
      'date' => trim($in['date'] ?? ''), 'time' => trim($in['time'] ?? ''),
      'need' => (int)($in['need'] ?? 0),
      'name' => trim(mb_substr($in['name'] ?? '', 0, 80)), 'sid' => trim(mb_substr($in['sid'] ?? '', 0, 30)),
      'joined' => [], 'created' => time(),
    ];
    if (!$p['title'] || !$p['place'] || !$p['name'] || !$p['sid'] || !$p['date'] || !$p['time'] || $p['need'] < 1 || $p['need'] > 20)
      fail('Fill in what you are sharing, place, date, time, players needed (1-20), your name and ID.');
    array_unshift($posts, $p); save($file, $posts);
    echo json_encode(['post' => $p], JSON_UNESCAPED_UNICODE); exit;
  }
  if (($in['action'] ?? '') === 'join') {
    $sid = trim(mb_substr($in['sid'] ?? '', 0, 30));
    if (!$sid) fail('Enter your student ID.');
    foreach ($posts as &$p) if ($p['id'] === ($in['postId'] ?? '')) {
      if (strcasecmp($p['sid'], $sid) === 0) fail('This is your own post.');
      foreach ($p['joined'] as $j) if (strcasecmp($j, $sid) === 0) fail('You already joined.');
      if (count($p['joined']) >= $p['need']) fail('This post is full.');
      $p['joined'][] = $sid; save($file, $posts);
      echo json_encode(['post' => $p], JSON_UNESCAPED_UNICODE); exit;
    }
    fail('Post not found.');
  }
  fail('Unknown action.');
}
echo json_encode(['posts' => $posts], JSON_UNESCAPED_UNICODE);
