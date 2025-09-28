/**
 * Local LLM and Rule-Based Remediation System
 * Replaces costly Claude API with local reasoning
 */

import { logger } from './logger.js';

export class LocalLLM {
  constructor() {
    this.baseDelay = parseInt(process.env.LOCAL_LLM_DELAY) || 1000;
    this.enableLocalModel = process.env.ENABLE_LOCAL_MODEL === 'true';
    this.rulesDatabase = this.initializeRulesDatabase();
  }

  /**
   * Initialize vulnerability remediation rules database
   */
  initializeRulesDatabase() {
    return {
      'reentrancy': {
        patterns: ['reentrancy', 'external.*call.*before.*state', 'call{value:'],
        fixes: [
          {
            title: 'ReentrancyGuard Pattern',
            code: `
// Install: npm install @openzeppelin/contracts
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

contract SafeContract is ReentrancyGuard {
    function withdraw() external nonReentrant {
        uint256 amount = balances[msg.sender];
        balances[msg.sender] = 0; // State change BEFORE external call
        
        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Transfer failed");
    }
}`,
            explanation: 'Use OpenZeppelin ReentrancyGuard to prevent reentrancy attacks',
            priority: 'critical'
          },
          {
            title: 'Checks-Effects-Interactions Pattern',
            code: `
function withdraw() external {
    // Checks
    require(balances[msg.sender] > 0, "No balance");
    
    // Effects (update state first)
    uint256 amount = balances[msg.sender];
    balances[msg.sender] = 0;
    
    // Interactions (external calls last)
    (bool success, ) = payable(msg.sender).call{value: amount}("");
    require(success, "Transfer failed");
}`,
            explanation: 'Follow checks-effects-interactions pattern to prevent reentrancy',
            priority: 'high'
          }
        ]
      },

      'integer-overflow': {
        patterns: ['overflow', 'underflow', 'arithmetic', 'safemath'],
        fixes: [
          {
            title: 'Upgrade to Solidity 0.8+',
            code: `
// Upgrade pragma to 0.8+ for automatic overflow protection
pragma solidity ^0.8.19;

contract SafeContract {
    function transfer(uint256 amount) external {
        // Automatic overflow/underflow protection in 0.8+
        balances[msg.sender] -= amount;
        balances[recipient] += amount;
    }
}`,
            explanation: 'Solidity 0.8+ includes automatic overflow/underflow protection',
            priority: 'high'
          },
          {
            title: 'OpenZeppelin SafeMath (Legacy)',
            code: `
// For Solidity < 0.8.0
import "@openzeppelin/contracts/utils/math/SafeMath.sol";

contract SafeContract {
    using SafeMath for uint256;
    
    function transfer(uint256 amount) external {
        balances[msg.sender] = balances[msg.sender].sub(amount);
        balances[recipient] = balances[recipient].add(amount);
    }
}`,
            explanation: 'Use OpenZeppelin SafeMath for older Solidity versions',
            priority: 'medium'
          }
        ]
      },

      'tx-origin': {
        patterns: ['tx.origin', 'tx-origin', 'transaction origin'],
        fixes: [
          {
            title: 'Use msg.sender Instead',
            code: `
// VULNERABLE:
// require(tx.origin == owner, "Not authorized");

// SECURE:
require(msg.sender == owner, "Not authorized");

// BETTER - Use OpenZeppelin Ownable:
import "@openzeppelin/contracts/access/Ownable.sol";

contract SafeContract is Ownable {
    function sensitiveFunction() external onlyOwner {
        // Function logic here
    }
}`,
            explanation: 'Replace tx.origin with msg.sender and use access control patterns',
            priority: 'high'
          }
        ]
      },

      'unchecked-call': {
        patterns: ['unchecked.*call', 'call.*return.*value', 'external.*call'],
        fixes: [
          {
            title: 'Check External Call Return Values',
            code: `
// VULNERABLE:
// target.call(data);

// SECURE:
(bool success, bytes memory data) = target.call(callData);
require(success, "External call failed");

// Or handle gracefully:
if (!success) {
    emit CallFailed(target, callData);
    return false;
}`,
            explanation: 'Always check return values of external calls',
            priority: 'medium'
          }
        ]
      },

      'access-control': {
        patterns: ['access.*control', 'authorization', 'onlyowner', 'permission'],
        fixes: [
          {
            title: 'OpenZeppelin Access Control',
            code: `
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

// Simple ownership:
contract SimpleAccess is Ownable {
    function sensitiveFunction() external onlyOwner {
        // Only owner can call
    }
}

// Role-based access:
contract RoleBasedAccess is AccessControl {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant USER_ROLE = keccak256("USER_ROLE");
    
    modifier onlyAdmin() {
        require(hasRole(ADMIN_ROLE, msg.sender), "Not admin");
        _;
    }
}`,
            explanation: 'Implement proper access control with OpenZeppelin patterns',
            priority: 'critical'
          }
        ]
      },

      'gas-optimization': {
        patterns: ['gas.*limit', 'dos', 'loop', 'gas.*griefing'],
        fixes: [
          {
            title: 'Gas Optimization Patterns',
            code: `
// Limit array operations
function processItems(uint256[] calldata items) external {
    require(items.length <= 50, "Too many items"); // Limit batch size
    
    for (uint256 i = 0; i < items.length; i++) {
        processItem(items[i]);
    }
}

// Use pagination for large datasets
function getItems(uint256 offset, uint256 limit) external view 
    returns (uint256[] memory) {
    require(limit <= 100, "Limit too high");
    // Implementation with pagination
}`,
            explanation: 'Implement gas limits and pagination to prevent DoS attacks',
            priority: 'medium'
          }
        ]
      }
    };
  }

