# frozen_string_literal: true

require "minitest/autorun"
require_relative "../lib/g1_mock_exam"

class G1MockExamTest < Minitest::Test
  def test_bank
    assert_equal 120, G1MockExam::QUESTIONS.length
    assert_equal 60, G1MockExam.by_section("signs").length
    assert_equal 60, G1MockExam.by_section("rules").length
    G1MockExam::QUESTIONS.each do |q|
      assert_equal 4, q["choices"].uniq.length
      assert_includes 0..3, q["answer"]
      assert G1MockExam::SIGNS.key?(q["sign"]), q["id"] if q["section"] == "signs"
    end
  end

  def test_exam_split
    25.times do |seed|
      e = G1MockExam.build_exam(seed: seed)
      assert_equal 40, e.length
      assert_equal 20, e.count { |q| q["section"] == "signs" }
      assert_equal 40, e.map { |q| q["id"] }.uniq.length
    end
  end

  def test_seed_and_answer_text
    a = G1MockExam.build_exam(seed: 7)
    assert_equal a, G1MockExam.build_exam(seed: 7)
    a.each do |q|
      o = G1MockExam.question(q["id"])
      assert_equal o["choices"][o["answer"]], q["choices"][q["answer"]]
    end
  end

  def test_modes
    assert(G1MockExam.build_exam(mode: "rules", count: 8, seed: 1).all? { |q| q["section"] == "rules" })
    assert_raises(ArgumentError) { G1MockExam.build_exam(mode: "x") }
  end

  def test_scoring
    e = G1MockExam.build_exam(seed: 11)
    r = G1MockExam.score(e, e.map { |q| q["answer"] })
    assert_equal 40, r[:correct]
    assert r[:passed]
    assert_equal "Well prepared", r[:band]
    ans = e.map { |q| q["answer"] }
    (0...9).each { |i| ans[i] = nil } # 31/40
    r = G1MockExam.score(e, ans)
    assert_equal 31, r[:correct]
    refute r[:passed]
    assert_equal 32, r[:needed]
    ans[8] = e[8]["answer"]
    r = G1MockExam.score(e, ans)
    assert_equal 32, r[:correct]
    assert r[:passed]
    assert_equal 8, r[:misses].length
  end

  def test_score_hash_and_unanswered
    e = G1MockExam.build_exam(seed: 3)
    assert_equal 40, G1MockExam.score(e, e.to_h { |q| [q["id"], q["answer"]] })[:correct]
    assert_equal 0, G1MockExam.score(e, [])[:correct]
  end

  def test_timer
    t0 = Time.now
    t = G1MockExam::Timer.new(30, now: t0)
    assert_in_delta 1800, t.remaining(t0), 0.01
    refute t.expired?(t0 + 1799)
    assert t.expired?(t0 + 1801)
    assert_equal "30:00", G1MockExam::Timer.clock(1800)
    assert_equal "4:05", G1MockExam::Timer.clock(245)
  end

  def test_bands
    assert_equal "More study needed", G1MockExam.band(60)
    assert_equal "Close", G1MockExam.band(75)
    assert_equal "At the pass mark", G1MockExam.band(85)
  end
end
