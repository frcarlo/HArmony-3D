<img src="custom_components/harmony_3d/brand/icon.png" width="104" alt="HArmony 3D">

# HArmony 3D

Your home as a rotatable 3D model in the Home Assistant sidebar. Open a room to see and control its lights, roller shutters, heating and media. The integration runs locally and comes with a fictional two-room example, so you can try it before adding your own plan.

## Requirements

- Tested with Home Assistant 2026.12.4. Older versions may work but are not tested.
- A browser or companion app with WebGL 2. Without it, rooms and devices remain available as a list.

## Installation

**Home Assistant 2026.11 or later**

1. Open **Settings → Marketplace** and connect your GitHub account if asked.
2. Choose **Add from link** and enter `https://github.com/frcarlo/HArmony-3D` as an integration.
3. Install HArmony 3D and restart Home Assistant.
4. Add **HArmony 3D** under **Settings → Devices & services**. The panel appears in the sidebar.

On older versions, add the same address in HACS as a custom repository of type integration.

**Without Marketplace or HACS:** copy `custom_components/harmony_3d` into `custom_components` in your configuration directory, then continue with the restart in step 3.

**Test versions** are marked as pre-releases on GitHub and are not offered by default. To try them, open HArmony 3D in the Marketplace and choose **Include pre-releases** from its menu.

## Your own floor plan

Use [example.json](custom_components/harmony_3d/example.json) as a template. Each floor needs at least one room. `points` holds the corner points in centimeters, `x` and `y` the position of the label, `area` the Home Assistant area ID.

Import the file on the HArmony 3D integration page under **Configure**, check the review and confirm. Then reload the panel. The file can be up to 1 MB. Alternatively, save it as `/config/harmony_3d.json` and reload the integration. An imported model takes precedence over this file.

Administrators then link devices under **Edit room → Devices**: tap a symbol with a plus in the model and choose the device. Lamps, windows, roller shutters and appliances are placed under **Furnishings**. The model is visible to all signed-in users, so do not put credentials in it.

## Updating and backups

Install the update, restart Home Assistant and reload the panel. In the companion app, close the app completely once. Your model and furnishings are kept.

- **Furnishings:** administrators can download and restore them under **Favorite views** (star).
- **Model:** keep the original file. **Configure** can also restore the model and furnishings from before the last import.
- **Home Assistant backups** include both, because they are stored in the Home Assistant configuration.

## Known limitations

- Device control follows Home Assistant's own permissions. Hiding a device in the panel is not a security setting.
- Open panels show changes made by others after reloading.
- Favorite views and display settings are saved per browser.
- Only one previous model is kept for rollback.
- Lamps assigned only through an area have no known position. Their light is placed by estimate, and they get no bubble until you place a lamp in the room and link it.
- Where a small screen has no room near a device, its bubble is hidden. Zoom in or open the room to see it.
- Large models can rotate slowly on older wall tablets. Try the power-saving mode under **Favorite views**.

## Reporting a problem

