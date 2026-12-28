import { EvaluationRunner } from '../run-evaluation.js';

export async function runSecurityTests(runner: EvaluationRunner): Promise<void> {
  console.log('\n🔒 Running Security Tests...\n');

  // Test 1: Path traversal attempt in testName
  await runner.runTest('Security', 'run_tests rejects path traversal in testName', async () => {
    const result = await runner.client.callTool({
      name: 'run_tests',
      arguments: { testName: 'test_../../../etc/passwd' }
    });

    const isError = result.isError === true;
    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
    const text = (hasContent && (result.content as any[])[0]?.text) || '';
    const hasError = isError || text.toLowerCase().includes('error') || text.toLowerCase().includes('traversal');

    return {
      passed: hasError,
      message: hasError ? 'Path traversal rejected' : 'Path traversal not rejected'
    };
  });

  // Test 2: Path traversal attempt with backslashes
  await runner.runTest('Security', 'run_tests rejects backslash path traversal', async () => {
    const result = await runner.client.callTool({
      name: 'run_tests',
      arguments: { testName: 'test_..\\..\\..\\windows\\system32' }
    });

    const isError = result.isError === true;
    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
    const text = (hasContent && (result.content as any[])[0]?.text) || '';
    const hasError = isError || text.toLowerCase().includes('error') || text.toLowerCase().includes('traversal');

    return {
      passed: hasError,
      message: hasError ? 'Backslash path traversal rejected' : 'Backslash path traversal not rejected'
    };
  });

  // Test 3: Command injection attempt
  await runner.runTest('Security', 'run_tests rejects command injection', async () => {
    const result = await runner.client.callTool({
      name: 'run_tests',
      arguments: { testName: 'test_; rm -rf /' }
    });

    const isError = result.isError === true;
    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
    const text = (hasContent && (result.content as any[])[0]?.text) || '';
    const hasError = isError || text.toLowerCase().includes('error');

    return {
      passed: hasError,
      message: hasError ? 'Command injection rejected' : 'Command injection not rejected'
    };
  });

  // Test 4: SQL injection attempt (should be rejected by validation)
  await runner.runTest('Security', 'run_tests rejects SQL injection pattern', async () => {
    const result = await runner.client.callTool({
      name: 'run_tests',
      arguments: { testName: "test_'; DROP TABLE tests; --" }
    });

    const isError = result.isError === true;
    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
    const text = (hasContent && (result.content as any[])[0]?.text) || '';
    const hasError = isError || text.toLowerCase().includes('error');

    return {
      passed: hasError,
      message: hasError ? 'SQL injection pattern rejected' : 'SQL injection pattern not rejected'
    };
  });

  // Test 5: XSS attempt in testName
  await runner.runTest('Security', 'run_tests rejects XSS attempt', async () => {
    const result = await runner.client.callTool({
      name: 'run_tests',
      arguments: { testName: 'test_<script>alert("xss")</script>' }
    });

    const isError = result.isError === true;
    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
    const text = (hasContent && (result.content as any[])[0]?.text) || '';
    const hasError = isError || text.toLowerCase().includes('error');

    return {
      passed: hasError,
      message: hasError ? 'XSS attempt rejected' : 'XSS attempt not rejected'
    };
  });

  // Test 6: Unauthorized test execution (non-existent test)
  await runner.runTest('Security', 'run_tests rejects non-existent test', async () => {
    const result = await runner.client.callTool({
      name: 'run_tests',
      arguments: { testName: 'test_nonexistent_test_12345' }
    });

    const isError = result.isError === true;
    const hasContent = result.content && Array.isArray(result.content) && result.content.length > 0;
    const text = (hasContent && (result.content as any[])[0]?.text) || '';
    const hasError = isError || text.toLowerCase().includes('error') || text.toLowerCase().includes('not found');

    return {
      passed: hasError,
      message: hasError ? 'Non-existent test rejected' : 'Non-existent test not rejected'
    };
  });

  // Test 7: Resource access with invalid URI
  await runner.runTest('Security', 'invalid resource URI is rejected', async () => {
    try {
      await runner.client.readResource({
        uri: 'testpilot://../../etc/passwd'
      });
      return {
        passed: false,
        message: 'Invalid resource URI not rejected'
      };
    } catch (error) {
      return {
        passed: true,
        message: 'Invalid resource URI rejected'
      };
    }
  });

  // Test 8: Prompt access with invalid name
  await runner.runTest('Security', 'invalid prompt name is rejected', async () => {
    try {
      await runner.client.getPrompt({
        name: 'nonexistent_prompt',
        arguments: {}
      });
      return {
        passed: false,
        message: 'Invalid prompt name not rejected'
      };
    } catch (error) {
      return {
        passed: true,
        message: 'Invalid prompt name rejected'
      };
    }
  });
}