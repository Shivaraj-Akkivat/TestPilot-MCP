#!/usr/bin/env node

/**
 * TestPilot MCP Evaluation Framework
 *
 * This module evaluates the MCP server across multiple categories:
 * - Functional correctness
 * - Input validation
 * - Reliability
 * - Security
 * - Performance
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

interface EvaluationResult {
  category: string;
  testName: string;
  passed: boolean;
  message: string;
  duration?: number;
  metadata?: any;
}

interface EvaluationReport {
  timestamp: string;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  results: EvaluationResult[];
}

export class EvaluationRunner {
  public client: Client;
  private results: EvaluationResult[] = [];

  constructor() {
    this.client = new Client({
      name: 'testpilot-evaluator',
      version: '1.0.0'
    });
  }

  async connect(): Promise<void> {
    const transport = new StdioClientTransport({
      command: 'node',
      args: ['dist/server.js'],
      cwd: process.cwd()
    });
    await this.client.connect(transport);
  }

  async disconnect(): Promise<void> {
    await this.client.close();
  }

  async runTest(
    category: string,
    testName: string,
    testFn: () => Promise<{ passed: boolean; message: string; metadata?: any }>
  ): Promise<void> {
    const startTime = Date.now();
    try {
      const result = await testFn();
      const duration = Date.now() - startTime;

      this.results.push({
        category,
        testName,
        passed: result.passed,
        message: result.message,
        duration,
        metadata: result.metadata
      });

      const status = result.passed ? '✅' : '❌';
      console.log(`${status} [${category}] ${testName} (${duration}ms)`);
      if (!result.passed) {
        console.log(`   ${result.message}`);
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      this.results.push({
        category,
        testName,
        passed: false,
        message: `Test error: ${error}`,
        duration
      });
      console.log(`❌ [${category}] ${testName} (${duration}ms)`);
      console.log(`   Error: ${error}`);
    }
  }

  generateReport(): EvaluationReport {
    const passedTests = this.results.filter(r => r.passed).length;
    const failedTests = this.results.filter(r => !r.passed).length;

    return {
      timestamp: new Date().toISOString(),
      totalTests: this.results.length,
      passedTests,
      failedTests,
      results: this.results
    };
  }

  saveReports(report: EvaluationReport): void {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const reportsDir = join(process.cwd(), 'evaluation', 'reports');

    // Ensure reports directory exists
    mkdirSync(reportsDir, { recursive: true });

    // Save JSON report
    const jsonPath = join(reportsDir, `evaluation-${timestamp}.json`);
    writeFileSync(jsonPath, JSON.stringify(report, null, 2));
    console.log(`\n📄 JSON report saved: ${jsonPath}`);

    // Save Markdown report
    const markdownPath = join(reportsDir, `evaluation-${timestamp}.md`);
    const markdown = this.generateMarkdownReport(report);
    writeFileSync(markdownPath, markdown);
    console.log(`📄 Markdown report saved: ${markdownPath}`);
  }

  private generateMarkdownReport(report: EvaluationReport): string {
    let md = `# TestPilot MCP Evaluation Report\n\n`;
    md += `**Generated:** ${report.timestamp}\n\n`;
    md += `## Summary\n\n`;
    md += `- **Total Tests:** ${report.totalTests}\n`;
    md += `- **Passed:** ${report.passedTests}\n`;
    md += `- **Failed:** ${report.failedTests}\n`;
    md += `- **Pass Rate:** ${((report.passedTests / report.totalTests) * 100).toFixed(2)}%\n\n`;

    md += `## Results by Category\n\n`;

    const categories = [...new Set(report.results.map(r => r.category))];

    for (const category of categories) {
      const categoryResults = report.results.filter(r => r.category === category);
      const passed = categoryResults.filter(r => r.passed).length;

      md += `### ${category}\n\n`;
      md += `**Pass Rate:** ${passed}/${categoryResults.length} (${((passed / categoryResults.length) * 100).toFixed(2)}%)\n\n`;

      for (const result of categoryResults) {
        const status = result.passed ? '✅' : '❌';
        md += `- ${status} **${result.testName}** (${result.duration}ms)\n`;
        if (!result.passed) {
          md += `  - ${result.message}\n`;
        }
      }
      md += `\n`;
    }

    return md;
  }
}

// Import test suites
import { runFunctionalTests } from './cases/functional-tests.js';
import { runValidationTests } from './cases/validation-tests.js';
import { runReliabilityTests } from './cases/reliability-tests.js';
import { runSecurityTests } from './cases/security-tests.js';
import { runPerformanceTests } from './cases/performance-tests.js';
import { runEndToEndTests } from './cases/end-to-end-tests.js';

async function main(): Promise<void> {
  console.log('🚀 Starting TestPilot MCP Evaluation Framework\n');
  console.log('=' .repeat(60));

  const runner = new EvaluationRunner();

  try {
    await runner.connect();
    console.log('✅ Connected to MCP server\n');

    // Run all test categories
    await runFunctionalTests(runner);
    await runValidationTests(runner);
    await runReliabilityTests(runner);
    await runSecurityTests(runner);
    await runPerformanceTests(runner);
    await runEndToEndTests(runner);

    await runner.disconnect();

    // Generate and save reports
    const report = runner.generateReport();
    runner.saveReports(report);

    console.log('\n' + '='.repeat(60));
    console.log('📊 Evaluation Summary:');
    console.log(`   Total: ${report.totalTests}`);
    console.log(`   Passed: ${report.passedTests} ✅`);
    console.log(`   Failed: ${report.failedTests} ❌`);
    console.log(`   Pass Rate: ${((report.passedTests / report.totalTests) * 100).toFixed(2)}%`);

    process.exit(report.failedTests > 0 ? 1 : 0);
  } catch (error) {
    console.error('❌ Evaluation failed:', error);
    process.exit(1);
  }
}

main().catch(console.error);