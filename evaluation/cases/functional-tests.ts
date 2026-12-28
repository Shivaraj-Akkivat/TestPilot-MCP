import { EvaluationRunner } from '../run-evaluation.js';

export async function runFunctionalTests(runner: EvaluationRunner): Promise<void> {
  console.log('\n📋 Running Functional Tests...\n');

  // Test 1: list_tests returns valid test files
  await runner.runTest('Functional', 'list_tests returns test files', async () => {
    const result = await runner.client.callTool({
      name: 'list_tests',
      arguments: {}
    });

    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
    const text = (hasContent && (result.content as any[])[0]?.text) || '';
    const hasTestFiles = text.includes('test_');

    return {
      passed: Boolean(hasContent && hasTestFiles),
      message: hasTestFiles ? 'Test files found' : 'No test files in output'
    };
  });

  // Test 2: get_test_results returns valid summary
  await runner.runTest('Functional', 'get_test_results returns summary', async () => {
    const result = await runner.client.callTool({
      name: 'get_test_results',
      arguments: {}
    });

    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
    const text = (hasContent && (result.content as any[])[0]?.text) || '';
    const hasSummary = text.includes('Total:') && text.includes('Passed:');

    return {
      passed: Boolean(hasSummary),
      message: hasSummary ? 'Summary format correct' : 'Summary format incorrect'
    };
  });

  // Test 3: detect_flaky_tests returns valid output
  await runner.runTest('Functional', 'detect_flaky_tests returns results', async () => {
    const result = await runner.client.callTool({
      name: 'detect_flaky_tests',
      arguments: {}
    });

    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;

    return {
      passed: Boolean(hasContent),
      message: hasContent ? 'Flaky test detection returned results' : 'No content returned'
    };
  });

  // Test 4: analyse_failures returns analysis for valid test
  await runner.runTest('Functional', 'analyse_failures analyzes test', async () => {
    const result = await runner.client.callTool({
      name: 'analyse_failures',
      arguments: { testName: 'test_login' }
    });

    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
    const text = (hasContent && (result.content as any[])[0]?.text) || '';
    const hasAnalysis = text.length > 0;

    return {
      passed: Boolean(hasAnalysis),
      message: hasAnalysis ? 'Failure analysis returned' : 'No analysis returned'
    };
  });

  // Test 5: Resources are readable
  await runner.runTest('Functional', 'latest_report resource is readable', async () => {
    const result = await runner.client.readResource({
      uri: 'testpilot://reports/latest'
    });

    const hasContent = result.contents && result.contents.length > 0;

    return {
      passed: hasContent,
      message: hasContent ? 'Resource readable' : 'Resource empty'
    };
  });

  // Test 6: project_config resource is readable
  await runner.runTest('Functional', 'project_config resource is readable', async () => {
    const result = await runner.client.readResource({
      uri: 'testpilot://project/config'
    });

    const hasContent = result.contents && result.contents.length > 0;

    return {
      passed: hasContent,
      message: hasContent ? 'Resource readable' : 'Resource empty'
    };
  });

  // Test 7: Prompt is retrievable
  await runner.runTest('Functional', 'analyse_playwright_failures prompt works', async () => {
    const result = await runner.client.getPrompt({
      name: 'analyse_playwright_failures',
      arguments: { testName: 'test_login' }
    });

    const hasMessages = result.messages && result.messages.length > 0;

    return {
      passed: hasMessages,
      message: hasMessages ? 'Prompt retrievable' : 'No messages returned'
    };
  });
}