  /**
   * Generate remediation suggestions using rule-based reasoning
   */
  async generateRemediationSuggestions(vulnerabilities) {
    logger.info('LocalLLM', 'Generating rule-based remediation suggestions', {
      vulnerabilityCount: vulnerabilities.length
    });

    // Simulate processing delay
    await this.delay(this.baseDelay);

    const fixes = [];
    const processedTypes = new Set();

    for (const vulnerability of vulnerabilities) {
      const vulnType = this.identifyVulnerabilityType(vulnerability);

      if (vulnType && !processedTypes.has(vulnType)) {
        const ruleFixes = this.rulesDatabase[vulnType];
        if (ruleFixes) {
          for (const fix of ruleFixes.fixes) {
            fixes.push({
              vulnerability: vulnerability.title || vulnerability.id,
              severity: vulnerability.severity,
              explanation: fix.explanation,
              codefix: fix.code,
              alternatives: [fix.title],
              priority: fix.priority,
              complexity: this.estimateComplexity(fix.code),
              estimatedEffort: this.estimateEffort(fix.priority),
              source: 'rule_based_reasoning'
            });
          }
          processedTypes.add(vulnType);
        }
      }
    }

    // If no specific rules match, provide general guidance
    if (fixes.length === 0) {
      fixes.push(...this.generateGenericFixes(vulnerabilities));
    }

    const result = {
      success: true,
      timestamp: new Date().toISOString(),
      fixes: this.prioritizeFixes(fixes),
      summary: `Generated ${fixes.length} rule-based remediation suggestions`,
      estimatedFixTime: this.calculateTotalTime(fixes),
      confidence: 'high',
      methodology: 'Rule-based local reasoning'
    };

    logger.success('LocalLLM', `Generated ${fixes.length} remediation suggestions`, {
      methodology: 'rule-based',
      estimatedTime: result.estimatedFixTime
    });

    return result;
  }

