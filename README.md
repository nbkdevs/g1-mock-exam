# G1 Mock Exam Simulator

Take a timed Ontario G1-style mock exam the way the real knowledge test feels: answers stay hidden until you submit, you can move between questions and flag the ones you want to check, and at the end you get road signs, rules and total scores against the 80% mark, plus a full review with explanations.

More mock exams: [G1 mock test](https://practiceg1test.com/g1-mock-test/).

Each exam builds 40 questions, 20 on road signs and 20 on the rules of the road, from an original bank of 120 questions (60 signs, 60 rules). Signs-only and rules-only exams of 20 questions are also available.

## Features

- Optional countdown of 20, 30 or 40 minutes. The exam submits itself when time runs out.
- Question palette to jump between questions, flag questions for review, and see which are answered.
- Confirmation before submitting with unanswered questions.
- Results: section scores and total against 80%, study-advice band, and a review of every question with the correct answer and explanation. Filter the review to missed questions.
- Recent exam history stored in the browser.

## Versions

| Version | Folder |
|---|---|
| Web app | `web/` |
| Ruby gem `g1_mock_exam` (library + CLI with countdown) | `packages/rubygems/` |
| PHP package `practiceg1test/g1-mock-exam` (library + CLI) | `packages/packagist/` |
| Docker image (web app + small JSON API) | `packages/docker/` |
| Microsoft Edge extension | `extensions/edge/` |

## Scoring

A result is at or above the pass mark when correct answers reach ceil(total × 0.8), matching the 80% total DriveTest asks for. Study-advice bands: 90% and above "Well prepared", 80–89% "At the pass mark", 70–79% "Close", below 70% "More study needed".

## Other study tools

- [G1 Practice Test](https://github.com/nbkdevs/g1-practice-test)
- [Ontario Road Signs Trainer](https://github.com/nbkdevs/ontario-road-signs-trainer)
- [G1 Rules of the Road Drill](https://github.com/nbkdevs/g1-rules-drill)
- [G1 Study Planner](https://github.com/nbkdevs/g1-study-planner)

## Disclaimer

Study aid only. Not affiliated with, or endorsed by, the MTO, DriveTest or ServiceOntario. Questions and sign drawings are original.

## License

MIT
