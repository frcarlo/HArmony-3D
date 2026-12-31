"""Exercise the actual HA validators and revision lock against in-memory storage."""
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
    async def test_preview_and_restore(self):
        store = AsyncMock()
        store.async_load.return_value = {"revision": 7, "rooms": {}, "items": []}
        handlers = {}
        connection = Mock()

        def register():
            with (
                patch.object(edits, "Store", return_value=store),
                patch.object(edits.websocket_api, "async_register_command",
                             lambda _, fn: handlers.update({fn.__name__: fn})),
                patch.object(edits.websocket_api, "async_response", lambda fn: fn),
                patch.object(edits.websocket_api, "require_admin", lambda fn: fn),
            ):
                edits.async_register(None)

        register()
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
        store.async_load.return_value = store.async_save.await_args.args[0]
        register()
        await handlers["get"](None, connection, {"id": 2})
        restored = connection.send_result.call_args.args[1]
        self.assertEqual(restored, {"revision": 8, "rooms": data["rooms"], "items": data["items"]})
        await handlers["save"](None, connection, dict(data, revision=7, items=[]))
        self.assertEqual(connection.send_error.call_args.args[1], "conflict")
        store.async_save.assert_awaited_once()


if __name__ == "__main__":
    unittest.main()
