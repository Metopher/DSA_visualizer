"""
app.py - the Flask server.

It has one endpoint:
    POST /api/trace   {code, args, expected}  ->  {func, steps, result, passed, ...}

The user's code is run by tracer.py in a separate process with a time limit,
so a crash or infinite loop can't freeze this server.
"""

import json
import subprocess
import sys
from pathlib import Path

from flask import Flask, jsonify, request

app = Flask(__name__)

TRACER_FILE = Path(__file__).parent / "tracer.py"
TIMEOUT_SECONDS = 5


@app.post("/api/trace")
def trace():
    data = request.get_json(silent=True) or {}
    code = data.get("code", "")
    args = data.get("args", "")
    expected = data.get("expected", "")

    # Check the request before running anything
    if not isinstance(code, str) or not code.strip():
        return jsonify(error="Write some code first."), 400
    if not isinstance(args, str) or not isinstance(expected, str):
        return jsonify(error="Arguments and expected output must be text."), 400

    job = json.dumps({"code": code, "args": args, "expected": expected})

    try:
        result = subprocess.run(
            [sys.executable, str(TRACER_FILE)],
            input=job,
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SECONDS,
        )
    except subprocess.TimeoutExpired:
        return jsonify(error=f"Your code ran longer than {TIMEOUT_SECONDS} seconds and was stopped."), 408

    try:
        data = json.loads(result.stdout)
    except ValueError:
        # The tracer crashed or its output was cut off (for example, the process ran out of memory)
        return jsonify(error="Something went wrong while tracing your code.", details=result.stderr[-1000:]), 500

    return jsonify(data)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
