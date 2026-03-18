# optimusTOSCA — Swarmchestrate TOSCA v2.0 Blueprint Parser

<p align="center">
  <img src="public/assets/logo-swarmchestrate.png" alt="Swarmchestrate" height="48">
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/TOSCA-v2.0%20CSD07-0f2654" alt="TOSCA v2.0">
  <img src="https://img.shields.io/badge/TypeScript-5.3-3178c6" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-5.0-646cff" alt="Vite">
  <img src="https://img.shields.io/badge/OASIS-Standard-00a86b" alt="OASIS">
</p>

<p align="center">
  A web-based TOSCA v2.0 blueprint parser and inspector built for the <strong>Swarmchestrate</strong> platform.<br>
  Parses, validates and visualises TOSCA topology templates — directly in the browser, with no backend required.
</p>

---

## Screenshots

### Upload Screen
![Upload screen](public/assets/screenshot-upload.png)

### Parsed Blueprint View — 6 Nodes, Statistics Dashboard
![Parsed blueprint view](public/assets/screenshot-parsed.png)

---

## Overview

**optimusTOSCA** is a TypeScript-first web application that implements a standards-compliant parser for the **OASIS TOSCA Version 2.0** specification (Committee Specification Draft 07, October 2024). It is developed as part of the [Swarmchestrate](https://swarmchestrate.eu) research project.

**Key capabilities:**

- Upload `.yaml`, `.yml`, `.tosca` or `.json` TOSCA blueprint files via drag-and-drop or file picker
- Parse and validate the full TOSCA v2.0 document structure — node templates, node types, interfaces, operations, notifications, requirements, capabilities, artifacts, groups, policies, substitution mappings, workflows and imports
- Backwards-compatible with TOSCA Simple Profile v1.x (`topology_template`)
- Inspect each node template in detail — properties, requirements, capabilities, interfaces and per-operation implementations
- Export individual node templates as YAML
- Colour-coded node type classification (compute, network, storage, software, container, service)
- Real-time validation with error and warning reporting per JSON path
- Statistics dashboard showing counts across the full topology

---

## Project Structure

```
optimusTOSCA/
├── index.html                      # App shell, CSS, Vite entry point
├── vite.config.ts                  # Vite bundler configuration
├── tsconfig.json                   # TypeScript compiler configuration
├── package.json                    # Project manifest and npm scripts
├── .eslintrc.json                  # ESLint rules
├── .gitignore
│
├── public/
│   ├── assets/
│   │   ├── logo-episey.png         # EPISEY / ICCS logo
│   │   ├── logo-imu.png            # IMU logo
│   │   └── logo-swarmchestrate.png # Swarmchestrate wordmark
│   └── example-blueprint.yaml     # Example TOSCA v2.0 blueprint for testing
│
├── src/
│   ├── main.ts                     # Application entry point, DOM wiring
│   │
│   ├── parser/                     # TOSCA v2.0 parser (zero DOM dependencies)
│   │   ├── tosca-types.ts          # Full TypeScript interface definitions
│   │   ├── tosca-parser.ts         # ToscaParser class + exported helpers
│   │   └── index.ts                # Barrel export
│   │
│   ├── components/                 # HTML-string rendering components
│   │   ├── NodeDetail.ts           # Node template detail panel
│   │   ├── Sidebar.ts              # Node list sidebar
│   │   └── Stats.ts                # Stats bar + validation bar
│   │
│   └── utils/
│       ├── state.ts                # Single-source-of-truth application state
│       └── ui.ts                   # Toast, colour helpers, formatting
│
├── Dockerfile                      # Multi-stage Docker build (Node → Nginx)
├── docker-compose.yml              # One-command Docker deployment
├── nginx.conf                      # SPA routing + asset caching + gzip
└── README.md
```

---

## Getting Started

### Prerequisites

| Tool | Version | Download |
|------|---------|----------|
| Node.js | v18 or v20 LTS | [nodejs.org](https://nodejs.org) |
| npm | v9 or v10 (bundled with Node) | — |
| Git | any recent version | [git-scm.com](https://git-scm.com) |

### 1. Clone the repository

```bash
git clone https://github.com/georgeGeorgakakos/optimusTOSCA.git
cd optimusTOSCA
```

### 2. Install dependencies

```bash
npm install
```

Installs `js-yaml`, `vite`, `typescript` and the ESLint toolchain (~30 seconds on first run).

### 3. Start the development server

```bash
npm run dev
```

The terminal prints:

```
VITE ready on http://localhost:5173
```

Your browser opens automatically. Drop the included `public/example-blueprint.yaml` onto the upload area to see the parser in action immediately.

---

## Available Scripts

| Script | Command | Description |
|--------|---------|-------------|
| Dev server | `npm run dev` | Starts Vite dev server at `http://localhost:5173` with HMR |
| Production build | `npm run build` | Type-checks then bundles to `dist/` |
| Preview build | `npm run preview` | Serves the `dist/` folder locally |
| Type check | `npm run typecheck` | Runs `tsc --noEmit`, zero output files |
| Lint | `npm run lint` | Runs ESLint across `src/` |
| Lint + fix | `npm run lint:fix` | Auto-fixes fixable ESLint issues |

---

## Compile and Build

### Development (live reload)

```bash
npm run dev
# → http://localhost:5173
```

### Production build

```bash
npm run build
```

Output in `dist/`:

```
dist/index.html       ~22 KB  (gzip: ~5.5 KB)
dist/assets/main.js   ~76 KB  (gzip: ~22 KB)
dist/assets/          logos copied verbatim from public/
```

The `dist/` folder is fully self-contained and can be uploaded directly to any static web host.

### Type check only (CI-friendly)

```bash
npm run typecheck
# Expected: no output, exit code 0
```

---

## Deployment

### Static files — Nginx

```bash
npm run build
sudo cp -r dist/* /var/www/optimusTOSCA/
```

`/etc/nginx/sites-available/optimusTOSCA`:

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /var/www/optimusTOSCA;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \.(js|css|png|svg|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### Docker (one command)

```bash
docker compose up --build -d
# → http://localhost:8080
```

Or manually:

```bash
docker build -t optimustosca .
docker run -p 8080:80 optimustosca
```

### Cloud hosting (Netlify / Vercel / GitHub Pages / S3)

```bash
npm run build
# Upload the contents of dist/ to your chosen host.
```

| Host | Command |
|------|---------|
| Vercel | `vercel --prod` |
| Netlify | `netlify deploy --dir=dist --prod` |
| AWS S3 | `aws s3 sync dist/ s3://your-bucket --delete` |

---

## Using the Parser as a Library

The TOSCA parser in `src/parser/` has zero DOM dependencies and can be used in any TypeScript or Node.js project:

```typescript
import { ToscaParser, getNodeTemplates, getAllOperations } from "./src/parser";
import * as yaml from "js-yaml";
import fs from "fs";

const raw = yaml.load(fs.readFileSync("blueprint.yaml", "utf8"));
const parser = new ToscaParser();
const result = parser.parse(raw, "blueprint.yaml");

console.log("Errors:",   result.errors);
console.log("Warnings:", result.warnings);
console.log("Stats:",    result.stats);

for (const [name, tpl] of getNodeTemplates(result.file)) {
  console.log(`Node: ${name} (${tpl.type})`);
  for (const [ifaceName, opName] of getAllOperations(tpl)) {
    console.log(`  ${ifaceName}.${opName}`);
  }
}
```

### Exported helpers

| Helper | Description |
|--------|-------------|
| `ToscaParser.parse(raw, name)` | Parse a JS object into a `ToscaParseResult` |
| `getServiceTemplate(file)` | Returns `service_template` or `topology_template` |
| `getNodeTemplates(file)` | `[name, ToscaNodeTemplate][]` |
| `getInterfaces(node)` | `[name, ToscaInterfaceAssignment][]` |
| `getOperations(iface)` | `[name, ToscaOperationAssignment \| string][]` |
| `getAllOperations(node)` | `[ifaceName, opName, assignment][]` |
| `getImplementationPath(impl)` | Resolves primary artifact path from an implementation |

---

## TOSCA v2.0 Compliance

### Primary Specification

> **TOSCA Version 2.0**  
> Committee Specification Draft 07 — 9 October 2024  
> OASIS Topology and Orchestration Specification for Cloud Applications (TOSCA) TC  
> Editors: Chris Lauwers (Ubicity), Calin Curescu (Ericsson)  
> https://docs.oasis-open.org/tosca/TOSCA/v2.0/csd07/TOSCA-v2.0-csd07.html

### References and Sources

| Reference | Role |
|-----------|------|
| [OASIS TOSCA v2.0 CSD07](https://docs.oasis-open.org/tosca/TOSCA/v2.0/csd07/TOSCA-v2.0-csd07.html) | **Primary normative source** — all parser grammar and type definitions derived from this document |
| [TOSCA Simple Profile v1.3](https://docs.oasis-open.org/tosca/TOSCA-Simple-Profile-YAML/v1.3/TOSCA-Simple-Profile-YAML-v1.3.html) | Legacy `topology_template` backwards compatibility |
| [TOSCA v1.0 (OASIS Standard)](http://docs.oasis-open.org/tosca/TOSCA/v1.0/TOSCA-v1.0.html) | Original TOSCA specification |
| [YAML 1.2 Specification](https://yaml.org/spec/1.2/) | Serialisation format for TOSCA files |
| [RFC 3339](https://tools.ietf.org/html/rfc3339) | Timestamp format for the TOSCA `timestamp` built-in type |
| [RFC 2045 §6.8](https://tools.ietf.org/html/rfc2045#section-6.8) | Base64 encoding for TOSCA `bytes` type |
| [js-yaml v4](https://github.com/nodeca/js-yaml) | YAML parsing library used at runtime |
| [OASIS TOSCA TC](https://groups.oasis-open.org/communities/tc-community-home2?CommunityKey=f9412cf3-297d-4642-8598-018dc7d3f409) | Standards body governing the TOSCA specification |

### Feature Coverage

| TOSCA Feature | Supported |
|---------------|-----------|
| `tosca_definitions_version: tosca_2_0` | ✅ |
| `service_template` keyname (v2.0) | ✅ |
| `topology_template` keyname (v1.x) | ✅ backwards compatible |
| Node Templates | ✅ |
| Node Types with derivation | ✅ |
| Relationship Types + Templates | ✅ |
| Capability Types / Definitions / Assignments | ✅ |
| Requirement Definitions + Assignments | ✅ |
| Requirement `count_range` + `optional` | ✅ |
| Interface Types / Definitions / Assignments | ✅ |
| Operation Definitions + Assignments | ✅ |
| Notification Definitions + Assignments (v2.0) | ✅ |
| Operation Implementation (`primary`, `dependencies`, `timeout`, `operation_host`) | ✅ |
| Artifact Types + Definitions | ✅ |
| Data Types | ✅ pass-through |
| Group Types + Definitions | ✅ |
| Policy Types + Definitions | ✅ |
| Substitution Mappings | ✅ |
| Imperative Workflows | ✅ |
| Imports (`url` + `profile` + `namespace`) | ✅ |
| Profile (`profile:` keyname) | ✅ |
| TOSCA Built-in Functions (`$get_input`, `$get_property`, etc.) | ✅ pass-through |
| Node Template `directives` (`create`, `select`, `substitute`) | ✅ |
| Node Template `count` (multiplicity) | ✅ |
| Validation errors + warnings with JSON paths | ✅ |
| CSAR archive format | 🚧 Planned |

---

## Project Context

**optimusTOSCA** is developed as part of the **Swarmchestrate** research project, which investigates the orchestration of distributed cloud and edge applications using swarm intelligence techniques. TOSCA serves as the standard modelling language for describing application topologies and lifecycle management within the Swarmchestrate platform.

Affiliated institutions:

| | Institution |
|---|-------------|
| <img src="public/assets/logo-episey.png" height="28"> | **EPISEY — ICCS** (Institute of Communication and Computer Systems, National Technical University of Athens) |
| <img src="public/assets/logo-imu.png" height="22"> | **IMU** (Information Management Unit) |

---

## Author

**George Georgakakos**  
Swarmchestrate Project  
GitHub: [@georgeGeorgakakos](https://github.com/georgeGeorgakakos)

---

## Contributing

Contributions, issues and feature requests are welcome.

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Commit your changes following [Conventional Commits](https://www.conventionalcommits.org/): `git commit -m "feat: description"`
4. Push the branch: `git push origin feat/your-feature`
5. Open a Pull Request

Please run `npm run typecheck && npm run lint` before submitting.

---

## License

This project is licensed under the **MIT License** — see [LICENSE](LICENSE) for full details.

> The TOSCA specification is copyright © OASIS Open 2024, distributed under the  
> [OASIS IPR Policy](https://www.oasis-open.org/policies-guidelines/ipr/).  
> All TOSCA grammar definitions are derived from the normative specification document.
