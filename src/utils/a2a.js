/**
 * Mock A2A (Agent-to-Agent) Protocol implementation
 * Simulates inter-agent communication functionality
 */

import { EventEmitter } from 'events';

export class A2A extends EventEmitter {
  constructor(options = {}) {
    super();
    this.namespace = options.namespace || 'default';
    this.enableLogging = options.enableLogging || false;
    this.retryAttempts = options.retryAttempts || 3;
    this.timeout = options.timeout || 30000;
    this.agents = new Map();
    this.messageQueue = [];

    if (this.enableLogging) {
      console.log(`[A2A] Initialized communication bus: ${this.namespace}`);
    }
  }

  register(agentName, agentInstance) {
    this.agents.set(agentName, agentInstance);

    // Override the agent's send method to route through A2A bus
    const originalSend = agentInstance.send;
    agentInstance.send = (event, data) => {
      this.send(agentName, event, data);
    };

    if (this.enableLogging) {
      console.log(`[A2A] Registered agent: ${agentName}`);
    }
  }

  send(fromAgent, event, data) {
    // Route message based on event name or target
    const message = {
      from: fromAgent,
      event,
      data,
      timestamp: new Date().toISOString(),
      id: Math.random().toString(36).substr(2, 9)
    };

    if (this.enableLogging) {
      console.log(`[A2A] Message: ${fromAgent} -> ${event}`, Object.keys(data || {}));
    }

    // Store message in queue for debugging
    this.messageQueue.push(message);
    if (this.messageQueue.length > 100) {
      this.messageQueue = this.messageQueue.slice(-100);
    }

    // Route to appropriate agent
    this.routeMessage(message);
  }

  routeMessage(message) {
    const { event, data } = message;

    // Simple routing based on event names
    let targetAgent = null;

    if (event.includes('audit') || event === 'scan_contract') {
      targetAgent = this.agents.get('audit');
    } else if (event.includes('remediation')) {
      targetAgent = this.agents.get('remediation');
    } else if (event.includes('predictive')) {
      targetAgent = this.agents.get('predictive');
    } else if (event.includes('devops') || event === 'contract_deployed') {
      targetAgent = this.agents.get('devops');
    } else if (event.includes('monitor') || event === 'security_alert') {
      targetAgent = this.agents.get('monitor');
    }

    // Deliver message to target agent
    if (targetAgent && targetAgent.emit) {
      try {
        // Use setTimeout to simulate async message delivery
        setTimeout(() => {
          targetAgent.emit(event, data);
        }, 10);
      } catch (error) {
        console.error(`[A2A] Message delivery failed:`, error);
        this.emit('message_failed', { event, error: error.message });
      }
    } else {
      // Broadcast to all agents if no specific target
      this.broadcast(event, data);
    }
  }

  broadcast(event, data) {
    for (const [agentName, agent] of this.agents) {
      if (agent.emit) {
        try {
          setTimeout(() => {
            agent.emit(event, data);
          }, 10);
        } catch (error) {
          console.error(`[A2A] Broadcast to ${agentName} failed:`, error);
        }
      }
    }
  }

  getMessageHistory() {
    return this.messageQueue.slice();
  }

  getRegisteredAgents() {
    return Array.from(this.agents.keys());
  }

  async close() {
    this.agents.clear();
    this.messageQueue = [];
    this.removeAllListeners();

    if (this.enableLogging) {
      console.log(`[A2A] Communication bus closed`);
    }
  }
}

export default A2A;