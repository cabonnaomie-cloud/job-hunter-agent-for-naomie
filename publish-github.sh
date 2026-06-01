#!/bin/bash

# Terminate on error
set -e

echo "=========================================="
echo "   GitHub Publishing Script for Naomie   "
echo "=========================================="
echo ""

# Ensure git is installed
if ! command -v git &> /dev/null; then
    echo "Error: git is not installed on your system. Please install git and try again."
    exit 1
fi

# Initialize git repository
if [ ! -d ".git" ]; then
    echo "Initializing local Git repository..."
    git init
    git checkout -b main
else
    echo "Git repository already initialized."
fi

# Create standard .gitignore
echo "Creating .gitignore..."
cat << 'EOF' > .gitignore
# dependencies
/node_modules
/.pnp
.pnp.js

# testing
/coverage

# next.js
/.next/
/out/

# production
/build

# debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# local env files
.env*.local
.env
.env.production
.env.development

# vercel
.vercel

# system files
.DS_Store
*.pem

# database files (preserve default seed but ignore local alterations if needed, 
# for now we'll allow data/ to be tracked so the dashboard works out-of-the-box on deploy)
# /data/db.json
EOF

# Add files
echo "Adding files to git stage..."
git add .

# Initial commit
echo "Creating initial commit..."
git commit -m "feat: init Job Hunter Agent suite with glassmorphism dashboard and SMTP scheduler" || echo "No changes to commit"

echo ""
echo "=========================================="
echo " Git Repository Setup Successfully!"
echo "=========================================="
echo ""
echo "To publish your code to a new GitHub repository:"
echo "1. Go to https://github.com/new and create an empty repository named 'job-hunter-agent-naomie'."
echo "2. Run the following commands in your terminal to link and push the repository:"
echo ""
echo "   git remote add origin https://github.com/YOUR_GITHUB_USERNAME/job-hunter-agent-naomie.git"
echo "   git push -u origin main"
echo ""
echo "Note: Replace 'YOUR_GITHUB_USERNAME' with your actual GitHub username."
echo "=========================================="