  /**
   * Generate predictive analysis using local simulation
   */
  async generatePredictiveAnalysis(contractCode) {
    logger.info('LocalLLM', 'Running local predictive analysis');

    await this.delay(this.baseDelay);

    const risks = [];

    // Pattern-based economic risk detection
    const riskPatterns = [
      {
        pattern: /call\{value:/gi,
        type: 'Flash Loan Attack',
        riskLevel: 'high',
        scenario: 'Contract allows external calls with value transfer, potentially exploitable with flash loans',
        mitigation: ['Add reentrancy protection', 'Implement withdrawal patterns']
      },
      {
        pattern: /block\.timestamp|now/gi,
        type: 'MEV Extraction',
        riskLevel: 'medium',
        scenario: 'Contract logic depends on block timestamp, exploitable by miners',
        mitigation: ['Use block numbers instead', 'Add randomization elements']
      },
      {
        pattern: /for\s*\(.*\.length/gi,
        type: 'Gas Griefing',
        riskLevel: 'medium',
        scenario: 'Unbounded loops can cause gas limit issues',
        mitigation: ['Limit array sizes', 'Implement pagination']
      },
      {
        pattern: /transfer\(|send\(/gi,
        type: 'Economic Manipulation',
        riskLevel: 'low',
        scenario: 'Value transfers may be subject to economic attacks',
        mitigation: ['Use pull payment patterns', 'Add access controls']
      }
    ];

    for (const risk of riskPatterns) {
      if (risk.pattern.test(contractCode)) {
        risks.push({
          type: risk.type,
          riskLevel: risk.riskLevel,
          scenario: risk.scenario,
          financialImpact: this.assessFinancialImpact(risk.riskLevel),
          likelihood: this.assessLikelihood(contractCode, risk.pattern),
          mitigation: risk.mitigation,
          confidence: 'medium',
          detectionMethod: 'pattern_analysis'
        });
      }
    }

    const analysis = {
      success: true,
      timestamp: new Date().toISOString(),
      analysisType: 'Local Economic Risk Analysis',
      overallRisk: this.calculateOverallRisk(risks),
      risks,
      summary: `Identified ${risks.length} potential economic attack vectors`,
      confidence: 'medium',
      methodology: 'Pattern-based local analysis'
    };

    logger.success('LocalLLM', `Predictive analysis completed: ${risks.length} risks identified`);

    return analysis;
  }

  /**
   * Identify vulnerability type from description
   */
  identifyVulnerabilityType(vulnerability) {
    const text = `${vulnerability.title} ${vulnerability.description}`.toLowerCase();

    for (const [type, rules] of Object.entries(this.rulesDatabase)) {
      if (rules.patterns.some(pattern => new RegExp(pattern, 'i').test(text))) {
        return type;
      }
    }

    return null;
  }

  /**
   * Generate generic fixes for unmatched vulnerabilities
   */
  generateGenericFixes(vulnerabilities) {
    return vulnerabilities.map(vuln => ({
      vulnerability: vuln.title || vuln.id,
      severity: vuln.severity,
      explanation: 'General security best practices apply to this vulnerability',
      codefix: `
// General security improvements:
// 1. Use latest Solidity version (^0.8.19)
// 2. Import OpenZeppelin contracts for standard patterns
// 3. Add comprehensive access controls
// 4. Implement proper error handling
// 5. Add extensive testing

pragma solidity ^0.8.19;
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract SecureContract is ReentrancyGuard, Ownable {
    // Implement security patterns here
}`,
      alternatives: ['Manual security review', 'Professional audit', 'OpenZeppelin patterns'],
      priority: 'medium',
      complexity: 'medium',
      estimatedEffort: '1-2 hours',
      source: 'generic_guidance'
    }));
  }

  /**
   * Prioritize fixes by severity and complexity
   */
  prioritizeFixes(fixes) {
    const priorityOrder = { 'critical': 1, 'high': 2, 'medium': 3, 'low': 4 };
    const complexityOrder = { 'low': 1, 'medium': 2, 'high': 3 };

    return fixes.sort((a, b) => {
      const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (priorityDiff !== 0) return priorityDiff;

      return complexityOrder[a.complexity] - complexityOrder[b.complexity];
    });
  }

  /**
   * Estimate implementation complexity
   */
  estimateComplexity(code) {
    if (code.includes('import') && code.includes('@openzeppelin')) return 'low';
    if (code.includes('modifier') || code.includes('require')) return 'low';
    if (code.includes('function') && code.length < 500) return 'medium';
    return 'high';
  }

  /**
   * Estimate implementation effort
   */
  estimateEffort(priority) {
    const effortMap = {
      'critical': '2-4 hours',
      'high': '1-3 hours',
      'medium': '30-90 minutes',
      'low': '15-30 minutes'
    };
    return effortMap[priority] || '1-2 hours';
  }

  /**
   * Calculate total implementation time
   */
  calculateTotalTime(fixes) {
    const totalMinutes = fixes.length * 45; // Average 45 minutes per fix
    if (totalMinutes < 60) return `${totalMinutes} minutes`;
    const hours = Math.round(totalMinutes / 60 * 10) / 10;
    return `${hours} hours`;
  }

  /**
   * Assess financial impact based on risk level
   */
  assessFinancialImpact(riskLevel) {
    const impactMap = {
      'critical': 'Total contract value at risk',
      'high': 'Significant portion of contract funds',
      'medium': 'Moderate financial exposure',
      'low': 'Limited financial impact'
    };
    return impactMap[riskLevel] || 'Unknown impact';
  }

  /**
   * Assess likelihood of exploitation
   */
  assessLikelihood(contractCode, pattern) {
    const matches = contractCode.match(pattern);
    const matchCount = matches ? matches.length : 0;

    if (matchCount > 3) return 'high';
    if (matchCount > 1) return 'medium';
    return 'low';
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
   * Utility delay function
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get system status
   */
  getStatus() {
    return {
      type: 'Local LLM with Rule-Based Reasoning',
      rulesLoaded: Object.keys(this.rulesDatabase).length,
      enableLocalModel: this.enableLocalModel,
      responseTime: `${this.baseDelay}ms`,
      capabilities: [
        'Rule-based vulnerability analysis',
        'Pattern-based fix suggestions',
        'Priority-based recommendations',
        'Local processing (no API costs)'
      ]
    };
  }
}

/**
 * Convenience function for backwards compatibility
 */
export async function callLocalLLM(prompt) {
  const llm = new LocalLLM();

  // Determine request type from prompt content
  if (prompt.includes('vulnerabilities') || prompt.includes('fixes')) {
    const mockVulns = [{ title: 'General Security Issue', severity: 'medium', description: prompt }];
    const result = await llm.generateRemediationSuggestions(mockVulns);
    return result.fixes.map(fix => fix.codefix).join('\n\n');
  } else {
    const result = await llm.generatePredictiveAnalysis(prompt);
    return result.risks.map(risk =>
      `${risk.type} (${risk.riskLevel}): ${risk.scenario}`
    ).join('\n');
  }
}

export default LocalLLM;