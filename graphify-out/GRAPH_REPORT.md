# Graph Report - workshop-pro  (2026-09-10)

## Corpus Check
- 34 files · ~130,621 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 153 nodes · 269 edges · 16 communities (12 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- UI Components & React Libraries
- Project Package Config
- TypeScript Compiler Config
- App Routing & Core Services
- Runtime Dependencies
- Invoice Form & Mock Data
- Dev & Build Tools
- Documentation & Features
- NPM Scripts
- Brand Logo Variants
- Login & 3D Gear UI
- Ali Motor Master Logo
- Graphify Agent Config
- Vercel Deployment Config
- Login Background Image

## God Nodes (most connected - your core abstractions)
1. `Invoice` - 16 edges
2. `compilerOptions` - 15 edges
3. `react` - 11 edges
4. `App()` - 11 edges
5. `getStoredSheetUrl()` - 10 edges
6. `lucide-react` - 9 edges
7. `formatRupiah()` - 9 edges
8. `ServiceItem` - 9 edges
9. `generateAndShareInvoicePdf()` - 8 edges
10. `scripts` - 7 edges

## Surprising Connections (you probably didn't know these)
- `Ali Motor HTML Entry Point` --references--> `Workshop Pro - Sistem Manajemen Bengkel`  [INFERRED]
  index.html → README.md
- `Ali Motor Brand Logo (Full)` --semantically_similar_to--> `Ali Motor Brand Logo (Public)`  [EXTRACTED] [semantically similar]
  assets/logo.png → public/logo.png
- `Ali Motor Brand Logo (Src)` --semantically_similar_to--> `Ali Motor Brand Logo (Full)`  [EXTRACTED] [semantically similar]
  src/assets/logo.png → assets/logo.png
- `Ali Motor Emblem Icon` --semantically_similar_to--> `Ali Motor Emblem (Src)`  [EXTRACTED] [semantically similar]
  public/logo_emblem.png → src/assets/logo_emblem.png
- `Ali Motor Full Logo (Icon + Text)` --semantically_similar_to--> `Ali Motor Full Logo (Src)`  [EXTRACTED] [semantically similar]
  public/logo_full.png → src/assets/logo_full.png

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Workshop Pro Core Features** — readme_dashboard_interaktif, readme_manajemen_pelanggan, readme_katalog_layanan, readme_form_invoice [EXTRACTED 1.00]
- **Ali Motor Brand Identity Assets** — public_logo_emblem_ali_motor_emblem, public_logo_text_ali_motor_text, public_logo_full_ali_motor_full_logo, assets_logo_ali_motor_logo [EXTRACTED 1.00]

## Communities (16 total, 3 thin omitted)

### Community 0 - "UI Components & React Libraries"
Cohesion: 0.15
Nodes (22): lucide-react, react, recharts, CustomerList(), CustomerListProps, Dashboard(), DashboardProps, formatRupiah() (+14 more)

### Community 1 - "Project Package Config"
Cohesion: 0.09
Nodes (21): name, private, type, version, autoprefixer, dotenv, esbuild, express (+13 more)

### Community 2 - "TypeScript Compiler Config"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, allowJs, experimentalDecorators, isolatedModules, jsx, lib, module (+7 more)

### Community 3 - "App Routing & Core Services"
Cohesion: 0.39
Nodes (12): App(), InvoiceDetail(), DEFAULT_SHEET_URL, getStoredSheetUrl(), sanitizeInvoice(), setStoredSheetUrl(), syncDeleteInvoice(), syncDeleteService() (+4 more)

### Community 4 - "Runtime Dependencies"
Cohesion: 0.14
Nodes (14): dependencies, dotenv, express, @google/genai, jspdf, jspdf-autotable, lucide-react, motion (+6 more)

### Community 5 - "Invoice Form & Mock Data"
Cohesion: 0.26
Nodes (9): InvoiceForm(), INITIAL_INVOICES, INITIAL_SERVICES, syncUploadPdf(), InvoiceItem, PaymentMethod, formatDate(), formatRp() (+1 more)

### Community 6 - "Dev & Build Tools"
Cohesion: 0.22
Nodes (9): devDependencies, autoprefixer, esbuild, tailwindcss, tsx, @types/express, @types/node, typescript (+1 more)

### Community 7 - "Documentation & Features"
Cohesion: 0.29
Nodes (7): Ali Motor HTML Entry Point, Dashboard Interaktif, Form Invoice & Kasir, Katalog Layanan (Services), Manajemen Pelanggan (Customer), React + TypeScript + Vite Stack, Workshop Pro - Sistem Manajemen Bengkel

### Community 8 - "NPM Scripts"
Cohesion: 0.29
Nodes (7): scripts, build, clean, dev, dev:staging, lint, preview

### Community 9 - "Brand Logo Variants"
Cohesion: 0.33
Nodes (6): Ali Motor Emblem Icon, Ali Motor Full Logo (Icon + Text), Ali Motor Text Wordmark, Ali Motor Emblem (Src), Ali Motor Full Logo (Src), Ali Motor Text Wordmark (Src)

### Community 10 - "Login & 3D Gear UI"
Cohesion: 0.40
Nodes (4): Gear3D(), Gear3DProps, Login(), LoginProps

### Community 11 - "Ali Motor Master Logo"
Cohesion: 0.67
Nodes (3): Ali Motor Brand Logo (Full), Ali Motor Brand Logo (Public), Ali Motor Brand Logo (Src)

## Knowledge Gaps
- **77 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+72 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 82 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `UI Components & React Libraries` to `Project Package Config`, `Login & 3D Gear UI`, `App Routing & Core Services`, `Invoice Form & Mock Data`?**
  _High betweenness centrality (0.131) - this node is a cross-community bridge._
- **Why does `dependencies` connect `Runtime Dependencies` to `Project Package Config`?**
  _High betweenness centrality (0.121) - this node is a cross-community bridge._
- **Why does `lucide-react` connect `UI Components & React Libraries` to `Project Package Config`, `Login & 3D Gear UI`, `App Routing & Core Services`, `Invoice Form & Mock Data`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _77 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Project Package Config` be split into smaller, more focused modules?**
  _Cohesion score 0.09486166007905138 - nodes in this community are weakly interconnected._
- **Should `TypeScript Compiler Config` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Should `Runtime Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._