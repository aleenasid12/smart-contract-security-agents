/**
 * Mock ADK (Agent Development Kit) implementation
 * Simulates the functionality described in the requirements
 */

export class Agent {
  constructor() {
    this.messageHandlers = new Map();
    this.isInitialized = false;
  }

  async initialize() {
    this.isInitialized = true;
  }

  on(event, handler) {
    if (!this.messageHandlers.has(event)) {
      this.messageHandlers.set(event, []);
    }
    this.messageHandlers.get(event).push(handler);
  }

  emit(event, data) {
    const handlers = this.messageHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          console.error(`Error in event handler for ${event}:`, error);
        }
      });
    }
  }

  // Default send method - will be overridden by A2A bus
  send(event, data) {
    console.log(`[${this.constructor.name}] Sending ${event}:`, Object.keys(data || {}));
  }

  async run(data) {
    throw new Error('run() method must be implemented by subclass');
  }
}

/**
 * Mock loop utility function
 */
export async function loop(callback, options = {}) {
  const { interval = 1000, immediate = false } = options;

  if (immediate) {
    try {
      await callback();
    } catch (error) {
      console.error('Loop callback error:', error);
    }
  }

  return setInterval(async () => {
    try {
      await callback();
    } catch (error) {
      console.error('Loop callback error:', error);
    }
  }, interval);
}

export default { Agent, loop };