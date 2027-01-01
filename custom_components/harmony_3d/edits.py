"""Room assignments and furniture added in the panel, stored apart from the imported model."""
import asyncio
import math
import re

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import callback
from homeassistant.helpers.storage import Store

KEY = "harmony_3d.edits"
AREA = re.compile(r"[a-z0-9_]{1,255}")
ENTITY = re.compile(r"[a-z0-9_]{1,64}\.[a-z0-9_]{1,255}")
MOSAIC = re.compile(r"(?:light|switch)\.[a-z0-9_]{1,255}")
LAMP = re.compile(r"light\.[a-z0-9_]{1,255}")
APPLIANCES = {
    "dishwasher", "washer", "dryer", "stove", "fridge", "freezer",
    "hood", "microwave", "coffee", "robot",
}
STATUS = re.compile(r"(?:sensor|binary_sensor|switch|vacuum|fan|water_heater|select)\.[a-z0-9_]{1,255}")
REMAINING = re.compile(r"sensor\.[a-z0-9_]{1,255}")
CONTACT = re.compile(r"binary_sensor\.[a-z0-9_]{1,255}")
COVER = re.compile(r"cover\.[a-z0-9_]{1,255}")
COLOR = re.compile(r"#[0-9a-f]{6}")
EDGE = re.compile(r"-?[0-9]+(?:\.[0-9]+)?(?:,-?[0-9]+(?:\.[0-9]+)?){3}")
FINISHES = ("original", "plain", "smooth", "wood", "fabric", "metal")
TYPE = re.compile(r"[a-z]{1,24}")


def _text(value, pattern=None, limit=300):
    if not isinstance(value, str) or not 1 <= len(value) <= limit:
        raise ValueError
    if pattern and not pattern.fullmatch(value):
        raise ValueError
    return value


def _number(value, low, high, precision=1):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError
    if not math.isfinite(value) or not low <= value <= high:
        raise ValueError
    return min(high, max(low, round(value, precision)))


def _ids(values, *patterns):
    if not isinstance(values, list) or len(values) > 200:
        raise ValueError
    for value in values:
        if not isinstance(value, str) or not any(p.fullmatch(value) for p in patterns):
            raise ValueError
    return list(dict.fromkeys(values))


