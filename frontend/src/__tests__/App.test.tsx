import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '../App';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

const renderApp = () => {
  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('App', () => {
  it('renders the home page with ClaudeFlow title', () => {
    renderApp();
    expect(screen.getByText('ClaudeFlow')).toBeInTheDocument();
  });

  it('renders the login button when not authenticated', () => {
    renderApp();
    expect(screen.getByText('로그인하고 시작하기')).toBeInTheDocument();
  });
});
