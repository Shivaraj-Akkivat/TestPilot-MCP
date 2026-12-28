// Failure analysis service for analyzing test failures
import { TestResult } from './testRunner.js';

export interface FailureAnalysis {
  testName: string;
  confirmedCauses: string[];
  possibleCauses: string[];
  debuggingSteps: string[];
  suggestedFixes: string[];
  evidence: string[];
}

export class FailureAnalyser {
  /**
   * Analyse a test failure and provide debugging guidance
   */
  async analyseFailure(testResult: TestResult): Promise<FailureAnalysis> {
    const analysis: FailureAnalysis = {
      testName: testResult.testName,
      confirmedCauses: [],
      possibleCauses: [],
      debuggingSteps: [],
      suggestedFixes: [],
      evidence: []
    };

    if (!testResult.error) {
      return analysis;
    }

    const error = testResult.error.toLowerCase();
    const stackTrace = testResult.stackTrace?.toLowerCase() || '';

    // Analyze common failure patterns
    if (error.includes('timeout') || error.includes('timed out')) {
      analysis.confirmedCauses.push('Test timeout occurred');
      analysis.possibleCauses.push('Element not loading in time');
      analysis.possibleCauses.push('Network latency or slow response');
      analysis.debuggingSteps.push('Increase timeout values');
      analysis.debuggingSteps.push('Check if the page is fully loading');
      analysis.suggestedFixes.push('Add explicit waits for elements');
      analysis.evidence.push(`Error message: ${testResult.error}`);
    }

    if (error.includes('selector') || error.includes('element not found')) {
      analysis.confirmedCauses.push('Element selector not found');
      analysis.possibleCauses.push('DOM structure changed');
      analysis.possibleCauses.push('Element is dynamically loaded');
      analysis.possibleCauses.push('Typo in selector');
      analysis.debuggingSteps.push('Verify the selector is correct');
      analysis.debuggingSteps.push('Check if element exists in the DOM');
      analysis.debuggingSteps.push('Look for dynamic content loading');
      analysis.suggestedFixes.push('Use more robust selectors (data-testid, aria-label)');
      analysis.suggestedFixes.push('Add wait for element to be present');
      analysis.evidence.push(`Selector error: ${testResult.error}`);
    }

    if (error.includes('assertion') || error.includes('expected')) {
      analysis.confirmedCauses.push('Assertion failed');
      analysis.possibleCauses.push('Application behavior changed');
      analysis.possibleCauses.push('Test data is incorrect');
      analysis.possibleCauses.push('Environment configuration issue');
      analysis.debuggingSteps.push('Compare expected vs actual values');
      analysis.debuggingSteps.push('Check if application behavior changed');
      analysis.debuggingSteps.push('Verify test data is correct');
      analysis.suggestedFixes.push('Update expected values if behavior changed');
      analysis.suggestedFixes.push('Fix test data if incorrect');
      analysis.evidence.push(`Assertion error: ${testResult.error}`);
    }

    if (error.includes('navigation') || error.includes('url')) {
      analysis.confirmedCauses.push('Navigation issue');
      analysis.possibleCauses.push('URL changed');
      analysis.possibleCauses.push('Page not loading');
      analysis.possibleCauses.push('Redirect happening');
      analysis.debuggingSteps.push('Verify the URL is correct');
      analysis.debuggingSteps.push('Check for redirects');
      analysis.debuggingSteps.push('Ensure page loads completely');
      analysis.suggestedFixes.push('Update URL if it changed');
      analysis.suggestedFixes.push('Add wait for navigation to complete');
      analysis.evidence.push(`Navigation error: ${testResult.error}`);
    }

    if (error.includes('permission') || error.includes('access')) {
      analysis.confirmedCauses.push('Permission or access error');
      analysis.possibleCauses.push('User not authenticated');
      analysis.possibleCauses.push('Insufficient permissions');
      analysis.possibleCauses.push('Resource not accessible');
      analysis.debuggingSteps.push('Check authentication status');
      analysis.debuggingSteps.push('Verify user permissions');
      analysis.debuggingSteps.push('Check if resource exists');
      analysis.suggestedFixes.push('Add authentication to test');
      analysis.suggestedFixes.push('Ensure proper permissions are set');
      analysis.evidence.push(`Permission error: ${testResult.error}`);
    }

    // If no specific pattern matched, provide general guidance
    if (analysis.confirmedCauses.length === 0) {
      analysis.possibleCauses.push('Unknown test failure');
      analysis.debuggingSteps.push('Review the full error message and stack trace');
      analysis.debuggingSteps.push('Check test logs for more details');
      analysis.debuggingSteps.push('Run the test in isolation to reproduce');
      analysis.suggestedFixes.push('Add more detailed logging to the test');
      analysis.suggestedFixes.push('Check for flaky test conditions');
      analysis.evidence.push(`Error: ${testResult.error}`);
    }

    // Add stack trace analysis if available
    if (stackTrace) {
      const stackLines = stackTrace.split('\n').filter(line => line.trim());
      if (stackLines.length > 0) {
        analysis.evidence.push(`Stack trace available (${stackLines.length} lines)`);
      }
    }

    return analysis;
  }

  /**
   * Analyse multiple test failures and find common patterns
   */
  async analyseMultipleFailures(failures: TestResult[]): Promise<FailureAnalysis[]> {
    const analyses: FailureAnalysis[] = [];

    for (const failure of failures) {
      const analysis = await this.analyseFailure(failure);
      analyses.push(analysis);
    }

    return analyses;
  }

  /**
   * Get summary of common failure patterns
   */
  async getFailurePatternSummary(failures: TestResult[]): Promise<{
    totalFailures: number;
    commonPatterns: Array<{ pattern: string; count: number }>;
  }> {
    const patternCounts = new Map<string, number>();

    for (const failure of failures) {
      const error = failure.error?.toLowerCase() || '';

      if (error.includes('timeout')) {
        patternCounts.set('timeout', (patternCounts.get('timeout') || 0) + 1);
      }
      if (error.includes('selector') || error.includes('element not found')) {
        patternCounts.set('selector', (patternCounts.get('selector') || 0) + 1);
      }
      if (error.includes('assertion') || error.includes('expected')) {
        patternCounts.set('assertion', (patternCounts.get('assertion') || 0) + 1);
      }
      if (error.includes('navigation') || error.includes('url')) {
        patternCounts.set('navigation', (patternCounts.get('navigation') || 0) + 1);
      }
    }

    const commonPatterns = Array.from(patternCounts.entries())
      .map(([pattern, count]) => ({ pattern, count }))
      .sort((a, b) => b.count - a.count);

    return {
      totalFailures: failures.length,
      commonPatterns
    };
  }
}