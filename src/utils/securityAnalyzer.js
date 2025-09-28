/**
 * Deterministic Smart Contract Security Analyzer
 * Provides consistent, accurate vulnerability detection based on code patterns
 */

import crypto from 'crypto';

export class SecurityAnalyzer {
  constructor() {
    this.vulnerabilityPatterns = this.initializePatterns();
  }

  /**
   * Analyze contract code for vulnerabilities (deterministic)
   */
  analyzeContract(contractCode, contractName) {
    const vulnerabilities = [];
    const lines = contractCode.split('\n');
    const normalizedCode = contractCode.toLowerCase();

    // Track imports and pragmas for context
    const hasReentrancyGuard = normalizedCode.includes('reentrancyguard');
    const hasSafeMath = normalizedCode.includes('safemath');
    const hasAccessControl = normalizedCode.includes('accesscontrol') || normalizedCode.includes('ownable');
    const usesModernSolidity = normalizedCode.includes('pragma solidity ^0.8') || normalizedCode.includes('pragma solidity >=0.8');

    lines.forEach((line, index) => {
      const lineNum = index + 1;
      const trimmedLine = line.trim().toLowerCase();

      // Skip comments and empty lines
      if (trimmedLine.startsWith('//') || trimmedLine.startsWith('/*') || trimmedLine === '') {
        return;
      }

      // Check each vulnerability pattern
      this.vulnerabilityPatterns.forEach(pattern => {
        const vulnerability = pattern.check(line, lineNum, lines, index, {
          hasReentrancyGuard,
          hasSafeMath,
          hasAccessControl,
          usesModernSolidity,
          contractCode,
          contractName
        });

        if (vulnerability) {
          vulnerabilities.push({
            ...vulnerability,
            address: this.generateDeterministicAddress(contractName, lineNum),
            contract: contractName
          });
        }
      });
    });

    return vulnerabilities;
  }

  /**
   * Initialize vulnerability detection patterns
   */
  initializePatterns() {
    return [
      {
        name: 'Reentrancy',
        check: (line, lineNum, lines, index, context) => {
          const trimmedLine = line.trim().toLowerCase();

          // Check for external calls
          if (trimmedLine.includes('.call{') || trimmedLine.includes('.transfer(') || trimmedLine.includes('.send(')) {
            // If already protected by ReentrancyGuard, no vulnerability
            if (context.hasReentrancyGuard) return null;

            // Look for state changes AFTER external calls (vulnerability pattern)
            const nextLines = lines.slice(index + 1, index + 5);
            const hasStateChangeAfter = nextLines.some(nextLine => {
              const next = nextLine.trim().toLowerCase();
              return (next.includes('=') && !next.includes('==')) ||
                next.includes('++') || next.includes('--') ||
                next.includes('delete ');
            });

            if (hasStateChangeAfter) {
              return {
                type: 'Reentrancy',
                severity: 'critical',
                line: lineNum,
                description: `Critical reentrancy vulnerability: external call with state changes after. Attacker can re-enter and drain funds.`
              };
            }
          }
          return null;
        }
      },
      {
        name: 'Integer Overflow',
        check: (line, lineNum, lines, index, context) => {
          const trimmedLine = line.trim().toLowerCase();

          // Skip if using modern Solidity or SafeMath
          if (context.usesModernSolidity || context.hasSafeMath) return null;

          // Check for unchecked arithmetic
          if (trimmedLine.includes('+=') || trimmedLine.includes('-=') ||
            trimmedLine.includes('*=') || trimmedLine.includes('/=')) {

            // Check if it's in an unchecked block
            const prevLines = lines.slice(Math.max(0, index - 3), index);
            const isInUnchecked = prevLines.some(prevLine =>
              prevLine.trim().toLowerCase().includes('unchecked'));

            if (!isInUnchecked) {
              return {
                type: 'Integer Overflow',
                severity: 'high',
                line: lineNum,
                description: `Arithmetic operation without overflow protection. Use Solidity 0.8+ or SafeMath library.`
              };
            }
          }
          return null;
        }
      },
      {
        name: 'Access Control',
        check: (line, lineNum, lines, index, context) => {
          const trimmedLine = line.trim().toLowerCase();

          // Check for privileged functions without access control
          if (trimmedLine.includes('function') && trimmedLine.includes('public')) {
            const isPrivileged = trimmedLine.includes('mint') ||
              trimmedLine.includes('burn') ||
              trimmedLine.includes('pause') ||
              trimmedLine.includes('withdraw') ||
              trimmedLine.includes('setowner') ||
              trimmedLine.includes('destroy') ||
              trimmedLine.includes('selfdestruct');

            if (isPrivileged) {
              const hasModifier = trimmedLine.includes('onlyowner') ||
                trimmedLine.includes('onlyrole') ||
                trimmedLine.includes('onlyadmin');

              if (!hasModifier && !context.hasAccessControl) {
                return {
                  type: 'Access Control',
                  severity: 'critical',
                  line: lineNum,
                  description: `Privileged function without access control. Anyone can call this critical function.`
                };
              }
            }
          }
          return null;
        }
      },
      {
        name: 'Gas Griefing',
        check: (line, lineNum, lines, index, context) => {
          const trimmedLine = line.trim().toLowerCase();

          // Check for unbounded loops
          if (trimmedLine.includes('for') && trimmedLine.includes('.length')) {
            // Look for bounds checking
            const hasLengthCheck = context.contractCode.toLowerCase().includes('require(') &&
              (context.contractCode.toLowerCase().includes('max_') ||
                context.contractCode.toLowerCase().includes('limit'));

            if (!hasLengthCheck) {
              return {
                type: 'Gas Griefing',
                severity: 'medium',
                line: lineNum,
                description: `Unbounded loop over dynamic array. Could cause out-of-gas errors or be used for DoS attacks.`
              };
            }
          }
          return null;
        }
      },
      {
        name: 'Unchecked Return Value',
        check: (line, lineNum, lines, index, context) => {
          const trimmedLine = line.trim().toLowerCase();

          // Check for external calls without return value checks
          if ((trimmedLine.includes('.call(') || trimmedLine.includes('.delegatecall(')) &&
            !trimmedLine.includes('require') && !trimmedLine.includes('success') &&
            !trimmedLine.includes('bool')) {

            return {
              type: 'Unchecked Return Value',
              severity: 'medium',
              line: lineNum,
              description: `External call without checking return value. Failed calls will silently continue execution.`
            };
          }
          return null;
        }
      },
      {
        name: 'Timestamp Dependence',
        check: (line, lineNum, lines, index, context) => {
          const trimmedLine = line.trim().toLowerCase();

          if (trimmedLine.includes('block.timestamp') || trimmedLine.includes('now')) {
            // Check if used in critical logic
            if (trimmedLine.includes('require') || trimmedLine.includes('if') ||
              trimmedLine.includes('deadline') || trimmedLine.includes('time')) {

              return {
                type: 'Timestamp Dependence',
                severity: 'low',
                line: lineNum,
                description: `Reliance on block.timestamp for critical logic. Miners can manipulate timestamps within limits.`
              };
            }
          }
          return null;
        }
      }
    ];
  }

