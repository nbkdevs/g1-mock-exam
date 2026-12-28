# g1_mock_exam

Build and score timed Ontario G1-style mock exams in Ruby or from the terminal. Each full exam has 40 questions, 20 on road signs and 20 on the rules of the road, drawn from an original bank of 120 questions. Answers stay hidden until the exam is submitted. Results give section scores and a total against the 80% mark, a study-advice band and missed questions.

More mock exams: [G1 mock test](https://practiceg1test.com/g1-mock-test/).

## Install

```bash
gem install g1_mock_exam
```

## Library

```ruby
require "g1_mock_exam"

exam = G1MockExam.build_exam(mode: "full", seed: 42)   # "full" | "signs" | "rules"
answers = exam.map { |q| q[:answer] }
result = G1MockExam.score(exam, answers)
puts G1MockExam.format_result(result)

timer = G1MockExam::Timer.new(30)   # 30-minute countdown
timer.remaining                      # seconds left
timer.expired?
```

## CLI

```bash
g1-mock-exam                        # interactive 40-question exam
g1-mock-exam --timed 30             # 30-minute countdown, submits itself when time runs out
g1-mock-exam --mode signs           # 20 road sign questions
g1-mock-exam --seed 42 --score answers.json
g1-mock-exam --list                 # topics and question counts
```

During the exam: A–D (or 1–4) to answer, S to skip, B to go back, Q to submit.

## Links

- Source and web app: https://github.com/nbkdevs/g1-mock-exam
- Companion: [G1 Rules of the Road Drill](https://github.com/nbkdevs/g1-rules-drill)

Study aid only. Not affiliated with, or endorsed by, the MTO, DriveTest or ServiceOntario. Questions and sign drawings are original.

MIT License.
