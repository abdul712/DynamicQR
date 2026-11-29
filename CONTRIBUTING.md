# Contributing to DynamicQR

Thanks for your interest in improving DynamicQR!

## Before Opening a PR
1. Read [ARCHITECTURE.md](./ARCHITECTURE.md) and [CRITICAL_COMPONENTS.md](./CRITICAL_COMPONENTS.md) before touching authentication, rate limiting, validation, or D1/KV sync logic.
2. Keep the core scope tight — DynamicQR focuses on editable destination URLs, basic cookie-free scan counts, and print-ready SVG/PNG export.
3. Run all checks locally:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

## License Note
By contributing, you agree that your contributions will be licensed under the repository's [LICENSE](./LICENSE).
