// Prompt implementations for TestPilot MCP
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

/**
 * Reusable prompt for analyzing Playwright test failures
 * This helps the AI systematically analyze test failures
 */
const analyseFailuresSchema = z.object({
  testName: z.string().min(10).max(100).describe('Name of the test to analyze'),
  errorType: z.string().optional().describe('Type of error (e.g., timeout, assertion, selector)')
});

async function analysePlaywrightFailures(args: any): Promise<any> {
  try {
    const { testName, errorType } = args;

    let promptText = `## Test Failure Analysis Request\n\n`;
    promptText += `Please help me analyze a test failure for: **${testName}**\n\n`;

    if (errorType) {
      promptText += `**Known Error Type:** ${errorType}\n\n`;
    }

    promptText += `### What I Need:\n\n`;
    promptText += `1. **Identify the root cause** of the test failure\n`;
    promptText += `2. **Explain the error** in simple terms\n`;
    promptText += `3. **Provide specific debugging steps** to investigate\n`;
    promptText += `4. **Suggest concrete fixes** or improvements\n`;
    promptText += `5. **Recommend prevention strategies** to avoid similar failures\n\n`;

    promptText += `### Context:\n`;
    promptText += `- This is a Playwright test\n`;
    promptText += `- The test is part of an automated testing suite\n`;
    promptText += `- I have access to test logs, error messages, and stack traces\n\n`;

    promptText += `### Expected Output Format:\n\n`;
    promptText += `**Root Cause:** [Clear explanation of what went wrong]\n\n`;
    promptText += `**Evidence:** [Specific error messages, logs, or patterns that support the diagnosis]\n\n`;
    promptText += `**Debugging Steps:**\n`;
    promptText += `1. [First step to investigate]\n`;
    promptText += `2. [Second step]\n`;
    promptText += `3. [Additional steps as needed]\n\n`;

    promptText += `**Suggested Fixes:**\n`;
    promptText += `- [Specific fix or improvement]\n`;
    promptText += `- [Additional suggestions]\n\n`;

    promptText += `**Prevention:** [How to avoid this type of failure in the future]\n\n`;

    promptText += `Please provide a detailed, actionable analysis that I can use to fix the test.`;

    return {
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: promptText
          }
        }
      ]
    };
  } catch (error) {
    return {
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Error: ${error instanceof Error ? error.message : String(error)}`
          }
        }
      ]
    };
  }
}

// Register the prompt
export function registerPrompts(server: McpServer): void {
  server.registerPrompt(
    'analyse_playwright_failures',
    {
      title: 'Analyze Playwright Test Failures',
      description: 'Systematically analyze Playwright test failures and provide debugging guidance'
    },
    analysePlaywrightFailures
  );
}