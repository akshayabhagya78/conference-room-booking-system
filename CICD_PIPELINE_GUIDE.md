# CI/CD Pipeline Documentation

## Overview

The Conference Room Booking System uses a comprehensive GitHub Actions CI/CD pipeline that automates build, test, lint, security, and deployment processes with dependency management.

## Pipeline Architecture

### Workflow Dependencies

```
Build (Stage 1)
  ↓
  ├→ Test (Stage 2, depends on Build)
  │   ↓
  │   └→ Coverage (Stage 3, depends on Test)
  │
  └→ Lint (Stage 4A, independent)
  
  └→ Security (Stage 4B, independent)

  ↓
  Quality Gate (Final, depends on all)
  ↓
  Notification (Always runs)
```

## Pipeline Stages

### Stage 1: Build 🏗️
**File**: `.github/workflows/build.yml`
**Triggers**: Push to main/develop, Pull Requests
**Duration**: ~5-10 minutes

**Tasks**:
- Checkout code
- Setup Node.js (16.x, 18.x)
- Install backend dependencies (`npm ci`)
- Build backend (if build script exists)
- Install frontend dependencies (`npm ci`)
- Build frontend (`npm run build`)
- Verify artifacts

**Success Criteria**:
- No build errors
- Output artifacts generated
- Both backend and frontend compile successfully

**Output Artifacts**:
- `frontend/build/` - Production frontend bundle
- `backend/` - Backend source

---

### Stage 2: Test 🧪
**File**: `.github/workflows/test.yml`
**Triggers**: Depends on Build success
**Duration**: ~10-15 minutes
**Dependency**: Build ✅ must pass

**Tasks**:
- Checkout code
- Install dependencies
- Run backend tests with coverage (`npm test -- --coverage`)
- Run frontend tests with coverage (`npm test -- --watchAll=false`)
- Generate test reports

**Success Criteria**:
- All tests pass
- No critical test failures
- Coverage data generated

**Output Artifacts**:
- `backend/coverage/` - Backend test coverage
- `frontend/coverage/` - Frontend test coverage

---

### Stage 3: Coverage 📊
**File**: `.github/workflows/test.yml`
**Triggers**: Depends on Test success
**Duration**: ~5 minutes
**Dependency**: Test ✅ must pass

**Quality Gate**: **Coverage ≥ 75%**

**Tasks**:
- Generate coverage reports
- Validate threshold (75% minimum)
- Upload to Codecov
- Generate summary report

**Success Criteria**:
- ✅ Coverage >= 75% threshold
- ✅ No decrease in coverage
- ✅ Reports uploaded

**Threshold Calculation**:
- Line Coverage: ≥75%
- Branch Coverage: ≥75%
- Function Coverage: ≥75%
- Statement Coverage: ≥75%

---

### Stage 4A: Lint 🔍
**File**: `.github/workflows/lint.yml`
**Triggers**: Push to main/develop, Pull Requests
**Duration**: ~3-5 minutes
**Dependency**: None (runs in parallel)

**Quality Gate**: **ESLint Score ≥ 7.5/10**

**Tasks**:
- Install dependencies
- Run ESLint analysis
- Generate lint report
- Validate score threshold

**Success Criteria**:
- ✅ ESLint score ≥ 7.5/10
- ✅ Code style consistency
- ✅ No critical violations

**Scoring**:
- 10: Perfect code
- 9-8: Excellent (production-ready)
- 7.5-8: Good (minor issues)
- <7.5: Fail (requires fixes)

---

### Stage 4B: Security 🔐
**File**: `.github/workflows/security.yml`
**Triggers**: Push, Pull Requests, Weekly schedule (Sunday)
**Duration**: ~5-10 minutes
**Dependency**: None (runs in parallel)

**Tasks**:
- Audit backend dependencies (`npm audit`)
- Audit frontend dependencies (`npm audit`)
- Check for known vulnerabilities
- Generate security report

**Success Criteria**:
- ✅ No critical vulnerabilities
- ✅ No high-risk dependencies
- ✅ Latest security patches applied

**Vulnerability Levels**:
- 🔴 **Critical**: Fails pipeline
- 🟠 **High**: Warning (can be overridden)
- 🟡 **Medium**: Reported
- 🟢 **Low**: Informational

---

### Final Stage: Quality Gate ✅
**File**: `.github/workflows/cicd.yml`
**Triggers**: All previous stages
**Duration**: ~1 minute
**Dependency**: All previous stages must complete

**Tasks**:
- Aggregate all stage results
- Validate all quality gates
- Generate comprehensive report
- Mark for deployment readiness

**Success Criteria**:
- ✅ Build: PASSED
- ✅ Test: PASSED
- ✅ Coverage: ≥75% PASSED
- ✅ Lint: Score ≥7.5 PASSED
- ✅ Security: No critical issues PASSED

**If All Pass**: ✅ **Ready for Production**
**If Any Fail**: ❌ **Deployment Blocked** (requires fixes)

---

## Running the Pipeline

### Automated Triggers

The pipeline runs automatically on:

1. **Push Events**
   ```bash
   git push origin main     # Triggers full pipeline
   git push origin develop  # Triggers full pipeline
   ```

2. **Pull Requests**
   ```bash
   # Creating or updating PR against main/develop
   # Automatically runs all checks
   ```

