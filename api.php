<?php
// GET api.php?time=30&budget=0  (budget optional; 0 or missing = no money)
header('Content-Type: application/json; charset=utf-8');
$time   = max(0, (int)($_GET['time'] ?? 0));
$budget = max(0, (int)($_GET['budget'] ?? 0));
$d = json_decode(file_get_contents(__DIR__ . '/data.json'), true);

$activities = array_values(array_filter($d['activities'], fn($a) => $time >= $a['min']));
$canteen = ($budget >= 100 && $budget <= 300 && $time >= $d['canteen']['min']) ? $d['canteen'] : null;
$restaurants = array_values(array_filter($d['restaurants'],
  fn($r) => $budget > 0 && $time >= $r['min'] && $budget >= $r['low']));

echo json_encode(compact('activities', 'canteen', 'restaurants'), JSON_UNESCAPED_UNICODE);
