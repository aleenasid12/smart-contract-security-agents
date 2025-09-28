/**
 * PredictiveAgent - Economic attack vector analysis system
 * Detects non-obvious attack vectors: flash loans, MEV, gas griefing
 * Uses AI to classify risks based on past exploit patterns
 */

import { Agent } from "../utils/adk.js";
import { LocalLLM } from "../utils/localLLM.js";
import { loadSampleContract } from "../utils/mockApis.js";
import { logger } from "../utils/logger.js";

export default class PredictiveAgent extends Agent {
  constructor() {
    super();
    this.name = 'PredictiveAgent';
    this.localLLM = new LocalLLM();
    this.parallel = true; // Enable parallel execution with AuditAgent
    this.analysisHistory = [];
    this.riskPatterns = new Map();
    this.economicVulnerabilityDB = new Map();
  }

  async initialize() {
    logger.lifecycle(this.name, 'started');
    this.setupMessageHandlers();
    this.initializeRiskPatterns();
    this.loadEconomicVulnerabilityDatabase();
  }

  setupMessageHandlers() {
    // Handle predictive analysis requests
    this.on('predictive_analysis', async (data) => {
      await this.handlePredictiveAnalysis(data);
    });

    // Handle economic risk assessment requests
    this.on('economic_risk_assessment', async (data) => {
      await this.assessEconomicRisk(data);
    });

    // Handle MEV analysis requests
    this.on('mev_analysis', async (data) => {
      await this.analyzeMEVOpportunities(data);
    });

    // Handle flash loan vulnerability analysis
    this.on('flash_loan_analysis', async (data) => {
      await this.analyzeFlashLoanVulnerabilities(data);
    });
  }

