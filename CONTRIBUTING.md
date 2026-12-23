# Contributing to HireSettle

Thank you for your interest in contributing!

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/YOUR_USERNAME/hiresettle-frontend.git`
3. Install dependencies: `npm install`
4. Create a feature branch: `git checkout -b feature/your-feature`

## Development

```bash
npm run dev    # Start dev server on port 3001
npm run lint   # Run ESLint
npm test       # Run Vitest suite
npm run test:e2e  # Run Playwright e2e tests
```

## Testing

All tests use Vitest. Component tests (`*.test.tsx`) run in jsdom with
React Testing Library. See [docs/TESTING.md](docs/TESTING.md) for details.

## Security

See [docs/SECURITY.md](docs/SECURITY.md) for security architecture, including:
- JWT token storage and middleware protection
- CSP headers
- Wallet/private key handling
- Proof file safety
- How to report vulnerabilities

Do **not** introduce security regressions. Any change that weakens authentication,
CSP, or file handling should be flagged during review.

## Pull Request Process

1. Ensure all tests pass (`npm test` and `npm run test:e2e`)
2. Update documentation if needed
3. Follow the existing code style
4. Include a clear description of changes
5. Link any related issues

## Code Style

- Use TypeScript for all new code
- Follow ESLint rules (run `npm run lint`)
- Use functional React components with hooks
- Keep components small and focused

## Questions?

Open an issue for bugs, feature requests, or general questions.