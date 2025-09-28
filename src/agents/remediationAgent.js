/**
 * RemediationAgent - AI-powered vulnerability remediation system
 * Uses Claude 4 API to propose fixes for vulnerabilities reported by AuditAgent
 */

import { Agent } from "../utils/adk.js";
import { LocalLLM } from "../utils/localLLM.js";
import { logger } from "../utils/logger.js";

export default class RemediationAgent extends Agent {
  constructor() {
    super();
    this.name = 'RemediationAgent';
    this.localLLM = new LocalLLM();
    this.remediationHistory = [];
    this.fixDatabase = new Map();
  }

  async initialize() {
    logger.lifecycle(this.name, 'started');
    this.setupMessageHandlers();
    this.initializeFixDatabase();
  }

  setupMessageHandlers() {
    // Handle remediation requests from other agents
    this.on('remediation_request', async (data) => {
      await this.handleRemediationRequest(data);
    });

    // Handle specific fix requests
    this.on('fix_request', async (data) => {
      await this.generateSpecificFix(data);
    });

    // Handle vulnerability pattern analysis
    this.on('pattern_analysis', async (data) => {
      await this.analyzeVulnerabilityPatterns(data);
    });
  }

  initializeFixDatabase() {
    logger.info(this.name, 'Initializing vulnerability fix database...');

    // Pre-populate common fixes
    this.fixDatabase.set('reentrancy', {
      pattern: /reentrancy|external.*call.*before.*state/i,
      commonFixes: [
        'Use OpenZeppelin ReentrancyGuard',
        'Implement checks-effects-interactions pattern',
        'Use pull-over-push payment pattern'
      ]
    });

    this.fixDatabase.set('integer_overflow', {
      pattern: /overflow|underflow|arithmetic/i,
      commonFixes: [
        'Upgrade to Solidity 0.8+',
        'Use OpenZeppelin SafeMath library',
        'Add manual overflow checks'
      ]
    });

    logger.success(this.name, `Fix database initialized with ${this.fixDatabase.size} patterns`);
  }

  /**
   * Main remediation function
   */
  async run({ issues, severity, contractName = 'UnknownContract', source = 'direct' }) {
    try {
      logger.lifecycle(this.name, 'remediation_started', {
        source,
        contractName,
        issueCount: issues?.length || 0,
        severity
      });

      if (!issues || issues.length === 0) {
        logger.info(this.name, 'No issues to remediate');
        return { fixes: [], message: 'No vulnerabilities found' };
      }

      // Generate AI-powered fix suggestions
      const remediation = await this.generateRemediationSuggestions(issues, contractName);

      logger.lifecycle(this.name, 'remediation_completed', {
        contractName,
        fixesGenerated: remediation.fixes?.length || 0,
        estimatedTime: remediation.estimatedFixTime
      });

      // Store remediation history
      this.storeRemediationHistory(issues, remediation, source);

      return remediation;

    } catch (error) {
      logger.error(this.name, `Remediation failed: ${error.message}`, { error: error.stack });
      throw error;
    }
  }

  /**
   * Handle remediation requests from other agents via A2A
   */
  async handleRemediationRequest(data) {
    const { issues, deploymentId, contractName, source, context } = data;

    logger.info(this.name, `Processing remediation request`, {
      source,
      context,
      deploymentId,
      contractName,
      issueCount: issues?.length || 0
    });

    try {
      const remediation = await this.run({
        issues,
        contractName,
        source: source || 'unknown'
      });

      // Send results back to requester
      const responseEvent = `${source.toLowerCase()}_remediation_response`;
      this.send(responseEvent, {
        deploymentId,
        contractName,
        remediation,
        context,
        timestamp: new Date().toISOString(),
        source: this.name
      });

      logger.lifecycle(this.name, 'message_sent', {
        target: source,
        messageType: responseEvent,
        fixCount: remediation.fixes?.length || 0
      });

    } catch (error) {
      // Send error response
      const errorEvent = `${source.toLowerCase()}_remediation_error`;
      this.send(errorEvent, {
        deploymentId,
        contractName,
        error: error.message,
        timestamp: new Date().toISOString(),
        source: this.name
      });

      logger.error(this.name, `Failed to process remediation request`, { error: error.message });
    }
  }

