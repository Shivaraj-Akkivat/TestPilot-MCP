// Test execution service for running Playwright tests
import { exec } from 'child_process';
import * as path from 'path';
import * as fs from 'fs/promises';
import { promisify } from 'util';

const execAsync = promisify(exec);

export interface TestResult {
  testName: string;
  status: 'passed' | 'failed' | 'skipped';
  duration: number;
  error?: string;
  stackTrace?: string;
  timestamp: string;
}

export interface TestExecutionReport {
  testRunId: string;
  timestamp: string;
  totalTests: number;
  passed: number;
  failed: number;
  skipped: number;
  duration: number;
  results: TestResult[];
}

export class TestRunner {
  private testDir: string;
  private reportDir: string;

  constructor() {
    this.testDir = path.join(process.cwd(), 'test-project');
    this.reportDir = path.join(this.testDir, 'reports');
  }

  /**
   * Execute a specific Playwright test
   */
  async runTest(testName: string): Promise<TestResult> {
    const startTime = Date.now();
    const testFile = path.join(this.testDir, `${testName}.test.ts`);

    try {
      // Check if test file exists
      await fs.access(testFile);

      // Run the test using Playwright CLI
      const result = await this.executePlaywrightTest(testFile);

      return {
        testName,
        status: result.status,
        duration: Date.now() - startTime,
        error: result.error,
        stackTrace: result.stackTrace,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        testName,
        status: 'failed',
        duration: Date.now() - startTime,
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Execute Playwright test and capture results
   */
  private async executePlaywrightTest(testFile: string): Promise<{
    status: 'passed' | 'failed' | 'skipped';
    error?: string;
    stackTrace?: string;
  }> {
    try {
      const command = `npx playwright test "${testFile}" --reporter=json`;

      const { stdout, stderr } = await execAsync(command, {
        cwd: process.cwd(),
        timeout: 60000 // 60 second timeout
      });

      // If we get here, the command succeeded
      return { status: 'passed' };
    } catch (error: any) {
      // Command failed - extract error information
      const errorOutput = error.stderr || error.stdout || error.message || 'Test execution failed';
      const lines = errorOutput.split('\n');
      const errorLine = lines.find((line: string) => line.includes('Error') || line.includes('FAIL')) || 'Test execution failed';

      return {
        status: 'failed',
        error: errorLine,
        stackTrace: errorOutput
      };
    }
  }

  /**
   * Run all tests in the test directory
   */
  async runAllTests(): Promise<TestExecutionReport> {
    const startTime = Date.now();
    const testRunId = `TR-${Date.now()}`;

    try {
      // Get all test files
      const files = await fs.readdir(this.testDir);
      const testFiles = files.filter(file =>
        file.endsWith('.test.ts') || file.endsWith('.test.js')
      );

      const results: TestResult[] = [];
      let passed = 0;
      let failed = 0;
      let skipped = 0;

      // Run each test
      for (const file of testFiles) {
        const testName = file.replace(/\.[^.]+$/, '');
        const result = await this.runTest(testName);

        results.push(result);

        switch (result.status) {
          case 'passed':
            passed++;
            break;
          case 'failed':
            failed++;
            break;
          case 'skipped':
            skipped++;
            break;
        }
      }

      const report: TestExecutionReport = {
        testRunId,
        timestamp: new Date().toISOString(),
        totalTests: testFiles.length,
        passed,
        failed,
        skipped,
        duration: Date.now() - startTime,
        results
      };

      // Save report
      await this.saveReport(report);

      return report;
    } catch (error) {
      throw new Error(`Failed to run tests: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Save test execution report
   */
  private async saveReport(report: TestExecutionReport): Promise<void> {
    try {
      await fs.mkdir(this.reportDir, { recursive: true });

      // Save as latest report
      const latestPath = path.join(this.reportDir, 'latest.json');
      await fs.writeFile(latestPath, JSON.stringify(report, null, 2));

      // Also save with timestamp for history
      const historyPath = path.join(this.reportDir, `${report.testRunId}.json`);
      await fs.writeFile(historyPath, JSON.stringify(report, null, 2));
    } catch (error) {
      console.error('Failed to save report:', error);
    }
  }

  /**
   * Get the latest test report
   */
  async getLatestReport(): Promise<TestExecutionReport | null> {
    try {
      const latestPath = path.join(this.reportDir, 'latest.json');
      const content = await fs.readFile(latestPath, 'utf-8');
      return JSON.parse(content) as TestExecutionReport;
    } catch (error) {
      return null;
    }
  }

  /**
   * Get test execution history
   */
  async getTestHistory(testName: string): Promise<TestResult[]> {
    try {
      const files = await fs.readdir(this.reportDir);
      const reportFiles = files.filter(file => file.startsWith('TR-'));

      const history: TestResult[] = [];

      for (const file of reportFiles) {
        const content = await fs.readFile(path.join(this.reportDir, file), 'utf-8');
        const report = JSON.parse(content) as TestExecutionReport;

        if (report.results && Array.isArray(report.results)) {
          const result = report.results.find(r => r.testName === testName);
          if (result) {
            history.push(result);
          }
        }
      }

      return history.sort((a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
    } catch (error) {
      return [];
    }
  }
}