"""Checks for how long a Claude answer may take (engine.py): a reply that keeps streaming is never cut off by the
idle limit, a reply that goes silent is, and the overall cap still stops one that never ends. A plain script:

    python tests/test_engine_timeout.py

No Claude process is started: the chat's client is a fake that streams scripted events, and the limits are scaled
down to fractions of a second.
"""
import asyncio, sys, time
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO))     # the modules under test live in the repo root

import engine
from claude_agent_sdk import ResultMessage, StreamEvent

FAILED = []


def check(name, ok, detail=""):
    print(("ok   " if ok else "FAIL ") + name + (f"  ({detail})" if detail and not ok else ""))
    if not ok:
        FAILED.append(name)


def delta(text):
    return StreamEvent(uuid="u", session_id="s", event={"type": "content_block_delta", "index": 0,
                                                         "delta": {"type": "text_delta", "text": text}})


def result(text):
    return ResultMessage(subtype="success", duration_ms=1, duration_api_ms=1, is_error=False, num_turns=1,
                         session_id="sess-1", total_cost_usd=0.0, usage={}, result=text)


class FakeClient:
    """Streams `script`: a list of (seconds to wait first, message)."""
    def __init__(self, script):
        self.script = script

    async def query(self, prompt):
        pass

    async def receive_response(self):
        for wait, msg in self.script:
            await asyncio.sleep(wait)
            yield msg

    async def disconnect(self):
        pass


def ask(script, key):
    """One chat turn against a fake client. Returns (reply or the EngineError, seconds taken, log lines)."""
    async def fake_open(k, *a, **kw):
        c = engine._Chat(FakeClient(script), "sig", engine.ZERO_TOTALS)
        engine._CHATS[k] = c
        return c

    lines = []
    old = engine._open
    engine._open = fake_open
    t0 = time.time()
    try:
        out = engine.run(REPO, "system", "question", model="m", chat_key=key, log=lines.append, label="chat:ask")
    except engine.EngineError as e:
        out = e
    finally:
        engine._open = old
    return out, time.time() - t0, lines


def main():
    if not engine.SDK:
        print("claude-agent-sdk isn't installed: nothing to check")
        return 1
    check("the overall cap is at least 20 minutes", engine.TIMEOUT >= 1200, f"TIMEOUT={engine.TIMEOUT}")
    check("the idle limit is shorter than the cap", 0 < engine.IDLE_LIMIT < engine.TIMEOUT,
          f"IDLE_LIMIT={getattr(engine, 'IDLE_LIMIT', None)}")

    engine.IDLE_LIMIT, engine.TIMEOUT, engine.QUEUE_TIMEOUT = 0.5, 3.0, 1.0

    # 1. Streams for 2 s (four times the idle limit), never quiet for long: it finishes.
    steady = [(0.2, delta("x"))] * 10 + [(0.1, result("all of it"))]
    out, took, lines = ask(steady, ("c", "steady"))
    check("a reply that keeps streaming past the idle limit finishes", isinstance(out, dict) and out["text"] == "all of it",
          repr(out))
    check("its log line records the longest quiet gap", any(" quiet=" in l for l in lines), lines)

    # 2. Goes silent after its first words: stopped at the idle limit, long before the cap.
    silent = [(0.1, delta("first words")), (10, result("never"))]
    out, took, lines = ask(silent, ("c", "silent"))
    check("a reply that goes silent fails", isinstance(out, engine.EngineError), repr(out))
    check("it fails at the idle limit, not the cap", took < 2.0, f"took {took:.2f}s")
    check("it says Claude stopped responding", "stopped responding" in str(out), str(out))
    check("the silence is logged", any("idle" in l for l in lines), lines)

    # 3. Streams forever: the overall cap still ends it.
    endless = [(0.2, delta("x"))] * 100
    out, took, lines = ask(endless, ("c", "endless"))
    check("a reply that never ends hits the cap", isinstance(out, engine.EngineError) and "too long" in str(out),
          repr(out))
    check("it stops at the cap", 2.5 < took < 5.0, f"took {took:.2f}s")
    check("the cap is logged", any("timed out" in l for l in lines), lines)

    print(f"\n{len(FAILED)} failed" if FAILED else "\nall passed")
    return 1 if FAILED else 0


if __name__ == "__main__":
    sys.exit(main())