def validate_edits(rooms, items):
    """Return a cleaned copy. Raises ValueError for anything the panel would not write itself."""
    if not isinstance(rooms, dict) or len(rooms) > 256:
        raise ValueError
    if not isinstance(items, list) or len(items) > 500:
        raise ValueError
    result = {"rooms": {}, "items": []}
    origins = set()
    group_settings = {}
    part_count = 0
    for key, room in rooms.items():
        if key == "@garden":
            if not isinstance(room, dict) or set(room) != {"lights"}:
                raise ValueError
            lights = room["lights"]
            if not isinstance(lights, dict) or set(lights) - {"entrance", "terrace", "path", "beds"}:
                raise ValueError
            result["rooms"][key] = {"lights": {zone: _text(entity, LAMP) for zone, entity in lights.items()}}
            continue
        if not isinstance(room, dict) or set(room) - {"area", "extra", "hide", "skylight", "treeLight", "ceilingLight", "wallColor", "flooring", "accents", "wallNames", "entryView", "entryFrame"}:
            raise ValueError
        clean = {}
        if "entryView" in room:
            entry = _text(room["entryView"], limit=105)
            kind, _, target = entry.partition(":")
            if kind == "wall":
                _text(target, EDGE, 100)
            elif kind != "view" or not target.strip() or not target.isprintable():
                raise ValueError
            clean["entryView"] = entry
        if "entryFrame" in room:
            frame = room["entryFrame"]
            if "entryView" not in clean or not isinstance(frame, dict) or set(frame) - {"height"} != {"angle", "pitch", "zoom"}:
                raise ValueError
            clean["entryFrame"] = {
                "angle": _number(frame["angle"], -math.pi, math.pi, 6),
                "pitch": _number(frame["pitch"], -math.pi / 2, math.pi / 2, 6),
                "zoom": _number(frame["zoom"], 0.1, 10, 4),
            }
            if "height" in frame:
                clean["entryFrame"]["height"] = _number(frame["height"], 5, 200)
        if "wallColor" in room:
            clean["wallColor"] = _text(room["wallColor"], COLOR)
        if "wallNames" in room:
            names = room["wallNames"]
            if not isinstance(names, dict) or not 1 <= len(names) <= 128:
                raise ValueError
            clean["wallNames"] = {}
            for edge, value in names.items():
                name = _text(value, limit=32).strip()
                if not name or not name.isprintable():
                    raise ValueError
                clean["wallNames"][_text(edge, EDGE, 100)] = name
        if "accents" in room:
            accents = room["accents"]
            if not isinstance(accents, dict) or not 1 <= len(accents) <= 128:
                raise ValueError
            clean["accents"] = {
                _text(edge, EDGE, 100): _text(color, COLOR) for edge, color in accents.items()
            }
        if "flooring" in room:
            if room["flooring"] not in ("oak", "ash", "tile", "stone"):
                raise ValueError
            clean["flooring"] = room["flooring"]
        if "treeLight" in room:
            clean["treeLight"] = _text(room["treeLight"], MOSAIC)
        if "ceilingLight" in room:
            clean["ceilingLight"] = _text(room["ceilingLight"], MOSAIC)
        if "skylight" in room:
            clean["skylight"] = "" if room["skylight"] == "" else _text(room["skylight"], CONTACT)
        if "area" in room:
            clean["area"] = "" if room["area"] == "" else _text(room["area"], AREA)
        if "extra" in room:
            clean["extra"] = _ids(room["extra"], AREA, ENTITY)
        if "hide" in room:
            clean["hide"] = _ids(room["hide"], ENTITY)
        result["rooms"][_text(key)] = clean
    for item in items:
        # "from" and "gone" belong to furniture of the imported model that was moved or removed.
        if not isinstance(item, dict) or set(item) - {"floor", "type", "x", "z", "turn", "w", "d", "entity", "from", "gone", "status", "remaining", "contact", "cover", "right", "height", "pattern", "parts", "group", "locked", "name", "groupName", "surfaces"}:
            raise ValueError
        clean = {
            "floor": _text(item.get("floor")),
            "type": _text(item.get("type"), TYPE),
            "x": _number(item.get("x"), -100000, 100000),
            "z": _number(item.get("z"), -100000, 100000),
            "turn": _number(item.get("turn"), 0, 360),
            "w": _number(item.get("w"), 5, 1000),
            "d": _number(item.get("d"), 5, 1000),
        }
        if "surfaces" in item:
            surfaces = item["surfaces"]
            if not isinstance(surfaces, dict) or not 1 <= len(surfaces) <= 32:
                raise ValueError
            clean["surfaces"] = {}
            for base, style in surfaces.items():
                if not isinstance(style, list) or len(style) != 2 or style[1] not in FINISHES:
                    raise ValueError
                clean["surfaces"][_text(base, COLOR)] = [_text(style[0], COLOR), style[1]]
        if "groupName" in item and "group" not in item:
            raise ValueError
        for field in ("name", "groupName"):
            if field in item:
                name = _text(item[field], limit=60).strip()
                if not name or not name.isprintable():
                    raise ValueError
                clean[field] = name
        if "locked" in item:
            if item["locked"] is not True or "gone" in item:
                raise ValueError
            clean["locked"] = True
        if "group" in item:
            if type(item["group"]) is not int or "gone" in item:
                raise ValueError
            clean["group"] = _number(item["group"], 1, 500)
            key = (clean["floor"], clean["group"])
            settings = ("locked" in clean, clean.get("groupName"))
            if group_settings.setdefault(key, settings) != settings:
                raise ValueError
        if (clean["type"] == "replica") != ("parts" in item):
            raise ValueError
        if "parts" in item:
            parts = item["parts"]
            if not isinstance(parts, list) or not 1 <= len(parts) <= 200:
                raise ValueError
            part_count += len(parts)
            if part_count > 3000 or "entity" in item:
                raise ValueError
            clean["parts"] = []
            for part in parts:
                if not isinstance(part, list) or len(part) not in (8, 9):
                    raise ValueError
                shape, x, y, z, width, height, depth, color = part[:8]
                if shape not in ("b", "c", "s", "pillow", "duvet", "pillowX", "duvetX", "seatPad", "backPad", "armPad", "scatter") or type(color) is not int:
                    raise ValueError
                clean["parts"].append([
                    shape, _number(x, -1000, 1000), _number(y, -1000, 1000),
                    _number(z, -1000, 1000), _number(width, 0, 1200),
                    _number(height, 0.1, 1000), _number(depth, 0, 1200),
                    _number(color, 0, 0xFFFFFF),
                ])
                if len(part) == 9:
                    if not isinstance(part[8], list) or len(part[8]) != 9:
                        raise ValueError
                    basis = [_number(v, -1, 1, 6) for v in part[8]]
                    # Each row spans exactly one unit of the stored bounding box.
                    for start in (0, 3, 6):
                        if abs(sum(abs(v) for v in basis[start:start + 3]) - 1) > 0.00001:
                            raise ValueError
                    a, b, c, d, e, f, g, h, i = basis
                    if a*(e*i-f*h) - b*(d*i-f*g) + c*(d*h-e*g) <= 0.000001:
                        raise ValueError
                    clean["parts"][-1].append(basis)
        if "pattern" in item:
            pattern = _text(item["pattern"], re.compile(r"(?:[01]{10}|[01]{13}|[01]{15})"))
            if clean["type"] != "mosaic" or "1" not in pattern:
                raise ValueError
            clean["pattern"] = pattern
        if clean["type"] == "strip":
            clean["height"] = _number(item.get("height"), 3, 300)
            if clean["d"] != 5 or not 10 <= clean["w"] <= 600:
                raise ValueError
        elif clean["type"] == "mosaic":
            clean["height"] = _number(item.get("height"), 60, 220)
            max_width = 90 if len(clean.get("pattern", "")) == 10 else 180
            if clean["d"] != 5 or not 30 <= clean["w"] <= max_width:
                raise ValueError
        elif "height" in item:
            raise ValueError
        if any(key in item for key in ("contact", "cover", "right")):
            if "entity" in item:
                raise ValueError
            if "contact" in item or "right" in item:
                if clean["type"] not in ("window", "door"):
                    raise ValueError
                if "contact" in item:
                    clean["contact"] = _text(item["contact"], CONTACT)
                if "right" in item:
                    if item["right"] is not True:
                        raise ValueError
                    clean["right"] = True
            if "cover" in item:
                if clean["type"] not in ("window", "blind"):
                    raise ValueError
                clean["cover"] = _text(item["cover"], COVER)
        if "entity" in item:
            clean["entity"] = _text(item["entity"], MOSAIC if clean["type"] == "mosaic" else LAMP)
        if "status" in item or "remaining" in item:
            if clean["type"] not in APPLIANCES or "entity" in item:
                raise ValueError
            clean["status"] = _text(item.get("status"), STATUS)
            if "remaining" in item:
                clean["remaining"] = _text(item["remaining"], REMAINING)
                if clean["remaining"] == clean["status"]:
                    raise ValueError
        if (clean["type"] == "model") != ("from" in item) or ("gone" in item and "from" not in item):
            raise ValueError
        if "from" in item:
            if not isinstance(item["from"], list) or len(item["from"]) != 2:
                raise ValueError
            clean["from"] = [_number(value, -100000, 100000) for value in item["from"]]
            # One entry per piece, otherwise the last one would silently win.
            if (origin := (clean["floor"], *clean["from"])) in origins:
                raise ValueError
            origins.add(origin)
        if "gone" in item:
            if item["gone"] is not True:
                raise ValueError
            clean["gone"] = True
        result["items"].append(clean)
    return result


