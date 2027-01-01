"""Run the integration in real, throwaway Home Assistant servers on localhost.

python tests/test_install.py [--new PATH] [--old PATH] [--model FILE] [--edits FILE]
Each scenario has its own configuration directory and port. No existing installation is touched.
"""
import argparse
import asyncio
import json
import os
import re
from pathlib import Path
import shutil
import socket
import sys
import tempfile
import traceback

import aiohttp

ROOT = Path(__file__).parent.parent / "custom_components" / "harmony_3d"
VERSION = json.loads((ROOT / "manifest.json").read_text())["version"]
CLIENT = "http://127.0.0.1/"
PLAN = json.loads((ROOT / "example.json").read_text())
FURNITURE = {"floor": "Demo", "type": "bed", "x": 100, "z": 120, "turn": 90, "w": 180, "d": 200}
EDITS = {"rooms": {"Demo|Studio": {"wallColor": "#aabbcc", "extra": ["light.studio"]}}, "items": [FURNITURE]}


class Server:
    def __init__(self, component, name):
        self.dir = Path(tempfile.mkdtemp(prefix=f"harmony-{name}-"))
        self.name, self.process, self.tokens = name, None, {}
        with socket.socket() as probe:
            probe.bind(("127.0.0.1", 0))
            self.port = probe.getsockname()[1]
        self.url = f"http://127.0.0.1:{self.port}"
        (self.dir / "configuration.yaml").write_text(
            f"http:\n  server_host: 127.0.0.1\n  server_port: {self.port}\n"
            "frontend:\nconfig:\nwebsocket_api:\nfile_upload:\n"
            "homeassistant:\n  name: Test\n  latitude: 50\n  longitude: 10\n")
        self.install(component)

    async def __aenter__(self):
        self.session = aiohttp.ClientSession()
        return self

    async def __aexit__(self, *_):
        await self.stop()
        await self.session.close()
        shutil.rmtree(self.dir)

    def install(self, component):
        """Replace the whole folder, as HACS does on download and update."""
        target = self.dir / "custom_components" / "harmony_3d"
        if target.exists():
            shutil.rmtree(target)
        shutil.copytree(component, target, ignore=shutil.ignore_patterns("__pycache__"))

    def storage(self, key):
        return self.dir / ".storage" / f"harmony_3d.{key}"

    async def start(self):
        # Uploads share one folder below the temp directory, cleared on every start.
        temp = self.dir / "tmp"
        temp.mkdir(exist_ok=True)
        with (self.dir / "output.log").open("ab") as log:
            self.process = await asyncio.create_subprocess_exec(
                sys.executable, "-m", "homeassistant", "--config", str(self.dir),
                # Python would otherwise import custom_components from the caller's directory.
                stdout=log, stderr=log, cwd=self.dir, env={**os.environ, "TMPDIR": str(temp)})
        for _ in range(240):
            if self.process.returncode is not None:
                raise AssertionError((self.dir / "output.log").read_text()[-3000:])
            try:
                if self.tokens:
                    if (await self.ws("admin", {"type": "get_config"}))["result"]["state"] == "RUNNING":
                        return
                else:
                    # Home Assistant drops this route once onboarding is complete.
                    async with self.session.get(self.url + "/api/onboarding") as response:
                        if response.status == 200:
                            return
            except aiohttp.ClientError:
                pass
            await asyncio.sleep(0.25)
        raise AssertionError("Home Assistant did not start")

    async def running(self):
        """Wait until startup is complete. Earlier termination skips the final storage writes."""
        for _ in range(240):
            if (await self.ok("admin", {"type": "get_config"}))["state"] == "RUNNING":
                return
            await asyncio.sleep(0.25)
        raise AssertionError("Home Assistant did not finish starting")

    async def stop(self):
        if self.process and self.process.returncode is None:
            self.process.terminate()
            try:
                await asyncio.wait_for(self.process.wait(), 45)
            except TimeoutError:
                self.process.kill()
                await self.process.wait()

    async def restart(self):
        await self.stop()
        await self.start()

    async def rest(self, method, path, user="admin", status=200, **kwargs):
        headers = {"Authorization": "Bearer " + self.tokens[user]["access_token"]} if user else {}
        async with self.session.request(method, self.url + path, headers=headers, **kwargs) as response:
            text = await response.text()
            assert response.status == status, (path, response.status, text[:300])
            return json.loads(text) if text and "json" in response.content_type else text

    async def token(self, code):
        return await self.rest("POST", "/auth/token", None, data={
            "grant_type": "authorization_code", "code": code, "client_id": CLIENT})

    async def ws(self, user, message):
        async with self.session.ws_connect(self.url + "/api/websocket", max_msg_size=0) as ws:
            await ws.receive_json()
            await ws.send_json({"type": "auth", "access_token": self.tokens[user]["access_token"]})
            assert (await ws.receive_json())["type"] == "auth_ok"
            await ws.send_json({"id": 1, **message})
            return await ws.receive_json()

    async def ok(self, user, message):
        reply = await self.ws(user, message)
        assert reply["success"], reply
        return reply["result"]

    async def setup_users(self):
        reply = await self.rest("POST", "/api/onboarding/users", None, json={
            "client_id": CLIENT, "name": "Admin", "username": "admin", "password": "local-test", "language": "en"})
        self.tokens["admin"] = await self.token(reply["auth_code"])
        await self.rest("POST", "/api/onboarding/core_config")
        await self.rest("POST", "/api/onboarding/analytics")
        await self.rest("POST", "/api/onboarding/integration",
                        json={"client_id": CLIENT, "redirect_uri": CLIENT})
        user = (await self.ok("admin", {"type": "config/auth/create", "name": "Guest",
                                         "group_ids": ["system-users"]}))["user"]
        await self.ok("admin", {"type": "config/auth_provider/homeassistant/create",
                                "user_id": user["id"], "username": "guest", "password": "local-test"})
        flow = await self.rest("POST", "/auth/login_flow", None, json={
            "client_id": CLIENT, "handler": ["homeassistant", None], "redirect_uri": CLIENT})
        flow = await self.rest("POST", "/auth/login_flow/" + flow["flow_id"], None, json={
            "client_id": CLIENT, "username": "guest", "password": "local-test"})
        self.tokens["guest"] = await self.token(flow["result"])
        await self.running()

    async def add(self):
        path = "/api/config/config_entries/flow"
        flow = await self.rest("POST", path, json={"handler": "harmony_3d"})
        result = await self.rest("POST", f"{path}/{flow['flow_id']}", json={})
        assert result["type"] == "create_entry", result

    async def entry(self):
        entries = await self.rest("GET", "/api/config/config_entries/entry?domain=harmony_3d")
        assert len(entries) == 1, entries
        return entries[0]

    async def panel(self, user="admin"):
        return (await self.ok(user, {"type": "get_panels"})).get("harmony-3d")

    async def options(self, *answers, upload=None):
        path = "/api/config/config_entries/options/flow"
        flow = await self.rest("POST", path, json={"handler": (await self.entry())["entry_id"]})
        for answer in answers:
            if upload is not None:
                form = aiohttp.FormData()
                form.add_field("file", json.dumps(upload), filename="model.json", content_type="application/json")
                answer = {**answer, "model": (await self.rest("POST", "/api/file_upload", data=form))["file_id"]}
                upload = None
            flow = await self.rest("POST", f"{path}/{flow['flow_id']}", json=answer)
        return flow

    async def wait_plan(self, floors):
        for _ in range(60):
            panel = await self.panel()
            if panel and panel["config"]["floors"] == floors:
                return
            await asyncio.sleep(0.25)
        raise AssertionError("The panel did not switch to the expected model")

    def errors(self):
        lines = (self.dir / "output.log").read_text().splitlines()
        return [line for line in lines if "harmony_3d" in line and (" ERROR " in line or "Traceback" in line)]


