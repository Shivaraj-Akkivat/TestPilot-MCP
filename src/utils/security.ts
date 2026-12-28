// Security utilities for MCP server
import { validateString } from './validation.js';

export function validateTestExecution(testName: string): boolean {
  // Validate test name before execution
  try {
    validateString(testName, 10, 100); // Basic validation
    return true;
  } catch (error) {
    console.error(`[Security] Invalid test name: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}

export function validateToolInput(input: any): boolean {
  // Basic validation - can be extended as needed
  if (input === null || input === undefined) {
    return false;
  }

  // For tool inputs, ensure we have proper data types
  if (typeof input !== 'object' || Array.isArray(input)) {
    return false;
  }

  return true;
}

export function sanitizeFilePath(filePath: string): string {
  // Remove any dangerous characters and normalize path
  return filePath.replace(/\\/g, '/').replace(/^\.|\.$/, '');
}

export function isValidTestFile(filePath: string): boolean {
  // Check if file is a valid Playwright test file
  const lowerPath = filePath.toLowerCase();
  return lowerPath.endsWith('.test.ts') || lowerPath.endsWith('.test.js');
}