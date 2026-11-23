"""
Runs every case in cases.py through the Flask app and checks the results.

    cd backend
    python tests/run_tests.py

Add a case to cases.py whenever you find something that breaks.
"""
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))  # backend/
sys.path.insert(0, HERE)                   # backend/tests/

from app import app      # noqa: E402
from cases import CASES  # noqa: E402

client = app.test_client()
failures = []
start = time.time()

for c in CASES:
    res = client.post("/api/trace", json={"code": c["code"], "args": c["args"], "expected": c["expected"]})
    data = res.get_json(silent=True)
    problems = []

    if data is None:
        problems.append(f"response is not JSON (status {res.status_code})")
    elif "steps" not in data:
        problems.append(f"HTTP {res.status_code}: {data.get('error')} {data.get('details', '')[-300:]}")
    else:
        last = data["steps"][-1] if data["steps"] else {}
        message = last.get("message", "") if last.get("error") else ""
        want = c["want"]
        if "mode" in want and data.get("mode") != want["mode"]:
            problems.append(f"mode is {data.get('mode')}, wanted {want['mode']}")
        if "finished" in want and data.get("finished") != want["finished"]:
            problems.append(f"finished is {data.get('finished')}, wanted {want['finished']} ({message})")
        if "passed" in want and data.get("passed") != want["passed"]:
            problems.append(f"passed is {data.get('passed')}, wanted {want['passed']} ({message})")
        if "error" in want and want["error"].lower() not in message.lower():
            problems.append(f"error {message!r} doesn't mention {want['error']!r}")
        if "guessed" in want and want["guessed"] not in data.get("guessed_args", ""):
            problems.append(f"guessed {data.get('guessed_args')!r}, wanted it to contain {want['guessed']!r}")
        if "stdout" in want and want["stdout"] not in data.get("stdout", ""):
            problems.append(f"output {data.get('stdout', '')[:80]!r} doesn't contain {want['stdout']!r}")
        if "note" in want and want["note"] not in (data.get("note") or ""):
            problems.append(f"note {data.get('note')!r} doesn't mention {want['note']!r}")
        if not data["steps"]:
            problems.append("no steps recorded")

    if problems:
        failures.append((c["name"], problems))

print(f"{len(CASES)} cases in {time.time() - start:.0f}s, {len(failures)} failing")
for name, problems in failures:
    print(f"\nFAIL  {name}")
    for p in problems:
        print(f"      {p}")
sys.exit(1 if failures else 0)
