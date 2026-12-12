# Day 10 Learning Lab – Git & GitHub Workflow (Windows PowerShell)

## 1. Git vs GitHub
- **Git:** Distributed local version control system tracking snapshots (commits) and branches on your machine.
- **GitHub:** Cloud hosting platform for Git repositories, Pull Requests, code reviews, and GitHub Actions CI/CD.

## 2. Core Concepts
- **Working Directory:** Your local project files on disk.
- **Staging Area:** Changes queued with `git add` for the next commit.
- **Commit:** A permanent, hash-identified snapshot (`git commit -m "..."`).
- **Branch & Merge:** Isolated line of work (`git switch -c feature/example`) merged back via Pull Request.

## 3. Practical Windows PowerShell Exercise
```powershell
git init
git status
git add .
git commit -m "Initial VendorSphere commit"
git branch
git switch -c feature/example
git log --oneline
git remote -v
```
*(Push with `git push -u origin main` only after creating your `VendorSphere` repository on GitHub and confirming no `.env` secrets are staged.)*
