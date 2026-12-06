'use strict';

class SlaWorker {
  constructor(ticketService, intervalMs = 30000) {
    this.ticketService = ticketService;
    this.intervalMs = intervalMs;
    this.timer = null;
  }

  start() {
    if (this.timer) return;
    // Run an initial check on startup, then periodically
    try {
      this.ticketService.runMaintenanceCycle();
    } catch (err) {
      console.error('[SLA Worker] Initial check failed:', err.message);
    }
    this.timer = setInterval(() => {
      try {
        this.ticketService.runMaintenanceCycle();
      } catch (err) {
        console.error('[SLA Worker] Periodic check failed:', err.message);
      }
    }, this.intervalMs);
    this.timer.unref();
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}

module.exports = SlaWorker;
