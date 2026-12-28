import { EvaluationRunner } from '../run-evaluation.js';

export async function runReliabilityTests(runner: EvaluationRunner): Promise<void> {
  console.log('\n🔄 Running Reliability Tests...\n');

  // Test 1: Repeated calls to list_tests
  await runner.runTest('Reliability', 'list_tests handles repeated calls', async () => {
    const results = [];
    for (let i = 0; i < 5; i++) {
      const result = await runner.client.callTool({
        name: 'list_tests',
        arguments: {}
      });
      const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
      const text = (hasContent && (result.content as any[])[0]?.text) || '';
      results.push(text.includes('test_'));
    }

    const allPassed = results.every(r => r);

    return {
      passed: allPassed,
      message: allPassed ? 'All repeated calls successful' : 'Some repeated calls failed',
      metadata: { attempts: results.length, successes: results.filter(r => r).length }
    };
  });

  // Test 2: Repeated calls to get_test_results
  await runner.runTest('Reliability', 'get_test_results handles repeated calls', async () => {
    const results = [];
    for (let i = 0; i < 5; i++) {
      const result = await runner.client.callTool({
        name: 'get_test_results',
        arguments: {}
      });
      const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
      const text = (hasContent && (result.content as any[])[0]?.text) || '';
      results.push(text.includes('Total:'));
    }

    const allPassed = results.every(r => r);

    return {
      passed: allPassed,
      message: allPassed ? 'All repeated calls successful' : 'Some repeated calls failed',
      metadata: { attempts: results.length, successes: results.filter(r => r).length }
    };
  });

  // Test 3: Resource reading consistency
  await runner.runTest('Reliability', 'latest_report resource is consistent', async () => {
    const results = [];
    for (let i = 0; i < 3; i++) {
      const result = await runner.client.readResource({
        uri: 'testpilot://reports/latest'
      });
      results.push(result.contents && result.contents.length > 0);
    }

    const allPassed = results.every(r => r);

    return {
      passed: allPassed,
      message: allPassed ? 'Resource reads consistently' : 'Resource reads inconsistent',
      metadata: { attempts: results.length, successes: results.filter(r => r).length }
    };
  });

  // Test 3: Prompt retrieval consistency
  await runner.runTest('Reliability', 'prompt retrieval is consistent', async () => {
    const results = [];
    for (let i = 0; i < 3; i++) {
      const result = await runner.client.getPrompt({
        name: 'analyse_playwright_failures',
        arguments: { testName: 'test_login' }
      });
      results.push(result.messages && result.messages.length > 0);
    }

    const allPassed = results.every(r => r);

    return {
      passed: allPassed,
      message: allPassed ? 'Prompt retrieval consistent' : 'Prompt retrieval inconsistent',
      metadata: { attempts: results.length, successes: results.filter(r => r).length }
    };
  });

  // Test 5: Error recovery - server handles errors gracefully
  await runner.runTest('Reliability', 'server recovers from errors', async () => {
    // First, trigger an error
    await runner.client.callTool({
      name: 'run_tests',
      arguments: { testName: 'x' }
    });

    // Then, make a valid call
    const result = await runner.client.callTool({
      name: 'list_tests',
      arguments: {}
    });

    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;

    return {
      passed: Boolean(hasContent),
      message: hasContent ? 'Server recovered from error' : 'Server did not recover'
    };
  });
}