  /**
   * Generate deterministic address based on contract name and line
   */
  generateDeterministicAddress(contractName, lineNum) {
    const hash = crypto.createHash('sha256')
      .update(`${contractName}_${lineNum}`)
      .digest('hex');
    return '0x' + hash.substring(0, 8) + '...';
  }

  /**
   * Calculate risk score based on vulnerabilities
   */
  calculateRiskScore(vulnerabilities) {
    const weights = {
      critical: 10,
      high: 7,
      medium: 4,
      low: 1
    };

    const totalScore = vulnerabilities.reduce((score, vuln) => {
      return score + (weights[vuln.severity] || 0);
    }, 0);

    return Math.min(100, Math.round(totalScore * 2)); // Scale to 0-100
  }

  /**
   * Get security recommendations based on detected vulnerabilities
   */
  getSecurityRecommendations(vulnerabilities) {
    const recommendations = new Set();

    vulnerabilities.forEach(vuln => {
      switch (vuln.type) {
        case 'Reentrancy':
          recommendations.add('Implement OpenZeppelin ReentrancyGuard');
          recommendations.add('Follow Checks-Effects-Interactions pattern');
          break;
        case 'Integer Overflow':
          recommendations.add('Upgrade to Solidity 0.8+ for built-in overflow protection');
          recommendations.add('Use OpenZeppelin SafeMath for older versions');
          break;
        case 'Access Control':
          recommendations.add('Implement OpenZeppelin AccessControl or Ownable');
          recommendations.add('Use role-based permissions for privileged functions');
          break;
        case 'Gas Griefing':
          recommendations.add('Add maximum limits for array operations');
          recommendations.add('Implement pagination for large datasets');
          break;
        case 'Unchecked Return Value':
          recommendations.add('Always check return values of external calls');
          recommendations.add('Use require() statements for critical calls');
          break;
        case 'Timestamp Dependence':
          recommendations.add('Avoid using block.timestamp for critical logic');
          recommendations.add('Use block numbers or external oracles for timing');
          break;
      }
    });

    return Array.from(recommendations);
  }
}

export default SecurityAnalyzer;