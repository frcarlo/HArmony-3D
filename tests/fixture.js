// Use the public example, with synthetic states only. Never connect to HA.
window.makeDemo = async function (floors) {
  const panel = document.createElement('harmony-house');
  const states = {};
  function entity(id, state, attributes) {
    states[id] = {entity_id: id, state, attributes: {friendly_name: id, ...attributes}};
    return id;
  }
  const lamp = entity('light.studio', 'on', {brightness: 160, rgb_color: [255, 190, 110]});
  const contact = entity('binary_sensor.window', 'off', {device_class: 'window'});
  const blind = entity('cover.studio', 'open', {device_class: 'shutter', current_position: 75});
  const sensor = entity('sensor.studio', '20', {device_class: 'temperature', unit_of_measurement: '°C'});
  const thermostat = entity('climate.atelier', 'heat', {current_temperature: 19, temperature: 21, hvac_action: 'idle'});
  const [studio, atelier] = floors[0].rooms;
  studio.extra = [lamp, contact, blind, sensor];
  atelier.extra = [thermostat];
  const floor = floors[0].name;
  document.body.append(panel);
  panel.panel = {config: {floors}};
  await panel.loading;
  if (!panel.renderer) throw new Error('WebGL 2 unavailable or panel failed to load');
  panel.clock = 720;
  panel.edits = {rooms: {}, revision: 1, items: [
    {floor, type: 'window', x: 200, z: 5, w: 120, d: 8, turn: 0, contact, cover: blind},
    {floor, type: 'sofa', x: 200, z: 310, w: 195, d: 85, turn: 180},
    {floor, type: 'table', x: 550, z: 200, w: 135, d: 80, turn: 0},
    {floor, type: 'strip', x: 200, z: 255, w: 150, d: 5, turn: 0, height: 10, entity: lamp}
  ]};
  panel.hass = {states, entities: {}, devices: {}, areas: {}, config: {}, user: {is_admin: true}};
  panel.applyEdits();
  panel.select(0, false);
  panel.setCard(false);
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  return panel;
};
