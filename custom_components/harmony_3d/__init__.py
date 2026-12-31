"""Share the configured floor plan with signed-in panel users."""
import json
from .edits import async_register
from .model_import import validate
from pathlib import Path
from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.exceptions import ConfigEntryError

DOMAIN = "harmony_3d"
ROOT = Path(__file__).parent
URL = "/harmony_3d_assets"

async def async_setup(hass, config):
    await hass.http.async_register_static_paths([
        StaticPathConfig(f"{URL}/{name}", str(ROOT / "frontend" / name), False)
        for name in ("panel.js", "editor.js", "language.js", "three.js")
    ])
    hass.data[DOMAIN] = edits = async_register(hass)
    await edits.load_model()
    return True

async def async_setup_entry(hass, entry):
    def load_plan():
        local = Path(hass.config.path("harmony_3d.json"))
        bundled = ROOT / "plan.json"
        use_model = bundled.is_file() and not local.is_file()
        source = bundled if use_model else local if local.is_file() else ROOT / "example.json"
        result = {"floors": json.loads(source.read_text(encoding="utf-8"))}
        if use_model:
            # Trusted package code only. No paths or scripts from user JSON.
            result["modules"] = {
                name: (ROOT / "model" / name).read_text(encoding="utf-8")
                for name in ("garden.js", "site.js", "living.js", "upper.js", "cellar.js", "interior.js")
            }
        return result

    edits = hass.data[DOMAIN]
    saved = edits.model
    if saved is not None:
        try:
            config = validate(saved)
        except (ValueError, KeyError, TypeError, OverflowError) as error:
            raise ConfigEntryError(
                "Stored HArmony 3D model is invalid; re-import or restore the previous model in Configure."
            ) from error
    else:
        config = await hass.async_add_executor_job(load_plan)
    edits.active_model = config
    await panel_custom.async_register_panel(
        hass, webcomponent_name="harmony-house", frontend_url_path="harmony-3d",
        sidebar_title="HArmony 3D", sidebar_icon="mdi:home-floor-0",
        module_url=f"{URL}/panel.js?v=0.80.0", config=config,
        embed_iframe=False, require_admin=False,
    )
    return True

async def async_unload_entry(hass, entry):
    frontend.async_remove_panel(hass, "harmony-3d")
    return True
