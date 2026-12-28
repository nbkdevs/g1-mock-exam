# frozen_string_literal: true

require "json"
require_relative "g1_mock_exam/version"

# Ontario G1 mock exam simulator.
#
# Builds a 40-question mock exam (20 road signs + 20 rules of the road) from an
# original bank of 120 questions, runs an optional countdown, keeps answers hidden
# until the exam is submitted, and scores each section against the 80% mark.
#
# Study aid only. Not affiliated with the MTO, DriveTest or ServiceOntario.
module G1MockExam
  PASS_MARK = 0.8
  DATA = JSON.parse(File.read(File.join(__dir__, "g1_mock_exam", "questions.json"))).freeze
  QUESTIONS = DATA["questions"].freeze
  SIGNS = DATA["signs"].freeze

  module_function

  # All questions in "signs" or "rules".
  def by_section(section)
    QUESTIONS.select { |q| q["section"] == section }
  end

  # Topic names, optionally limited to one section.
  def topics(section = nil)
    QUESTIONS.select { |q| section.nil? || q["section"] == section }.map { |q| q["topic"] }.uniq
  end

  def question(id)
    QUESTIONS.find { |q| q["id"] == id }
  end

  # SVG markup for a sign drawing, or nil.
  def sign_svg(sign_id, size = 120)
    s = SIGNS[sign_id]
    s && s["svg"].sub('width="120" height="120"', %(width="#{size}" height="#{size}"))
  end

  def shuffle_choices(q, rng)
    order = (0...q["choices"].length).to_a.shuffle(random: rng)
    q.merge("choices" => order.map { |i| q["choices"][i] }, "answer" => order.index(q["answer"]))
  end

  # Pick n questions, rotating through topics so no topic dominates.
  def pick_spread(pool, n, rng)
    groups = Hash.new { |h, k| h[k] = [] }
    pool.shuffle(random: rng).each { |q| groups[q["topic"]] << q }
    keys = groups.keys.shuffle(random: rng)
    out = []
    while out.length < n
      added = false
      keys.each do |k|
        if groups[k].any? && out.length < n
          out << groups[k].pop
          added = true
        end
      end
      break unless added
    end
    out.shuffle(random: rng)
  end

  # Build an exam. mode: "full" (default 40), "signs" or "rules" (default 20).
  def build_exam(mode: "full", count: nil, seed: nil)
    raise ArgumentError, "mode must be full, signs or rules" unless %w[full signs rules].include?(mode)

    rng = seed.nil? ? Random.new : Random.new(seed)
    picked =
      if mode == "full"
        total = count || 40
        half = (total / 2.0).round
        pick_spread(by_section("signs"), half, rng) + pick_spread(by_section("rules"), total - half, rng)
      else
        pick_spread(by_section(mode), count || 20, rng)
      end
    picked.map { |q| shuffle_choices(q, rng) }
  end

  # Countdown helper for timed exams.
  class Timer
    attr_reader :minutes

    def initialize(minutes, now: Time.now)
      @minutes = minutes.to_f
      @started = now
    end

    def elapsed(now = Time.now)
      now - @started
    end

    def remaining(now = Time.now)
      [@minutes * 60 - elapsed(now), 0].max
    end

    def expired?(now = Time.now)
      @minutes.positive? && remaining(now) <= 0
    end

    def self.clock(seconds)
      s = seconds.round
      format("%d:%02d", s / 60, s % 60)
    end
  end

  def pct(c, t)
    t.zero? ? nil : (c.to_f / t * 1000).round / 10.0
  end

  # Score an exam. answers: array aligned with the exam (nil = unanswered) or
  # hash of question id => chosen index.
  def score(exam, answers, pass_mark: PASS_MARK)
    answers = exam.map { |q| answers[q["id"]] } if answers.is_a?(Hash)
    answers = Array(answers)
    sec = { "signs" => { correct: 0, total: 0 }, "rules" => { correct: 0, total: 0 } }
    tstats = {}
    misses = []
    exam.each_with_index do |q, i|
      ok = !answers[i].nil? && answers[i] == q["answer"]
      sec[q["section"]][:total] += 1
      sec[q["section"]][:correct] += 1 if ok
      t = (tstats[q["topic"]] ||= { topic: q["topic"], section: q["section"], correct: 0, total: 0 })
      t[:total] += 1
      t[:correct] += 1 if ok
      misses << { index: i, id: q["id"], chosen: answers[i] } unless ok
    end
    total = exam.length
    correct = sec["signs"][:correct] + sec["rules"][:correct]
    sections = sec.transform_values do |s|
      needed = (s[:total] * pass_mark - 1e-9).ceil
      s.merge(percent: pct(s[:correct], s[:total]), needed: needed,
              at_pass_mark: s[:total].zero? ? nil : s[:correct] >= needed)
    end
    weak = tstats.values.select { |t| t[:correct] < t[:total] }.map { |t| t.merge(missed: t[:total] - t[:correct]) }
    weak.sort_by! { |t| [-t[:missed], t[:correct].to_f / t[:total]] }
    needed = (total * pass_mark - 1e-9).ceil
    { correct: correct, total: total, percent: pct(correct, total) || 0.0, pass_mark: pass_mark * 100,
      needed: needed, passed: total.positive? && correct >= needed, sections: sections,
      weak_topics: weak, misses: misses, band: band(pct(correct, total) || 0.0) }
  end

  # Study advice band for a percentage (not an official rating).
  def band(percent)
    if percent >= 90 then "Well prepared"
    elsif percent >= 80 then "At the pass mark"
    elsif percent >= 70 then "Close"
    else "More study needed"
    end
  end

  # Plain-text score report.
  def format_result(r)
    lines = []
    [["Road signs", r[:sections]["signs"]], ["Rules of the road", r[:sections]["rules"]]].each do |label, s|
      next if s[:total].zero?

      lines << format("%-20s%-10s%s%%  %s", label, "#{s[:correct]} / #{s[:total]}", s[:percent],
                      s[:at_pass_mark] ? "at or above 80%" : "below 80%")
    end
    lines << format("%-20s%-10s%s%%  %s", "Total", "#{r[:correct]} / #{r[:total]}", r[:percent],
                    r[:passed] ? "PASS (80% mark)" : "BELOW 80%")
    lines << "Band: #{r[:band]}"
    unless r[:weak_topics].empty?
      lines << "" << "Topics to review:"
      r[:weak_topics].each { |t| lines << "  - #{t[:topic]}: #{t[:correct]} / #{t[:total]}" }
    end
    lines.join("\n")
  end
end
