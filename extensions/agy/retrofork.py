#!/usr/bin/env python3
"""Hook on each prompt of agy. `/retrofork [<focus>]` forks the conversation into a pane beside it, where the retro
skill runs. The hook denies that prompt, so the model of this conversation never sees it."""

import json
import re
import subprocess
import sys


def fork(conversation, cwd):
    """Copies the conversation and returns the ID of the copy. Only the ACP server of agy forks without a terminal."""
    requests = [
        ("initialize", {"protocolVersion": 1, "clientCapabilities": {}}),
        ("session/fork", {"sessionId": conversation, "cwd": cwd, "mcpServers": []}),
    ]
    with subprocess.Popen(["agy", "acp"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, cwd=cwd) as server:
        assert server.stdin and server.stdout
        for number, (method, params) in enumerate(requests):
            print(
                json.dumps({"jsonrpc": "2.0", "id": number, "method": method, "params": params}),
                file=server.stdin,
                flush=True,
            )
            # The server also sends notifications, which have no ID.
            reply = next((m for m in map(json.loads, server.stdout) if m.get("id") == number), {})
            if "result" not in reply:
                raise RuntimeError(reply.get("error", {}).get("message", "agy acp gave no answer"))
        server.stdin.close()
    return reply["result"]["sessionId"]


def retrofork(event, focus):
    """Opens the fork in a pane and returns the line to show."""
    try:
        copy = fork(event["session_id"], event["cwd"])
        # The log of the copy starts at the fork, so the retro gets the ID of the original.
        retro = f"/retro {event['session_id']} {focus}".strip()
        command = ["agy", "--conversation", copy, "--prompt-interactive", retro]
        subprocess.run(["mux", "side", "--", *command], cwd=event["cwd"], capture_output=True, text=True, check=True)
    except subprocess.CalledProcessError as error:
        return f"/retrofork: {error.stderr.strip() or error}"
    except (OSError, RuntimeError) as error:
        return f"/retrofork: {error}"
    return "the retro runs in the pane beside this one"


event = json.load(sys.stdin)
if command := re.fullmatch(r"/retrofork(?:\s+(.*))?", event["prompt"].strip(), re.DOTALL):
    print(json.dumps({"decision": "deny", "reason": retrofork(event, command[1] or "")}))
