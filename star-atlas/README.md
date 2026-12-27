# Star Atlas

[Open the index](https://pta19059.github.io/star-atlas/) · [Download the snapshot](https://pta19059.github.io/star-atlas/data/catalog.json)

Explore public GitHub repositories with **10,000 or more stars** across AI, machine learning, AI agents, security and application modernisation. This directory is a standalone section of Stefano Sguotti’s GitHub Pages site.

Search across project names, owners, topics and descriptions. Filter by primary language and category, sort by stars, forks, last push or name, and bookmark projects on the current device. The address bar preserves filters and pagination. The saved view uses the visitor’s own bookmarks.

## Coverage

- The source is the [GitHub repository search API](https://docs.github.com/en/rest/search/search#search-repositories). Searches include public forks and archived repositories. The threshold applies to each project individually.
- A [search returns at most 1,000 results](https://docs.github.com/en/rest/search/search#about-search). The first snapshot used separate star ranges. The refresh script walks overlapping star windows and deduplicates results by GitHub repository ID. GitHub’s index can change during collection.
- [Classification rules](scripts/classify.py) use repository names, descriptions, topics and reviewed exceptions for projects with ambiguous or sparse metadata. Categories overlap. A repository counts once in the full index. The rules can miss projects and include false positives.
- The snapshot preserves upstream descriptions. The index does not run code from indexed repositories. A star count measures popularity and does not establish safety, quality or permission to reuse a project. Check the original repository and its licence.
- The site reads a local JSON file. Project avatars load from GitHub. Bookmarks and the display preference are local to the browser. The site has no tracking or account requirement.

| Category | Examples of scope |
| --- | --- |
| AI | Generative AI, language models, AI applications, search, speech and vision, including the two categories below |
| Machine Learning | Model training, evaluation, inference, neural networks, ML frameworks and educational resources |
| AI Agents | Autonomous assistants, coding agents, orchestration, tool integrations, agent skills and MCP |
| Security | Identity, authentication, security monitoring, vulnerability management, privacy, encryption and research |
| App Modernisation | Migration, refactoring, containers, Kubernetes, cloud-native platforms, service architecture, infrastructure as code and deployment |

## Monthly update

From the repository’s `star-atlas` directory, use Python 3.10+ and the standard library.

```sh
python3 -B maintenance/refresh.py --audit ../star-atlas-excluded.json
```

The script runs the test suites, reads the public API, compares a temporary snapshot with the last one and replaces `data/catalog.json` only after successful validation. The public API works without authentication. Setting `GH_TOKEN` or `GITHUB_TOKEN` in the environment is optional. Keep tokens out of committed files. Rate limits and incomplete searches are retried.

Use `--check` for a dry run or `--input` for a local JSON array of raw repository records. The verifier rejects malformed names, URLs, timestamps, duplicate IDs, projects below the threshold, empty categories, drops greater than 15% in overall counts and drops greater than 25% in an individual category. Investigate discrepancies before publishing.

Review category matches, new entries and exclusions. Commit only files belonging to this directory. Keep the optional audit file outside the published tree. After deployment, compare the live JSON with the committed snapshot and check search, category navigation and bookmarks.

## Local preview

```sh
python3 -m http.server 8000
```

Open [the local preview](http://localhost:8000/). The site has no build step. [Inter](https://rsms.me/inter/) is bundled under the [SIL Open Font License](Inter-LICENSE.txt).
