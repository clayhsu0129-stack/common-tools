# Gitleaks

Install Gitleaks (macOS: `brew install gitleaks`). From the repository root,
enable the staged-file check once per clone:

```sh
git config --local core.hooksPath .githooks
```

If you already have Git hooks, call `.githooks/pre-commit` from your existing
pre-commit hook instead. A missing scanner or a finding blocks the commit.
To check the index manually, run `.githooks/pre-commit`.

GitHub Actions checks the fetched history on pushes, pull requests, and manual
runs. To reproduce it locally with Gitleaks 8.30.1:

```sh
gitleaks git --redact=100 --no-banner --ignore-gitleaks-allow --max-archive-depth 2 --log-opts="--all --full-history -m HEAD" .
```