class Edits:
    """Storage with a revision, so two open panels never overwrite each other unnoticed."""

    def __init__(self, hass):
        self.store = Store(hass, 1, KEY, atomic_writes=True)
        self.lock = asyncio.Lock()
        self.data = None
        self.model_store = Store(hass, 1, "harmony_3d.model", atomic_writes=True)
        self.model = self.previous = self.baseline = self.active_model = None
        self.unreadable = False

    async def load_model(self):
        """Read legacy bare models and the latest atomic model switch."""
        saved = await self.model_store.async_load()
        if saved and "migration_version" in saved:
            if saved["migration_version"] != 1:
                raise ValueError
            self.model = saved["model"]
            self.previous = saved["previous"]
            self.baseline = saved["edits"]
        else:
            self.model = saved

    async def switch(self, model, changes, revision):
        """Commit both halves in one store write. Never nest rollback snapshots."""
        async with self.lock:
            current = await self.load()
            if current["revision"] != revision:
                return False
            data = {"revision": revision + 1, **validate_edits(changes["rooms"], changes["items"])}
            previous = {"model": self.model, "edits": current}
            bundle = {"migration_version": 1, "model": model, "edits": data, "previous": previous}
            await self.model_store.async_save(bundle)
            # Store can log a write failure without raising it. Verify before reloading.
            if await self.model_store.async_load() != bundle:
                raise OSError("Model switch was not persisted")
            self.model, self.previous, self.baseline, self.data = model, previous, data, data
            return True

    async def load(self):
        if self.data is None:
            saved = await self.store.async_load() or {"revision": 0, "rooms": {}, "items": []}
            # Normal saves after the switch carry a higher revision.
            if self.baseline and self.baseline["revision"] > int(saved["revision"]):
                saved = self.baseline
            self.data = {"revision": int(saved["revision"]), **validate_edits(saved["rooms"], saved["items"])}
        return self.data