  /**
   * Generate rule-based remediation suggestions using local LLM
   */
  async generateRemediationSuggestions(vulnerabilities, contractName) {
    logger.info(this.name, `Generating local remediation suggestions`, {
      contractName,
      vulnerabilityCount: vulnerabilities.length
    });

    try {
      // Use local LLM for rule-based remediation
      const localResponse = await this.localLLM.generateRemediationSuggestions(vulnerabilities);

      const result = {
        success: true,
        timestamp: new Date().toISOString(),
        contractName,
        vulnerabilityCount: vulnerabilities.length,
        fixes: localResponse.fixes,
        summary: localResponse.summary,
        estimatedFixTime: localResponse.estimatedFixTime,
        confidence: localResponse.confidence,
        methodology: 'Local rule-based analysis'
      };

      logger.success(this.name, `Generated ${localResponse.fixes.length} fix suggestions`, {
        contractName,
        criticalPriority: localResponse.fixes.filter(f => f.priority === 'critical').length,
        highPriority: localResponse.fixes.filter(f => f.priority === 'high').length,
        estimatedTime: result.estimatedFixTime,
        methodology: 'local_rule_based'
      });

      return result;

    } catch (error) {
      logger.error(this.name, `Local remediation generation failed`, { error: error.message });

      // Fallback to basic pattern-based fixes
      return this.generatePatternBasedFixes(vulnerabilities, contractName);
    }
  }

  /**
   * Enhance AI suggestions with pattern-based fixes
   */
  async enhanceWithPatternFixes(aiFixes, vulnerabilities) {
    logger.debug(this.name, 'Enhancing AI fixes with pattern matching');

    const enhancedFixes = [...aiFixes];

    for (const vulnerability of vulnerabilities) {
      const vulnText = `${vulnerability.title} ${vulnerability.description}`.toLowerCase();

      for (const [pattern, fixData] of this.fixDatabase) {
        if (fixData.pattern.test(vulnText)) {
          // Check if AI already covered this
          const alreadyCovered = aiFixes.some(fix =>
            fix.vulnerability.toLowerCase().includes(pattern)
          );

          if (!alreadyCovered) {
            enhancedFixes.push({
              vulnerability: vulnerability.title,
              severity: vulnerability.severity,
              explanation: `Pattern-based fix for ${pattern} vulnerability`,
              codefix: `// Pattern-based suggestion for ${pattern}\n${fixData.commonFixes.join('\n// ')}`,
              alternatives: fixData.commonFixes,
              source: 'pattern_matching',
              confidence: 'medium'
            });
          }
        }
      }
    }

    return enhancedFixes;
  }

  /**
   * Prioritize fixes by severity, impact, and complexity
   */
  prioritizeFixes(fixes, vulnerabilities) {
    return fixes.map(fix => {
      const vulnerability = vulnerabilities.find(v =>
        v.title === fix.vulnerability ||
        fix.vulnerability.includes(v.title)
      );

      let priority = 'medium';
      let complexity = 'medium';

      if (vulnerability) {
        // Priority based on severity
        if (vulnerability.severity === 'critical') priority = 'critical';
        else if (vulnerability.severity === 'high') priority = 'high';
        else if (vulnerability.severity === 'low') priority = 'low';

        // Complexity estimation
        if (fix.codefix.includes('OpenZeppelin')) complexity = 'low';
        else if (fix.codefix.includes('modifier') || fix.codefix.includes('require')) complexity = 'low';
        else if (fix.codefix.includes('refactor') || fix.codefix.includes('redesign')) complexity = 'high';
      }

      return {
        ...fix,
        priority,
        complexity,
        estimatedEffort: this.estimateEffort(complexity),
        implementationOrder: this.getImplementationOrder(priority, complexity)
      };
    }).sort((a, b) => a.implementationOrder - b.implementationOrder);
  }

  /**
   * Calculate estimated fix time
   */
  calculateEstimatedFixTime(fixes) {
    const effortMap = { 'low': 30, 'medium': 60, 'high': 120 };
    const totalMinutes = fixes.reduce((sum, fix) => {
      return sum + (effortMap[fix.complexity] || 60);
    }, 0);

    if (totalMinutes < 60) return `${totalMinutes} minutes`;
    const hours = Math.round(totalMinutes / 60 * 10) / 10;
    return `${hours} hours`;
  }

  /**
   * Estimate effort for a given complexity
   */
  estimateEffort(complexity) {
    const effortMap = {
      'low': '15-30 minutes',
      'medium': '30-60 minutes',
      'high': '1-3 hours'
    };
    return effortMap[complexity] || '30-60 minutes';
  }

  /**
   * Get implementation order (lower number = higher priority)
   */
  getImplementationOrder(priority, complexity) {
    const priorityWeight = {
      'critical': 1,
      'high': 2,
      'medium': 3,
      'low': 4
    };

    const complexityWeight = {
      'low': 0.1,
      'medium': 0.2,
      'high': 0.3
    };

    return (priorityWeight[priority] || 3) + (complexityWeight[complexity] || 0.2);
  }

