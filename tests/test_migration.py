"""Model switch and rollback with the real options flow and isolated HA storage."""
import copy
import json
import sys
import unittest
from contextlib import nullcontext
from pathlib import Path
from unittest.mock import AsyncMock, Mock, patch

import homeassistant
from homeassistant.exceptions import ConfigEntryError

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from custom_components.harmony_3d import DOMAIN, async_setup_entry, config_flow, edits, model_import
from custom_components.harmony_3d.migration import Migration


class ModelTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.example = ROOT / "custom_components/harmony_3d/example.json"
        self.model = {"floors": json.loads(self.example.read_text())}
        self.model["floors"][0]["rooms"][0]["label"] = "Workshop"
        self.original = {
            "revision": 3,
            "rooms": {"Demo|Workshop": {"flooring": "oak", "extra": ["light.old"]}},
            "items": [{"floor": "Demo", "type": "strip", "height": 10, "entity": "light.old",
                       "x": 80, "z": 80, "w": 120, "d": 5, "turn": 0}],
        }
        self.files = {edits.KEY: copy.deepcopy(self.original), DOMAIN+".model": self.model}
        self.stores = {}
        def storage(hass, key_version, key, **options):
            store = AsyncMock()
            store.async_load.side_effect = lambda: copy.deepcopy(self.files.get(key))
            store.async_save.side_effect = lambda data: self.files.update({key: copy.deepcopy(data)})
            self.stores[key] = store
            return store
        self.enterContext(patch.object(edits, "Store", storage))
        self.enterContext(patch.object(config_flow, "process_uploaded_file", return_value=nullcontext(self.example)))
        self.hass = Mock()
        self.hass.states = {"light.new": object(), "cover.test": object()}
        self.hass.async_add_executor_job = AsyncMock(side_effect=lambda fn: fn())
        self.hass.config_entries.async_get_entry.return_value = Mock(entry_id="entry")
        self.hass.data = {}
        await self.restart()

    async def restart(self):
        self.store = self.hass.data[DOMAIN] = edits.Edits(self.hass)
        await self.store.load_model()
        self.store.active_model = self.store.model

    def flow(self):
        flow = config_flow.ModelOptions()
        flow.hass = self.hass
        flow.handler = "entry"
        return flow

    def test_tree_link(self):
        room = self.original["rooms"]["Demo|Workshop"]
        room["treeLight"] = "switch.tree"
        migration = Migration(self.model, self.model, self.original)
        migration.move_device("switch.tree", "switch.new", {"switch.new": object()})
        self.assertEqual(migration.data["rooms"]["Demo|Workshop"]["treeLight"], "switch.new")
        room["treeLight"] = "light.festive"
        self.assertEqual(edits.validate_edits(self.original["rooms"], [])["rooms"]["Demo|Workshop"], room)
        room["treeLight"] = "sensor.power"
        with self.assertRaises(ValueError):
            edits.validate_edits(self.original["rooms"], [])

    def test_ceiling_lamp_link(self):
        room = self.original["rooms"]["Demo|Workshop"]
        room["ceilingLight"] = "light.ceiling"
        migration = Migration(self.model, self.model, self.original)
        self.assertIn("light.ceiling", migration.missing({}))
        migration.move_device("light.ceiling", "light.new", {"light.new": object()})
        self.assertEqual(migration.data["rooms"]["Demo|Workshop"]["ceilingLight"], "light.new")
        room["ceilingLight"] = "sensor.power"
        with self.assertRaises(ValueError):
            edits.validate_edits(self.original["rooms"], [])

    def test_invalid_coordinates(self):
        room = self.model["floors"][0]["rooms"][0]
        for field in ("x", "y"):
            for value in (True, None, "1", 10**400, float("nan"), float("inf")):
                with self.subTest(field=field, value=value), patch.dict(room, {field: value}):
                    with self.assertRaises(ValueError):
                        model_import.validate(self.model)

    async def test_invalid_saved_model(self):
        del self.store.model["floors"][0]["rooms"][0]["x"]
        with self.assertRaises(ConfigEntryError):
            await async_setup_entry(self.hass, Mock())
        self.hass.async_add_executor_job.assert_not_called()

    async def test_switch_and_restore(self):
        flow = self.flow()
        review = await flow.async_step_init({"model": "upload"})
        self.assertEqual(review["step_id"], "review")
        self.assertEqual(review["description_placeholders"]["missing"], "Demo|Workshop")
        self.assertEqual(review["description_placeholders"]["devices"], "light.old")
        self.assertEqual((await flow.async_step_review({"repair": True}))["step_id"], "repair")
        await flow.async_step_repair({"room": "Demo|Workshop", "target_room": "Demo|Studio"})
        invalid = await flow.async_step_repair({"device": "light.old", "target_device": "cover.test"})
        self.assertEqual(invalid["errors"]["base"], "invalid_pair")
        await flow.async_step_repair({"device": "light.old", "target_device": "light.new"})
        self.assertEqual(await self.store.load(), self.original)
        self.store.model_store.async_save.assert_not_awaited()
        result = await flow.async_step_review({"confirm": True})
        self.assertEqual(result["type"], "create_entry")
        await self.restart()
        after = await self.store.load()
        self.assertEqual(after["rooms"]["Demo|Studio"], {"flooring":"oak", "extra":["light.new"]})
        self.assertEqual(after["items"][0]["entity"], "light.new")
        self.assertEqual(after["revision"], 4)
        self.assertEqual(self.store.model["floors"][0]["rooms"][0]["label"], "Studio")
        # A regular save must take precedence over the import snapshot after restart.
        self.files[edits.KEY] = dict(after, revision=5, items=[])
        await self.restart()
        self.assertEqual((await self.store.load())["items"], [])
        rollback = self.flow()
        self.assertEqual((await rollback.async_step_init({"rollback": True}))["step_id"], "restore")
        await rollback.async_step_restore({"confirm": True})
        await self.restart()
        self.assertEqual(self.store.model, self.model)
        self.assertEqual(await self.store.load(), dict(self.original, revision=6))
        self.assertEqual(self.store.previous["edits"]["revision"], 5)

    async def test_conflict_and_failed_write(self):
        flow = self.flow()
        await flow.async_step_init({"model":"upload"})
        self.store.data = dict(self.original, revision=4)
        result = await flow.async_step_review({"confirm":True})
        self.assertEqual(result["reason"], "edit_conflict")
        self.store.model_store.async_save.assert_not_awaited()
        self.store.model_store.async_save.side_effect = None
        with self.assertRaises(OSError):
            await self.store.switch(flow.target, flow.plan.data, 4)
        self.store.model_store.async_save.side_effect = OSError("disk full")
        with self.assertRaises(OSError):
            await self.store.switch(flow.target, flow.plan.data, 4)
        self.assertEqual(self.store.model, self.model)
        self.assertEqual((await self.store.load())["revision"], 4)

    async def test_inherited_area_requires_explicit_choice(self):
        target = {"floors": json.loads(self.example.read_text())}
        self.model["floors"][0]["rooms"][0]["area"] = "workshop"
        plan = Migration(self.model, target, dict(self.original, rooms={}))
        self.assertEqual(plan.data["rooms"], {})
        plan.move_room("Demo|Workshop", "Demo|Studio")
        self.assertEqual(plan.data["rooms"], {"Demo|Studio": {"area": "workshop"}})
        self.assertEqual(plan.unresolved(), [])

    async def test_unmatched_and_occupied_rooms(self):
        target = {"floors": json.loads(self.example.read_text())}
        target["floors"][0]["rooms"][1]["points"] = self.model["floors"][0]["rooms"][0]["points"]
        plan = Migration(self.model, target, self.original)
        self.assertEqual(len(plan.targets("Demo|Workshop")), 2)
        self.assertEqual(plan.data["rooms"], self.original["rooms"])
        plan.data["rooms"]["Demo|Studio"] = {}
        with self.assertRaises(ValueError):
            plan.move_room("Demo|Workshop", "Demo|Studio")
        self.assertEqual(plan.unresolved(), ["Demo|Workshop"])


if __name__ == "__main__":
    unittest.main()
