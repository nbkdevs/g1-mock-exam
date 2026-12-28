<?php
declare(strict_types=1);

namespace PracticeG1Test\G1MockExam\Tests;

use PHPUnit\Framework\TestCase;
use PracticeG1Test\G1MockExam\MockExam;

final class MockExamTest extends TestCase
{
    public function testBank(): void
    {
        $this->assertCount(120, MockExam::questions());
        $this->assertCount(60, MockExam::bySection('signs'));
        $this->assertCount(60, MockExam::bySection('rules'));
        foreach (MockExam::questions() as $q) {
            $this->assertCount(4, array_unique($q['choices']));
            $this->assertContains($q['answer'], [0, 1, 2, 3]);
            if ($q['section'] === 'signs') {
                $this->assertArrayHasKey($q['sign'], MockExam::signs());
            }
        }
    }

    public function testExamSplit(): void
    {
        for ($seed = 0; $seed < 25; $seed++) {
            $e = MockExam::buildExam('full', null, $seed);
            $this->assertCount(40, $e);
            $this->assertSame(20, count(array_filter($e, fn ($q) => $q['section'] === 'signs')));
            $this->assertCount(40, array_unique(array_column($e, 'id')));
        }
    }

    public function testSeedAndAnswerText(): void
    {
        $a = MockExam::buildExam('full', null, 7);
        $this->assertSame($a, MockExam::buildExam('full', null, 7));
        foreach ($a as $q) {
            $o = MockExam::question($q['id']);
            $this->assertSame($o['choices'][$o['answer']], $q['choices'][$q['answer']]);
        }
    }

    public function testModes(): void
    {
        foreach (MockExam::buildExam('rules', 8, 1) as $q) {
            $this->assertSame('rules', $q['section']);
        }
        $this->expectException(\InvalidArgumentException::class);
        MockExam::buildExam('x');
    }

    public function testScoring(): void
    {
        $e = MockExam::buildExam('full', null, 11);
        $all = array_map(fn ($q) => $q['answer'], $e);
        $r = MockExam::score($e, $all);
        $this->assertSame(40, $r['correct']);
        $this->assertTrue($r['passed']);
        $this->assertSame('Well prepared', $r['band']);
        $ans = $all;
        for ($i = 0; $i < 9; $i++) {
            $ans[$i] = null;
        }
        $r = MockExam::score($e, $ans);
        $this->assertSame(31, $r['correct']);
        $this->assertFalse($r['passed']);
        $this->assertSame(32, $r['needed']);
        $ans[8] = $all[8];
        $r = MockExam::score($e, $ans);
        $this->assertSame(32, $r['correct']);
        $this->assertTrue($r['passed']);
        $this->assertCount(8, $r['misses']);
        $this->assertNotEmpty($r['weakTopics']);
    }

    public function testScoreMap(): void
    {
        $e = MockExam::buildExam('full', null, 3);
        $map = [];
        foreach ($e as $q) {
            $map[$q['id']] = $q['answer'];
        }
        $this->assertSame(40, MockExam::score($e, $map)['correct']);
    }

    public function testSignSvg(): void
    {
        $this->assertStringStartsWith('<svg', MockExam::signSvg('stop', 64));
        $this->assertStringContainsString('width="64"', MockExam::signSvg('stop', 64));
        $this->assertSame('', MockExam::signSvg('nope'));
    }
}
