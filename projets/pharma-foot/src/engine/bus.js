/* Bus d'événements : la logique de jeu publie, le rendu / l'audio / le HUD écoutent.
   Aucun module de gameplay n'appelle l'audio ou les effets directement, ce qui
   permet d'ajouter un son ou une particule sans toucher aux règles.

   Les charges utiles sont des objets réutilisés par l'émetteur : un auditeur qui
   doit conserver une valeur la copie. Zéro allocation par émission. */

export function createBus() {
  const map = new Map();
  const errored = new Set();
  return {
    on(type, fn) {
      let l = map.get(type);
      if (!l) { l = []; map.set(type, l); }
      l.push(fn);
      return () => { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); };
    },
    emit(type, payload) {
      const l = map.get(type);
      if (!l) return;
      for (let i = 0; i < l.length; i++) {
        try { l[i](payload); }
        catch (e) {
          const key = type + i;
          if (!errored.has(key)) { errored.add(key); console.error('[bus] ' + type, e); }
        }
      }
    },
    clear() { map.clear(); }
  };
}

/* Catalogue des événements — un seul endroit pour les connaître tous.
   payload entre parenthèses. */
export const EV = {
  BALL_KICK: 'ball:kick',        // {power, x, z, dx, dz, kind:'shot'|'pass'|'clear'}
  BALL_TOUCH: 'ball:touch',      // {x, y, z, strength}
  BALL_POST: 'ball:post',        // {x, y, z}
  BALL_CONTROL: 'ball:control',  // {player}
  TACKLE: 'tackle',              // {player, x, z, dx, dz}
  TACKLE_HIT: 'tackle:hit',      // {tackler, victim}
  FOUL: 'foul',                  // {fouler, victim, penalty}
  SAVE: 'gk:save',               // {player}
  GOAL: 'goal',                  // {team, scorer, own}
  WHISTLE: 'whistle',            // {long}
  PHASE: 'phase',                // {from, to}
  KICKOFF: 'kickoff',            // {team}
  REPLAY_START: 'replay:start',
  REPLAY_END: 'replay:end',
  MATCH_END: 'match:end',        // {score}
  PLAYER_JOIN: 'player:join',    // {human}
  PLAYER_PHOTO: 'player:photo',  // {human}
  LOBBY_CHANGE: 'lobby:change',
  SPRINT_EMPTY: 'sprint:empty'   // {player}
};
