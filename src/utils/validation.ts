// Input validation utilities
import * as path from 'path';

export function validateString(value: string | undefined, minLength?: number, maxLength?: number): string {
  if (value === undefined || value === null) {
    throw new Error('String value is required');
  }

  if (minLength !== undefined && value.length < minLength) {
    throw new Error(`String must be at least ${minLength} characters long`);
  }

  if (maxLength !== undefined && value.length > maxLength) {
    throw new Error(`String cannot exceed ${maxLength} characters`);
  }

  return value;
}

export function validateTestName(testName: string): string {
  // Test names should follow a pattern: test_*.py, test_*.js, etc.
  if (!testName.startsWith('test_')) {
    throw new Error('Test name must start with "test_"');
  }

  return testName;
}

export function validateFilePath(filePath: string): string {
  // Prevent path traversal attacks - check for ../ or ..\ patterns
  if (filePath.includes('../') || filePath.includes('..\\')) {
    throw new Error('Invalid file path - path traversal detected');
  }

  // Ensure file is within project directory
  const absolutePath = path.resolve(filePath);
  const projectRoot = process.cwd();

  if (!absolutePath.startsWith(projectRoot)) {
    throw new Error('File path is outside project directory');
  }

  return filePath;
}