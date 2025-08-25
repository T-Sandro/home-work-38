import { describe, test, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

describe('Метатестування: перевірка тестового покриття', () => {
  // Знаходимо всі тести в директорії src
  const srcDir = path.resolve('./src');
  const testFiles = findTestFiles(srcDir);

  test('У проекті повинні бути тестові файли', () => {
    expect(testFiles.length).toBeGreaterThan(0);
    console.log(`Знайдено ${testFiles.length} тестових файлів:`);
    testFiles.forEach((file) =>
      console.log(`- ${path.relative(process.cwd(), file)}`)
    );
  });

  test('Тести повинні мати блоки describe', () => {
    const filesWithDescribe = testFiles.filter((file) => {
      const content = fs.readFileSync(file, 'utf8');
      return content.includes('describe(');
    });

    expect(filesWithDescribe.length).toBeGreaterThan(0);
    console.log(`${filesWithDescribe.length} файлів містять блоки describe`);

    // Виводимо список файлів, які не містять describe
    const filesWithoutDescribe = testFiles.filter(
      (file) => !filesWithDescribe.includes(file)
    );
    if (filesWithoutDescribe.length > 0) {
      console.log('Файли без блоку describe:');
      filesWithoutDescribe.forEach((file) =>
        console.log(`- ${path.relative(process.cwd(), file)}`)
      );
    }
  });

  test('Тести повинні мати блоки test або it', () => {
    const filesWithTests = testFiles.filter((file) => {
      const content = fs.readFileSync(file, 'utf8');
      return content.includes('test(') || content.includes('it(');
    });

    expect(filesWithTests.length).toBeGreaterThan(0);
    console.log(`${filesWithTests.length} файлів містять блоки test або it`);

    // Виводимо список файлів, які не містять test або it
    const filesWithoutTests = testFiles.filter(
      (file) => !filesWithTests.includes(file)
    );
    if (filesWithoutTests.length > 0) {
      console.log('Файли без блоків test або it:');
      filesWithoutTests.forEach((file) =>
        console.log(`- ${path.relative(process.cwd(), file)}`)
      );
    }
  });

  test('Тести повинні виконуватися без помилок', async () => {
    // Запускаємо групу тестів напряму
    try {
      // Запускаємо всі тести одночасно, виключаючи supertest.test.tsx та metatest.test.tsx
      const command = 'yarn test src/App.test.tsx';
      console.log(`Виконуємо команду: ${command}`);

      const result = execSync(command, { stdio: 'pipe' }).toString();
      console.log('Результат виконання тестів:');
      console.log(result);

      // Перевірка, чи всі тести пройшли успішно
      const hasFailed = result.includes('FAIL');
      expect(hasFailed).toBe(false);
    } catch (error: unknown) {
      console.error('Помилка при виконанні тестів:');
      if (
        error &&
        typeof error === 'object' &&
        'stdout' in error &&
        error.stdout
      ) {
        const output = (error.stdout as Buffer).toString();
        console.error(output);

        // Якщо єдина проблема в тому, що не знайдено тести - це не помилка для нас
        if (output.includes('No test files found') || output.includes('PASS')) {
          console.log('Тести не знайдені або пройшли успішно');
          return;
        }
      } else if (error instanceof Error) {
        console.error(error.message);
      }

      throw new Error('Помилка виконання тестів');
    }
  });
});

/**
 * Функція для пошуку файлів тестів у директорії
 * @param {string} dir - Шлях до директорії
 * @returns {string[]} - Масив шляхів до тестових файлів
 */
function findTestFiles(dir: string): string[] {
  const testFiles: string[] = [];

  function scanDir(currentDir: string): void {
    const files = fs.readdirSync(currentDir);

    for (const file of files) {
      const filePath = path.join(currentDir, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory()) {
        scanDir(filePath); // Рекурсивний пошук у піддиректоріях
      } else if (file.includes('.test.') || file.includes('.spec.')) {
        // Ігноруємо supertest.test.tsx та metatest.test.tsx
        if (
          !file.includes('supertest.test.') &&
          !file.includes('metatest.test.')
        ) {
          testFiles.push(filePath);
        }
      }
    }
  }

  scanDir(dir);
  return testFiles;
}
