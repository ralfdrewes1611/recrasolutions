// Gesimuleerde in-lite-koppeling. Mock-service zodat later een echte API kan worden ingeplugd.
// Vervang de bodies door echte HTTP-calls; de interface blijft gelijk.

const delay = (ms = 220) => new Promise((r) => setTimeout(r, ms));

const hubs = {}; // in-memory mock state per hub

function ensure(hubId) {
  if (!hubs[hubId]) {
    hubs[hubId] = { hubId, online: true, power: true, scene: 'none', color: '#ffd9a0', brightness: 100, schedule: null };
  }
  return hubs[hubId];
}

export const InliteService = {
  // Status van een hub ophalen (mock).
  async getHubStatus(hubId = 'demo-hub') {
    await delay(180);
    return { ...ensure(hubId), ts: Date.now() };
  },
  // Actieve sc\u00e8ne instellen, bv. 'gastAankomst', 'bezettingLichtsensor', 'beweging', 'seizoensthema', 'none'.
  async setScene(scene, hubId = 'demo-hub') {
    await delay();
    const h = ensure(hubId);
    h.scene = scene;
    return { ...h, ts: Date.now() };
  },
  // Kleur van de verlichting instellen (hex).
  async setColor(color, hubId = 'demo-hub') {
    await delay();
    const h = ensure(hubId);
    h.color = color;
    return { ...h, ts: Date.now() };
  },
  // Schema instellen, bv. { aan: '17:30', uit: '23:30', dimLaat: 40 }.
  async setSchedule(schedule, hubId = 'demo-hub') {
    await delay();
    const h = ensure(hubId);
    h.schedule = schedule;
    return { ...h, ts: Date.now() };
  },
};

export default InliteService;
