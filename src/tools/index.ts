// Tool implementations for TestPilot MCP
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { validateString, validateTestName, validateFilePath } from '../utils/validation.js';
import { validateTestExecution, validateToolInput } from '../utils/security.js';
import { TestRunner } from '../services/testRunner.js';
import { FailureAnalyser } from '../services/failureAnalyser.js';
import { FlakyDetector } from '../services/flakyDetector.js';
import fs from 'fs/promises';
import path from 'path';
import { z } from 'zod';

// Initialize services
const testRunner = new TestRunner();
const failureAnalyser = new FailureAnalyser();
const flakyDetector = new FlakyDetector();

// Helper to check if file exists
async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

// Tool: list_tests
async function listTests(): Promise<any> {
  try {
    const testDir = path.join(process.cwd(), 'test-project');
    if (!(await fileExists(testDir))) {
      throw new Error('Test directory not found');
    }

    const files = await fs.readdir(testDir);
    const testFiles = files.filter(file =>
      file.endsWith('.test.ts') || file.endsWith('.test.js')
    );

    const testNames = testFiles.map(file => file.replace(/\.[^.]+$/, ''));

    return {
      content: [
        {
          type: 'text',
          text: `Available test files:\n${testNames.map(name => `- ${name}`).join('\n')}`
        }
      ]
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error instanceof Error ? error.message : String(error)}`
        }
      ],
      isError: true
    };
  }
}

// Tool: run_tests
const runTestsSchema = z.object({
  testName: z.string().min(10).max(100)
});

async function runTests(args: z.infer<typeof runTestsSchema>): Promise<any> {
  try {
    validateString(args.testName);
    validateTestName(args.testName);
    validateTestExecution(args.testName);

    const testPath = path.join(process.cwd(), 'test-project', `${args.testName}.test.ts`);
    validateFilePath(testPath);

    // Execute the test using the test runner service
    const result = await testRunner.runTest(args.testName);

    return {
      content: [
        {
          type: 'text',
          text: `Test ${args.testName} executed with status: ${result.status}\nDuration: ${result.duration}ms${result.error ? `\nError: ${result.error}` : ''}`
        }
      ]
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error instanceof Error ? error.message : String(error)}`
        }
      ],
      isError: true
    };
  }
}

// Tool: get_test_results
async function getTestResults(): Promise<any> {
  try {
    // Get the latest report from the test runner
    const report = await testRunner.getLatestReport();

    if (!report) {
      return {
        content: [
          {
            type: 'text',
            text: 'No test results available. Run tests first using run_tests tool.'
          }
        ]
      };
    }

    return {
      content: [
        {
          type: 'text',
          text: `Test Results Summary (Run ID: ${report.testRunId}):\nTotal: ${report.totalTests}\nPassed: ${report.passed}\nFailed: ${report.failed}\nSkipped: ${report.skipped}\nDuration: ${report.duration}ms\nTimestamp: ${report.timestamp}`
        }
      ]
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error instanceof Error ? error.message : String(error)}`
        }
      ],
      isError: true
    };
  }
}

// Tool: analyse_failures
const analyseFailuresSchema = z.object({
  testName: z.string().min(10).max(100)
});

async function analyseFailures(args: z.infer<typeof analyseFailuresSchema>): Promise<any> {
  try {
    validateString(args.testName);
    validateTestName(args.testName);

    // Get test history for the specific test
    const history = await testRunner.getTestHistory(args.testName);

    if (history.length === 0) {
      return {
        content: [
          {
            type: 'text',
            text: `No test history found for ${args.testName}. Run the test first to generate failure data.`
          }
        ]
      };
    }

    // Find the most recent failure
    const latestFailure = history.find(r => r.status === 'failed');

    if (!latestFailure) {
      return {
        content: [
          {
            type: 'text',
            text: `No failures found for ${args.testName}. The test appears to be passing.`
          }
        ]
      };
    }

    // Analyse the failure
    const analysis = await failureAnalyser.analyseFailure(latestFailure);

    let output = `Failure Analysis for ${args.testName}:\n\n`;
    output += `Confirmed Causes:\n`;
    analysis.confirmedCauses.forEach(cause => {
      output += `- ${cause}\n`;
    });

    output += `\nPossible Causes:\n`;
    analysis.possibleCauses.forEach(cause => {
      output += `- ${cause}\n`;
    });

    output += `\nDebugging Steps:\n`;
    analysis.debuggingSteps.forEach((step, i) => {
      output += `${i + 1}. ${step}\n`;
    });

    output += `\nSuggested Fixes:\n`;
    analysis.suggestedFixes.forEach(fix => {
      output += `- ${fix}\n`;
    });

    if (analysis.evidence.length > 0) {
      output += `\nEvidence:\n`;
      analysis.evidence.forEach(e => {
        output += `- ${e}\n`;
      });
    }

    return {
      content: [
        {
          type: 'text',
          text: output
        }
      ]
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error instanceof Error ? error.message : String(error)}`
        }
      ],
      isError: true
    };
  }
}

// Tool: detect_flaky_tests
async function detectFlakyTests(): Promise<any> {
  try {
    // Use the flaky detector service
    const flakyTests = await flakyDetector.detectFlakyTests();

    if (flakyTests.length === 0) {
      return {
        content: [
          {
            type: 'text',
            text: 'No flaky tests detected. This could mean:\n- All tests are stable\n- Not enough test history available\n- Tests need to be run multiple times to detect flakiness'
          }
        ]
      };
    }

    let output = `Flaky Tests Detected (${flakyTests.length} tests):\n\n`;

    for (const flakyTest of flakyTests) {
      output += `${flakyTest.testName}:\n`;
      output += `  - Total runs: ${flakyTest.totalRuns}\n`;
      output += `  - Passed: ${flakyTest.passed}\n`;
      output += `  - Failed: ${flakyTest.failed}\n`;
      output += `  - Flakiness score: ${flakyTest.flakinessScore}/1.00\n`;
      if (flakyTest.lastFailure) {
        output += `  - Last failure: ${flakyTest.lastFailure}\n`;
      }
      if (flakyTest.lastPass) {
        output += `  - Last pass: ${flakyTest.lastPass}\n`;
      }
      output += '\n';
    }

    output += `Note: Flakiness is detected when a test both passes and fails across multiple runs.\n`;
    output += `Sample size note: More test runs improve detection accuracy.`;

    return {
      content: [
        {
          type: 'text',
          text: output
        }
      ]
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error instanceof Error ? error.message : String(error)}`
        }
      ],
      isError: true
    };
  }
}

// Register all tools
export function registerTools(server: McpServer): void {
  server.registerTool('list_tests', {
    description: 'List available Playwright test files'
  }, listTests);

  server.registerTool('run_tests', {
    description: 'Execute a Playwright test',
    inputSchema: runTestsSchema
  }, runTests);

  server.registerTool('get_test_results', {
    description: 'Get latest test execution results'
  }, getTestResults);

  server.registerTool('analyse_failures', {
    description: 'Analyze test failures and provide debugging suggestions',
    inputSchema: analyseFailuresSchema
  }, analyseFailures);

  server.registerTool('detect_flaky_tests', {
    description: 'Detect tests that sometimes pass and sometimes fail'
  }, detectFlakyTests);
}