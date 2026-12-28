import { EvaluationRunner } from '../run-evaluation.js';

export async function runPerformanceTests(runner: EvaluationRunner): Promise<void> {
  console.log('\n⚡ Running Performance Tests...\n');

  // Test 1: Tool response latency - list_tests
  await runner.runTest('Performance', 'list_tests response time < 1000ms', async () => {
    const startTime = Date.now();
    await runner.client.callTool({
      name: 'list_tests',
      arguments: {}
    });
    const duration = Date.now() - startTime;

    return {
      passed: duration < 1000,
      message: duration < 1000 ? `Response time: ${duration}ms` : `Response time too slow: ${duration}ms`,
      metadata: { durationMs: duration }
    };
  });

  // Test 2: Tool response latency - get_test_results
  await runner.runTest('Performance', 'get_test_results response time < 1000ms', async () => {
    const startTime = Date.now();
    await runner.client.callTool({
      name: 'get_test_results',
      arguments: {}
    });
    const duration = Date.now() - startTime;

    return {
      passed: duration < 1000,
      message: duration < 1000 ? `Response time: ${duration}ms` : `Response time too slow: ${duration}ms`,
      metadata: { durationMs: duration }
    };
  });

  // Test 3: Resource reading latency
  await runner.runTest('Performance', 'resource reading time < 500ms', async () => {
    const startTime = Date.now();
    await runner.client.readResource({
      uri: 'testpilot://reports/latest'
    });
    const duration = Date.now() - startTime;

    return {
      passed: duration < 500,
      message: duration < 500 ? `Resource read time: ${duration}ms` : `Resource read time too slow: ${duration}ms`,
      metadata: { durationMs: duration }
    };
  });

  // Test 4: Prompt retrieval latency
  await runner.runTest('Performance', 'prompt retrieval time < 500ms', async () => {
    const startTime = Date.now();
    await runner.client.getPrompt({
      name: 'analyse_playwright_failures',
      arguments: { testName: 'test_login' }
    });
    const duration = Date.now() - startTime;

    return {
      passed: duration < 500,
      message: duration < 500 ? `Prompt retrieval time: ${duration}ms` : `Prompt retrieval time too slow: ${duration}ms`,
      metadata: { durationMs: duration }
    };
  });

  // Test 5: Multiple rapid calls performance
  await runner.runTest('Performance', 'handles 10 rapid calls efficiently', async () => {
    const startTime = Date.now();
    for (let i = 0; i < 10; i++) {
      await runner.client.callTool({
        name: 'list_tests',
        arguments: {}
      });
    }
    const totalDuration = Date.now() - startTime;
    const avgDuration = totalDuration / 10;

    return {
      passed: avgDuration < 500,
      message: `Average time per call: ${avgDuration.toFixed(2)}ms`,
      metadata: { totalMs: totalDuration, avgMs: avgDuration, calls: 10 }
    };
  });

  // Test 6: analyse_failures latency (may be slower due to analysis)
  await runner.runTest('Performance', 'analyse_failures response time < 3000ms', async () => {
    const startTime = Date.now();
    await runner.client.callTool({
      name: 'analyse_failures',
      arguments: { testName: 'test_login' }
    });
    const duration = Date.now() - startTime;

    return {
      passed: duration < 3000,
      message: duration < 3000 ? `Analysis time: ${duration}ms` : `Analysis time too slow: ${duration}ms`,
      metadata: { durationMs: duration }
    };
  });

  // Test 7: detect_flaky_tests latency
  await runner.runTest('Performance', 'detect_flaky_tests response time < 2000ms', async () => {
    const startTime = Date.now();
    await runner.client.callTool({
      name: 'detect_flaky_tests',
      arguments: {}
    });
    const duration = Date.now() - startTime;

    return {
      passed: duration < 2000,
      message: duration < 2000 ? `Detection time: ${duration}ms` : `Detection time too slow: ${duration}ms`,
      metadata: { durationMs: duration }
    };
  });
}