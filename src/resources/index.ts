// Resource implementations for TestPilot MCP
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { validateFilePath } from '../utils/validation.js';
import { TestRunner } from '../services/testRunner.js';
import path from 'path';

// Initialize test runner service
const testRunner = new TestRunner();

// Resource: latest_report
async function getLatestReport(): Promise<any> {
  try {
    // Get the latest report from the test runner service
    const report = await testRunner.getLatestReport();

    if (!report) {
      return {
        contents: [
          {
            uri: 'testpilot://reports/latest',
            mimeType: 'application/json',
            text: JSON.stringify({
              error: 'No test report available',
              message: 'Run tests first using the run_tests tool to generate a report.'
            }, null, 2)
          }
        ]
      };
    }

    return {
      contents: [
        {
          uri: 'testpilot://reports/latest',
          mimeType: 'application/json',
          text: JSON.stringify(report, null, 2)
        }
      ]
    };
  } catch (error) {
    return {
      contents: [
        {
          uri: 'testpilot://reports/latest',
          mimeType: 'text/plain',
          text: `Error: ${error instanceof Error ? error.message : String(error)}`
        }
      ]
    };
  }
}

// Resource: project_config
async function getProjectConfig(): Promise<any> {
  try {
    const fs = await import('fs/promises');

    // Try to read package.json for real project info
    let packageInfo: any = {};
    try {
      const packagePath = path.join(process.cwd(), 'package.json');
      const packageContent = await fs.readFile(packagePath, 'utf-8');
      packageInfo = JSON.parse(packageContent);
    } catch (error) {
      // Fallback to defaults if package.json can't be read
    }

    const config = {
      projectName: packageInfo.name || 'TestPilot Demo',
      version: packageInfo.version || '1.0.0',
      description: packageInfo.description || 'AI-Powered Playwright Automation & MCP Server Evaluation Platform',
      environment: 'development',
      testDirectory: 'test-project',
      testFramework: 'Playwright',
      availableResources: [
        'testpilot://reports/latest',
        'testpilot://project/config'
      ],
      availableTools: [
        'list_tests',
        'run_tests',
        'get_test_results',
        'analyse_failures',
        'detect_flaky_tests'
      ],
      availablePrompts: [
        'analyse_playwright_failures'
      ],
      features: ['test-execution', 'result-analysis', 'flaky-test-detection', 'failure-analysis']
    };

    return {
      contents: [
        {
          uri: 'testpilot://project/config',
          mimeType: 'application/json',
          text: JSON.stringify(config, null, 2)
        }
      ]
    };
  } catch (error) {
    return {
      contents: [
        {
          uri: 'testpilot://project/config',
          mimeType: 'text/plain',
          text: `Error: ${error instanceof Error ? error.message : String(error)}`
        }
      ]
    };
  }
}

export function registerResources(server: McpServer): void {
  server.registerResource(
    'latest_report',
    'testpilot://reports/latest',
    {
      title: 'Latest Test Report',
      description: 'Latest test execution report with detailed results'
    },
    getLatestReport
  );

  server.registerResource(
    'project_config',
    'testpilot://project/config',
    {
      title: 'Project Configuration',
      description: 'Project configuration and settings'
    },
    getProjectConfig
  );
}