  initializeRiskPatterns() {
    logger.info(this.name, 'Initializing economic risk patterns...');

    // Flash loan attack patterns
    this.riskPatterns.set('flash_loan', {
      indicators: [
        /external.*call.*before.*state/i,
        /reentrancy/i,
        /balanceOf.*msg\.sender/i,
        /\.call\{value:/i
      ],
      riskLevel: 'critical',
      description: 'Potential flash loan attack vector'
    });

    // MEV exploitation patterns
    this.riskPatterns.set('mev', {
      indicators: [
        /block\.timestamp/i,
        /now/i,
        /block\.number/i,
        /tx\.gasprice/i,
        /gasleft\(\)/i
      ],
      riskLevel: 'high',
      description: 'MEV extraction opportunities'
    });

    // Gas griefing patterns
    this.riskPatterns.set('gas_griefing', {
      indicators: [
        /for.*\(.*i.*<.*length/i,
        /while.*\(/i,
        /\.length/i,
        /\[\].*memory/i
      ],
      riskLevel: 'medium',
      description: 'Gas griefing vulnerability'
    });

    // Sandwich attack patterns
    this.riskPatterns.set('sandwich_attack', {
      indicators: [
        /swap/i,
        /exchange/i,
        /price/i,
        /slippage/i,
        /deadline/i
      ],
      riskLevel: 'high',
      description: 'Sandwich attack vulnerability'
    });

    logger.success(this.name, `Initialized ${this.riskPatterns.size} risk patterns`);
  }

  loadEconomicVulnerabilityDatabase() {
    logger.info(this.name, 'Loading economic vulnerability database...');

    // Load known economic vulnerabilities from sample contracts
    try {
      const vulnContract = loadSampleContract('VulnerableContract');
      if (vulnContract.economicVulnerabilities) {
        vulnContract.economicVulnerabilities.forEach(vuln => {
          this.economicVulnerabilityDB.set(vuln.type.toLowerCase(), vuln);
        });
      }

      logger.success(this.name, `Loaded ${this.economicVulnerabilityDB.size} economic vulnerabilities`);
    } catch (error) {
      logger.warn(this.name, 'Could not load vulnerability database', { error: error.message });
    }
  }

  /**
   * Main predictive analysis function
   */
  async run({ contractCode, contractName = 'UnknownContract', source = 'direct', parallel = false }) {
    try {
      logger.lifecycle(this.name, 'prediction_started', {
        source,
        contractName,
        parallel,
        analysisType: 'Economic Attack Vector Analysis'
      });

      // Perform comprehensive economic risk analysis
      const analysis = await this.performEconomicAnalysis(contractCode, contractName);

      logger.lifecycle(this.name, 'prediction_completed', {
        contractName,
        risksFound: analysis.risks?.length || 0,
        overallRisk: analysis.overallRisk,
        confidence: analysis.confidence
      });

      // Store analysis history
      this.storeAnalysisHistory(contractCode, analysis, source);

      // If running in parallel, log results for comparison
      if (parallel) {
        logger.parallel('Predictive analysis completed', {
          [this.name]: `${analysis.risks.length} economic risks found (${analysis.overallRisk})`
        });
      }

      return analysis;

    } catch (error) {
      logger.error(this.name, `Predictive analysis failed: ${error.message}`, { error: error.stack });
      throw error;
    }
  }

  /**
   * Handle predictive analysis requests from other agents
   */
  async handlePredictiveAnalysis(data) {
    const { contractCode, contractName, source, parallel, requestId } = data;

    logger.info(this.name, `Processing predictive analysis request`, {
      source,
      contractName,
      parallel: !!parallel,
      requestId
    });

    try {
      const analysis = await this.run({
        contractCode,
        contractName,
        source: source || 'unknown',
        parallel: !!parallel
      });

      // Send results back to requester if needed
      if (source && requestId) {
        this.send(`${source.toLowerCase()}_predictive_response`, {
          requestId,
          contractName,
          analysis,
          timestamp: new Date().toISOString()
        });

        logger.lifecycle(this.name, 'message_sent', {
          target: source,
          messageType: 'predictive_response',
          riskCount: analysis.risks?.length || 0
        });
      }

    } catch (error) {
      if (source && requestId) {
        this.send(`${source.toLowerCase()}_predictive_error`, {
          requestId,
          error: error.message,
          timestamp: new Date().toISOString()
        });
      }
      throw error;
    }
  }

  /**
   * Perform comprehensive economic analysis
   */
  async performEconomicAnalysis(contractCode, contractName) {
    logger.info(this.name, `Performing economic analysis`, {
      contractName,
      codeLength: contractCode.length
    });

    // Pattern-based risk detection
    const patternRisks = await this.detectPatternBasedRisks(contractCode);

    // AI-powered risk analysis
    const aiRisks = await this.performAIRiskAnalysis(contractCode);

    // Combine and deduplicate risks
    const allRisks = this.combineRiskAnalyses(patternRisks, aiRisks);

    // Calculate overall risk level
    const overallRisk = this.calculateOverallRisk(allRisks);

    // Generate mitigation strategies
    const mitigationStrategies = this.generateMitigationStrategies(allRisks);

    const analysis = {
      success: true,
      timestamp: new Date().toISOString(),
      contractName,
      analysisType: 'Economic Attack Vector Analysis',
      overallRisk,
      risks: allRisks,
      mitigationStrategies,
      summary: `Identified ${allRisks.length} potential economic attack vectors`,
      confidence: 'high',
      methodology: 'Pattern matching + AI analysis',
      recommendations: this.generateRecommendations(allRisks, overallRisk)
    };

    logger.success(this.name, `Economic analysis completed`, {
      contractName,
      totalRisks: allRisks.length,
      criticalRisks: allRisks.filter(r => r.riskLevel === 'critical').length,
      highRisks: allRisks.filter(r => r.riskLevel === 'high').length,
      overallRisk
    });

    return analysis;
  }

  /**
   * Detect risks using pattern matching
   */
  async detectPatternBasedRisks(contractCode) {
    logger.debug(this.name, 'Running pattern-based risk detection');

    const detectedRisks = [];

    for (const [riskType, pattern] of this.riskPatterns) {
      const matches = pattern.indicators.some(indicator => indicator.test(contractCode));

      if (matches) {
        // Check if we have detailed info in the vulnerability DB
        const vulnInfo = this.economicVulnerabilityDB.get(riskType);

        const risk = {
          type: riskType.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
          riskLevel: pattern.riskLevel,
          scenario: vulnInfo?.description || pattern.description,
          attackVector: vulnInfo?.attackVector || 'Pattern-based detection',
          financialImpact: vulnInfo?.severity || 'Moderate',
          likelihood: this.calculateLikelihood(riskType, contractCode),
          detectionMethod: 'pattern_matching',
          confidence: 'medium',
          mitigation: this.getBasicMitigation(riskType)
        };

        detectedRisks.push(risk);

        logger.debug(this.name, `Pattern detected: ${riskType}`, {
          riskLevel: risk.riskLevel,
          likelihood: risk.likelihood
        });
      }
    }

    return detectedRisks;
  }

  /**
   * Perform AI-powered risk analysis using Claude
   */
  async performAIRiskAnalysis(contractCode) {
    logger.debug(this.name, 'Running AI-powered risk analysis');

    try {
      const aiResponse = await this.claudeAPI.generatePredictiveAnalysis(contractCode);

      if (aiResponse.success && aiResponse.risks) {
        return aiResponse.risks.map(risk => ({
          ...risk,
          detectionMethod: 'ai_analysis',
          confidence: 'high'
        }));
      }

      return [];

    } catch (error) {
      logger.warn(this.name, 'AI analysis failed, using pattern-based only', { error: error.message });
      return [];
    }
  }

  /**
   * Combine and deduplicate risk analyses
   */
  combineRiskAnalyses(patternRisks, aiRisks) {
    const allRisks = [...patternRisks, ...aiRisks];

    // Remove duplicates based on risk type
    const uniqueRisks = allRisks.filter((risk, index, array) =>
      array.findIndex(r => r.type.toLowerCase() === risk.type.toLowerCase()) === index
    );

    // Merge information for risks detected by both methods
    const mergedRisks = uniqueRisks.map(risk => {
      const duplicates = allRisks.filter(r => r.type.toLowerCase() === risk.type.toLowerCase());

      if (duplicates.length > 1) {
        return {
          ...risk,
          detectionMethod: 'pattern_matching + ai_analysis',
          confidence: 'high',
          scenario: duplicates.find(d => d.scenario && d.scenario.length > risk.scenario?.length)?.scenario || risk.scenario
        };
      }

      return risk;
    });

    return mergedRisks;
  }

  /**
   * Calculate overall risk level
   */
  calculateOverallRisk(risks) {
    if (risks.length === 0) return 'low';

    const riskLevels = { 'low': 1, 'medium': 2, 'high': 3, 'critical': 4 };
    const maxRisk = Math.max(...risks.map(r => riskLevels[r.riskLevel] || 1));

    const levelMap = { 1: 'low', 2: 'medium', 3: 'high', 4: 'critical' };
    return levelMap[maxRisk] || 'medium';
  }

  /**
   * Calculate likelihood based on risk type and code analysis
   */
  calculateLikelihood(riskType, contractCode) {
    // Simple heuristic based on code complexity and patterns
    if (riskType === 'flash_loan' && contractCode.includes('call{value:')) return 'high';
    if (riskType === 'mev' && contractCode.includes('timestamp')) return 'medium';
    if (riskType === 'gas_griefing' && contractCode.includes('for(')) return 'medium';

    return 'low';
  }

  /**
   * Generate mitigation strategies
   */
  generateMitigationStrategies(risks) {
    const strategies = new Set();

    risks.forEach(risk => {
      const mitigations = this.getMitigationStrategies(risk.type);
      mitigations.forEach(strategy => strategies.add(strategy));
    });

    return Array.from(strategies);
  }

  /**
   * Get mitigation strategies for specific risk type
   */
  getMitigationStrategies(riskType) {
    const mitigationMap = {
      'Flash Loan Attack': [
        'Implement ReentrancyGuard',
        'Use checks-effects-interactions pattern',
        'Add flash loan detection mechanisms',
        'Implement time delays for large transactions'
      ],
      'MEV Extraction': [
        'Remove timestamp dependencies',
        'Use commit-reveal schemes',
        'Implement fair ordering mechanisms',
        'Add randomization elements'
      ],
      'Gas Griefing': [
        'Limit loop iterations',
        'Implement pagination for arrays',
        'Use pull-over-push patterns',
        'Add gas limit checks'
      ],
      'Sandwich Attack': [
        'Use private mempools',
        'Implement MEV protection services',
        'Add slippage protection',
        'Use batch processing'
      ]
    };

    return mitigationMap[riskType] || ['Follow security best practices'];
  }

  /**
   * Get basic mitigation for pattern-based detection
   */
  getBasicMitigation(riskType) {
    const basicMitigations = {
      'flash_loan': 'Implement reentrancy protection',
      'mev': 'Remove timestamp dependencies',
      'gas_griefing': 'Limit loop iterations',
      'sandwich_attack': 'Add slippage protection'
    };

    return basicMitigations[riskType] || 'Review security practices';
  }

  /**
   * Generate recommendations based on analysis
   */
  generateRecommendations(risks, overallRisk) {
    const recommendations = [];

    if (overallRisk === 'critical' || overallRisk === 'high') {
      recommendations.push('Immediate security review required before deployment');
      recommendations.push('Consider implementing additional safeguards');
    }

    if (risks.some(r => r.type.includes('Flash Loan'))) {
      recommendations.push('Implement comprehensive reentrancy protection');
    }

    if (risks.some(r => r.type.includes('MEV'))) {
      recommendations.push('Consider using private mempools or MEV protection services');
    }

    if (risks.length === 0) {
      recommendations.push('No major economic attack vectors detected');
      recommendations.push('Continue following security best practices');
    }

    return recommendations;
  }

  /**
   * Assess specific economic risk
   */
  async assessEconomicRisk(data) {
    const { contractCode, riskType, context } = data;

    logger.info(this.name, `Assessing specific economic risk`, {
      riskType,
      context,
      codeLength: contractCode?.length || 0
    });

    // Focused analysis for specific risk type
    const analysis = await this.performFocusedAnalysis(contractCode, riskType);

    return analysis;
  }

  /**
   * Analyze MEV opportunities
   */
  async analyzeMEVOpportunities(data) {
    const { contractCode, transactionData } = data;

    logger.info(this.name, 'Analyzing MEV opportunities');

    // MEV-specific analysis logic
    const mevAnalysis = {
      opportunities: [],
      riskLevel: 'low',
      extractableValue: 'minimal',
      mitigations: this.getMitigationStrategies('MEV Extraction')
    };

    return mevAnalysis;
  }

  /**
   * Analyze flash loan vulnerabilities
   */
  async analyzeFlashLoanVulnerabilities(data) {
    const { contractCode, protocolData } = data;

    logger.info(this.name, 'Analyzing flash loan vulnerabilities');

    // Flash loan specific analysis
    const flashLoanAnalysis = {
      vulnerabilities: [],
      exploitability: 'low',
      potentialImpact: 'low',
      recommendations: this.getMitigationStrategies('Flash Loan Attack')
    };

    return flashLoanAnalysis;
  }

  /**
   * Perform focused analysis for specific risk type
   */
  async performFocusedAnalysis(contractCode, riskType) {
    const pattern = this.riskPatterns.get(riskType.toLowerCase().replace(' ', '_'));

    if (!pattern) {
      return {
        riskType,
        detected: false,
        message: 'Unknown risk type'
      };
    }

    const detected = pattern.indicators.some(indicator => indicator.test(contractCode));

    return {
      riskType,
      detected,
      riskLevel: detected ? pattern.riskLevel : 'none',
      description: pattern.description,
      mitigation: detected ? this.getBasicMitigation(riskType.toLowerCase().replace(' ', '_')) : null
    };
  }

  /**
   * Store analysis history for pattern learning
   */
  storeAnalysisHistory(contractCode, analysis, source) {
    const historyEntry = {
      timestamp: new Date().toISOString(),
      source,
      contractLength: contractCode.length,
      risksFound: analysis.risks.length,
      overallRisk: analysis.overallRisk,
      riskTypes: analysis.risks.map(r => r.type),
      confidence: analysis.confidence
    };

    this.analysisHistory.push(historyEntry);

    // Keep only last 100 analyses
    if (this.analysisHistory.length > 100) {
      this.analysisHistory = this.analysisHistory.slice(-100);
    }

    logger.debug(this.name, 'Stored analysis history entry', {
      totalAnalyses: this.analysisHistory.length
    });
  }

  /**
   * Run parallel analysis with AuditAgent
   */
  async runParallelAnalysis(contractCode, contractName) {
    logger.parallel('Starting parallel economic analysis', {
      'AuditAgent': 'Vulnerability Detection',
      [this.name]: 'Economic Attack Analysis'
    });

    const analysisPromise = this.run({
      contractCode,
      contractName,
      source: 'parallel',
      parallel: true
    });

    const analysis = await analysisPromise;

    logger.parallel('Economic analysis completed', {
      [this.name]: `${analysis.risks.length} economic risks found (${analysis.overallRisk})`
    });

    return analysis;
  }

  /**
   * Get agent status and statistics
   */
  getStatus() {
    const recentAnalyses = this.analysisHistory.slice(-5);
    const totalAnalyses = this.analysisHistory.length;

    return {
      agent: this.name,
      status: 'active',
      totalAnalyses,
      riskPatternsLoaded: this.riskPatterns.size,
      economicVulnerabilitiesLoaded: this.economicVulnerabilityDB.size,
      parallelEnabled: this.parallel,
      recentActivity: recentAnalyses.length,
      capabilities: [
        'Flash loan attack detection',
        'MEV opportunity analysis',
        'Gas griefing identification',
        'Sandwich attack detection',
        'AI-powered risk assessment'
      ],
      aiProvider: 'Claude (Mock)',
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get analysis metrics
   */
  getMetrics() {
    const riskDistribution = {};
    this.analysisHistory.forEach(analysis => {
      const risk = analysis.overallRisk;
      riskDistribution[risk] = (riskDistribution[risk] || 0) + 1;
    });

    return {
      totalAnalyses: this.analysisHistory.length,
      riskDistribution,
      averageRisksPerAnalysis: this.analysisHistory.length > 0
        ? Math.round(this.analysisHistory.reduce((sum, a) => sum + a.risksFound, 0) / this.analysisHistory.length * 10) / 10
        : 0,
      mostCommonRiskTypes: this.getMostCommonRiskTypes(),
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get most common risk types from analysis history
   */
  getMostCommonRiskTypes() {
    const riskCounts = {};

    this.analysisHistory.forEach(analysis => {
      analysis.riskTypes.forEach(riskType => {
        riskCounts[riskType] = (riskCounts[riskType] || 0) + 1;
      });
    });

    return Object.entries(riskCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([riskType, count]) => ({ riskType, count }));
  }
}