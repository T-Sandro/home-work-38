import { describe, test, expect } from 'vitest';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import App from './App';

describe('App компонент', () => {
  test('рендерить компонент з вмістом', () => {
    const { container } = render(<App />);
    // Перевіряємо, що контейнер має дочірні елементи
    expect(container.firstChild).not.toBeEmptyDOMElement();
  });

  test('містить рендеринг', () => {
    const { container } = render(<App />);
    // Перевіряємо, що щось відрендерилось
    expect(container.firstChild).toBeInTheDocument();
  });
});