Open an [issue](https://github.com/frcarlo/HArmony-3D/issues) with the HArmony 3D and Home Assistant versions, device, browser or app, the steps, and the expected and actual result. Leave out floor plans, photos, model files, backups and entity lists from your home.

## Development

See the [test guide](tests/README.md). The allowlist in .gitignore excludes new files by default. Always check the diff before changing the example or program files.

## License

HArmony 3D is available under the [MIT License](LICENSE). Three.js is bundled under [its own license](custom_components/harmony_3d/frontend/LICENSE).

# Version history

The sections below describe each feature in the version that introduced it. Later versions may have changed details.

## Tour through the house · 1.1.0

The new play button in the toolbar starts a camera tour. It walks through every room of every floor at eye level, opens the doors on its way and looks around in each room. It fades over between floors and to rooms it cannot walk to. **Beenden** or Escape stops the tour and restores the previous view. The tour only moves the camera and the doors in the picture, it does not operate any devices.

Simple floor plans without an interior get a flight over their rooms. With reduced motion set in the system, the tour shows still pictures of the rooms instead.

The device test now also shows the installed version.

## Faster camera movement · 1.0.1

Turning the model takes less graphics work, above all in rooms with many lamps. Lamps that are off or too far away to light a surface are now skipped. The picture stays the same.

With **Glasoptik**, panels pause their blur and become less transparent while the camera moves in power-saving mode, or when the device is slow. The blur returns when the camera stops.

## First stable release · 1.0.0

The first stable version. It has the same features as 1.0.0-rc.3, and combines the changes of the three release candidates described below.

## Easier device links · 1.0.0-rc.3

Linking devices is easier. Under **Edit room → Devices**, every lamp, window, roller shutter and appliance in the room shows a symbol in the model, with a plus if nothing is linked yet. Tap it and choose a device from the room, or search the whole house. The same objects are listed in the panel, including the Christmas tree and hanging lamps drawn by the model.

Each light gets one device bubble. If several lamps are linked to the same light, the editor names the others, and the lamp you placed yourself keeps the bubble. New lamps no longer pick a light that is already used by a hanging lamp in the model. Those lamps now always show from above.

## Ceiling lamps in the model · 1.0.0-rc.2

Extended models can contain ceiling lamps that were only decoration, such as the ones above the dining table and the kitchen island. Under **Edit room → Devices**, an administrator can now link them to a light or switch (as **Hanging lamp in the model**). A linked lamp glows with its light and gets a device bubble. While editing, these lamps are also visible from above.

For a room without such a lamp, place a ceiling lamp under **Edit room → Furnishings** and link it there.

## Release candidate · 1.0.0-rc.1

The installation guide now covers the Marketplace in Home Assistant 2026.11 and later. The integration's metadata passes Home Assistant's own validation and links to the issue tracker.

Device bubbles now stay within a short distance of their device. Before, a room label could push a bubble far enough that it seemed to belong to something else, or hide it on a phone.

There are no new functions.

## 0.6.0
The example integration uses the shared panel with a fictional plan. Only panel.js and three.js are served statically. Personal floor plans belong in the local configuration. The frontend folder is not a place to store private data.

## Installation and import from 0.7.0
In HACS, add https://github.com/frcarlo/HArmony-3D as an integration under the custom repositories, download it and restart Home Assistant. Then add the HArmony 3D integration under Settings → Devices & services (Einstellungen → Geräte & Dienste).

Under Configure (Konfigurieren), select a JSON file, review the proposed model change and confirm. Then reload the panel. The import replaces the previous model. The data stays in Home Assistant storage, outside the component folder, and takes precedence over harmony_3d.json. Keep the original file as a backup. All signed-in users can see the model.

For your own plans, use example.json as a template. The maximum file size is 1 MB. Extended model packages may only contain exactly approved script versions. Do not include third-party scripts or credentials.

## Light, sun and devices · 0.8.0
The position of the sun is calculated from the location stored in Home Assistant and the current time. Without a location, a point in central Germany is used. Light, shadows and background follow the time of day, and faint moonlight remains at night. The slider below the model lets you set a different time of the current day; "Jetzt" (Now) returns to live time. "Schatten" (Shadows) turns off the shadow calculation, for example on less powerful tablets. The setting is saved in the browser.

Active devices appear on the room labels: lamps that are on, media that is playing, thermostats that are heating or cooling, fans, switches, robot vacuums, motion and open windows or doors. Lamps that are on light up the room in the model with their color and brightness. Floors with a light on carry a dot in the navigation. As before, devices are assigned through the Home Assistant area. The position of the lamp in the room is assumed, not measured.

## Opening rooms · 0.8.1
Clicking or tapping a room's floor area or label opens the room. The camera moves in and switches to the interior view, if there is one. Rooms without an interior view are zoomed in on; a second click on the same room or "Zurücksetzen" (Reset) shows the whole floor again. Dragging still rotates the view without opening a room. The dropdown list in the sidebar only selects a room.

## Roller shutters and lit windows · 0.9.0

In the exterior view, windows glow at dusk and at night when a light is on in the corresponding room. Color and brightness follow the lamps. A closed roller shutter hides the light completely. You can also check the effect during the day with the time slider.

The panel reads the opening position from Home Assistant. 0 % means closed, 100 % means open. If there are several roller shutters in the same area, the model shows the average of the known positions. The device list shows each value individually. An icon next to the room name indicates partly or fully closed roller shutters. Unavailable devices are not included in the calculation.

The existing private model works without importing it again. The display uses the vertical windows in the model. For simple floor plans without windows, the room icon and the device list are still available.

## New interface · 0.10.0
The model now fills the entire screen. Floors and property are in the dock at the bottom edge; time of day, top view, compass and zoom are in round buttons. Next to the title are the time and the weather from Home Assistant. Cards show lights that are on, media that is playing and open windows or doors throughout the house. Tapping a card opens the first affected room.

The room card only appears once a room is opened. You can switch lights there directly, and tapping the device name still opens the Home Assistant dialog. At night the whole interface changes to dark colors. The mouse wheel zooms. The existing private model works without importing it again.

## Ground floor in the garden · 0.11.0
The cutaway ground floor now stands on the property, with a terrace, lawn, driveway, hedges and trees. Trees that would hide the rooms while rotating fade out. The lawn ends a few meters behind the terrace; the site plan still shows the complete property. This view requires a private model with a property and uses the existing data without importing it again.

## Device list for large installations · 0.12.0
The room card first shows lights, roller shutters, heating, media and fans, then windows, doors and presence. Other readings, switches and unreachable devices are collapsed under "Weitere" (More). Diagnostic and configuration values and individual LED segments are not shown.

Temperature and humidity are at the top of the room card. The sensors stored for the respective area in Home Assistant are authoritative. If there are none, the thermostat's value is used.

Light groups are not counted in addition to their lamps. A thermostat's window status and devices added twice via Matter are omitted. Switches and sockets no longer trigger an icon next to the room name, because many of them are on permanently.

Extended model packages can assign additional area or entity IDs to a room under extra. Areas for the property go under outside in the first floor entry of the model.

## Editing rooms · 0.13.0
Administrators find the "Raum bearbeiten" (Edit room) button in the room card. Under "Geräte" (Devices) you can choose the room's Home Assistant area. Individual devices can be hidden or added from other areas. This only changes what the panel displays; the areas in Home Assistant remain untouched.

Under "Einrichtung" (Furnishings) you will find beds, sofas, tables, cabinets, bathroom fixtures, plants and lamps. A tap places the piece of furniture in the room. You can drag it in the model, move it with the arrow keys, rotate it and adjust its width and depth. A ceiling, floor or table lamp can be linked to a light in the room and then glows in its position with that light's color and brightness. Up to eight linked lamps per floor cast light into the room; any others only glow themselves.

Changes only take effect after "Speichern" (Save), and then for all users. Open panels show them after reloading. They are stored separately from the model in Home Assistant storage and are kept on a new import as long as floor and room have the same names. Furniture that belongs to the imported model can also be changed from 0.16.0 on.

## Bubbles on built-in lamps · 0.90.2

Device bubbles now also appear on the lamps built into an extended model's living room. Lamps that are only assigned through a Home Assistant area have no known position. To give one a bubble, place a lamp under **Edit room → Furnishings** and link it to the light.

## Finding the tree plug · 0.90.1

The Christmas tree field under **Edit room → Devices** now lists the lights and switches from the room's area first. Type a name or entity ID to search the whole house. Hidden entities and configuration switches are left out.

On touch screens a tap just beside the tree also counts, and small finger movements during a tap no longer turn the model or cancel the tap.

## Beta and startup errors · 0.90.0

This is the beta for 1.0. Installation, updates from 0.70.0, permissions, restarts, model import and rollback are tested on a real Home Assistant server. See the [test guide](tests/README.md).

If the floor plan or the saved setup cannot be read, the integration page now names the cause. An invalid harmony_3d.json can be corrected, or replaced by importing a model under **Configure**. If the saved setup comes from a newer version, HArmony 3D asks you to install the latest version and leaves the stored data unchanged.

## Languages, device bubbles and keyboard control · 0.80.0

The panel and the furniture editor follow the language of your Home Assistant profile. German profiles see German, all others see English. Names of rooms, devices and saved views stay as you entered them.

Open **Favorite views** (star, **Lieblingsansichten**) and enable **Device bubbles on the model** (**Geräteblasen im Modell**) to show a round symbol on linked lamps, windows, roller shutters and appliances. Tapping a bubble opens that device in the side panel and does not switch anything. Lights and shutters have their controls there. The setting is off by default and saved in this browser.

If your model contains a Christmas tree, an administrator can link its lights to a plug or light: tap the tree, or open **Edit room → Devices** and search for the entity under **Christmas tree**. The lights on the tree then follow that entity.

Focus the model with Tab, rotate it with the arrow keys and press Home to reset the view. Without WebGL 2, a message points to **Rooms and devices**, where the room controls remain available. If no device is linked yet, the room card leads administrators to the first link.

## Glass and kiosk refinements · 0.78.1

Kiosk mode keeps the toolbar controls (`#tools`) visible while still hiding the Home Assistant sidebar. Glass styling now applies consistently to room labels, landmarks and camera buttons while preserving active accent highlights (including the temperature map toggle) and presence rings. Reduced transparency disables backdrop blur explicitly.

## Glass appearance and kiosk mode · 0.78.0

Open **Lieblingsansichten** (star) to enable **Glasoptik** or **Kioskmodus**. Both settings are off by default and saved independently in this browser. Glass uses translucent surfaces where backdrop blur is supported.

Kiosk mode fills the browser viewport while keeping room controls, live cards and floor navigation available. Use the top-left exit button or press Escape after closing dialogs to leave. It requires browser support for popovers. It does not lock the device or hide browser tabs.

## Smoother furniture editing · 0.77.0

Dragging furniture now draws once per animation frame. Doors and windows update wall openings at the latest position, including when you release the pointer before the next frame. The editor reuses glow textures for LED strips and mosaics and releases unused textures when the furniture changes.

## Saving and reconnecting · 0.76.1

The panel retries failed requests for live states and furnishings after a connection loss. Temporary energy errors now have a shorter retry delay, and late responses cannot overwrite newer readings.

Home Assistant writes furnishing changes atomically and checks the saved data before confirming success. Invalid model coordinates are rejected. Changing the depth of a door or window now updates the wall opening.

## Adaptive camera resolution · 0.76.0
During rotation, zoom and camera flights, the panel limits the WebGL image to 1.5 million pixels. After four consecutive frame intervals above 45 ms it lowers that limit to 700,000 pixels for the rest of the movement. Room labels and controls stay sharp. The panel reuses sun shadows, skips furniture contact shadows and pauses mirror reflections during movement. The normal image returns when the camera stops.

On a wall tablet, try **Lieblingsansichten → Energiesparmodus bei Kamerabewegungen**. This optional setting caps moving images at 450,000 pixels from the first frame and is saved in this browser. The device test reports the mode and the last moving frame’s resolution.

## Live status and on-device performance · 0.75.0
When Home Assistant disconnects, a banner marks the displayed values as the last known state. The panel disables its light switches until fresh data arrives. On reconnect, room indicators, device cards and the temperature map refresh together.

Open **Lieblingsansichten → Gerätetest starten** to measure camera movement in the current scene. The panel runs three short sweeps, restores the original view and displays frame intervals locally. It does not operate devices or upload results. See the [test guide](tests/README.md) for comparisons across devices.

## Touch editing · 0.74.0
Tap overlapping objects and use **Objekte an dieser Stelle** to select the one you want. For example, choose an LED strip under a kitchen island, then drag it or use the rotation buttons. A tap close to a narrow strip also counts. Small finger movements during a tap leave the object in place.

If you add a second finger while dragging, the editor restores the original position and switches to zoom. This leaves your undo history intact. Rotation and undo controls have larger touch targets.

## Review and undo model changes · 0.73.0

Open **Settings → Devices & services → HArmony 3D → Configure** and select a model file. Review matching room settings, changed boundaries, missing rooms and floors, and missing entities before confirming. You can cancel without saving.

Choose **Repair one mapping first** to map a renamed room to an unassigned room with identical boundaries on the same floor, or replace a missing entity in saved edits with one from the same domain. Repeat for further changes. Room mappings carry the old area assignment, saved finishes and settings. Furniture stays at its original floor coordinates. Check placement after any structural change. Missing saved links remain in storage until you resolve them.

Confirm the model change and reload all open panels. If another user has saved since the review, start again. To undo the last switch, open **Configure** again and select **Restore the previous model and furnishings** without uploading a file. Confirm to replace the current edits, including any made since the switch. For a previous file-based installation, rollback returns to the local model source. Only one previous setup is retained. Keep independent copies of model files and furnishing backups.

## Back up and restore furnishings · 0.72.0

As a Home Assistant administrator, open the star menu and expand **Einrichtung sichern und wiederherstellen**. Choose **Sichern** to download a versioned JSON file with saved furniture, materials, room settings and device assignments across all floors. Keep it private because it includes room boundaries and entity IDs. Keep the original house model separately and use the separate favorites export for saved views.

Before restoring, save a copy of the current furnishings. Choose **Datei prüfen** to validate a backup of up to 8 MB against the current floor layout. Review the counts and missing devices or areas. Missing links are preserved. Incompatible room layouts and invalid entries block restoration.

**Einrichtung ersetzen** replaces all saved edits for every user. **Abbrechen** leaves the current setup untouched. If another user saves after the preview, review the file again before restoring. Reload other open panels after a successful restore.

## Reproducible browser tests · 0.71.0

The [test guide](tests/README.md) covers camera redraws, heatmap updates, simulated device changes and toolbar layout. It also explains how to build a standalone phone and tablet benchmark from the public two-room example. The tests run separately from the Home Assistant integration.

## Rendering performance · 0.70.0

Dragging, pinching and zooming now combine rapid input events into one camera update per display frame. The floor view measures room labels together before positioning them. When only a temperature reading changes, the map updates the affected rooms without recalculating shadows or rebuilding device badges.

## Temperature map · 0.69.0

Select the thermometer in the floor overview to show measured room temperatures. The scale stays fixed from blue at 16 °C or below to red at 26 °C or above. Labels show actual readings, including values outside the scale. Rooms without an available reading keep their original floor and show a dash.

The map uses the same source as the room card. It prefers the area’s temperature sensor, then a thermostat’s current reading, then a single unambiguous temperature sensor. It never uses a heating target as a measurement.

The overlay follows floor changes and pauses in room view, the editor and the garden. Select the thermometer again to restore the usual view. No model reimport is needed.

## Heating status · 0.68.0

The heating card lists rooms where a thermostat reports active heating. Tap it to open the first heated room. Multiple thermostats in the same room count once on the card. Room labels distinguish heating, cooling and drying.

Open a room to see each thermostat’s current temperature, target or target range and operating status. Tap the thermostat for its Home Assistant controls. A device in heat mode without an `hvac_action` reading shows its mode and does not count as actively heating.

## Moving windows, doors and blinds · 0.67.0

In room view, linked doors, windows and skylights swing or tilt as their contacts change. Blinds glide to the position reported by Home Assistant. If a new reading arrives mid-motion, the transition continues from the current position. Device status labels update immediately.

The editor, floor overview and devices with reduced motion enabled show the final position immediately. The animations only affect the 3D view and never send commands to your devices.

## Indirect LED lighting · 0.66.0

Low LED strips now cast soft colour onto nearby cabinet fronts and walls. Wall mosaics spread light around the centre of their active tiles. Both effects follow the light colour and brightness, including in the editor preview.

The panel approximates reflected light using spare slots within the existing limit of eight placed light sources per floor. Direct lighting takes priority. The floor glow and mosaic tiles remain visible even when all slots are in use.

## Glass and mirrors · 0.65.0

In room view, the nearest visible front-facing bathroom mirror from the catalog reflects the room as you move. The floor overview keeps the static finish. To limit rendering work, only one mirror updates at a time. Choose the original surface finish to restore a mirror after applying another material.

Catalog windows, shower screens and opening skylights look clearer head-on and catch a soft sheen at an angle.

## Wood and fabric · 0.64.0

Wood finishes now show flowing grain and a subtle knot. Fabric on upholstery and bedding has interwoven threads that catch the light in close-up views. Both textures are generated locally and keep your chosen colour as the base tint. Existing models need no reimport.

## Sofas and armchairs · 0.63.0

Catalog sofas and armchairs now have contoured seats, tufted back cushions and padded arms. The panel also recognizes matching lounge furniture in the imported ground floor and shapes its loose cushions. The changes use local geometry and preserve the original upholstery colors.

New copies of recognized lounge furniture retain the tilt and rotation of individual upholstered parts. Older copies retain their saved shapes. No model reimport is needed.

## Softer pillows and duvets · 0.62.0

Single and double beds now have shaped pillows with tapered seams and duvets with raised folds and stitched edges. The panel generates the fabric geometry locally for catalog beds and recognized beds in the imported model. No new assets or model import are required.

Existing colors, placement and foot-of-bed cameras are preserved. New copies of recognized imported beds retain the pillow and duvet shapes. Older copies saved as plain boxes keep their existing geometry.

## Visibility around the center · 0.61.0

Room preview checks nine directions up to 50 cm away. An obstruction straight ahead still triggers a warning immediately. With a clear center, two adjacent outer samples must be blocked before a warning appears. The message indicates the affected side and the approximate distance to the nearer obstruction.

The samples follow the camera direction, tilt, zoom and available screen area. Suggested heights use the same checks. Small objects between samples or at the very edge may go undetected. The preview never changes the saved camera automatically.

## Near-camera visibility · 0.60.0

In **Raum bearbeiten → Raum → Raumvorschau**, a warning shows the approximate distance to furniture or a building element blocking the first 50 cm straight ahead. Turn or tilt the camera to check another direction. A suggested height must clear both the camera position and this short line of sight. If moving up or down alone cannot help, try turning the camera or selecting another view.

The check uses oriented bounding boxes of nearby opaque parts. Version 0.60.0 sampled the center only. Version 0.61.0 also checks the surrounding area. The camera moves only when you choose a suggestion.

## Walls, ceilings and sloped roofs · 0.59.0

Room preview also checks the camera against box-shaped parts of the imported interior. The warning identifies a wall, ceiling, sloped roof or other obstruction. Suggested heights stay below detected ceiling and roof panels and clear of furniture. If a wall blocks every height, choose another camera. Suggestions only move the camera when selected.

This is a local check at the camera position. It estimates the type of building element from its shape and orientation. It does not check the entire line of sight or arbitrary non-box building geometry.

## Camera clearance · 0.58.0

In the room preview, a warning appears if the camera is inside or very close to a furniture part. **Auf … cm wechseln** moves the preview to a nearby clear height with extra space around the camera. If there is no suitable height, try another camera. Nothing moves automatically. To keep the adjustment, choose **Ausschnitt beim Betreten zeigen** and save.

The check uses bounding boxes of individual furniture parts at the camera position. Rounded or hollow parts can trigger a warning even where there is a gap. The furniture check does not evaluate visibility farther along the line of sight.

## Camera height · 0.57.0

Choose an interior camera under **Raum bearbeiten → Raum → Raumvorschau**. Set **Kamerahöhe** from 5 to 200 cm in 1 cm steps or try **Sitzen** (120 cm) and **Stehen** (165 cm). **Original** restores the camera’s own height without changing your viewing direction or zoom. Furniture or a sloping ceiling may obstruct some heights.

To keep the height for everyone entering this room, choose **Ausschnitt beim Betreten zeigen**, then **Speichern**. A height adjustment alone only changes the preview. Existing saved views keep their original height.

## Custom framing on room entry · 0.56.0

Open **Raum bearbeiten → Raum → Raumvorschau** and choose a camera. Drag to look around and pinch or use **+** and **−** to zoom. Choose **Ausschnitt beim Betreten zeigen**, then **Speichern**. This sets the selected camera, viewing direction, tilt and zoom for everyone entering that room. The viewpoint follows the selected camera. The visible area can vary with screen size. The simulated time of day stays in the preview.

**Ausschnitt zurücksetzen** removes the custom framing and keeps the selected entry camera. Choosing another entry camera clears the framing. If the camera is unavailable, the fallback view uses its own framing. Manually selecting a camera in the tour still shows its original view.

## Preferred room view · 0.55.0

Open **Raum bearbeiten → Raum**. Try a camera under **Raumvorschau**, then choose the view under **Beim Betreten für alle** and save. This sets the first view for everyone opening that room. Previewing a camera alone does not change the setting. Select **Automatisch** to return to the first available camera.

A wall keeps its preference when renamed. Other views are matched by their camera label, such as **Fußende**. If the chosen view is unavailable, the room opens with its first available camera or stays in the floor plan. Explicit camera selections, personal favorites and the panel start view remain independent.

## Custom wall names · 0.54.0

Open **Raum bearbeiten → Raum** and select a numbered wall in the small floor plan. Enter up to 32 characters under **Wandname** and choose **Speichern**. The name appears in the wall selector and, where a camera is available, in the preview and room tour. The floor plan keeps its numbers. Clear the field and save to restore the default label.

Names follow wall endpoints, just like accent colors. Renaming a wall leaves existing favorites and their titles unchanged. A moved or split wall may need a new name after a model import.

## Wall views in the room tour · 0.53.0

Open a room and choose **Wand 1**, **Wand 2** or another numbered wall after the existing camera buttons. Swipe the camera list sideways on small screens. **Etage** stays in place and takes you back to the floor plan. These views are available without opening the editor, including in imported rooms with no preset camera if there is a suitable viewpoint.

You can save a wall view as a favorite or start view. The favorite identifies the wall by its endpoints, so changes to the order of the camera buttons do not move it to a different wall. If the wall moves or furniture blocks the viewpoint, you may need to replace that favorite.

## Automatic wall views · 0.52.0

In **Raum bearbeiten → Raum → Raumvorschau**, choose a numbered wall to face it and select it for painting. The numbers match the small floor plan. While using a wall camera, tap another wall to move the preview there. If there is no suitable viewpoint, the editor returns to the floor plan.

The editor also looks for viewpoints in imported rooms without preset cameras. It checks room boundaries and tall furniture and favors a clear view of wall-mounted LED mosaics. Very narrow spaces, open stairwells and obstructed walls may have no automatic view. These temporary views leave existing camera presets and favorites unchanged.

## Room preview · 0.51.0

In **Raum bearbeiten → Raum**, select an interior viewpoint under **Raumvorschau**. Available views depend on the imported model and furniture. For example, choose **Fußende** to see the wall above a bed. Try wall colors, accents or flooring without leaving the interior view. Use **Tageslicht testen** to compare morning, noon, evening and night, or set a time with the sun slider.

**Zurück zum Grundriss** or Escape restores the previous camera and lighting while retaining draft changes. Saving keeps the finishes only. Previewing a time does not operate any devices. Rooms without interior views keep the floor plan editor.

## Accent walls · 0.50.0

Open **Raum bearbeiten → Raum** and tap a numbered wall in the small floor plan or select it by number and length. Pick an accent color and save. **Alle Wände · Grundfarbe** changes the base color while keeping accents. **Akzent entfernen** returns the selected wall to the room color.

Accents follow the endpoints of straight wall segments. Reversing the order of the room outline keeps them. Moving or splitting a wall on import may require selecting its color again. Older LED mosaics embedded in a wall are displayed on its surface without changing their saved coordinates.

## Room finishes · 0.49.0

Open **Raum bearbeiten → Raum**. Pick a wall color from the palette or use the color picker. Choose oak, ash, tile or stone under **Bodenbelag**. The preview changes immediately. Undo and redo work separately for each change. Save to keep the finishes across devices.

**Wandfarbe zurücksetzen** restores the original walls. Choose **Wie im Modell** for the original floor. Device assignments are independent of these settings. Open stairwells have no floor selector. In imported models, paint follows the inward faces of supported straight walls and preserves openings and trim.

## Furniture colors and materials · 0.48.0

Select an unlocked, ungrouped piece under **Einrichtung → Farbe & Material**. Choose a swatch, then pick a color and finish. Parts with the same original color on that piece change together. Choose **Original**, **Matt**, **Glänzend**, **Holz**, **Stoff** or **Metall**. **Fläche zurücksetzen** restores the selected surface. Save to keep your changes.

The editor supports up to 32 custom surfaces per piece, including imported furniture. Copies retain their settings. Transparent glass and the active light of lamps, strips and mosaics keep their existing behavior.

## Search and filter furnishings · 0.47.0

In **Einrichtung**, search the current room and catalog by furniture type, custom name, group name, linked device name or entity ID. Combine words in any order. The filter narrows results to room items, catalog entries, linked pieces, groups or locked items. Matching imported furniture expands automatically.

During multi-selection the search covers the room only. Changing the query keeps your selection. **Zurücksetzen** clears both the query and filter. Searching does not modify the room or add undo steps.

## Custom furniture and group names · 0.46.0

Select an unlocked piece in **Einrichtung** and enter **Eigener Name**, or use **Gruppenname** for a group. Press Enter or leave the field to apply, then save. Clear the field to restore the default label. Names are limited to 60 characters and do not rename Home Assistant entities.

Individual names survive grouping, ungrouping and copying. A duplicated group starts with its own group number. Renaming is undoable.

## Lock furniture and groups · 0.45.0

In **Raum bearbeiten → Einrichtung**, select an object or group and choose **Sperren** or **Gruppe sperren**, then save. Locked pieces show **Gesperrt** in the list and a blue-gray outline when selected. Dragging, arrow keys and Delete leave them in place. Choose **Entsperren** or **Gruppe entsperren** to edit them again.

Copies start unlocked. Locking does not change device links or live updates. Unlock all connected LED strip segments before changing their shared height or light assignment. This is an editing aid, not an access control.

## Rotate and duplicate groups · 0.44.0

Select a group member under **Einrichtung**. Rotate the whole arrangement by 15° in either direction or 90° clockwise around the average of its members’ centers. If any piece would leave the room, the group stays in place.

**Gruppe duplizieren** (Ctrl/Cmd+D) looks for space nearby in the same room. The copy is a separate group with the same arrangement and no device links. Imported furniture uses the same simplified shapes as individual copies. Each rotation or duplication takes one undo step.

## Group furniture · 0.43.0

Under **Raum bearbeiten → Einrichtung**, choose **Mehrere auswählen**. Tap two or more pieces in the same room in the model or list, then choose **Gruppieren**. You can combine imported and added pieces. Drag any member to move the group. Position fields refer to the selected member. The group stops when any member reaches the room boundary.

Choose **Speichern** to keep the group. To edit individual pieces again, select a member and choose **Gruppe auflösen**. This keeps positions and device links intact. Grouping, moving and ungrouping are separate undo steps.

## Snap furniture while dragging · 0.42.0

Drag a piece within 5 cm of a wall or a nearby piece’s edge or center line. The selection turns orange when it snaps. You can align two edges at a corner. The piece keeps its rotation.

Hold **Alt** while dragging to bypass snapping, or turn off **Position (cm) → Beim Ziehen einrasten** for the current panel session. Numeric inputs and arrow controls always move freely. A drag counts as one undo step.

## Precise positioning · 0.41.0

Select a piece in **Raum bearbeiten → Einrichtung** and expand **Position (cm)**. Enter the distance from the left (**Von links**) or top (**Von oben**) of the room’s bounding rectangle to the center of the piece. These measurements follow the floor plan even when you rotate the view. Press Enter or leave the field to apply the value.

The four buttons move the piece by 1 cm relative to the nearest quarter turn of the view. Keyboard arrows move by 5 cm, or 1 cm with Shift. Each move can be undone. Choose **Speichern** to keep your changes.

## Duplicate and copy furniture · 0.40.0

In **Raum bearbeiten → Einrichtung**, select a piece and choose **Duplizieren** (Ctrl/Cmd+D) to place a copy nearby. **Kopieren** (Ctrl/Cmd+C) keeps a snapshot in the panel. Open another room or floor and choose **… einfügen** (Ctrl/Cmd+V). You can paste repeatedly until you reload the panel. Each placement can be undone separately.

Copies retain size, rotation, hinge side, LED height and mosaic pattern. Link devices separately for each copy. Imported pieces become independent **Modellkopie** objects made from simplified shapes and colors. Textures, shadows and built-in lights are excluded.

## Undo and redo in the room editor · 0.39.0

Use **↶ Rückgängig** and **↷ Wiederholen** at the top of **Raum bearbeiten**. The editor keeps up to 50 steps in the current draft. Dragging a piece or updating an entire LED strip run counts as one step. Camera changes and preview colors are excluded. Undoing or redoing while previewing returns you to the floor plan.

Use Ctrl+Z (Cmd+Z on Mac) to undo, and Ctrl+Shift+Z, Cmd+Shift+Z or Ctrl+Y to redo. Text fields keep their native shortcuts. A new edit after undo clears the redo branch. Saving or discarding the draft ends the history.

## Linking connected LED strips · 0.38.0

Select a strip under **Einrichtung** and expand **Leuchte für alle … Abschnitte**. Search by name or entity ID and choose a light to link the whole run. If it already has a light, you can replace it directly or unlink all segments. Check the segment count before choosing a result. The preview follows the new light, and **Speichern** saves the draft. No commands are sent to the light.

Use **Leuchte dieses Abschnitts** for a single segment. The group only includes connected segments that currently share a light or are all unlinked. Strips linked to another light are excluded.

## Setting a shared LED strip height · 0.37.0

Select a connected LED strip under **Einrichtung**. In the floor plan or strip preview, enter a height from 3 to 300 cm under **Höhe für alle … Abschnitte (cm)**. Check the segment count, then choose **Übernehmen** or press Enter. The change applies to the whole connected run in the draft, even if you are previewing only one segment. Choose **Speichern** to keep it or cancel the edit to discard it.

The individual **Höhe (cm)** field still changes only the selected strip. Changing the shared height preserves the lengths, positions and linked lights.

## Previewing connected LED strips · 0.36.0

Choose **Streifen ansehen** to test a complete run, including corners. The editor groups strips in the same room when their ends meet within 2 cm, their mounting heights are within 1 cm of the selected strip and they share a light or are all unlinked. It shows the number of segments and their combined length.

Use **Kamerablick** to inspect another segment. Clear **Alle … Abschnitte testen** to preview only the selected strip. The individual length and height fields apply only to the original selection, even when looking at another segment. The grouping is recalculated as you edit and never changes light assignments.

## LED strip preview · 0.35.0

In a room with an interior view, select an LED strip under **Einrichtung** and choose **Streifen ansehen**. The camera looks from the side with more free space. For low strips, it moves down to show the light on the floor. Change the length, mounting height, test color and brightness before saving. Choose **Home Assistant** to compare with the linked light. Preview settings never change the actual light.

Return to the floor plan to drag the strip or extend it around a corner. If there is no clear viewpoint, the editor keeps your draft and shows a message.

## Dimming the mosaic preview · 0.34.0

In **Vorschau vom Fußende**, choose **Testfarbe**. Select warm white, neutral white, violet or turquoise, or pick a custom color. Drag **Helligkeit** from 0 to 100% to preview the tiles and their glow on the wall. At 0% the mosaic is dark. You can compare the preview with the linked Home Assistant state and switch back without losing your settings. Closing the preview clears the test values and leaves the device unchanged.

## Previewing a mosaic from the bed · 0.33.0

Select a mosaic under **Einrichtung** and choose **Vorschau vom Fußende** in a room with a recognized bed and an interior view. The camera looks from the nearest bed toward the mosaic. Edit its pattern, width or center height while watching the wall. Drag to look around or reset the camera to center the mosaic again.

Choose a test color, simulate the light being off or display the linked Home Assistant state. Preview controls never send device commands or save the test color. Use **Zurück zum Grundriss** or Escape to resume placement. Your edits stay in the draft until you save or discard them.

## Custom LED mosaic patterns · 0.32.0

LED mosaics stay visible in the floor overview and interior views even when switched off. Select an LED mosaic under **Einrichtung**. Choose **Waben** for 13 hexagons, **Quadrate** for 15 squares or **S-Form · 10 Waben** for a vertical S. The S starts at 40 cm wide and about 69 cm tall. Adjust its width and center height to match your wall. Tap fields in the front view to hide or restore them. At least one field must remain. Changing shape resets the pattern to a full grid. All visible tiles follow the same linked light or switch. Existing mosaics keep their original 13 hexagons.

## Bed views and LED mosaics · 0.31.0

In a room with an interior camera and a recognized bed, select **Fußende** to look toward the pillows. The viewpoint follows rotated and moved beds.

Open **Raum bearbeiten → Einrichtung → Lampen → LED-Mosaik**. In a bedroom the mosaic starts above the head of the bed. Set the width and center height in centimeters and choose a Home Assistant light or switch under **Leuchtet mit**. Lights can supply brightness and RGB color. A switch supplies on/off only. Use **Über dem Kopfende** to realign the mosaic after moving the bed. Save and open the interior view to see it on the wall.

## Transferring favorites · 0.31.0

Open the star menu and expand **Export und Import**. Choose **Exportieren** to download a JSON file with your compatible favorites, their order and the start view preference. Keep the file private. It contains floor, room and favorite names and camera coordinates.

On another device with the same model, choose **Datei wählen** and review the list. Select **Ansichten hinzufügen** to append the new views, or close the dialog to cancel. Existing names, incompatible views and invalid entries are skipped. An existing start view takes priority. Files are processed locally in the browser and are limited to 1 MB.

## Reordering favorites · 0.30.0

With two or more favorites, open the star menu and choose **Reihenfolge ändern**. Use the up and down arrows to move a view. Choose **Speichern** to apply the order or **Abbrechen** to discard your changes. The start view selector uses the same order. Reordering keeps your camera positions and selected start view intact.

## Editing favorites · 0.29.0

Open the star menu and select the pencil next to a favorite. Change its name and choose **Speichern** to keep its original camera position. To replace the view, first navigate to the new position, then edit the favorite and check **Aktuellen Blickwinkel übernehmen** before saving. Both actions preserve the favorite’s position in the list and its start view setting.

## Start view · 0.28.0

Save a favorite, then open the star menu and select it under **Startansicht**. The next time you open the panel, it goes directly to that view. Select **Standardübersicht** to use the default overview again. Deleting the selected favorite also clears the preference.

The setting is stored alongside your favorites for the current Home Assistant user in this browser. It does not change other users’ views or any device states.

## Camera transitions · 0.27.0

The camera smoothly turns, pans and zooms between saved views on the same floor or at the same viewpoint. Switching floors or moving to a different interior or garden camera takes you straight there. Drag or zoom to interrupt a transition.

Open the star menu and uncheck **Sanfte Kamerafahrten** to disable camera movement in this browser. The panel also respects your system’s reduced motion preference.

## Favorite views · 0.26.0

Set up a floor, room or garden view, then choose the star in the header (**Lieblingsansichten**). Enter a name and click **Speichern**. Select a saved name to return to the same camera position, direction and zoom. To remove an entry, select the trash icon and then **Bestätigen**.

Favorites are stored in this browser for the current Home Assistant user. They do not sync across devices and are removed when you clear site data. Restoring a view keeps live device states and the current lighting settings.

## Garden and outdoor lighting · 0.25.0

The extended private model adds flower beds, small trees and outdoor fixtures to the ground floor and property views. Choose **Grundstück → Beete** for a close-up. Use **Bepflanzung ausblenden** in the property panel to hide the planting. No model reimport is needed.

As an administrator, open **Grundstück → Räume und Geräte → Außenbeleuchtung zuordnen**. Choose a Home Assistant `light` entity for the entrance, terrace, garden path or beds and click **Speichern**. The fixtures follow the linked lights’ state, brightness and color when available. Unlinked or unavailable lights stay dark. Choose **Ohne Verknüpfung** to remove a link. Saving these settings does not switch any lights.

## People and room activity · 0.24.0

Tap the presence card to see who is home and which rooms report activity. The card counts visible Home Assistant `person` entities whose state is `home`. Unknown and unavailable states appear as “Unbekannt”. The overview does not display names, location coordinates or other zone names. Tap a person in the list to open their Home Assistant dialog.

Green room labels indicate occupancy or presence. Amber indicates motion only. Several active sensors in one room produce one room entry, with presence taking priority. Tap a room in the list to switch to its floor and open it. Room sensors cannot identify a person or tell you how many people are there.

The panel uses existing Home Assistant states and room assignments. It does not create trackers or store a location history.

## Skylights, wall openings and LED strips · 0.23.0

Open “Dachfenster” in a room with an existing skylight to see the sash on the roof slope. HArmony uses the room’s contact automatically when one matching window sensor has “Dachfenster”, “skylight” or “roof window” in its name or ID. Select a different sensor or disable the link under “Raum bearbeiten” → “Geräte” → “Dachfensterkontakt”. The opening angle illustrates the binary contact state.

In the private model, catalog doors and windows now cut openings in supported straight wall panels. Use “An der nächsten Wand ausrichten” to place the frame parallel to a wall. Move or remove the frame to restore the previous wall. These changes apply to the floor and interior views. The exterior model and imported file stay intact.

LED strips now have a slimmer profile with the original grab area. Strips up to 45 cm above the floor cast a continuous glow across the floor instead of using individual point lights. Existing strips keep their positions and light links.

## Indoor lighting and shadows · 0.22.0

In the private model, daylight now stays in place when you switch camera angles. Lowering a roller shutter reduces the daylight in the room. When several windows are detected, larger panes contribute more light. Rooms without a recognized window use a soft background light.

Lights and LED strips tint nearby surfaces. The panel approximates reflected light using the color and brightness of active lights in the room. Sections linked to the same light count once. The time slider changes daylight without changing any Home Assistant device.

For LED strips up to 45 cm above the floor, open the room and choose “Sockel” to check the strip from a low angle. The view appears when the model has an interior camera and enough room in front of the strip.

Wood, tile and stone floors reflect light differently. The “Schatten” switch also controls the soft shadows along the baseboards on the upper floors and in the basement. No new model import is needed.

## LED strips · 0.21.0

Open "Raum bearbeiten" → "Einrichtung" → "Lampen" → "LED-Streifen". Drag the strip into place or use "An der nächsten Wand ausrichten" to align it with a wall. Set the length (10–600 cm) and mounting height above the floor (3–300 cm). For indirect lighting, leave a small gap between the strip and the surface.

Under "Leuchtet mit", search for a Home Assistant light by name or entity ID. An unlinked strip has a warm preview in the editor. A linked strip follows the light’s state, color and brightness. Tap it in the model to open the light’s Home Assistant dialog.

Choose "Links" or "Rechts" to continue around a 90° corner at the marked end. "Anderes Ende wählen" swaps the ends. Each new section copies the height and light link. Adjust its length first, then add the next corner. Sections remain independently editable, so moving one later does not move its neighbors. Select "Speichern" to save the layout.

Lamps and strips share eight light sources per floor. The first eight linked fixtures get one each. Longer strips use spare sources to spread light across nearby surfaces. Additional sections still glow in their light’s color.

## Windows, doors and roller shutters · 0.20.0

Open "Raum bearbeiten" → "Einrichtung" → "Fenster, Türen und Rollläden". Place a window, door or roller shutter near a wall and choose "An der nächsten Wand ausrichten" to align it. Use "Anschlag rechts" for hinges on the right.

Search for a binary sensor under "Fensterkontakt" or "Türkontakt". A window can also have its own cover entity under "Rollladen". For an existing window in the model, you can place a separate roller shutter at the window. Matching exterior windows then show individual positions instead of the room average.

Select "Speichern" to see live states. Open doors and windows swing inward and appear orange on the floor plan. Shutter positions range from 0% (closed) to 100% (fully open). Tap a linked device in the room card to open its Home Assistant dialog. Editing links does not operate the devices.

## Furniture and interior finishes · 0.19.0

Catalog beds and seating have rounded cushions and woven surfaces. Cabinets and dressers have handles, and wooden surfaces show grain. In the private model, the upper floors and basement also get trim, door frames and softer interior lighting. These automatically generated doors are decorative. To show a contact sensor, place a matching catalog door at the same opening and link it to the sensor.

These details are generated locally from the existing geometry. No new import is needed. Saved furniture positions and appliance links continue to work.

## Linking household appliances · 0.18.0

Open "Raum bearbeiten" (Edit room) → "Einrichtung" (Furnishings) and select a household appliance from the catalog or a catalog appliance that is already placed. Under "Betriebszustand" (Operating state) you can search by name or entity ID. Choose the entity that reports actual operation. A socket that is switched on only shows that the appliance is receiving power.

Optionally, you can select a second sensor for the remaining time or end time. Minutes, seconds, milliseconds, hours, durations in HH:MM or HH:MM:SS format and timestamps are supported. A timestamp always refers to real time, even if you change the position of the sun.

After saving, the room card shows the state. Running appliances are marked in green. The remaining time appears next to the room name, or the number of appliances if several are running. Tap the appliance in the model or its entry in the room card to open the Home Assistant dialog for the status entity. "Lösen" (Unlink) removes the link after saving. The appliance itself remains unchanged in Home Assistant.

## Floors and shadows · 0.17.0
In the private house model, the upper floor and attic show wooden floorboards, the bathroom light tiles and the basement gray floor slabs. The green room highlight only appears in the overview.

Soft shadows under the furniture follow changes made in the editor. You can turn them off together with the sun shadows via "Sonnenstand" (Sun position) and "Schatten" (Shadows). Shadows already drawn into the model remain visible.

## Changing the model's furniture, household appliances and bathroom · 0.16.0
Under "Raum bearbeiten" (Edit room) → "Einrichtung" (Furnishings) you can now also move, rotate, resize and remove the furniture from an extended model package. A tap in the model selects it. "Wie im Modell" (As in the model) undoes changes; removed pieces are listed under "Entfernt" (Removed) and can be restored. The imported model itself remains unchanged. Parts that touch each other count as one piece, so a kitchen run moves as a whole. Anything that hangs on the wall only in the interior view, such as the model's wall cabinets, is not included.

New in the catalog are dishwasher, stove, refrigerator, chest freezer, sink, base and wall cabinet, range hood, microwave, coffee machine, dryer and robot vacuum.

Microwave, coffee machine and table lamp are placed on the countertop, table or cabinet beneath them, otherwise on the floor. New pieces avoid existing ones, including in height. If there is no free space, the editor tells you. A green frame marks the selected piece.

At night, rooms and facade remain recognizable even with no lamps on. In the interior view on a phone, the picture moves into the area above the room card.

For the bathroom there are a double washbasin, mirror and towel radiator, plus windows. Mirrors, radiators, windows, wall cabinets and range hoods hang on the wall. They appear in a room's interior view and while editing, but not in the floor overview, because the walls are cut off low there. A window from the catalog is only furnishing; its state still comes from the device list.

## View on a phone · 0.15.0

- The header respects the status bar, and the bottom bars respect the device's home indicator.
- In portrait orientation, a wide house is rotated so that it fills the screen better.
- You can zoom and pan the model with two fingers.
- Room names are smaller. If there is not enough space, a name is hidden. The room still opens by tapping its floor area, and the name reappears when you zoom in.
- In the bar, the floors are called EG (ground floor) and OG (upper floor), so that they all fit side by side. The room card uses the full width.
- Landscape orientation has its own flat layout.

## Consumption · 0.14.0
Rooms with power sensors show the current consumption in the room card. Tapping it lists the individual devices, largest first. The overview shows the total of all rooms, and below it the two rooms with the highest value. "Gemessen" (Measured) means that the figure only includes devices with their own power sensor and an assigned room. If a grid meter with a power reading is set up in the energy dashboard, grid consumption is shown instead.

For devices from the energy dashboard, consumption since midnight is added. Under "Grundstück" (Property) you find the daily values for the house, including gas and water if set up there. These values are fetched every five minutes. Sub-meters and the individual phases of a device are not counted twice. If both a socket and the device itself measure consumption, you can hide one of the two sensors under "Raum bearbeiten" (Edit room).