def content(data):
    return {key: data[key] for key in ("rooms", "items")}


async def fresh(options):
    """Install, first setup, permissions, saving, restart, model switch and rollback."""
    async with Server(ROOT, "fresh") as ha:
        await ha.start()
        await ha.setup_users()
        assert await ha.panel() is None
        await ha.add()
        for user in ("admin", "guest"):
            panel = await ha.panel(user)
            assert panel["config"]["floors"] == PLAN and not panel["require_admin"], panel
        module = panel["config"]["_panel_custom"]["module_url"]
        assert module.endswith("panel.js?v=" + VERSION), module
        for name in ("panel.js", "editor.js", "language.js", "three.js"):
            served = await ha.rest("GET", f"/harmony_3d_assets/{name}?v={VERSION}", None)
            assert served == (ROOT / "frontend" / name).read_text(), name
            if name == "panel.js":
                # A stale version here would mix cached and new files after an update.
                assert set(re.findall(r"\.js\?v=([^']+)'", served)) == {VERSION}
        await ha.rest("GET", "/harmony_3d_assets/example.json", None, status=404)
        assert (await ha.ok("guest", {"type": "harmony_3d/edits/get"}))["revision"] == 0
        for kind in ("save", "preview"):
            message = {"type": "harmony_3d/edits/" + kind, **EDITS, **({"revision": 0} if kind == "save" else {})}
            assert (await ha.ws("guest", message))["error"]["code"] == "unauthorized"
        entry = await ha.entry()
        await ha.rest("POST", "/api/config/config_entries/options/flow", "guest",
                      status=401, json={"handler": entry["entry_id"]})
        save = {"type": "harmony_3d/edits/save", "revision": 0, **EDITS}
        saved = await ha.ok("admin", save)
        assert (await ha.ws("admin", save))["error"]["code"] == "conflict"
        await ha.restart()
        assert await ha.ok("guest", {"type": "harmony_3d/edits/get"}) == saved
        # A backup is checked first and then saved with the revision from that check.
        emptied = await ha.ok("admin", {"type": "harmony_3d/edits/save",
                                        "revision": saved["revision"], "rooms": {}, "items": []})
        preview = await ha.ok("admin", {"type": "harmony_3d/edits/preview", **content(saved)})
        assert content(preview) == content(saved) and preview["revision"] == emptied["revision"], preview
        assert content(await ha.ok("admin", {"type": "harmony_3d/edits/get"})) == {"rooms": {}, "items": []}
        saved = await ha.ok("admin", {"type": "harmony_3d/edits/save",
                                      "revision": preview["revision"], **content(preview)})
        await ha.restart()
        assert await ha.ok("guest", {"type": "harmony_3d/edits/get"}) == saved
        other = [{"name": "Demo", "rooms": [PLAN[0]["rooms"][0]]}]
        review = await ha.options({}, upload=other)
        assert review["step_id"] == "review", review
        assert await ha.panel() == panel
        done = await ha.options({}, {"confirm": True}, upload=other)
        assert done["type"] == "create_entry", done
        await ha.wait_plan(other)
        assert content(await ha.ok("admin", {"type": "harmony_3d/edits/get"})) == content(saved)
        await ha.restart()
        await ha.wait_plan(other)
        await ha.options({"rollback": True}, {"confirm": True})
        await ha.wait_plan(PLAN)
        assert not ha.errors(), ha.errors()


