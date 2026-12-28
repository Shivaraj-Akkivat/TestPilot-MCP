#!/usr/bin/env node

/**
 * TestPilot MCP Evaluation Results Analyzer
 *
 * Analyzes evaluation results and generates insights
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

interface EvaluationResult {
  category: string;
  testName: string;
  passed: boolean;
  message: string;
  duration: number;
  metadata?: any;
}

interface AnalysisReport {
  timestamp: string;
  summary: {
    totalTests: number;
    passedTests: number;
    failedTests: number;
    passRate: string;
    averageResponseTime: number;
  };
  categoryAnalysis: {
    [category: string]: {
      totalTests: number;
      passedTests: number;
      failedTests: number;
      passRate: string;
      averageResponseTime: number;
      insights: string[];
    };
  };
  performanceInsights: {
    fastestOperation: { name: string; duration: number };
    slowestOperation: { name: string; duration: number };
    averageByCategory: { [category: string]: number };
  };
  securityInsights: string[];
  reliabilityInsights: string[];
  recommendations: string[];
}

class EvaluationAnalyzer {
  private results: EvaluationResult[];

  constructor(results: EvaluationResult[]) {
    this.results = results;
  }

  analyze(): AnalysisReport {
    const summary = this.calculateSummary();
    const categoryAnalysis = this.analyzeByCategory();
    const performanceInsights = this.analyzePerformance();
    const securityInsights = this.extractSecurityInsights();
    const reliabilityInsights = this.extractReliabilityInsights();
    const recommendations = this.generateRecommendations();

    return {
      timestamp: new Date().toISOString(),
      summary,
      categoryAnalysis,
      performanceInsights,
      securityInsights,
      reliabilityInsights,
      recommendations
    };
  }

  private calculateSummary() {
    const totalTests = this.results.length;
    const passedTests = this.results.filter(r => r.passed).length;
    const failedTests = totalTests - passedTests;
    const passRate = ((passedTests / totalTests) * 100).toFixed(2);
    const averageResponseTime = this.results.reduce((sum, r) => sum + r.duration, 0) / totalTests;

    return {
      totalTests,
      passedTests,
      failedTests,
      passRate: `${passRate}%`,
      averageResponseTime: Math.round(averageResponseTime * 100) / 100
    };
  }

  private analyzeByCategory() {
    const categories = [...new Set(this.results.map(r => r.category))];
    const analysis: any = {};

    for (const category of categories) {
      const categoryResults = this.results.filter(r => r.category === category);
      const totalTests = categoryResults.length;
      const passedTests = categoryResults.filter(r => r.passed).length;
      const failedTests = totalTests - passedTests;
      const passRate = ((passedTests / totalTests) * 100).toFixed(2);
      const averageResponseTime = categoryResults.reduce((sum, r) => sum + r.duration, 0) / totalTests;

      analysis[category] = {
        totalTests,
        passedTests,
        failedTests,
        passRate: `${passRate}%`,
        averageResponseTime: Math.round(averageResponseTime * 100) / 100,
        insights: this.generateCategoryInsights(category, categoryResults)
      };
    }

    return analysis;
  }

  private generateCategoryInsights(category: string, results: EvaluationResult[]): string[] {
    const insights: string[] = [];

    switch (category) {
      case 'Functional':
        if (results.every(r => r.passed)) {
          insights.push('All functional tests passed - MCP server tools, resources, and prompts are working correctly');
        }
        break;

      case 'Validation':
        if (results.every(r => r.passed)) {
          insights.push('All validation tests passed - Input validation is robust and prevents invalid inputs');
        }
        break;

      case 'Reliability':
        if (results.every(r => r.passed)) {
          insights.push('All reliability tests passed - Server handles repeated calls and errors gracefully');
        }
        break;

      case 'Security':
        if (results.every(r => r.passed)) {
          insights.push('All security tests passed - Server properly rejects malicious inputs and unauthorized access');
        }
        break;

      case 'Performance':
        const avgDuration = results.reduce((sum, r) => sum + r.duration, 0) / results.length;
        if (avgDuration < 10) {
          insights.push(`Excellent performance - Average response time of ${avgDuration.toFixed(2)}ms`);
        } else if (avgDuration < 100) {
          insights.push(`Good performance - Average response time of ${avgDuration.toFixed(2)}ms`);
        } else {
          insights.push(`Performance needs optimization - Average response time of ${avgDuration.toFixed(2)}ms`);
        }
        break;
    }

    return insights;
  }

  private analyzePerformance() {
    const sortedByDuration = [...this.results].sort((a, b) => a.duration - b.duration);
    const fastestOperation = {
      name: sortedByDuration[0].testName,
      duration: sortedByDuration[0].duration
    };
    const slowestOperation = {
      name: sortedByDuration[sortedByDuration.length - 1].testName,
      duration: sortedByDuration[sortedByDuration.length - 1].duration
    };

    const categories = [...new Set(this.results.map(r => r.category))];
    const averageByCategory: any = {};

    for (const category of categories) {
      const categoryResults = this.results.filter(r => r.category === category);
      const avg = categoryResults.reduce((sum, r) => sum + r.duration, 0) / categoryResults.length;
      averageByCategory[category] = Math.round(avg * 100) / 100;
    }

    return {
      fastestOperation,
      slowestOperation,
      averageByCategory
    };
  }

  private extractSecurityInsights(): string[] {
    const securityTests = this.results.filter(r => r.category === 'Security');
    const insights: string[] = [];

    const pathTraversalTests = securityTests.filter(r => r.testName.includes('path traversal'));
    if (pathTraversalTests.every(r => r.passed)) {
      insights.push('Path traversal attacks are properly blocked');
    }

    const injectionTests = securityTests.filter(r =>
      r.testName.includes('injection') || r.testName.includes('XSS')
    );
    if (injectionTests.every(r => r.passed)) {
      insights.push('Injection attacks (SQL, command, XSS) are properly rejected');
    }

    const unauthorizedTests = securityTests.filter(r =>
      r.testName.includes('non-existent') || r.testName.includes('invalid')
    );
    if (unauthorizedTests.every(r => r.passed)) {
      insights.push('Unauthorized access attempts are properly rejected');
    }

    return insights;
  }

  private extractReliabilityInsights(): string[] {
    const reliabilityTests = this.results.filter(r => r.category === 'Reliability');
    const insights: string[] = [];

    const repeatedCallTests = reliabilityTests.filter(r => r.testName.includes('repeated calls'));
    if (repeatedCallTests.every(r => r.passed)) {
      insights.push('Server handles repeated calls consistently');
    }

    const errorRecoveryTests = reliabilityTests.filter(r => r.testName.includes('recovers from errors'));
    if (errorRecoveryTests.every(r => r.passed)) {
      insights.push('Server recovers gracefully from errors');
    }

    return insights;
  }

  private generateRecommendations(): string[] {
    const recommendations: string[] = [];
    const summary = this.calculateSummary();

    if (summary.failedTests > 0) {
      recommendations.push(`Address ${summary.failedTests} failed test(s) to improve reliability`);
    }

    const performanceTests = this.results.filter(r => r.category === 'Performance');
    const avgPerformance = performanceTests.reduce((sum, r) => sum + r.duration, 0) / performanceTests.length;

    if (avgPerformance > 100) {
      recommendations.push('Consider optimizing performance - average response time exceeds 100ms');
    }

    const securityTests = this.results.filter(r => r.category === 'Security');
    const failedSecurity = securityTests.filter(r => !r.passed);

    if (failedSecurity.length > 0) {
      recommendations.push('Critical: Fix security vulnerabilities immediately');
    }

    if (recommendations.length === 0) {
      recommendations.push('No critical issues found - MCP server is production-ready');
      recommendations.push('Continue monitoring performance and security in production');
      recommendations.push('Consider adding more comprehensive test coverage for edge cases');
    }

    return recommendations;
  }

  generateMarkdownReport(analysis: AnalysisReport): string {
    let md = `# TestPilot MCP Evaluation Analysis Report\n\n`;
    md += `**Generated:** ${analysis.timestamp}\n\n`;

    md += `## Executive Summary\n\n`;
    md += `- **Total Tests:** ${analysis.summary.totalTests}\n`;
    md += `- **Passed:** ${analysis.summary.passedTests} ✅\n`;
    md += `- **Failed:** ${analysis.summary.failedTests} ❌\n`;
    md += `- **Pass Rate:** ${analysis.summary.passRate}\n`;
    md += `- **Average Response Time:** ${analysis.summary.averageResponseTime}ms\n\n`;

    md += `## Category Analysis\n\n`;

    for (const [category, data] of Object.entries(analysis.categoryAnalysis)) {
      md += `### ${category}\n\n`;
      md += `- **Tests:** ${data.totalTests}\n`;
      md += `- **Passed:** ${data.passedTests}\n`;
      md += `- **Pass Rate:** ${data.passRate}\n`;
      md += `- **Average Response Time:** ${data.averageResponseTime}ms\n\n`;

      if (data.insights.length > 0) {
        md += `**Insights:**\n`;
        for (const insight of data.insights) {
          md += `- ${insight}\n`;
        }
        md += `\n`;
      }
    }

    md += `## Performance Insights\n\n`;
    md += `- **Fastest Operation:** ${analysis.performanceInsights.fastestOperation.name} (${analysis.performanceInsights.fastestOperation.duration}ms)\n`;
    md += `- **Slowest Operation:** ${analysis.performanceInsights.slowestOperation.name} (${analysis.performanceInsights.slowestOperation.duration}ms)\n\n`;

    md += `**Average Response Time by Category:**\n`;
    for (const [category, avg] of Object.entries(analysis.performanceInsights.averageByCategory)) {
      md += `- ${category}: ${avg}ms\n`;
    }
    md += `\n`;

    if (analysis.securityInsights.length > 0) {
      md += `## Security Insights\n\n`;
      for (const insight of analysis.securityInsights) {
        md += `- ${insight}\n`;
      }
      md += `\n`;
    }

    if (analysis.reliabilityInsights.length > 0) {
      md += `## Reliability Insights\n\n`;
      for (const insight of analysis.reliabilityInsights) {
        md += `- ${insight}\n`;
      }
      md += `\n`;
    }

    md += `## Recommendations\n\n`;
    for (const recommendation of analysis.recommendations) {
      md += `- ${recommendation}\n`;
    }
    md += `\n`;

    return md;
  }

  saveReports(analysis: AnalysisReport): void {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const reportsDir = join(process.cwd(), 'evaluation', 'reports');

    // Save JSON analysis
    const jsonPath = join(reportsDir, `analysis-${timestamp}.json`);
    writeFileSync(jsonPath, JSON.stringify(analysis, null, 2));
    console.log(`📄 JSON analysis saved: ${jsonPath}`);

    // Save Markdown analysis
    const markdownPath = join(reportsDir, `analysis-${timestamp}.md`);
    const markdown = this.generateMarkdownReport(analysis);
    writeFileSync(markdownPath, markdown);
    console.log(`📄 Markdown analysis saved: ${markdownPath}`);
  }
}

// Main execution
async function main(): Promise<void> {
  console.log('🔍 Analyzing TestPilot MCP Evaluation Results...\n');

  // Find the most recent evaluation report
  const reportsDir = join(process.cwd(), 'evaluation', 'reports');
  const { readdirSync } = await import('fs');
  const files = readdirSync(reportsDir);
  const evalReports = files
    .filter((f: string) => f.startsWith('evaluation-') && f.endsWith('.json'))
    .sort()
    .reverse();

  if (evalReports.length === 0) {
    console.error('❌ No evaluation reports found. Run the evaluation framework first.');
    process.exit(1);
  }

  const latestReport = evalReports[0];
  const reportPath = join(reportsDir, latestReport);

  console.log(`📖 Reading evaluation report: ${latestReport}\n`);

  const reportData = JSON.parse(readFileSync(reportPath, 'utf-8'));
  const analyzer = new EvaluationAnalyzer(reportData.results);
  const analysis = analyzer.analyze();

  console.log('✅ Analysis complete!\n');
  console.log('📊 Summary:');
  console.log(`   Total Tests: ${analysis.summary.totalTests}`);
  console.log(`   Passed: ${analysis.summary.passedTests} ✅`);
  console.log(`   Failed: ${analysis.summary.failedTests} ❌`);
  console.log(`   Pass Rate: ${analysis.summary.passRate}`);
  console.log(`   Average Response Time: ${analysis.summary.averageResponseTime}ms\n`);

  analyzer.saveReports(analysis);

  console.log('\n📄 Analysis reports generated successfully!');
}

main().catch(console.error);