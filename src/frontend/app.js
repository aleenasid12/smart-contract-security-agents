// Smart Contract Auditor Frontend JavaScript
class SmartContractAuditor {
  constructor() {
    this.apiBase = '';
    this.updateInterval = 10000; // 10 seconds
    this.chart = null;
    this.currentVulnerabilities = [];
    this.selectedVulnerability = null;

    this.init();
  }

  async init() {
    console.log('🚀 Initializing Smart Contract Auditor Dashboard...');

    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.setupApp());
    } else {
      this.setupApp();
    }
  }

  async setupApp() {
    this.setupEventListeners();
    await this.loadSystemStatus();
    await this.loadVulnerabilities();
    this.setupChart();
    this.startPeriodicUpdates();
    this.addSampleContractButtons();

    console.log('✅ Dashboard initialized successfully');
    this.showToast('Dashboard loaded successfully', 'success');
  }

  setupEventListeners() {
    // Scan form submission
    document.getElementById('scanForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleScanSubmission();
    });

    // Export CSV button
    document.getElementById('exportCsv').addEventListener('click', () => {
      this.exportToCSV();
    });

    // Severity filter
    document.getElementById('severityFilter').addEventListener('change', (e) => {
      this.filterVulnerabilities(e.target.value);
    });

    // Refresh buttons
    document.getElementById('refreshChart').addEventListener('click', () => {
      this.loadVulnerabilities();
    });

    document.getElementById('refreshAgents').addEventListener('click', () => {
      this.loadSystemStatus();
    });

    // Modal controls
    document.getElementById('closeModal').addEventListener('click', () => {
      this.closeModal();
    });

    document.getElementById('closeModalBtn').addEventListener('click', () => {
      this.closeModal();
    });

    document.getElementById('resolveVuln').addEventListener('click', () => {
      this.resolveVulnerability();
    });

    // Click outside modal to close
    document.getElementById('vulnerabilityModal').addEventListener('click', (e) => {
      if (e.target.id === 'vulnerabilityModal') {
        this.closeModal();
      }
    });

    // Corrected contract section controls
    document.getElementById('generateCorrectedContract').addEventListener('click', () => {
      this.generateUnifiedCorrectedContract();
    });

    document.getElementById('clearCorrectedContract').addEventListener('click', () => {
      this.clearCorrectedContract();
    });
  }

  async loadSystemStatus() {
    try {
      const response = await fetch(`${this.apiBase}/api/status`);
      const data = await response.json();

      this.updateSystemStatus(data);
      this.updateAgentGrid(data.agents);

      console.log('📊 System status updated:', data.status);
    } catch (error) {
      console.error('❌ Failed to load system status:', error);
      this.updateSystemStatus({ status: 'error' });
      this.showToast('Failed to load system status', 'error');
    }
  }

  async loadVulnerabilities() {
    try {
      const response = await fetch(`${this.apiBase}/api/vulnerabilities`);
      const data = await response.json();

      this.currentVulnerabilities = data.vulnerabilities;
      this.updateMetrics(data.summary);
      this.updateVulnerabilityTable(data.vulnerabilities);
      this.updateChart(data.summary);

      document.getElementById('lastUpdate').textContent =
        `Last updated: ${new Date().toLocaleTimeString()}`;

      console.log('🔍 Vulnerabilities updated:', data.summary.total);
    } catch (error) {
      console.error('❌ Failed to load vulnerabilities:', error);
      this.showToast('Failed to load vulnerabilities', 'error');
    }
  }

  updateSystemStatus(data) {
    const statusIndicator = document.getElementById('systemStatus');
    const statusText = document.getElementById('statusText');

    const statusMap = {
      'running': { color: '#22c55e', text: 'System Online' },
      'starting': { color: '#f59e0b', text: 'Starting...' },
      'error': { color: '#ef4444', text: 'System Error' },
      'stopped': { color: '#6b7280', text: 'Offline' }
    };

    const status = statusMap[data.status] || statusMap['error'];
    statusIndicator.style.color = status.color;
    statusText.textContent = status.text;
  }

  updateAgentGrid(agents) {
    const agentGrid = document.getElementById('agentGrid');

    if (!agents || agents.length === 0) {
      agentGrid.innerHTML = '<p class="text-center">No agents available</p>';
      return;
    }

    agentGrid.innerHTML = agents.map(agent => `
            <div class="agent-card">
                <div class="agent-header">
                    <span class="agent-icon">${this.getAgentIcon(agent.name)}</span>
                    <h4>${this.formatAgentName(agent.name)}</h4>
                </div>
                <div class="agent-status ${agent.status}">
                    <span class="status-dot"></span>
                    ${agent.status}
                </div>
                <div class="agent-info">
                    <small>Last Active: ${this.formatTime(agent.lastActivity)}</small>
                </div>
            </div>
        `).join('');
  }

  updateMetrics(summary) {
    document.getElementById('criticalCount').textContent = summary.critical || 0;
    document.getElementById('highCount').textContent = summary.high || 0;
    document.getElementById('mediumCount').textContent = summary.medium || 0;
    document.getElementById('lowCount').textContent = summary.low || 0;
    document.getElementById('totalScans').textContent = summary.total || 0;
  }

  updateVulnerabilityTable(vulnerabilities) {
    const tableBody = document.getElementById('vulnerabilityTableBody');
    const noVulnDiv = document.getElementById('noVulnerabilities');

    if (!vulnerabilities || vulnerabilities.length === 0) {
      tableBody.innerHTML = '';
      noVulnDiv.style.display = 'block';
      return;
    }

    noVulnDiv.style.display = 'none';

    tableBody.innerHTML = vulnerabilities.map(vuln => `
            <tr class="vuln-row" data-severity="${vuln.severity}">
                <td>#${vuln.id}</td>
                <td>
                    <div class="contract-info">
                        <strong>${vuln.contract}</strong>
                        <span class="address">${vuln.address}</span>
                    </div>
                </td>
                <td>
                    <span class="vulnerability-type">${vuln.type}</span>
                </td>
                <td>
                    <span class="severity-badge ${vuln.severity}">${vuln.severity}</span>
                </td>
                <td>
                    <div class="description-cell">
                        ${vuln.description}
                        ${vuln.line ? `<small>Line ${vuln.line}</small>` : ''}
                    </div>
                </td>
                <td>${vuln.date}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-info" onclick="auditor.showVulnerabilityDetail(${vuln.id})">
                            👁️ View
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="auditor.resolveVulnerabilityFromTable(${vuln.id})">
                            ✅ Resolve
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
  }

  setupChart() {
    const ctx = document.getElementById('vulnerabilityChart').getContext('2d');

    this.chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Critical', 'High', 'Medium', 'Low'],
        datasets: [{
          label: 'Vulnerabilities',
          data: [0, 0, 0, 0],
          backgroundColor: [
            '#ef4444', // Critical - red
            '#f97316', // High - orange
            '#eab308', // Medium - yellow
            '#22c55e'  // Low - green
          ],
          borderColor: [
            '#dc2626',
            '#ea580c',
            '#ca8a04',
            '#16a34a'
          ],
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1
            }
          }
        },
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              title: (context) => {
                return `${context[0].label} Severity`;
              },
              label: (context) => {
                return `${context.parsed.y} vulnerabilities`;
              }
            }
          }
        }
      }
    });
  }

  updateChart(summary) {
    if (this.chart) {
      this.chart.data.datasets[0].data = [
        summary.critical || 0,
        summary.high || 0,
        summary.medium || 0,
        summary.low || 0
      ];
      this.chart.update();
    }
  }

  async handleScanSubmission() {
    const contractName = document.getElementById('contractName').value;
    const contractCode = document.getElementById('contractCode').value;

    if (!contractCode.trim()) {
      this.showToast('Please enter contract code', 'error');
      return;
    }

    this.showLoading(true);

    try {
      const response = await fetch(`${this.apiBase}/api/scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contractName: contractName || 'UnnamedContract.sol',
          contractCode: contractCode
        })
      });

      const result = await response.json();

      if (result.success) {
        this.showToast('Contract scanned successfully! New vulnerability detected.', 'success');

        // Clear form
        document.getElementById('contractName').value = '';
        document.getElementById('contractCode').value = '';

        // Refresh data
        await this.loadVulnerabilities();
      } else {
        this.showToast(result.error || 'Scan failed', 'error');
      }
    } catch (error) {
      console.error('❌ Scan failed:', error);
      this.showToast('Failed to scan contract', 'error');
    } finally {
      this.showLoading(false);
    }
  }

  async showVulnerabilityDetail(vulnId) {
    try {
      const response = await fetch(`${this.apiBase}/api/vulnerabilities/${vulnId}`);
      const vuln = await response.json();

      // DEBUG: Log the vulnerability data to see if resolvedCode is present
      console.log('🔧 Vulnerability data:', vuln);
      console.log('🔧 Has resolvedCode?', !!vuln.resolvedCode);
      if (vuln.resolvedCode) {
        console.log('🔧 Resolved code data:', vuln.resolvedCode);
      }

      this.selectedVulnerability = vuln;

      const modalBody = document.getElementById('modalBody');
      modalBody.innerHTML = `
                <div class="vulnerability-detail">
                    <div class="detail-section">
                        <h4>📋 Basic Information</h4>
                        <div class="detail-grid">
                            <div><strong>ID:</strong> #${vuln.id}</div>
                            <div><strong>Contract:</strong> ${vuln.contract}</div>
                            <div><strong>Type:</strong> ${vuln.type}</div>
                            <div><strong>Severity:</strong> <span class="severity-badge ${vuln.severity}">${vuln.severity}</span></div>
                            <div><strong>Date:</strong> ${vuln.date}</div>
                            <div><strong>Line:</strong> ${vuln.line || 'N/A'}</div>
                        </div>
                    </div>
                    
                    <div class="detail-section">
                        <h4>📝 Description</h4>
                        <p>${vuln.description}</p>
                    </div>
                    
                    <div class="detail-section">
                        <h4>💡 Recommendations</h4>
                        <ul>
                            ${vuln.recommendations?.map(rec => `<li>${rec}</li>`).join('') || '<li>No recommendations available</li>'}
                        </ul>
                    </div>
                    
                    <div class="detail-section">
                        <h4>📚 References</h4>
                        ${vuln.references?.length ? `
                            <ul>
                                ${vuln.references.map(ref => `<li><a href="${ref}" target="_blank">${ref}</a></li>`).join('')}
                            </ul>
                        ` : '<p>No references available</p>'}
                    </div>
                    
                    <div class="detail-section">
                        <h4>⚠️ Impact Assessment</h4>
                        <div class="impact-grid">
                            <div><strong>Financial:</strong> ${vuln.impact?.financial || 'Not assessed'}</div>
                            <div><strong>Operational:</strong> ${vuln.impact?.operational || 'Not assessed'}</div>
                            <div><strong>Reputation:</strong> ${vuln.impact?.reputation || 'Not assessed'}</div>
                        </div>
                    </div>
                    
                </div>
            `;

      document.getElementById('modalTitle').textContent = `${vuln.type} Vulnerability`;
      document.getElementById('vulnerabilityModal').style.display = 'block';

    } catch (error) {
      console.error('❌ Failed to load vulnerability detail:', error);
      this.showToast('Failed to load vulnerability details', 'error');
    }
  }

  async resolveVulnerability() {
    if (!this.selectedVulnerability) return;

    try {
      const response = await fetch(`${this.apiBase}/api/vulnerabilities/${this.selectedVulnerability.id}`, {
        method: 'DELETE'
      });

      const result = await response.json();

      if (result.success) {
        this.showToast('Vulnerability marked as resolved', 'success');
        this.closeModal();
        await this.loadVulnerabilities();
      } else {
        this.showToast('Failed to resolve vulnerability', 'error');
      }
    } catch (error) {
      console.error('❌ Failed to resolve vulnerability:', error);
      this.showToast('Failed to resolve vulnerability', 'error');
    }
  }

  async resolveVulnerabilityFromTable(vulnId) {
    if (!confirm('Are you sure you want to mark this vulnerability as resolved?')) {
      return;
    }

    try {
      const response = await fetch(`${this.apiBase}/api/vulnerabilities/${vulnId}`, {
        method: 'DELETE'
      });

      const result = await response.json();

      if (result.success) {
        this.showToast('Vulnerability resolved successfully', 'success');
        await this.loadVulnerabilities();
      } else {
        this.showToast('Failed to resolve vulnerability', 'error');
      }
    } catch (error) {
      console.error('❌ Failed to resolve vulnerability:', error);
      this.showToast('Failed to resolve vulnerability', 'error');
    }
  }

  closeModal() {
    document.getElementById('vulnerabilityModal').style.display = 'none';
    this.selectedVulnerability = null;
  }

  filterVulnerabilities(severity) {
    const rows = document.querySelectorAll('.vuln-row');

    rows.forEach(row => {
      if (!severity || row.dataset.severity === severity) {
        row.style.display = '';
      } else {
        row.style.display = 'none';
      }
    });
  }

  exportToCSV() {
    if (!this.currentVulnerabilities.length) {
      this.showToast('No vulnerabilities to export', 'warning');
      return;
    }

    const headers = ['ID', 'Contract', 'Address', 'Type', 'Severity', 'Description', 'Date', 'Line'];
    const csvContent = [
      headers.join(','),
      ...this.currentVulnerabilities.map(v => [
        v.id,
        `"${v.contract}"`,
        `"${v.address}"`,
        `"${v.type}"`,
        v.severity,
        `"${v.description.replace(/"/g, '""')}"`,
        v.date,
        v.line || ''
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vulnerabilities-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    this.showToast('Vulnerabilities exported to CSV', 'success');
  }

  addSampleContractButtons() {
    const scanForm = document.querySelector('.scan-form');
    const buttonsDiv = document.createElement('div');
    buttonsDiv.className = 'sample-buttons';
    buttonsDiv.innerHTML = `
            <div class="sample-contracts">
                <label>Quick Examples:</label>
                <button type="button" class="btn btn-outline" onclick="auditor.loadSampleContract('safe')">
                    ✅ Safe Contract
                </button>
                <button type="button" class="btn btn-outline" onclick="auditor.loadSampleContract('vulnerable')">
                    🚨 Vulnerable Contract
                </button>
            </div>
        `;
    scanForm.appendChild(buttonsDiv);
  }

  loadSampleContract(type) {
    const sampleSafe = document.querySelector('#sampleContracts .sample-safe').textContent;
    const sampleVulnerable = document.querySelector('#sampleContracts .sample-vulnerable').textContent;

    if (type === 'safe') {
      document.getElementById('contractName').value = 'SafeToken.sol';
      document.getElementById('contractCode').value = sampleSafe.trim();
    } else if (type === 'vulnerable') {
      document.getElementById('contractName').value = 'VulnerableContract.sol';
      document.getElementById('contractCode').value = sampleVulnerable.trim();
    }
  }

  showLoading(show) {
    document.getElementById('loadingOverlay').style.display = show ? 'flex' : 'none';
  }

  showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
            <span class="toast-icon">${this.getToastIcon(type)}</span>
            <span class="toast-message">${message}</span>
            <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
        `;

    document.getElementById('toastContainer').appendChild(toast);

    // Auto remove after 5 seconds
    setTimeout(() => {
      if (toast.parentElement) {
        toast.remove();
      }
    }, 5000);
  }

  startPeriodicUpdates() {
    setInterval(() => {
      this.loadVulnerabilities();
      this.loadSystemStatus();
    }, this.updateInterval);

    console.log(`🔄 Started periodic updates every ${this.updateInterval / 1000} seconds`);
  }

  // Helper methods
  getAgentIcon(agentName) {
    const icons = {
      monitor: '👀',
      audit: '🔍',
      devops: '⚙️',
      remediation: '🔧',
      predictive: '🔮'
    };
    return icons[agentName] || '🤖';
  }

  formatAgentName(name) {
    return name.charAt(0).toUpperCase() + name.slice(1) + ' Agent';
  }

  formatTime(timestamp) {
    if (!timestamp) return 'Never';
    return new Date(timestamp).toLocaleTimeString();
  }

  getToastIcon(type) {
    const icons = {
      success: '✅',
      error: '❌',
      warning: '⚠️',
      info: 'ℹ️'
    };
    return icons[type] || 'ℹ️';
  }

  copyResolvedCode(vulnId) {
    if (!this.selectedVulnerability || !this.selectedVulnerability.resolvedCode) {
      this.showToast('No resolved code available to copy', 'warning');
      return;
    }

    const code = this.selectedVulnerability.resolvedCode.code;

    // Create a temporary textarea to copy the code
    const textarea = document.createElement('textarea');
    textarea.value = code;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);

    try {
      textarea.select();
      document.execCommand('copy');
      this.showToast('Resolved code copied to clipboard', 'success');
    } catch (error) {
      console.error('Failed to copy code:', error);
      this.showToast('Failed to copy code to clipboard', 'error');
    } finally {
      document.body.removeChild(textarea);
    }
  }

  async generateUnifiedCorrectedContract() {
    try {
      this.showLoading(true);

      if (!this.currentVulnerabilities || this.currentVulnerabilities.length === 0) {
        this.showToast('No vulnerabilities found. Please scan a contract first.', 'warning');
        return;
      }

      // Get the most recent contract from vulnerabilities
      const latestVulnerability = this.currentVulnerabilities[this.currentVulnerabilities.length - 1];
      const contractName = latestVulnerability.contract;

      const response = await fetch(`${this.apiBase}/api/vulnerabilities/unified-corrected-contract`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          vulnerabilities: this.currentVulnerabilities
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate corrected contract');
      }

      this.displayUnifiedCorrectedContract(data);

    } catch (error) {
      console.error('❌ Failed to generate corrected contract:', error);
      this.showToast('Failed to generate corrected contract: ' + error.message, 'error');
    } finally {
      this.showLoading(false);
    }
  }

  displayUnifiedCorrectedContract(data) {
    const contentDiv = document.getElementById('correctedContractContent');
    const emptyDiv = document.getElementById('noCorrectedContract');
    const clearBtn = document.getElementById('clearCorrectedContract');

    contentDiv.innerHTML = `
      <div class="unified-corrected-contract">
        <div class="contract-info">
          <h4>📋 Contract Information</h4>
          <div class="info-grid">
            <div><strong>Contract:</strong> ${data.contractName}</div>
            <div><strong>Vulnerabilities Fixed:</strong> ${data.vulnerabilitiesFixed}</div>
            <div><strong>Security Level:</strong> <span style="color: #22c55e; font-weight: 600;">Production Ready</span></div>
            <div><strong>Solidity Version:</strong> 0.8.19</div>
          </div>
        </div>
        
        <div class="security-features">
          <h4>🔒 Security Features Implemented</h4>
          <ul class="features-list">
            ${data.securityFeatures.map(feature => `<li>${feature}</li>`).join('')}
          </ul>
        </div>
        
        <div class="vulnerabilities-addressed">
          <h4>🔧 Vulnerabilities Addressed</h4>
          <div class="vulnerability-badges">
            ${data.vulnerabilitiesAddressed.map(vuln => `
              <span class="vuln-addressed-badge ${vuln.severity}">${vuln.type}</span>
            `).join('')}
          </div>
        </div>
        
        <div class="complete-contract">
          <h4>✨ Complete Security-Hardened Contract</h4>
          <p class="contract-description">Production-ready contract with all security vulnerabilities resolved:</p>
          <div class="code-container">
            <div class="code-header">
              <span class="code-language">Solidity</span>
              <div class="code-actions">
                <button class="copy-code-btn" onclick="window.auditor.copyUnifiedCorrectedContract()">📋 Copy Contract</button>
                <button class="download-code-btn" onclick="window.auditor.downloadUnifiedCorrectedContract()">📥 Download</button>
              </div>
            </div>
            <pre class="contract-code"><code>${this.escapeHtml(data.contractCode)}</code></pre>
          </div>
        </div>
      </div>
    `;

    // Store the corrected contract data
    this.unifiedCorrectedContract = data;

    // Show content, hide empty state
    contentDiv.style.display = 'block';
    emptyDiv.style.display = 'none';
    clearBtn.style.display = 'inline-block';

    this.showToast('Complete corrected contract generated successfully!', 'success');
  }

  clearCorrectedContract() {
    const contentDiv = document.getElementById('correctedContractContent');
    const emptyDiv = document.getElementById('noCorrectedContract');
    const clearBtn = document.getElementById('clearCorrectedContract');

    contentDiv.style.display = 'none';
    emptyDiv.style.display = 'block';
    clearBtn.style.display = 'none';

    this.unifiedCorrectedContract = null;
    this.showToast('Corrected contract cleared', 'info');
  }

  copyUnifiedCorrectedContract() {
    if (!this.unifiedCorrectedContract) {
      this.showToast('No corrected contract available to copy', 'warning');
      return;
    }

    const code = this.unifiedCorrectedContract.contractCode;

    const textarea = document.createElement('textarea');
    textarea.value = code;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);

    try {
      textarea.select();
      document.execCommand('copy');
      this.showToast('Complete corrected contract copied to clipboard', 'success');
    } catch (error) {
      console.error('Failed to copy contract:', error);
      this.showToast('Failed to copy contract to clipboard', 'error');
    } finally {
      document.body.removeChild(textarea);
    }
  }

  downloadUnifiedCorrectedContract() {
    if (!this.unifiedCorrectedContract) {
      this.showToast('No corrected contract available to download', 'warning');
      return;
    }

    const code = this.unifiedCorrectedContract.contractCode;
    const filename = `Secure${this.unifiedCorrectedContract.contractName.replace('.sol', '')}.sol`;

    const blob = new Blob([code], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);

    this.showToast(`Downloaded ${filename}`, 'success');
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Initialize the application
const auditor = new SmartContractAuditor();

// Make it globally available for onclick handlers
window.auditor = auditor;