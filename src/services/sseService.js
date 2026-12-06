'use strict';

class SSEService {
  constructor() {
    this.clients = new Set();
  }

  addClient(res, user) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, userId: user.userId })}\n\n`);

    const client = { res, user };
    this.clients.add(client);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        this.clients.delete(client);
      }
    }, 25000);

    res.on('close', () => {
      clearInterval(keepAlive);
      this.clients.delete(client);
    });
  }

  broadcast(event, payload = {}, filterFn = null) {
    const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of this.clients) {
      if (filterFn && !filterFn(client.user)) continue;
      try {
        client.res.write(data);
      } catch {
        this.clients.delete(client);
      }
    }
  }

  closeAll() {
    for (const client of this.clients) {
      try {
        client.res.end();
      } catch {
        // ignore
      }
    }
    this.clients.clear();
  }
}

module.exports = SSEService;
