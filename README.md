# Template-to-Website

Automation toolkit that turns spreadsheet data into ready-to-host IONOS sites in minutes. The scripts assemble websites from predefined templates, scrape and inject reviews when required, provision subdomains, and push the finished assets to IONOS webspace via SFTP. Run the orchestrator in `1-Master` or use the individual utilities to handle specific stages (template generation, review scraping, uploads, subdomain management, validation, and cleanup).

## Key capabilities
- Merge spreadsheet data into template packages via Node.js workflows.
- Scrape and format reviews from multiple sources to drop into site content.
- Provision IONOS subdomains and upload finished sites via automated SFTP.
- Validate live sites, manage subdomain deletions, and clean remote directories.
- End-to-end pipeline completes a site build and deployment in ~5 minutes once inputs are ready.

## Repo layout
- `1-Master/` – orchestrates the full pipeline (subdomain → build → reviews → upload).
- `automation-program/` – creates the site folder structure from templates and spreadsheet rows.
- `review-scraper/` – pulls reviews from platforms such as TrustATrader, Yell, MyBuilder, Facebook, etc.
- `IONOS-upload/` – uploads the generated site to IONOS via SFTP.
- `create-subdomain/` & `subdomain-deletion/` – manage IONOS subdomains with Puppeteer.
- `delete-companies/` – removes obsolete directories from the IONOS webspace.
- `website-validator/`, `yell-puppeteer/`, and auxiliary folders – supporting scripts for data prep and QA.

## Requirements
- Node.js 18+ and npm/yarn.
- Access to an IONOS account with API and SFTP credentials.
- Spreadsheet input files (e.g., `local.xlsx`, review matrices, lead lists).
- Chrome/Chromium for Puppeteer-driven scripts.

## Configure credentials
Create a local `.env` (ignored by git) or export the variables in your shell before running any scripts:

```
IONOS_API_KEY=...
IONOS_USERNAME=...
IONOS_PASSWORD=...
IONOS_SFTP_HOST=access993955914.webspace-data.io
IONOS_SFTP_PORT=22
IONOS_SFTP_USERNAME=...
IONOS_SFTP_PASSWORD=...
GOOGLE_API_KEY=...            # optional, only if you use Google review scraping
```

> **Never commit real credentials.** All scripts now read these values from the environment; keep them out of version control and CI logs.

## Usage
1. Populate `local.xlsx` (and any review/lead workbooks) with the latest client data.
2. Install dependencies inside each package directory as needed (`npm install`).
3. Export the environment variables above.
4. Run the orchestrator, e.g.:
   ```
   node 1-Master/master.js 42 yes "Yell.com"
   ```
   This will:
   - spin up a new subdomain,
   - build the template with company data,
   - optionally scrape reviews,
   - upload the site to IONOS.
5. Use the helper scripts in `Command Line Arguments.txt` as references for running individual steps (subdomain creation, uploads, deletions, validation, etc.).

## Security & contribution guidelines
- Validate that `local.xlsx` and other client data files remain local-only.
- Review logs before sharing them publicly to avoid leaking credentials.
- When contributing, avoid committing `node_modules`, `.env`, or large data exports. Follow the `.gitignore` provided.

With the environment configured, the toolkit can take a site from spreadsheet to live IONOS hosting in under five minutes. Contributions that improve reliability, add new template types, or expand integration targets are welcome.

