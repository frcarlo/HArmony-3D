"""Exercise the actual HA validators and revision lock against in-memory storage."""
import copy
import importlib.util
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, Mock, patch

import homeassistant  # Load the HA package before its WebSocket helpers.

spec = importlib.util.spec_from_file_location(
    "edits", Path(__file__).resolve().parents[1] / "custom_components/harmony_3d/edits.py"
)
edits = importlib.util.module_from_spec(spec)
spec.loader.exec_module(edits)


class BackupTest(unittest.IsolatedAsyncioTestCase):
    def register(self, files):
        store = AsyncMock()
        store.async_load.side_effect = lambda: copy.deepcopy(files.get(edits.KEY))
        store.async_save.side_effect = lambda data: files.update({edits.KEY: copy.deepcopy(data)})
        handlers = {}
        store_options = []

        def make_store(*args, **kwargs):
            store_options.append((args, kwargs))
            return store

        with (
            patch.object(edits, "Store", side_effect=make_store),
            patch.object(edits.websocket_api, "async_register_command",
                         lambda _, fn: handlers.update({fn.__name__: fn})),
            patch.object(edits.websocket_api, "async_response", lambda fn: fn),
            patch.object(edits.websocket_api, "require_admin", lambda fn: fn),
        ):
            manager = edits.async_register(None)
        return manager, store, handlers, store_options

    async def test_preview_and_restore(self):
        files = {edits.KEY: {"revision": 7, "rooms": {}, "items": []}}
        connection = Mock()
        _, store, handlers, store_options = self.register(files)
        self.assertTrue(all(kwargs.get("atomic_writes") is True for _, kwargs in store_options))

        data = {
            "id": 1,
            "rooms": {"Demo|Studio": {"flooring": "oak", "extra": ["sensor.studio"]}},
            "items": [{
                "type": "sofa", "floor": "Demo", "x": 180, "z": 200, "w": 160,
                "d": 80, "turn": 90, "surfaces": {"#8397a0": ["#baba00", "fabric"]},
            }],
        }
        await handlers["preview"](None, connection, data)
        preview = connection.send_result.call_args.args[1]
        self.assertEqual(preview["revision"], 7)
        for key in ("rooms", "items"):
            self.assertEqual(preview[key], data[key])
        invalid = dict(data, items=[dict(data["items"][0], w=-1)])
        await handlers["preview"](None, connection, invalid)
        connection.send_error.assert_called_once()
        await handlers["save"](None, connection, dict(invalid, revision=7))
        store.async_save.assert_not_awaited()

        await handlers["save"](None, connection, dict(data, revision=preview["revision"]))
        store.async_save.assert_awaited_once()
        _, _, handlers, _ = self.register(files)
        await handlers["get"](None, connection, {"id": 2})
        restored = connection.send_result.call_args.args[1]
        self.assertEqual(restored, {"revision": 8, "rooms": data["rooms"], "items": data["items"]})
        await handlers["save"](None, connection, dict(data, revision=7, items=[]))
        self.assertEqual(connection.send_error.call_args.args[1], "conflict")
        self.assertEqual(files[edits.KEY]["revision"], 8)

    async def test_save_verifies_persistence(self):
        original = {"revision": 3, "rooms": {"Demo|Studio": {"flooring": "oak"}}, "items": []}
        files = {edits.KEY: copy.deepcopy(original)}
        connection = Mock()
        manager, store, handlers, _ = self.register(files)
        payload = {"id": 1, "revision": 3, "rooms": {}, "items": []}

        # Simulate HA Store logging a write error without raising.
        store.async_save.side_effect = None
        await handlers["save"](None, connection, payload)
        self.assertEqual(connection.send_error.call_args.args[1], "storage_failed")
        self.assertEqual(manager.data, original)
        self.assertEqual(files[edits.KEY], original)

        store.async_save.side_effect = OSError("disk full")
        await handlers["save"](None, connection, dict(payload, id=2))
        self.assertEqual(connection.send_error.call_args.args[1], "storage_failed")
        self.assertEqual(manager.data, original)
        self.assertEqual(files[edits.KEY], original)


if __name__ == "__main__":
    unittest.main()
