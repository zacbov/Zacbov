/* Relais WebSocket côté écran. L'écran est autoritaire : les manettes
   n'envoient que des entrées, il leur renvoie l'état utile et les vibrations. */

export const RELAY = 'wss://pharmafoot.zacharybov.workers.dev/ws';

export function createNet(ctx, room, onMsg) {
  let ws = null, open = false, tries = 0, closed = false;

  function connect() {
    if (closed) return;
    const url = RELAY + '?room=' + encodeURIComponent(room) + '&role=screen&id=screen';
    try { ws = new WebSocket(url); }
    catch (e) { retry(); return; }
    ws.onopen = () => { open = true; tries = 0; ctx.bus.emit('net', { state: 'ok', room }); };
    ws.onclose = () => { open = false; ctx.bus.emit('net', { state: 'retry' }); retry(); };
    ws.onerror = () => ctx.bus.emit('net', { state: 'error' });
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch (err) { return; }
      onMsg(m);
    };
  }
  function retry() {
    if (closed) return;
    tries++;
    setTimeout(connect, Math.min(6000, 700 * tries));
  }
  connect();

  return {
    get open() { return open; },
    send(to, d) { if (open) { try { ws.send(JSON.stringify({ to, d })); } catch (e) {} } },
    close() { closed = true; if (ws) try { ws.close(); } catch (e) {} }
  };
}

export function roomCode(forced) {
  if (forced) return forced.toUpperCase().slice(0, 4);
  let c = null;
  try { c = localStorage.getItem('pf_room'); } catch (e) {}
  if (!c || c.length !== 4) {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    c = '';
    for (let i = 0; i < 4; i++) c += A[(Math.random() * A.length) | 0];
    try { localStorage.setItem('pf_room', c); } catch (e) {}
  }
  return c;
}