@callback
def async_register(hass):
    edits = Edits(hass)

    @websocket_api.websocket_command({vol.Required("type"): "harmony_3d/edits/get"})
    @websocket_api.async_response
    async def get(hass, connection, msg):
        try:
            async with edits.lock:
                data = await edits.load()
        except (ValueError, KeyError, TypeError):
            connection.send_error(msg["id"], "invalid_storage", "Stored edits cannot be read")
            return
        connection.send_result(msg["id"], data)

    @websocket_api.websocket_command({
        vol.Required("type"): "harmony_3d/edits/preview",
        vol.Required("rooms"): dict,
        vol.Required("items"): list,
    })
    @websocket_api.require_admin
    @websocket_api.async_response
    async def preview(hass, connection, msg):
        """Check an import without writing. Bind confirmation to the reviewed revision."""
        try:
            clean = validate_edits(msg["rooms"], msg["items"])
        except (ValueError, TypeError, OverflowError):
            connection.send_error(msg["id"], websocket_api.ERR_INVALID_FORMAT, "Invalid edits")
            return
        async with edits.lock:
            try:
                current = await edits.load()
            except (ValueError, KeyError, TypeError):
                connection.send_error(msg["id"], "invalid_storage", "Stored edits cannot be read")
                return
            connection.send_result(msg["id"], {
                "revision": current["revision"],
                "room_count": len(current["rooms"]),
                "item_count": len(current["items"]),
                **clean,
            })

    @websocket_api.websocket_command({
        vol.Required("type"): "harmony_3d/edits/save",
        vol.Required("revision"): int,
        vol.Required("rooms"): dict,
        vol.Required("items"): list,
    })
    @websocket_api.require_admin
    @websocket_api.async_response
    async def save(hass, connection, msg):
        try:
            clean = validate_edits(msg["rooms"], msg["items"])
        except (ValueError, TypeError, OverflowError):
            connection.send_error(msg["id"], websocket_api.ERR_INVALID_FORMAT, "Invalid edits")
            return
        async with edits.lock:
            try:
                current = await edits.load()
            except (ValueError, KeyError, TypeError):
                connection.send_error(msg["id"], "invalid_storage", "Stored edits cannot be read")
                return
            if current["revision"] != msg["revision"]:
                connection.send_error(msg["id"], "conflict", "Edits changed elsewhere")
                return
            data = {"revision": current["revision"] + 1, **clean}
            try:
                await edits.store.async_save(data)
                # Store can log a write failure without raising it. Verify before reporting success.
                if await edits.store.async_load() != data:
                    raise OSError("Edits were not persisted")
            except OSError:
                connection.send_error(msg["id"], "storage_failed", "Edits could not be persisted")
                return
            edits.data = data
        connection.send_result(msg["id"], data)

    websocket_api.async_register_command(hass, get)
    websocket_api.async_register_command(hass, preview)
    websocket_api.async_register_command(hass, save)
    return edits
