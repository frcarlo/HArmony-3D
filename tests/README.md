# HArmony 3D browser tests

Run from the root of a clean checkout with Node.js 22 or 24 and npm. The initial setup downloads Playwright and its Chromium headless shell. Linux machines also need the browser's system libraries.

```sh
npm ci --prefix tests
cd tests
npx playwright install chromium --only-shell
npm test
```

For later runs from the repository root, use `npm test --prefix tests`. To use an existing compatible Chromium binary, set `CHROMIUM_PATH` to its absolute path.

The test loads the real panel and the public two-room example. It intercepts HTTP requests locally and fails on unexpected requests. Synthetic entities include a light, window contact, blind, thermometer and thermostat. No Home Assistant instance or personal model is needed.

- Six drag events or six zoom events in one frame should cause a single redraw and preserve the combined camera movement.
- Six temperature changes should produce the last reading with one redraw and no shadow update.
- The device check covers heating versus standby, a missing temperature, a window opening, a blind moving and a light turning off.
- The toolbar check uses four emulated viewport sizes. These checks do not measure phone or tablet hardware.
- Chromium touch emulation checks overlapping objects, LED selection, pinch and cancellation during a drag, rotation, undo and access to both footer buttons in portrait and landscape.

## Testing the current house on a phone or tablet

Open the same floor and camera angle on each device, with the same shadow and heatmap settings. Under **Lieblingsansichten**, choose **Gerätetest starten**. Keep the panel in the foreground and hold orientation steady. The test restores the view after three runs of 60 frames. Use **Abbrechen** to stop. Changing orientation or switching apps also stops the test.

Run once with **Energiesparmodus bei Kamerabewegungen** off and again with it on. The second resolution in the result describes the final moving frame. Check that the view sharpens after zooming, cancelling the benchmark and completing it.

Record the phone or tablet model, OS, browser or companion app, orientation and a screenshot of the results. Lower frame intervals are better. The median represents a typical frame, P95 highlights slow frames and the last count shows intervals above 50 ms. This measures rendering during camera motion, excluding initial load and physical device response time.

For a separate live-data check, disconnect only the viewing device from the network and wait for the warning. Restore the connection and compare the room card and heatmap with Home Assistant. The automated test simulates a stale cache, a late reply, a light group, missing temperature data and two thermostats.

## Standalone demo benchmark

Run `npm run benchmark --prefix tests` from the repository root. This creates an ignored, self-contained file named `tests/device-test.html`. Copy the file to the test device and open it in a browser with WebGL 2 and JavaScript enabled. If the device only previews local HTML, serve this single file on a trusted local web server. The page needs no login and sends no results.

1. Record the device model, browser and OS. Close other busy tabs. Tap **Gerätetest starten** and leave the page in the foreground. The test recreates the demo three times and rotates the camera through 60 frames per run.
2. Record the three results, screen size and orientation. **Aufbau** measures panel creation through two animation frames, excluding page download and initial module loading. Median and P95 describe frame intervals in milliseconds. The last count is the number of intervals over 50 ms.
3. Repeat in landscape. Switching orientation or leaving the page during a run invalidates that run. After the test, background and reopen the page and check that the model still responds to dragging and zooming.
4. Repeat on a tablet. Compare results only for the same setup. A synthetic scene or software-rendered desktop result cannot predict the frame rate of a detailed private house.

| Device / OS / browser | Viewport / orientation | Run | Setup ms | Median ms | P95 ms | Over 50 ms | Visible stalls / resume |
| --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | | |

## Furnishing backups

The browser suite uses a simulated storage connection to check the file download, review, cancel, conflict and restore controls. From the repository root, run `python tests/test_backup.py` in a Python environment with Home Assistant installed to test the actual storage handlers and validation against an in-memory store. This test bypasses the WebSocket decorators and does not check HA login permissions.

## Model changes

Run `python tests/test_migration.py` from the project root in the Home Assistant Python environment. The options-flow tests use temporary in-memory stores and simulated entities. They cover renamed rooms, explicit choices for ambiguous matches, device replacements, stale revisions, failed writes, restart and rollback.

## Installation and update

`python tests/test_install.py` starts real Home Assistant servers on localhost, each with a temporary configuration that is deleted afterwards. It needs a Python environment with `homeassistant` and the matching `home-assistant-frontend`. The scenarios run in parallel:

- **fresh**: first setup, served files, permissions of administrators and other users, saving, conflict, restoring a backup, restart, model import and rollback.
- **damaged**: an unreadable model, an unknown storage format and invalid local plans. Home Assistant must start, name the cause and leave a way to repair the setup.
- **update**: an older release with a model and furnishings is replaced by the current files. Extract the old release first and pass its folder:

```sh
mkdir -p /tmp/harmony-old && git archive v0.70.0 custom_components | tar -x -C /tmp/harmony-old
python tests/test_install.py --old /tmp/harmony-old/custom_components/harmony_3d
```

Use `--model` and `--edits` to repeat the update with a local model and furnishings. Use `--new` to test an extracted release instead of the working tree.
