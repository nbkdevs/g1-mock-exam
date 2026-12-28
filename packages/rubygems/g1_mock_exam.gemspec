# frozen_string_literal: true

require_relative "lib/g1_mock_exam/version"

Gem::Specification.new do |s|
  s.name        = "g1_mock_exam"
  s.version     = G1MockExam::VERSION
  s.summary     = "Ontario G1 mock exam simulator: 40 questions (20 signs + 20 rules), optional countdown, section scores."
  s.description = "Build a 40-question G1-style mock exam from an original bank of 120 questions, run an optional " \
                  "countdown, keep answers hidden until submission, and score road signs, rules of the road and " \
                  "the total against the 80% mark, with weak topics and a review of misses. Library + CLI."
  s.authors     = ["G1 Practice Test"]
  s.license     = "MIT"
  s.homepage    = "https://practiceg1test.com/g1-mock-test/"
  s.files       = Dir["lib/**/*.rb", "lib/**/*.json", "exe/*", "README.md", "LICENSE"]
  s.bindir      = "exe"
  s.executables = ["g1-mock-exam"]
  s.required_ruby_version = ">= 3.0"
  s.metadata = {
    "homepage_uri" => "https://practiceg1test.com/g1-mock-test/",
    "source_code_uri" => "https://github.com/nbkdevs/g1-mock-exam",
    "rubygems_mfa_required" => "true"
  }
end
