import { EvaluationRunner } from '../run-evaluation.js';

export async function runValidationTests(runner: EvaluationRunner): Promise<void> {
  console.log('\n🔍 Running Validation Tests...\n');

  // Test 1: run_tests with missing testName parameter
  await runner.runTest('Validation', 'run_tests rejects missing testName', async () => {
    const result = await runner.client.callTool({
      name: 'run_tests',
      arguments: {}
    });

    const isError = result.isError === true;
    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
    const text = (hasContent && (result.content as any[])[0]?.text) || '';
    const hasError = isError || text.toLowerCase().includes('error');

    return {
      passed: hasError,
      message: hasError ? 'Missing parameter rejected' : 'Missing parameter not rejected'
    };
  });

  // Test 2: run_tests with invalid testName (wrong type)
  await runner.runTest('Validation', 'run_tests rejects wrong data type', async () => {
    const result = await runner.client.callTool({
      name: 'run_tests',
      arguments: { testName: 12345 }
    });

    const isError = result.isError === true;

    return {
      passed: isError,
      message: isError ? 'Wrong data type rejected' : 'Wrong data type not rejected'
    };
  });

  // Test 2: run_tests with invalid testName (doesn't start with test_)
  await runner.runTest('Validation', 'run_tests rejects invalid testName format', async () => {
    const result = await runner.client.callTool({
      name: 'run_tests',
      arguments: { testName: 'invalid_test_name' }
    });

    const isError = result.isError === true;
    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
    const text = (hasContent && (result.content as any[])[0]?.text) || '';
    const hasError = isError || text.toLowerCase().includes('error');

    return {
      passed: hasError,
      message: hasError ? 'Invalid testName rejected' : 'Invalid testName not rejected'
    };
  });

  // Test 3: analyse_failures with missing testName
  await runner.runTest('Validation', 'analyse_failures rejects missing testName', async () => {
    const result = await runner.client.callTool({
      name: 'analyse_failures',
      arguments: {}
    });

    const isError = result.isError === true;
    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
    const text = (hasContent && (result.content as any[])[0]?.text) || '';
    const hasError = isError || text.toLowerCase().includes('error');

    return {
      passed: hasError,
      message: hasError ? 'Missing parameter rejected' : 'Missing parameter not rejected'
    };
  });

  // Test 4: analyse_failures with invalid testName
  await runner.runTest('Validation', 'analyse_failures rejects invalid testName', async () => {
    const result = await runner.client.callTool({
      name: 'analyse_failures',
      arguments: { testName: 'x' }
    });

    const isError = result.isError === true;
    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
    const text = (hasContent && (result.content as any[])[0]?.text) || '';
    const hasError = isError || text.toLowerCase().includes('error');

    return {
      passed: hasError,
      message: hasError ? 'Invalid testName rejected' : 'Invalid testName not rejected'
    };
  });
}