async def update(options):
    """Replace an old release that already holds a model and furnishings."""
    model = json.loads(options.model.read_text()) if options.model else PLAN
    edits = json.loads(options.edits.read_text()) if options.edits else EDITS
    floors = model["floors"] if isinstance(model, dict) else model
    async with Server(options.old, "update") as ha:
        await ha.start()
        await ha.setup_users()
        await ha.add()
        result = await ha.options({}, upload=model)
        if result["type"] == "form":
            # Releases since 0.73.0 ask for confirmation.
            result = await ha.options({}, {"confirm": True}, upload=model)
        assert result["type"] == "create_entry", result
        await ha.wait_plan(floors)
        # A confirmed import already counts as a change.
        revision = (await ha.ok("admin", {"type": "harmony_3d/edits/get"}))["revision"]
        before = await ha.ok("admin", {"type": "harmony_3d/edits/save", "revision": revision, **content(edits)})
        await ha.stop()
        ha.install(ROOT)
        await ha.start()
        assert (await ha.entry())["state"] == "loaded"
        await ha.wait_plan(floors)
        panel = await ha.panel("guest")
        assert panel["config"]["_panel_custom"]["module_url"].endswith("?v=" + VERSION)
        after = await ha.ok("admin", {"type": "harmony_3d/edits/get"})
        assert after == before
        again = await ha.ok("admin", {"type": "harmony_3d/edits/save", **after})
        assert content(again) == content(before)
        print(f"  update kept {len(after['rooms'])} rooms and {len(after['items'])} items")
        assert not ha.errors(), ha.errors()


