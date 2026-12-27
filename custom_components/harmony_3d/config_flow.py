import json
from homeassistant.components.file_upload import process_uploaded_file
from homeassistant.core import callback
from homeassistant.helpers import selector
from homeassistant.helpers.storage import Store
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
        errors = {}
        if user_input is not None:
            def read_upload():
                with process_uploaded_file(self.hass, user_input["model"]) as path:
                    if path.stat().st_size > MAX_BYTES:
                        raise ValueError
                    return validate(json.loads(path.read_text(encoding="utf-8-sig")))

            try:
                data = await self.hass.async_add_executor_job(read_upload)
            except (ValueError, KeyError, TypeError, OSError, RecursionError, OverflowError):
                errors["base"] = "invalid_model"
            else:
                await Store(self.hass, 1, DOMAIN + ".model").async_save(data)
                self.hass.async_create_task(
                    self.hass.config_entries.async_reload(self.config_entry.entry_id)
                )
                return self.async_create_entry(title="", data={})
        return self.async_show_form(
            step_id="init", errors=errors,
            data_schema=vol.Schema({
                vol.Required("model"): selector.FileSelector(
                    selector.FileSelectorConfig(accept=".json")
                )
            }),
        )
