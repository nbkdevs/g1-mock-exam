# practiceg1test/g1-mock-exam

Build and score Ontario G1-style mock exams in PHP or from the terminal. Each full exam has 40 questions, 20 on road signs and 20 on the rules of the road, drawn from an original bank of 120 questions. Results give section scores and a total against the 80% mark, a study-advice band and missed questions.

More mock exams: [G1 mock test](https://practiceg1test.com/g1-mock-test/).

## Install

```bash
composer require practiceg1test/g1-mock-exam
```

## Library

```php
use PracticeG1Test\G1MockExam\MockExam;

$exam = MockExam::buildExam('full', null, 42);   // 'full' | 'signs' | 'rules'
$answers = array_map(fn ($q) => $q['answer'], $exam);
$result = MockExam::score($exam, $answers);
echo MockExam::formatResult($result);

MockExam::band(85.0);   // study-advice band
```

## CLI

```bash
vendor/bin/g1-mock-exam                  # interactive 40-question exam
vendor/bin/g1-mock-exam --mode signs     # 20 road sign questions
vendor/bin/g1-mock-exam --seed 42 --score answers.json
vendor/bin/g1-mock-exam --list           # topics
```

During the exam: A–D (or 1–4) to answer, S to skip, B to go back, Q to submit.

## Links

- Source and web app: https://github.com/nbkdevs/g1-mock-exam
- Companion: [G1 Study Planner](https://github.com/nbkdevs/g1-study-planner)

Study aid only. Not affiliated with, or endorsed by, the MTO, DriveTest or ServiceOntario. Questions and sign drawings are original.

MIT License.
