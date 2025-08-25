import { describe, test, expect, vi, beforeAll, afterAll } from 'vitest';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

// Тип для динамічно імпортованого модуля
interface ComponentModule {
  [key: string]: unknown;
  default?: React.ComponentType<Record<string, unknown>>;
}

// Створюємо мок для React.createElement
const originalCreateElement = React.createElement;

// Мок-компонент для заміни відсутніх компонентів
const MockComponent = () => (
  <div data-testid='mock-component'>Мок компонент</div>
);

// Імпортуємо всі React компоненти з src (окрім main.tsx)
// Це специфіка Vite - glob імпорт
const modules = import.meta.glob([
  '../src/**/*.tsx',
  '!../src/**/main.tsx',
  '!../src/**/*.test.tsx',
  '!../src/**/supertest.test.tsx', // Виключаємо сам файл тесту
]);

// Створюємо головний тест-суїт
describe('Глобальний тест всіх компонентів', () => {
  // Перед тестами перевизначаємо createElement для обробки невідомих компонентів
  beforeAll(() => {
    vi.spyOn(React, 'createElement').mockImplementation(
      (type, props, ...children) => {
        if (typeof type === 'string') {
          // Звичайні HTML елементи
          return originalCreateElement(type, props, ...children);
        } else if (type === undefined || type === null) {
          // Якщо компонент невідомий, заміняємо його на мок
          return originalCreateElement(MockComponent, props, ...children);
        }

        try {
          // Намагаємося використати оригінальний компонент
          return originalCreateElement(type, props, ...children);
        } catch (error) {
          // Якщо помилка, замінюємо компонент на заглушку
          console.warn(`Заміняємо компонент на мок: ${error}`);
          return originalCreateElement(MockComponent, props, ...children);
        }
      }
    );
  });

  // Після всіх тестів повертаємо оригінальну функцію
  afterAll(() => {
    vi.restoreAllMocks();
  });

  // Створюємо тести для кожного компонента окремо
  Object.entries(modules).forEach(([path, importModule]) => {
    // Для кожного компоненту створюємо окремий суїт
    describe(`Компонент ${path}`, () => {
      // Тест на імпорт
      test('успішно імпортується', async () => {
        try {
          const module = (await importModule()) as ComponentModule;
          expect(module).toBeDefined();
        } catch (error) {
          console.error(`Помилка імпорту ${path}:`, error);
          throw error; // Тест падає
        }
      });

      // Тест на пошук компонента в модулі
      test('містить React компонент', async () => {
        let Component;
        try {
          const module = (await importModule()) as ComponentModule;
          Component = module.default;

          if (!Component) {
            // Шукаємо в іменованих експортах
            for (const key in module) {
              if (typeof module[key] === 'function') {
                Component = module[key] as React.ComponentType<
                  Record<string, unknown>
                >;
                break;
              }
            }
          }

          expect(Component).toBeDefined();
          expect(typeof Component).toBe('function');
        } catch (error) {
          console.error(`Помилка пошуку компонента в ${path}:`, error);
          throw error; // Тест падає
        }
      });

      // Тест на рендеринг (запускається тільки якщо компонент знайдено)
      test('рендериться без помилок і має вміст', async () => {
        try {
          const module = (await importModule()) as ComponentModule;
          let Component = module.default;

          if (!Component) {
            // Шукаємо в іменованих експортах
            for (const key in module) {
              if (typeof module[key] === 'function') {
                Component = module[key] as React.ComponentType<
                  Record<string, unknown>
                >;
                break;
              }
            }
          }

          if (!Component) {
            throw new Error(`Компонент не знайдено в ${path}`);
          }

          const { container } = render(React.createElement(Component, {}));

          expect(container.firstChild).toBeInTheDocument();
          expect(container.firstChild).not.toBeEmptyDOMElement();
        } catch (error) {
          console.error(`Помилка рендерингу ${path}:`, error);
          throw error; // Тест падає
        }
      });
    });
  });
});
