# Repository Guidelines

## Project Structure & Module Organization

Wanderer is an Elixir/Phoenix application with a React/TypeScript frontend. Domain code lives in `lib/wanderer_app/`; web endpoints, LiveView code, and templates live in `lib/wanderer_app_web/`. Frontend source is under `assets/`, public files under `priv/static/`, runtime configuration under `config/`, and migrations under `priv/repo/`.

Tests mirror these boundaries: fast tests belong in `test/unit/`, database/API flows in `test/integration/`, conventional Phoenix tests in `test/wanderer_app*/`, and shared fixtures/helpers in `test/support/`.

## Build, Test, and Development Commands

- `mix setup` installs dependencies, prepares PostgreSQL, and builds assets.
- `mix phx.server` starts the local Phoenix server; load variables from `.env.example` first.
- `mix test` creates/migrates the test database and runs ExUnit.
- `mix test test/unit/auth_test.exs:45` runs one file or test line.
- `mix coveralls.html` writes an HTML coverage report.
- `mix format --check-formatted`, `mix credo --strict`, and `mix dialyzer` run quality checks.
- `cd assets && yarn test` runs Jest; `yarn build` creates the Vite bundle.

Use the Erlang, Elixir, and Node versions pinned in `.tool-versions`.

## Coding Style & Naming Conventions

Use two-space indentation, LF endings, and a final newline per `.editorconfig`. Format Elixir and HEEx with `mix format`. Modules use `CamelCase`; functions, variables, and files use `snake_case`. Test files end in `_test.exs`. Frontend code follows Prettier (single quotes, semicolons, 120 columns) and ESLint; use `PascalCase` for components and `camelCase` for hooks and functions.

## Testing Guidelines

Write ExUnit tests with behavior-focused names. Keep isolated tests asynchronous; use `async: false` for shared database or process state. Cover regressions and API success/failure cases. The configured coverage floor is 50%; avoid reducing coverage and submit zero failures. See `test/STANDARDS.md` for fixtures and Mox guidance.

## Commit & Pull Request Guidelines

Prefer Conventional Commit headers seen in history and `.gitmessage`, such as `fix(server): prevent stale location updates`. Use an imperative, lowercase summary without a period; explain why in the body and use `Fixes #123`. Pull requests should describe behavior changes, list verification, link issues, call out migrations or configuration changes, and include UI screenshots. Keep PRs focused and ensure relevant checks pass.

## Security & Configuration

Copy `.env.example` to a local environment file and replace placeholders. Never commit OAuth credentials, release cookies, API keys, database URLs, or generated production secrets.
