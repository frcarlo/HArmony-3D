import json
from homeassistant.components.file_upload import process_uploaded_file
from homeassistant.core import callback
from homeassistant.helpers import selector
from .migration import Migration
from .model_import import MAX_BYTES, validate
import voluptuous as vol
from homeassistant import config_entries
from . import DOMAIN

class HarmonyFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")
        if user_input is not None:
            return self.async_create_entry(title="HArmony 3D", data={})
        return self.async_show_form(step_id="user", data_schema=vol.Schema({}))

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        return ModelOptions()


class ModelOptions(config_entries.OptionsFlow):
    async def async_step_init(self, user_input=None):
        store = self.hass.data[DOMAIN]
        if store.unreadable:
            return self.async_abort(reason="unknown_format")
        errors = {}
        if user_input is not None:
            def read_upload():
                with process_uploaded_file(self.hass, user_input["model"]) as path:
                    if path.stat().st_size > MAX_BYTES:
                        raise ValueError
                    return validate(json.loads(path.read_text(encoding="utf-8-sig")))

            try:
                self.rollback = user_input.get("rollback", False)
                if self.rollback == bool(user_input.get("model")):
                    raise ValueError
                if not self.rollback:
                    self.target = await self.hass.async_add_executor_job(read_upload)
                async with store.lock:
                    current = await store.load()
                    self.revision = current["revision"]
                    if self.rollback:
                        previous = store.previous
                        if previous is None:
                            raise ValueError
                        model = previous["model"]
                        self.target = validate(model) if model is not None else None
                        self.changes = previous["edits"]
                    else:
                        self.plan = Migration(
                            # Without a readable plan there is nothing to compare against.
                            store.model or store.active_model or self.target, self.target, current)
            except (ValueError, KeyError, TypeError, OSError, RecursionError, OverflowError):
                errors["base"] = "invalid_model"
            else:
                return await self.async_step_review()
        fields = {vol.Optional("model"): selector.FileSelector(
            selector.FileSelectorConfig(accept=".json")
        )}
        if store.previous:
            fields[vol.Optional("rollback", default=False)] = bool
        return self.async_show_form(step_id="init", errors=errors, data_schema=vol.Schema(fields))

    async def async_step_review(self, user_input=None):
        if self.rollback:
            return await self.async_step_restore(user_input)
        if user_input is not None:
            if user_input.get("repair"):
                return await self.async_step_repair()
            if user_input.get("confirm"):
                self.changes = self.plan.data
                return await self._commit()
        fields = {}
        if self._sources() or self.plan.missing(self.hass.states):
            fields[vol.Optional("repair", default=False)] = bool
        fields[vol.Optional("confirm", default=False)] = bool
        return self.async_show_form(
            step_id="review", data_schema=vol.Schema(fields),
            description_placeholders=self.plan.summary(self.hass.states),
            errors={"base": "confirm_required"} if user_input is not None else {},
        )

    def _sources(self):
        return [room for room in self.plan.unresolved() if self.plan.targets(room)]

    async def async_step_repair(self, user_input=None):
        states = self.hass.states
        errors = {}
        if user_input is not None:
            try:
                if user_input.get("skip"):
                    return await self.async_step_review()
                if user_input.get("room") and not user_input.get("device"):
                    self.plan.move_room(user_input["room"], user_input["target_room"])
                elif user_input.get("device") and not user_input.get("room"):
                    self.plan.move_device(user_input["device"], user_input["target_device"], states)
                else:
                    raise ValueError
            except (ValueError, KeyError, TypeError):
                errors["base"] = "invalid_pair"
            else:
                return await self.async_step_review()
        fields = {}
        if sources := self._sources():
            targets = sorted({target for old in sources for target in self.plan.targets(old)})
            fields[vol.Optional("room")] = vol.In(sources)
            fields[vol.Optional("target_room")] = vol.In(targets)
        if missing := self.plan.missing(states):
            fields[vol.Optional("device")] = vol.In(missing)
            fields[vol.Optional("target_device")] = selector.EntitySelector()
        fields[vol.Optional("skip", default=False)] = bool
        return self.async_show_form(step_id="repair", errors=errors, data_schema=vol.Schema(fields))

    async def async_step_restore(self, user_input=None):
        if user_input is not None and user_input.get("confirm"):
            return await self._commit()
        return self.async_show_form(
            step_id="restore", data_schema=vol.Schema({vol.Required("confirm", default=False): bool}),
            description_placeholders={"rooms": str(len(self.changes["rooms"])),
                                      "items": str(len(self.changes["items"]))},
            errors={"base": "confirm_required"} if user_input is not None else {},
        )

    async def _commit(self):
        store = self.hass.data[DOMAIN]
        try:
            committed = await store.switch(self.target, self.changes, self.revision)
        except (OSError, ValueError, TypeError, KeyError):
            return self.async_abort(reason="storage_failed")
        if not committed:
            return self.async_abort(reason="edit_conflict")
        self.hass.async_create_task(
            self.hass.config_entries.async_reload(self.config_entry.entry_id)
        )
        return self.async_create_entry(title="", data={})
