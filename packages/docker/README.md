# G1 Mock Exam Simulator (Docker)

Run the Ontario G1 mock exam simulator as a small self-hosted web app. Take a timed 40-question exam (20 road signs, 20 rules) with answers hidden until you submit, then review section scores against the 80% mark and every question with its explanation. A small JSON API is included for building or scoring exams from scripts.

More mock exams: [G1 mock test](https://practiceg1test.com/g1-mock-test/).

## Run

```bash
docker run -p 8080:8080 iamnazzal/g1-mock-exam
# open http://localhost:8080
```

## API

| Endpoint | Description |
|---|---|
| `GET /healthz` | health check |
| `GET /api/exam?mode=full&seed=42` | build an exam (`full`, `signs`, `rules`, optional `count`); answers are included so a client can reveal them after submission |
| `GET /api/questions?section=signs` | the full question bank with answers and explanations (filter by `signs` or `rules`) |
| `POST /api/score` | score `{seed, mode, answers:[...]}` against the exam rebuilt from that seed |

```bash
curl "http://localhost:8080/api/exam?mode=full&seed=42"
```

## Links

- Source: https://github.com/nbkdevs/g1-mock-exam

Study aid only. Not affiliated with, or endorsed by, the MTO, DriveTest or ServiceOntario. Questions and sign drawings are original.

MIT License.
