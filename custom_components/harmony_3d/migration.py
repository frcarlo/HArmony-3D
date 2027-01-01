"""Plan changes to saved edits without modifying the running panel."""
from copy import deepcopy
from collections import Counter

from .edits import validate_edits


def keyed(rows, field):
    """Match the occurrence suffixes used by withKeys in panel.js."""
    counts = Counter()
    keys = set()
    for row in rows:
        name = row[field]
        counts[name] += 1
        key = name if counts[name] == 1 else f"{name}#{counts[name]}"
        if key in keys:
            raise ValueError("Ambiguous name")
        keys.add(key)
        yield key, row


def layout(model):
    rooms = {}
    floors = set()
    for floor, level in keyed(model["floors"], "name"):
        floors.add(floor)
        for label, room in keyed(level["rooms"], "label"):
            key = f"{floor}|{label}"
            if key in rooms:
                raise ValueError("Ambiguous room")
            rooms[key] = (floor, room["points"])
    return floors, rooms


def references(data):
    """Yield only editable entity links, never labels, colours or area IDs."""
    for room in data["rooms"].values():
        if room.get("treeLight"):
            yield room, "treeLight"
        if room.get("ceilingLight"):
            yield room, "ceilingLight"
        if room.get("skylight"):
            yield room, "skylight"
        for field in ("extra", "hide"):
            for i, value in enumerate(room.get(field, [])):
                if "." in value:
                    yield room[field], i
        for key in room.get("lights", {}):
            yield room["lights"], key
    for item in data["items"]:
        for key in ("entity", "status", "remaining", "contact", "cover"):
            if key in item:
                yield item, key


class Migration:
    def __init__(self, source, target, edits):
        self.revision = edits["revision"]
        self.data = validate_edits(edits["rooms"], edits["items"])
        self.floors, self.rooms = layout(target)
        _, self.original = layout(source)
        # A renamed room may only have its original model's HA area. Materialize
        # that inherited assignment only when the user explicitly maps it.
        self.defaults = {
            f"{floor}|{name}": room
            for floor, level in keyed(target["floors"], "name")
            for name, room in keyed(level["rooms"], "label")
        }
        self.inherited = {}
        for floor, level in keyed(source["floors"], "name"):
            for name, room in keyed(level["rooms"], "label"):
                key = f"{floor}|{name}"
                if key in self.rooms:
                    continue
                defaults = {k: room[k] for k in ("area", "extra") if room.get(k)}
                if defaults:
                    try:
                        self.inherited[key] = validate_edits({key: defaults}, [])["rooms"][key]
                    except (TypeError, ValueError):
                        # Legacy model defaults may not be valid editable IDs.
                        continue
        self.garden = bool(target["floors"][0].get("site"))
        self.moves = []

    def unresolved(self):
        return sorted((self.data["rooms"].keys() | self.inherited.keys()) - self.rooms.keys() - {"@garden"})

    def missing(self, states):
        ids = {owner[key] for owner, key in references(self.data)}
        return sorted(entity for entity in ids if states.get(entity) is None)

    def targets(self, old):
        if old not in self.unresolved():
            return []
        # Furniture and wall references use absolute floor coordinates.
        return sorted(key for key, geometry in self.rooms.items()
                      if key not in self.data["rooms"] and geometry == self.original.get(old))

    def move_room(self, old, new):
        if new not in self.targets(old):
            raise ValueError
        rooms = dict(self.data["rooms"])
        inherited = {key: value for key, value in self.inherited.get(old, {}).items()
                     if self.defaults[new].get(key) != value}
        rooms[new] = {**inherited, **rooms.pop(old, {})}
        self.data = validate_edits(rooms, self.data["items"])
        self.inherited.pop(old, None)
        self.moves.append((old, new))

    def move_device(self, old, new, states):
        if (old not in self.missing(states) or states.get(new) is None
                or old.split(".")[0] != new.split(".")[0]):
            raise ValueError
        candidate = deepcopy(self.data)
        for owner, key in references(candidate):
            if owner[key] == old:
                owner[key] = new
        self.data = validate_edits(**candidate)
        self.moves.append((old, new))

    def summary(self, states):
        edited = set(self.data["rooms"]) - {"@garden"}
        changed = sorted(k for k in edited & self.rooms.keys()
                         if k in self.original and self.rooms[k] != self.original[k])
        missing = self.unresolved()
        if "@garden" in self.data["rooms"] and not self.garden:
            missing.append("@garden")
        items = self.data["items"]
        absent = sorted({item["floor"] for item in items} - self.floors)

        def names(values):
            return ", ".join(values[:20]) + (" …" if len(values) > 20 else "") if values else "—"

        return {
            "rooms": names(sorted(edited & self.rooms.keys())),
            "changed": names(changed),
            "missing": names(missing),
            "floors": names(absent),
            "items": str(sum(i["floor"] in self.floors for i in items)),
            "total": str(len(items)),
            "devices": names(self.missing(states)),
            "moves": names([f"{old} → {new}" for old, new in self.moves]),
        }
