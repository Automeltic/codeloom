import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import App from '../src/App';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

function renderApp() {
  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

describe('App', () => {
  it('renders login page by default', () => {
    renderApp();
    expect(screen.getByText('Welcome back')).toBeTruthy();
  });

  it('renders register link', () => {
    renderApp();
    expect(screen.getByText('Sign up')).toBeTruthy();
  });
});

describe('Canvas Store', () => {
  beforeEach(async () => {
    const { useCanvasStore } = await import('../src/store/canvasStore');
    useCanvasStore.getState().reset();
  });

  it('adds and removes blocks', async () => {
    const { useCanvasStore } = await import('../src/store/canvasStore');
    const store = useCanvasStore.getState();

    const block = {
      id: 'test-1',
      type: 'function',
      position: { x: 100, y: 200 },
      config: { name: 'test' },
      code: 'console.log("hello")',
    };

    store.addBlock(block);
    expect(useCanvasStore.getState().graph.blocks['test-1']).toBeDefined();

    store.removeBlock('test-1');
    expect(useCanvasStore.getState().graph.blocks['test-1']).toBeUndefined();
  });

  it('supports undo/redo', async () => {
    const { useCanvasStore } = await import('../src/store/canvasStore');
    const store = useCanvasStore.getState();

    store.addBlock({
      id: 'undo-test',
      type: 'function',
      position: { x: 0, y: 0 },
      config: {},
      code: '',
    });

    expect(useCanvasStore.getState().graph.blocks['undo-test']).toBeDefined();
    expect(useCanvasStore.getState().undoStack.length).toBe(1);

    store.undo();
    expect(useCanvasStore.getState().graph.blocks['undo-test']).toBeUndefined();
    expect(useCanvasStore.getState().redoStack.length).toBe(1);

    store.redo();
    expect(useCanvasStore.getState().graph.blocks['undo-test']).toBeDefined();
  });
});
