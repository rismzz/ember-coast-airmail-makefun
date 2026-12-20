// Screenshot staging: ?shot=cover|play|end|menu poses the real game in a
// deterministic, photogenic state so screenshots are honest renders of play.
export function shotMode() {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  return ['cover', 'play', 'end', 'menu'].includes(shot) ? shot : null;
}

export function stageShot(game, shot) {
  if (shot === 'menu') {
    game.state = 'menu';
    game.plane.x = -420; game.plane.y = 300; game.plane.z = -980;
    game.plane.heading = 0.72; game.plane.bank = -0.34; game.plane.pitch = 0.08;
    game.plane.speed = 70; game.plane.throttle = 0.72;
    game.snapCamera();
    return;
  }
  if (shot === 'cover') {
    // Banking toward ring 1 over Home Atoll, sun ahead-left, HUD lit.
    game.startMission('rings');
    game.plane.x = 150; game.plane.y = 228; game.plane.z = 310;
    game.plane.heading = 0.5; game.plane.bank = -0.38; game.plane.pitch = 0.1;
    game.plane.speed = 71; game.plane.throttle = 0.78; game.plane.fuel = 92;
    game.mission.score = 1450; game.mission.time = 64;
    game.mission.message = 'Dead centre! +500'; game.mission.messageT = 3;
    game.snapCamera();
    return;
  }
  if (shot === 'play') {
    // Mail parcel under canopy, dropping toward the Palm Cay pad.
    game.startMission('mail');
    game.plane.x = 1330; game.plane.y = 330; game.plane.z = 760;
    game.plane.heading = 0.82; game.plane.bank = 0.3; game.plane.pitch = -0.06;
    game.plane.speed = 58; game.plane.throttle = 0.55; game.plane.fuel = 78;
    game.mission.parcelsLeft = 3; game.mission.delivered = 1; game.mission.score = 980;
    game.mission.time = 118;
    game.mission.parcels.push({
      x: 1510, y: 235, z: 1010, vx: 12, vy: -10, vz: 16, landed: false, windX: 3, windZ: -2,
    });
    game.mission.message = 'Parcel away — 3 left in the hold'; game.mission.messageT = 3;
    game.snapCamera();
    return;
  }
  if (shot === 'end') {
    // Final approach to Gullwing runway 27, gear down, lights blinking.
    game.startMission('landing');
    game.plane.x = -1420; game.plane.y = 205; game.plane.z = 1438;
    game.plane.heading = -Math.PI / 2 + 0.02; game.plane.bank = 0.07;
    game.plane.pitch = -0.04; game.plane.speed = 47; game.plane.throttle = 0.38;
    game.plane.gearDown = true; game.plane.fuel = 64;
    game.mission.time = 142; game.mission.score = 620;
    game.mission.message = 'Gear down — runway 27 in sight'; game.mission.messageT = 3;
    game.snapCamera();
  }
}
