const AntiCheat = (() => {
  'use strict';

  const state = { suspicion: 0, flags: [], shots: 0, hits: 0, perfectAimStreak: 0 };

  function reset() {
    state.suspicion = 0;
    state.flags = [];
    state.shots = 0;
    state.hits = 0;
    state.perfectAimStreak = 0;
  }

  function flag(reason) {
    state.suspicion = Math.min(100, state.suspicion + 25);
    if (state.flags.length < 20) state.flags.push(reason);
    return state.suspicion;
  }

  function decide() {
    return state.suspicion >= 100;
  }

  function registerShot(hit, perfectAim) {
    state.shots += 1;
    if (hit) state.hits += 1;
    if (perfectAim) state.perfectAimStreak += 1;
    else state.perfectAimStreak = 0;
    if (state.perfectAimStreak === 5) flag('précision aimbot possible');
    if (state.shots === 20 && state.hits / state.shots > 0.95) flag('précision impossible');
  }

  function validateEvent(event) {
    if (event && event.isTrusted === false) {
      flag('événement scripté');
      return false;
    }
    return true;
  }

  function validateMovement(distance, dt = 0.05, speedFactor = 1) {
    const frame = Math.max(0.001, Math.min(0.05, dt));
    const maxDistance = 0.25 * (frame / 0.05) * speedFactor;
    if (distance > maxDistance) {
      flag('vitesse impossible');
      return false;
    }
    return true;
  }

  function validateGamepad(pad) {
    if (!pad) return true;
    if (pad.mapping && pad.mapping !== 'standard') {
      flag('manette non standard');
      return false;
    }
    for (const axis of pad.axes) {
      if (!Number.isFinite(axis) || Math.abs(axis) > 1) {
        flag('axe manette invalide');
        return false;
      }
    }
    return true;
  }

  function getSuspicion() {
    return state.suspicion;
  }

  function getFlags() {
    return state.flags.slice();
  }

  return { reset, flag, decide, registerShot, validateEvent, validateMovement, validateGamepad, getSuspicion, getFlags };
})();
