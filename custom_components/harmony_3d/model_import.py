"""Validate imported models before persistence and again when loading."""
import hashlib
import json
import math

MAX_BYTES = 1_000_000
MODULES = ("garden.js", "site.js", "living.js", "upper.js", "cellar.js", "interior.js")
APPROVED = {
    "855a9ad4aad16221415e7578ad60d199d7c999362249aa910da5da49818c33a9",
    "9ad9ae512c5da47c65acee9a11a2c6d7c031cb9370bec1c096f77915c8535316",
    "ccda6b0779ee00020d8635bc5ff495e473744d059d52e087e2e01853ffb9e7d8",
}


def _coord(value):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError
    # Reject huge ints before math.isfinite() converts them to float.
    if abs(value) > 100000 or not math.isfinite(value):
        raise ValueError
    return value


def validate(data):
    if isinstance(data, list):
        data = {"floors": data}
    if not isinstance(data, dict) or set(data) - {"floors", "modules"}:
        raise ValueError
    floors = data.get("floors")
    if not isinstance(floors, list) or not 1 <= len(floors) <= 16:
        raise ValueError
    modules = data.get("modules")
    if modules is not None:
        if not isinstance(modules, dict) or set(modules) != set(MODULES):
            raise ValueError
        if hashlib.sha256(json.dumps(modules, sort_keys=True).encode()).hexdigest() not in APPROVED:
            raise ValueError
    for floor in floors:
        if not isinstance(floor, dict) or not isinstance(floor.get("name"), str):
            raise ValueError
        rooms = floor.get("rooms")
        if not isinstance(rooms, list) or not 1 <= len(rooms) <= 128:
            raise ValueError
        if modules is None and set(floor) - {"name", "rooms"}:
            raise ValueError
        for room in rooms:
            if not isinstance(room, dict) or not isinstance(room.get("label"), str):
                raise ValueError
            if modules is None and set(room) - {"label","area","x","y","points","detail"}:
                raise ValueError
            if not isinstance(room.get("points"), str) or not isinstance(room.get("area",""), str):
                raise ValueError
            _coord(room.get("x"))
            _coord(room.get("y"))
            points = room["points"].split(" ")
            if not 3 <= len(points) <= 128:
                raise ValueError
            for point in points:
                x, y = map(float, point.split(","))
                _coord(x)
                _coord(y)
    if modules is not None and [len(f["rooms"]) for f in floors] != [9, 6, 3, 7]:
        raise ValueError
    result = {"floors": floors}
    if modules:
        result["modules"] = {name: modules[name] for name in MODULES}
    return result
