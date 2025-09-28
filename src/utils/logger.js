/**
 * Centralized logging utility for Smart Contract Security Agent System
 * Provides consistent, timestamped console output across all agents
 */

class Logger {
  constructor() {
    this.colors = {
      reset: '\x1b[0m',
      bright: '\x1b[1m',
      dim: '\x1b[2m',
      red: '\x1b[31m',
      green: '\x1b[32m',
      yellow: '\x1b[33m',
      blue: '\x1b[34m',
      magenta: '\x1b[35m',
      cyan: '\x1b[36m',
      white: '\x1b[37m',
      gray: '\x1b[90m'
    };

    this.agentColors = {
      MonitorAgent: this.colors.cyan,
      AuditAgent: this.colors.yellow,
      DevOpsAgent: this.colors.green,
      RemediationAgent: this.colors.magenta,
      PredictiveAgent: this.colors.blue,
      System: this.colors.bright
    };
  }

  /**
   * Get current timestamp in readable format
   */
  getTimestamp() {
    const now = new Date();
    return now.toISOString().replace('T', ' ').substring(0, 19);
  }

  /**
   * Format log message with timestamp and agent colors
   */
  formatMessage(level, agentName, message, data = null) {
    const timestamp = this.getTimestamp();
    const color = this.agentColors[agentName] || this.colors.white;
    const levelColor = this.getLevelColor(level);

    let formattedMessage = `${this.colors.gray}[${timestamp}]${this.colors.reset} `;
    formattedMessage += `${levelColor}${level.toUpperCase()}${this.colors.reset} `;
    formattedMessage += `${color}${agentName}:${this.colors.reset} ${message}`;

    if (data) {
      formattedMessage += `\n${this.colors.dim}${JSON.stringify(data, null, 2)}${this.colors.reset}`;
    }

    return formattedMessage;
  }

  /**
   * Get color for log level
   */
  getLevelColor(level) {
    switch (level.toLowerCase()) {
      case 'error': return this.colors.red;
      case 'warn': return this.colors.yellow;
      case 'info': return this.colors.blue;
      case 'debug': return this.colors.gray;
      case 'success': return this.colors.green;
      default: return this.colors.white;
    }
  }

  /**
   * Log info message
   */
  info(agentName, message, data = null) {
    console.log(this.formatMessage('info', agentName, message, data));
  }

  /**
   * Log success message
   */
  success(agentName, message, data = null) {
    console.log(this.formatMessage('success', agentName, message, data));
  }

  /**
   * Log warning message
   */
  warn(agentName, message, data = null) {
    console.log(this.formatMessage('warn', agentName, message, data));
  }

  /**
   * Log error message
   */
  error(agentName, message, data = null) {
    console.log(this.formatMessage('error', agentName, message, data));
  }

  /**
   * Log debug message
   */
  debug(agentName, message, data = null) {
    if (process.env.DEBUG_MODE === 'true') {
      console.log(this.formatMessage('debug', agentName, message, data));
    }
  }

  /**
   * Log agent lifecycle events
   */
  lifecycle(agentName, event, data = null) {
    const eventMessages = {
      'started': `Agent initialized and ready`,
      'stopped': `Agent stopped`,
      'message_sent': `Message sent to`,
      'message_received': `Message received from`,
      'loop_iteration': `Loop iteration completed`,
      'audit_started': `Security audit initiated`,
      'audit_completed': `Security audit completed`,
      'remediation_started': `Remediation analysis started`,
      'remediation_completed': `Remediation suggestions generated`,
      'prediction_started': `Predictive analysis initiated`,
      'prediction_completed': `Predictive analysis completed`
    };

    const message = eventMessages[event] || event;
    this.info(agentName, message, data);
  }

  /**
   * Log parallel execution events
   */
  parallel(message, agentResults = {}) {
    console.log(this.formatMessage('info', 'System', `🔄 ${message}`));

    if (Object.keys(agentResults).length > 0) {
      console.log(`${this.colors.dim}┌─ Parallel Results:${this.colors.reset}`);
      Object.entries(agentResults).forEach(([agent, result], index, arr) => {
        const isLast = index === arr.length - 1;
        const prefix = isLast ? '└─' : '├─';
        const color = this.agentColors[agent] || this.colors.white;
        console.log(`${this.colors.dim}${prefix} ${color}${agent}:${this.colors.reset} ${result}`);
      });
    }
  }

  /**
   * Log system startup banner
   */
  banner() {
    const banner = `
${this.colors.cyan}╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║          Smart Contract Security Agent System                ║
║                    Multi-Agent Framework                     ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝${this.colors.reset}

${this.colors.green}🚀 Initializing 5-Agent Security System...${this.colors.reset}
${this.colors.blue}📡 A2A Protocol Communication Bus Active${this.colors.reset}
${this.colors.yellow}🔒 Mock Security APIs Enabled${this.colors.reset}
`;
    console.log(banner);
  }
}

// Export singleton instance
export const logger = new Logger();

// Export convenient log function
export const log = (agentName, message, level = 'info', data = null) => {
  return logger[level](agentName, message, data);
};

export default logger;