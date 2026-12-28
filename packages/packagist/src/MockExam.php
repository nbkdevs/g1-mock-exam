<?php
declare(strict_types=1);

namespace PracticeG1Test\G1MockExam;

/**
 * Ontario G1 mock exam simulator.
 *
 * Builds a 40-question mock exam (20 road signs + 20 rules of the road) from an
 * original bank of 120 questions, keeps answers hidden until submission, and scores
 * each section against the 80% mark.
 *
 * Study aid only. Not affiliated with the MTO, DriveTest or ServiceOntario.
 */
final class MockExam
{
    public const PASS_MARK = 0.8;

    private static ?array $data = null;

    private static function data(): array
    {
        if (self::$data === null) {
            self::$data = json_decode((string) file_get_contents(__DIR__ . '/questions.json'), true, 512, JSON_THROW_ON_ERROR);
        }
        return self::$data;
    }

    /** @return array<int, array<string, mixed>> */
    public static function questions(): array
    {
        return self::data()['questions'];
    }

    /** @return array<string, array<string, string>> */
    public static function signs(): array
    {
        return self::data()['signs'];
    }

    public static function bySection(string $section): array
    {
        return array_values(array_filter(self::questions(), fn ($q) => $q['section'] === $section));
    }

    public static function topics(?string $section = null): array
    {
        $out = [];
        foreach (self::questions() as $q) {
            if (($section === null || $q['section'] === $section) && !in_array($q['topic'], $out, true)) {
                $out[] = $q['topic'];
            }
        }
        return $out;
    }

    public static function question(string $id): ?array
    {
        foreach (self::questions() as $q) {
            if ($q['id'] === $id) {
                return $q;
            }
        }
        return null;
    }

    public static function signSvg(string $signId, int $size = 120): string
    {
        $s = self::signs()[$signId] ?? null;
        return $s ? str_replace('width="120" height="120"', 'width="' . $size . '" height="' . $size . '"', $s['svg']) : '';
    }

    /** Deterministic shuffle (Fisher-Yates with mt_rand after mt_srand). */
    private static function shuffle(array $a): array
    {
        for ($i = count($a) - 1; $i > 0; $i--) {
            $j = mt_rand(0, $i);
            [$a[$i], $a[$j]] = [$a[$j], $a[$i]];
        }
        return $a;
    }

    private static function pickSpread(array $pool, int $n): array
    {
        $groups = [];
        foreach (self::shuffle($pool) as $q) {
            $groups[$q['topic']][] = $q;
        }
        $keys = self::shuffle(array_keys($groups));
        $out = [];
        while (count($out) < $n) {
            $added = false;
            foreach ($keys as $k) {
                if (!empty($groups[$k]) && count($out) < $n) {
                    $out[] = array_pop($groups[$k]);
                    $added = true;
                }
            }
            if (!$added) {
                break;
            }
        }
        return self::shuffle($out);
    }

    private static function shuffleChoices(array $q): array
    {
        $order = self::shuffle(range(0, count($q['choices']) - 1));
        $q['choices'] = array_map(fn ($i) => $q['choices'][$i], $order);
        $q['answer'] = array_search($q['answer'], $order, true);
        return $q;
    }

    /**
     * Build an exam. $mode: 'full' (default 40), 'signs' or 'rules' (default 20).
     * @return array<int, array<string, mixed>>
     */
    public static function buildExam(string $mode = 'full', ?int $count = null, ?int $seed = null): array
    {
        if (!in_array($mode, ['full', 'signs', 'rules'], true)) {
            throw new \InvalidArgumentException("mode must be 'full', 'signs' or 'rules'");
        }
        if ($seed !== null) {
            mt_srand($seed);
        }
        if ($mode === 'full') {
            $total = $count ?? 40;
            $half = (int) round($total / 2);
            $picked = array_merge(self::pickSpread(self::bySection('signs'), $half), self::pickSpread(self::bySection('rules'), $total - $half));
        } else {
            $picked = self::pickSpread(self::bySection($mode), $count ?? 20);
        }
        return array_map([self::class, 'shuffleChoices'], $picked);
    }