  /**
   * Generate pattern-based fixes as fallback
   */
  async generatePatternBasedFixes(vulnerabilities, contractName) {
    logger.warn(this.name, 'Falling back to pattern-based fixes');

    const fixes = [];

    for (const vulnerability of vulnerabilities) {
      fixes.push({
        vulnerability: vulnerability.title,
        severity: vulnerability.severity,
        explanation: 'Basic security recommendation',
        codefix: '// Please implement appropriate security measures',
        alternatives: ['Follow OpenZeppelin standards', 'Conduct security audit'],
        source: 'fallback',
        priority: vulnerability.severity,
        complexity: 'medium',
        confidence: 'low'
      });
    }

    return {
      success: true,
      timestamp: new Date().toISOString(),
      contractName,
      fixes,
      summary: `Generated ${fixes.length} basic remediation suggestions`,
      estimatedFixTime: this.calculateEstimatedFixTime(fixes),
      confidence: 'low',
      methodology: 'Pattern-based fallback'
    };
  }

  /**
   * Generate specific fix for a particular vulnerability type
   */
  async generateSpecificFix(data) {
    const { vulnerabilityType, contractCode, severity } = data;

    logger.info(this.name, `Generating specific fix`, {
      vulnerabilityType,
      severity,
      hasCode: !!contractCode
    });

    // This would implement specific fix generation logic
    // For now, return a mock response
    const fix = {
      vulnerabilityType,
      severity,
      suggestion: `Specific fix for ${vulnerabilityType}`,
      timestamp: new Date().toISOString()
    };

    return fix;
  }

  /**
   * Analyze vulnerability patterns across multiple contracts
   */
  async analyzeVulnerabilityPatterns(data) {
    const { contracts, timeframe } = data;

    logger.info(this.name, `Analyzing vulnerability patterns`, {
      contractCount: contracts?.length || 0,
      timeframe
    });

    // Pattern analysis logic would go here
    const patterns = {
      mostCommon: 'Reentrancy',
      trending: 'Access Control',
      severity: 'Medium',
      recommendation: 'Implement OpenZeppelin standards'
    };

    return patterns;
  }

  /**
   * Store remediation history for analysis
   */
  storeRemediationHistory(issues, remediation, source) {
    const historyEntry = {
      timestamp: new Date().toISOString(),
      source,
      issueCount: issues.length,
      severities: issues.map(i => i.severity),
      fixesGenerated: remediation.fixes?.length || 0,
      estimatedTime: remediation.estimatedFixTime,
      success: remediation.success
    };

    this.remediationHistory.push(historyEntry);

    // Keep only last 50 entries
    if (this.remediationHistory.length > 50) {
      this.remediationHistory = this.remediationHistory.slice(-50);
    }

    logger.debug(this.name, 'Stored remediation history entry', {
      totalEntries: this.remediationHistory.length
    });
  }

  /**
   * Get agent status and statistics
   */
  getStatus() {
    const recentRemediations = this.remediationHistory.slice(-5);
    const totalRemediations = this.remediationHistory.length;
    const successRate = totalRemediations > 0
      ? Math.round((this.remediationHistory.filter(r => r.success).length / totalRemediations) * 100)
      : 0;

    return {
      agent: this.name,
      status: 'active',
      totalRemediations,
      successRate: `${successRate}%`,
      fixDatabaseSize: this.fixDatabase.size,
      recentActivity: recentRemediations.length,
      aiProvider: 'Claude (Mock)',
      capabilities: [
        'AI-powered fix generation',
        'Pattern-based recommendations',
        'Severity-based prioritization',
        'Implementation time estimation'
      ],
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get remediation metrics for reporting
   */
  getMetrics() {
    const timeframes = {
      last24h: this.remediationHistory.filter(r =>
        new Date(r.timestamp) > new Date(Date.now() - 24 * 60 * 60 * 1000)
      ),
      last7d: this.remediationHistory.filter(r =>
        new Date(r.timestamp) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      )
    };

    return {
      totalRemediations: this.remediationHistory.length,
      last24h: timeframes.last24h.length,
      last7d: timeframes.last7d.length,
      averageFixesPerRequest: this.remediationHistory.length > 0
        ? Math.round(this.remediationHistory.reduce((sum, r) => sum + r.fixesGenerated, 0) / this.remediationHistory.length)
        : 0,
      commonSeverities: this.getCommonSeverities(),
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get most common vulnerability severities
   */
  getCommonSeverities() {
    const severityCounts = {};

    this.remediationHistory.forEach(entry => {
      entry.severities.forEach(severity => {
        severityCounts[severity] = (severityCounts[severity] || 0) + 1;
      });
    });

    return Object.entries(severityCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([severity, count]) => ({ severity, count }));
  }
}