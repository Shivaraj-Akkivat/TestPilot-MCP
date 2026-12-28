import { EvaluationRunner } from '../run-evaluation.js';

function getFirstText(result: any): string {
  if (result.content && Array.isArray(result.content) && result.content.length > 0) {
    return (result.content[0]?.text as string) || '';
  }
  return '';
}

export async function runEndToEndTests(runner: EvaluationRunner): Promise<void> {
  console.log('\n🚀 Running End-to-End Tests...\n');

  // Test 1: list_tests workflow
  await runner.runTest('End-to-End', 'Workflow: list tests returns test files', async () => {
    const result = await runner.client.callTool({ name: 'list_tests', arguments: {} });
    const text = getFirstText(result);
    const passed = text.includes('test_');
    return { passed, message: passed ? 'Test files listed' : 'No test files in output' };
  });

  // Test 2: run_tests workflow (invalid name - should be rejected gracefully)
  await runner.runTest('End-to-End', 'Workflow: run_tests rejects invalid input gracefully', async () => {
    const result = await runner.client.callTool({ name: 'run_tests', arguments: { testName: 'x' } });
    const isError = result.isError === true;
    return { passed: Boolean(isError), message: isError ? 'Invalid input rejected' : 'Invalid input not rejected' };
  });

  // Test 3: get_test_results workflow
  await runner.runTest('End-to-End', 'Workflow: get results returns summary', async () => {
    const result = await runner.client.callTool({ name: 'get_test_results', arguments: {} });
    const text = getFirstText(result);
    const passed = text.includes('Total:');
    return { passed, message: passed ? 'Results summary returned' : 'Summary missing' };
  });

  // Test 4: analyse_failures workflow
  await runner.runTest('End-to-End', 'Workflow: analyse failures returns output', async () => {
    const result = await runner.client.callTool({
      name: 'analyse_failures',
      arguments: { testName: 'test_login' }
    });
    const text = getFirstText(result);
    const passed = text.length > 0;
    return { passed, message: passed ? 'Analysis returned' : 'No analysis returned' };
  });

  // Test 5: detect_flaky_tests workflow
  await runner.runTest('End-to-End', 'Workflow: detect flaky tests returns output', async () => {
    const result = await runner.client.callTool({ name: 'detect_flaky_tests', arguments: {} });
    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
    return { passed: Boolean(hasContent), message: hasContent ? 'Flaky detection returned' : 'No output' };
  });

  // Test 6: Full resource reading
  await runner.runTest('End-to-End', 'Workflow: read all resources', async () => {
    const latest = await runner.client.readResource({ uri: 'testpilot://reports/latest' });
    const config = await runner.client.readResource({ uri: 'testpilot://project/config' });
    const passed = Boolean(latest.contents && latest.contents.length > 0 &&
                        config.contents && config.contents.length > 0);
    return { passed, message: passed ? 'All resources readable' : 'Resource read failed' };
  });

  // Test 7: Prompt retrieval
  await runner.runTest('End-to-End', 'Workflow: prompt retrieval works', async () => {
    const prompt = await runner.client.getPrompt({
      name: 'analyse_playwright_failures',
      arguments: { testName: 'test_login' }
    });
    const passed = Boolean(prompt.messages && prompt.messages.length > 0);
    return { passed, message: passed ? 'Prompt retrieved' : 'Prompt failed' };
  });

  // Test 8: Sequential operations
  await runner.runTest('End-to-End', 'Workflow: multiple sequential operations', async () => {
    await runner.client.callTool({ name: 'list_tests', arguments: {} });
    await runner.client.callTool({ name: 'get_test_results', arguments: {} });
    await runner.client.callTool({ name: 'detect_flaky_tests', arguments: {} });
    return { passed: true, message: 'All sequential operations completed' };
  });

  // Test 9: Error recovery
  await runner.runTest('End-to-End', 'Workflow: server recovers after error', async () => {
    // Trigger an error first
    await runner.client.callTool({ name: 'run_tests', arguments: { testName: 'x' } });
    // Then a valid call
    const result = await runner.client.callTool({ name: 'list_tests', arguments: {} });
    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
    return { passed: Boolean(hasContent), message: hasContent ? 'Server recovered' : 'Server did not recover' };
  });

  // Test 10: Performance under load
  await runner.runTest('End-to-End', 'Workflow: 5 rapid operations under 2000ms', async () => {
    const startTime = Date.now();
    for (let i = 0; i < 5; i++) {
      await runner.client.callTool({ name: 'list_tests', arguments: {} });
    }
    const duration = Date.now() - startTime;
    return {
      passed: duration < 2000,
      message: `Completed 5 operations in ${duration}ms`,
      metadata: { durationMs: duration, operations: 5 }
    };
  });
}