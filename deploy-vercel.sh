#!/bin/bash

# Terminate on error
set -e

echo "=========================================="
echo "    Vercel Deployment Guide for Naomie    "
echo "=========================================="
echo ""

echo "This script will deploy your Job Hunter Agent dashboard to Vercel."
echo "Before deploying, please prepare the following details:"
echo "- Your Gmail Address (e.g., naomie.cabon@gmail.com)"
echo "- A Google App Password (generate from https://myaccount.google.com/apppasswords)"
echo "- (Optional) Gemini API Key (generate from Google AI Studio)"
echo ""
echo "Press ENTER to begin linking and deploying..."
read -r _

# Execute Vercel linkage
echo "Linking project to Vercel..."
npx vercel link --yes

# Deploy environment variables setup instruction
echo ""
echo "=========================================="
echo "      Configure Environment Variables     "
echo "=========================================="
echo "To enable actual email sending and advanced AI scoring on the live server,"
echo "add the following variables to your Vercel project settings:"
echo ""
echo "1. GMAIL_USER : Your gmail address (e.g. naomie.cabon@gmail.com)"
echo "2. GMAIL_PASS : Your Google App Password (not your main password!)"
echo "3. GEMINI_API_KEY : Your Google AI Studio api key"
echo ""
echo "You can set them in your browser or run these CLI commands:"
echo "   npx vercel env add GMAIL_USER production"
echo "   npx vercel env add GMAIL_PASS production"
echo "   npx vercel env add GEMINI_API_KEY production"
echo ""
echo "=========================================="
echo "Press ENTER to trigger live production deployment..."
read -r _

echo "Deploying to production..."
npx vercel --prod

echo ""
echo "=========================================="
echo " Deployment Dispatched Successfully!"
echo "=========================================="
echo "Once deployed:"
echo "1. Go to the project dashboard on vercel.com."
echo "2. Under 'Settings' -> 'Git', verify the repository link."
echo "3. Under 'Settings' -> 'Crons', verify that your scheduled task"
echo "   ('/api/cron') is listed to run 4 times per day (every 6 hours)."
echo "=========================================="
