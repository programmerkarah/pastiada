# Deployment Workflow

## Common Issues & Solutions

### Issue 1: Page Not Found After Git Pull

**Error Message:**
```
Error: Page not found: ./pages/usulan/Index.tsx
Unable to locate file in Vite manifest: resources/js/pages/usulan/Index.tsx
```

**Root Causes:**
1. **Stale Vite manifest** - Build cache does not match source files
2. **Case sensitivity mismatch** - Windows (case-insensitive) vs Linux (case-sensitive)

**Solutions:**

#### On Production Server (Linux):
```bash
# After git pull, always rebuild assets
rm -rf public/build
npm run build

# Clear Laravel cache if needed
php artisan cache:clear
php artisan config:clear
php artisan view:clear
```

#### On Development (Windows):
```powershell
# Clear and rebuild
Remove-Item -Recurse -Force public/build
npm run build
```

### Issue 2: Case Sensitivity in Inertia Paths

**Problem:** Controller uses lowercase 'usulan' but directory is 'Usulan' (capital U).

**Fixed in:** app/Http/Controllers/UsulanPengadaanController.php

Correct paths use capital U to match directory name:
- Inertia::render('Usulan/Index')
- Inertia::render('Usulan/Create')
- Inertia::render('Usulan/Edit')
- Inertia::render('Usulan/Show')

Wrong (will fail on Linux): Inertia::render('usulan/Index')

**Important:** Always match the exact case of directory names in Inertia::render() calls.

---

## Post-Pull Workflow

**Every time after git pull on the server:**

```bash
# 1. Clear build cache
rm -rf public/build

# 2. Rebuild assets
npm run build

# 3. Clear Laravel caches (if config/routes changed)
php artisan config:clear
php artisan route:clear
php artisan view:clear
```

**Quick one-liner:**
```bash
rm -rf public/build && npm run build && php artisan optimize:clear
```

---

## Alternative: Development Mode

For development on server with hot-reload:

```bash
npm run dev
```

This watches file changes automatically. No manual rebuild needed.

**Note:** Only use npm run dev for development. For production, always use npm run build.

---

## Best Practices

1. **Always rebuild after pull** - Do not skip this step
2. **Use exact case in paths** - Match directory capitalization
3. **Test locally first** - Run npm run build on dev before pushing
4. **Clear caches** - Run php artisan optimize:clear after config changes

---

## Quick Reference

```bash
# Complete deployment workflow
git pull
rm -rf public/build
npm run build
php artisan optimize:clear
```

**For production server at persediaan.sawahlunto.io**, always run the complete workflow above.