3. **Schedule**
   - Security scan: Weekly (Sunday at 00:00 UTC)

### Manual Trigger (if needed)

Via GitHub Actions tab:
1. Select workflow
2. Click "Run workflow"
3. Select branch
4. Click "Run workflow"

---

## Pipeline Status & Reports

### Real-time Monitoring

1. **GitHub Actions Tab**: View live progress
2. **Commit Badges**: See status on commits
3. **PR Checks**: Integration in pull requests

### Report Artifacts

Generated reports are available for download:
- Build artifacts (5 days retention)
- Test results (30 days retention)
- Coverage reports (30 days retention)
- Lint reports (30 days retention)
- Security audit reports (30 days retention)

### Status Summary

View the final summary by clicking on workflow run:
- Overall pipeline status
- Individual stage results
- Quality gate status
- Ready for deployment indicator

---

## Configuration

### NodeJS Versions

Currently tested on:
- Node 16.x
- Node 18.x

To modify:
```yaml
strategy:
  matrix:
    node-version: [16.x, 18.x, 20.x]  # Add 20.x for example
```

### Coverage Threshold

Default: **75%**

To modify in `.github/workflows/test.yml`:
```yaml
- name: Check coverage threshold
  run: |
    # Modify the 75 to desired percentage
    threshold=75
```

### ESLint Score Threshold

Default: **7.5/10**

To modify in `.github/workflows/lint.yml`:
```yaml
- name: Validate score threshold
  run: |
    # Modify the 7.5 to desired score
    minScore=7.5
```

---

## Troubleshooting

### Build Fails

**Issue**: Frontend/Backend build fails
**Solution**:
1. Check dependency compatibility: `npm ls`
2. Clear cache: `npm cache clean --force`
3. Reinstall: `rm -rf node_modules && npm install`
4. Check for syntax errors in code

### Tests Fail

**Issue**: Tests fail locally or in CI
**Solution**:
1. Run tests locally: `npm test`
2. Check for flaky tests
3. Verify test environment setup
4. Update test snapshots if needed: `npm test -- -u`

### Coverage Below Threshold

**Issue**: Coverage drops below 75%
**Solution**:
1. Add missing tests for uncovered lines
2. Check if new code has adequate test coverage
3. View coverage report: Open `coverage/index.html`
4. Target high-impact lines first

### ESLint Score Low

**Issue**: ESLint score < 7.5
**Solution**:
1. Run locally: `npm run lint`
2. Fix automatically: `npm run lint -- --fix`
3. Review rule violations
4. Adjust ESLint config if needed

### Security Vulnerabilities

**Issue**: Security audit fails
**Solution**:
1. View vulnerabilities: `npm audit`
2. Update packages: `npm audit fix`
3. Force updates if needed: `npm audit fix --force` (use carefully)
4. Document accepted risks if applicable

---

## Best Practices

### 1. Code Quality

- Write tests for all new features (aim for >80% coverage)
- Follow ESLint rules strictly
- Review lint warnings before commit
- Use `npm run lint -- --fix` to auto-fix issues

### 2. Testing

- Run tests locally before push: `npm test`
- Ensure no flaky tests
- Mock external dependencies
- Use meaningful test descriptions

### 3. Commits & PRs

- Use clear commit messages
- Create feature branches: `git checkout -b feature/xyz`
- Link PRs to issues when applicable
- Wait for all checks to pass before merging

### 4. Security

- Regularly update dependencies: `npm update`
- Audit before major releases: `npm audit`
- Review security warnings
- Don't commit secrets/tokens

### 5. Performance

- Monitor pipeline execution time
- Cache dependencies when possible
- Parallelize independent jobs
- Archive only necessary artifacts

---

## Emergency Bypass (If Needed)

In rare cases, bypassing the pipeline might be necessary:

1. **Not Recommended** - Use only for critical hotfixes
2. **Requires**: Admin approval + documented reason
3. **Process**: Direct push to protected branch (if allowed)
4. **Risk**: Unknown bugs may reach production

**Better approach**: Fix issues locally, then push through normal flow.

---

## Integration with Tools

### Codecov Integration

Coverage reports are uploaded to Codecov:
- View at: `https://codecov.io/gh/owner/repo`
- Track coverage trends over time
- Get per-line coverage reports
- Integrate with PR reviews

### GitHub Notifications

Receive notifications for:
- ✅ Pipeline success
- ❌ Pipeline failures
- 🔔 Workflow triggered
- 📊 Important milestones

Configure in: Settings → Notifications

---

## Future Enhancements

Planned improvements:
- [ ] Deploy to staging on develop branch
- [ ] Deploy to production on main branch
- [ ] Automated performance testing
- [ ] E2E test integration
- [ ] Database migration verification
- [ ] Blue-green deployment strategy
- [ ] Rollback automation

---

## Support & Contact

For pipeline issues:
1. Check workflow logs in GitHub Actions
2. Review this documentation
3. Check recent commits for breaking changes
4. Create an issue if stuck

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2024 | Initial CI/CD pipeline setup |
| | | - Build stage |
| | | - Test & coverage stage |
| | | - Lint stage |
| | | - Security scan stage |
| | | - Quality gate |
| | | - Workflow dependencies |

---

**Last Updated**: 2024
**Status**: ✅ Active
**Maintenance**: Ongoing