    private static function pct(int $c, int $t): ?float
    {
        return $t ? round($c / $t * 1000) / 10 : null;
    }

    /**
     * Score an exam. $answers: list aligned with the exam (null = unanswered) or map of question id => index.
     */
    public static function score(array $exam, array $answers, float $passMark = self::PASS_MARK): array
    {
        if (!array_is_list($answers) && $answers !== []) {
            $answers = array_map(fn ($q) => $answers[$q['id']] ?? null, $exam);
        }
        $sec = ['signs' => ['correct' => 0, 'total' => 0], 'rules' => ['correct' => 0, 'total' => 0]];
        $topics = [];
        $misses = [];
        foreach ($exam as $i => $q) {
            $a = $answers[$i] ?? null;
            $ok = $a !== null && (int) $a === $q['answer'];
            $sec[$q['section']]['total']++;
            $topics[$q['topic']] ??= ['topic' => $q['topic'], 'section' => $q['section'], 'correct' => 0, 'total' => 0];
            $topics[$q['topic']]['total']++;
            if ($ok) {
                $sec[$q['section']]['correct']++;
                $topics[$q['topic']]['correct']++;
            } else {
                $misses[] = ['index' => $i, 'id' => $q['id'], 'chosen' => $a];
            }
        }
        $total = count($exam);
        $correct = $sec['signs']['correct'] + $sec['rules']['correct'];
        $sections = [];
        foreach ($sec as $k => $s) {
            $needed = (int) ceil($s['total'] * $passMark - 1e-9);
            $sections[$k] = $s + ['percent' => self::pct($s['correct'], $s['total']), 'needed' => $needed, 'atPassMark' => $s['total'] ? $s['correct'] >= $needed : null];
        }
        $weak = [];
        foreach ($topics as $t) {
            if ($t['correct'] < $t['total']) {
                $weak[] = $t + ['missed' => $t['total'] - $t['correct']];
            }
        }
        usort($weak, fn ($a, $b) => [$b['missed'], $a['correct'] / $a['total']] <=> [$a['missed'], $b['correct'] / $b['total']]);
        $needed = (int) ceil($total * $passMark - 1e-9);
        $percent = self::pct($correct, $total) ?? 0.0;
        return [
            'correct' => $correct, 'total' => $total, 'percent' => $percent, 'passMark' => $passMark * 100,
            'needed' => $needed, 'passed' => $total > 0 && $correct >= $needed, 'sections' => $sections,
            'weakTopics' => $weak, 'misses' => $misses, 'band' => self::band($percent),
        ];
    }

    /** Study advice band for a percentage (not an official rating). */
    public static function band(float $percent): string
    {
        return match (true) {
            $percent >= 90 => 'Well prepared',
            $percent >= 80 => 'At the pass mark',
            $percent >= 70 => 'Close',
            default => 'More study needed',
        };
    }

    public static function formatResult(array $r): string
    {
        $lines = [];
        foreach (['signs' => 'Road signs', 'rules' => 'Rules of the road'] as $k => $label) {
            $s = $r['sections'][$k];
            if ($s['total']) {
                $lines[] = sprintf('%-20s%-10s%s%%  %s', $label, $s['correct'] . ' / ' . $s['total'], $s['percent'], $s['atPassMark'] ? 'at or above 80%' : 'below 80%');
            }
        }
        $lines[] = sprintf('%-20s%-10s%s%%  %s', 'Total', $r['correct'] . ' / ' . $r['total'], $r['percent'], $r['passed'] ? 'PASS (80% mark)' : 'BELOW 80%');
        $lines[] = 'Band: ' . $r['band'];
        if ($r['weakTopics']) {
            $lines[] = '';
            $lines[] = 'Topics to review:';
            foreach ($r['weakTopics'] as $t) {
                $lines[] = '  - ' . $t['topic'] . ': ' . $t['correct'] . ' / ' . $t['total'];
            }
        }
        return implode("\n", $lines);
    }
}
