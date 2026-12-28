// Flaky test detection service
import { TestRunner, TestResult } from './testRunner.js';
import * as path from 'path';
import * as fs from 'fs/promises';

export interface FlakyTestInfo {
  testName: string;
  totalRuns: number;
  passed: number;
  failed: number;
  flakinessScore: number; // 0-1, higher means more flaky
  isFlaky: boolean;
  lastFailure?: string;
  lastPass?: string;
}

export class FlakyDetector {
  private testRunner: TestRunner;
  private flakinessThreshold: number;

  constructor(flakinessThreshold: number = 0.3) {
    this.testRunner = new TestRunner();
    this.flakinessThreshold = flakinessThreshold;
  }

  /**
   * Detect flaky tests based on execution history
   */
  async detectFlakyTests(minRuns: number = 5): Promise<FlakyTestInfo[]> {
    const testHistory = await this.getTestHistory();
    const flakyTests: FlakyTestInfo[] = [];

    for (const [testName, results] of testHistory.entries()) {
      if (results.length < minRuns) {
        continue; // Not enough data
      }

      const flakyInfo = this.analyseFlakiness(testName, results);

      if (flakyInfo.isFlaky) {
        flakyTests.push(flakyInfo);
      }
    }

    // Sort by flakiness score (most flaky first)
    return flakyTests.sort((a, b) => b.flakinessScore - a.flakinessScore);
  }

  /**
   * Analyse flakiness for a specific test
   */
  private analyseFlakiness(testName: string, results: TestResult[]): FlakyTestInfo {
    const totalRuns = results.length;
    const passed = results.filter(r => r.status === 'passed').length;
    const failed = results.filter(r => r.status === 'failed').length;

    // Calculate flakiness score
    // A test is flaky if it has both passed and failed runs
    let flakinessScore = 0;

    if (passed > 0 && failed > 0) {
      // Test has both passed and failed - it's flaky
      // Score based on how close to 50/50 split
      const passRate = passed / totalRuns;
      const failRate = failed / totalRuns;

      // Flakiness is highest when pass/fail ratio is closest to 50/50
      flakinessScore = 1 - Math.abs(passRate - 0.5) * 2;

      // Ensure it's above threshold to be considered flaky
      if (flakinessScore < this.flakinessThreshold) {
        flakinessScore = 0;
      }
    }

    const isFlaky = flakinessScore > 0;

    // Find last failure and pass
    const lastFailure = results.find(r => r.status === 'failed')?.timestamp;
    const lastPass = results.find(r => r.status === 'passed')?.timestamp;

    return {
      testName,
      totalRuns,
      passed,
      failed,
      flakinessScore: Math.round(flakinessScore * 100) / 100, // Round to 2 decimals
      isFlaky,
      lastFailure,
      lastPass
    };
  }

  /**
   * Get test history from all reports
   */
  private async getTestHistory(): Promise<Map<string, TestResult[]>> {
    const history = new Map<string, TestResult[]>();

    try {
      const latestReport = await this.testRunner.getLatestReport();

      if (!latestReport || !latestReport.results || !Array.isArray(latestReport.results)) {
        return history;
      }

      // Group results by test name
      for (const result of latestReport.results) {
        const testName = result.testName;
        if (!history.has(testName)) {
          history.set(testName, []);
        }
        history.get(testName)!.push(result);
      }

      // Also check historical reports
      const reportDir = path.join(process.cwd(), 'test-project', 'reports');

      try {
        const files = await fs.readdir(reportDir);
        const reportFiles = files.filter((f: string) => f.startsWith('TR-') && f !== 'latest.json');

        for (const file of reportFiles) {
          const content = await fs.readFile(path.join(reportDir, file), 'utf-8');
          const report = JSON.parse(content);

          if (report.results && Array.isArray(report.results)) {
            for (const result of report.results) {
              const testName = result.testName;
              if (!history.has(testName)) {
                history.set(testName, []);
              }

              // Avoid duplicates (same timestamp)
              const exists = history.get(testName)!.some(
                r => r.timestamp === result.timestamp
              );

              if (!exists) {
                history.get(testName)!.push(result);
              }
            }
          }
        }
      } catch (error) {
        // Historical reports might not exist yet
      }

      // Sort each test's results by timestamp (newest first)
      for (const [testName, results] of history.entries()) {
        results.sort((a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
      }

    } catch (error) {
      console.error('Failed to get test history:', error);
    }

    return history;
  }

  /**
   * Get flakiness report for a specific test
   */
  async getTestFlakiness(testName: string): Promise<FlakyTestInfo | null> {
    const history = await this.getTestHistory();
    const results = history.get(testName);

    if (!results || results.length === 0) {
      return null;
    }

    return this.analyseFlakiness(testName, results);
  }

  /**
   * Generate flakiness report summary
   */
  async generateFlakinessReport(): Promise<{
    totalTests: number;
    flakyTests: number;
    testsWithHistory: number;
    flakyTestDetails: FlakyTestInfo[];
  }> {
    const history = await this.getTestHistory();
    const flakyTests = await this.detectFlakyTests();

    return {
      totalTests: history.size,
      flakyTests: flakyTests.length,
      testsWithHistory: Array.from(history.values()).filter(r => r.length > 0).length,
      flakyTestDetails: flakyTests
    };
  }
}