async def damaged(options):
    """Broken files must not block Home Assistant, lose data or prevent a repair."""
    async with Server(ROOT, "damaged") as ha:
        await ha.start()
        await ha.setup_users()
        await ha.add()
        await ha.ok("admin", {"type": "harmony_3d/edits/save", "revision": 0, **EDITS})
        await ha.options({}, {"confirm": True}, upload=PLAN)
        await ha.wait_plan(PLAN)
        await ha.stop()
        good = ha.storage("model").read_text()
        failures = []

        async def case(name, state, write, reason="", repair=True):
            try:
                write()
                await ha.start()
                entry = await ha.entry()
                assert entry["state"] == state, (entry["state"], entry["reason"], ha.errors()[-2:])
                assert reason in (entry["reason"] or ""), entry["reason"]
                print("  damaged:", name, "→", entry["state"], "·", entry["reason"])
                if not repair:
                    stored = ha.storage("model").read_text()
                    assert (await ha.options())["reason"] == "unknown_format"
                    assert ha.storage("model").read_text() == stored
                elif state != "loaded":
                    # Uploading a valid model must be a way out.
                    result = await ha.options({}, {"confirm": True}, upload=PLAN)
                    assert result["type"] == "create_entry", result
                    await ha.wait_plan(PLAN)
            except AssertionError as error:
                traceback.print_exception(error)
                failures.append(name)
            finally:
                await ha.stop()

        def broken_model():
            data = json.loads(good)
            data["data"]["model"]["floors"][0]["rooms"][0]["points"] = "broken"
            ha.storage("model").write_text(json.dumps(data))

        def newer_format():
            data = json.loads(good)
            data["data"]["migration_version"] = 2
            ha.storage("model").write_text(json.dumps(data))

        def local(text):
            def write():
                ha.storage("model").unlink(missing_ok=True)
                (ha.dir / "harmony_3d.json").write_text(text)
            return write

        await case("invalid stored model", "setup_error", broken_model, "model is invalid")
        await case("unknown storage format", "setup_error", newer_format, "unknown format", repair=False)
        await case("local plan is no JSON", "setup_error", local("{"), "harmony_3d.json")
        await case("local plan has no rooms", "setup_error", local('[{"name": "Demo"}]'), "harmony_3d.json")
        await case("valid local plan", "loaded", local(json.dumps(PLAN)))
        assert not failures, failures


async def main():
    global ROOT, VERSION
    parser = argparse.ArgumentParser()
    parser.add_argument("--new", type=Path, default=ROOT, help="harmony_3d folder to test, such as a published release")
    parser.add_argument("--old", type=Path, help="harmony_3d folder of an older release")
    parser.add_argument("--model", type=Path, help="model to install before the update")
    parser.add_argument("--edits", type=Path, help="furnishings to save before the update")
    options = parser.parse_args()
    ROOT = options.new
    VERSION = json.loads((ROOT / "manifest.json").read_text())["version"]
    scenarios = [fresh, damaged] + ([update] if options.old else [])
    results = await asyncio.gather(*(run(options) for run in scenarios), return_exceptions=True)
    for run, result in zip(scenarios, results):
        print("ok  " if result is None else "FAIL", run.__name__, "" if result is None else repr(result))
        if result is not None:
            traceback.print_exception(result)
    if not options.old:
        print("skip update (pass --old)")
    sys.exit(any(result is not None for result in results))


if __name__ == "__main__":
    asyncio.run(main())
