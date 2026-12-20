# ClueGraph

A fictional investigation workspace for the ForensiC training project. The opening survey is an AI-generated still. Orbit, Walk and Plan load a separate procedural Three.js reconstruction. Neither view records an actual event, and the geometry is illustrative rather than measured.

**Synthetic material only.** Do not upload personal information or real evidence. This prototype has no independent forensic, security or legal validation. It does not identify a perpetrator, score guilt or reconstruct actions.

![Synthetic training apartment](public/loft.webp)

## Try it locally

Use Python 3.12 and Node 22.12+ with npm. From the repository root on Windows PowerShell, run the following commands.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
npm.cmd install
npm.cmd run build
.\.venv\Scripts\python.exe -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
```

On macOS or Linux, use the following commands.

```sh
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
npm install
npm run build
python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
```

Open [the workspace](http://127.0.0.1:8000/) or [interactive REST documentation](http://127.0.0.1:8000/docs). Build before launching the API so FastAPI mounts dist. For hot reload run npm run dev in another terminal and use the Vite URL. Vite proxies /api to port 8000.

The local default is an **unauthenticated, single-user training sandbox** with SQLite storage in training.db. Keep it on loopback. Set CASE_DB to a new filename to start a fresh dataset. For role testing, export distinct TRAINING_PASSWORD and VIEWER_PASSWORD values of 12 or more characters in the server environment before starting it. The local server does not automatically load .env. Supplying TRAINING_PASSWORD disables anonymous access. Set LOCAL_DEMO=0 to require credentials.

## Editable offline edition

Run `python -m tools.portable` after installing the frontend and Python dependencies. Open ClueGraph.html directly in Chrome. The bundle includes the three synthetic exercises, images, 3D models, editor, scenario generator, graph and a small semantic vocabulary. It loads no remote scripts. The offline edition saves changes to browser local storage for that file. Moving the file, changing browser profiles or clearing storage can hide or delete changes. It does not synchronize with the API. Work with fictional material only. It has no access controls.

Offline attachments are UTF-8 TXT up to 15 KB. Use Print / save review PDF for a printable text report with a relationship list. Use the API-backed build for database storage, roles, PDF and image imports, and PDF exports with a drawn graph.

## Cases, scenarios and scene editing

Use Cases to switch between Meridian Loft, Gallery transfer and Tidepool station or create a blank case with one of the three room templates. The header avatar opens case details, editing and status controls. Existing databases migrate on first use. Edited legacy cases retain their own records. The original one-record gallery fixture retains its register and receives the new gallery exercise if untouched.

Choose the note icon in the scene toolbar to open Scene editor. Add a record, choose Place in scene, then click the photo. The editor estimates room coordinates from that click. Adjust X, Z and height before saving. The photo is illustrative and its camera is not calibrated. Records sharing one marker move together.

Scenarios groups conflicting sourced values by object and attribute. Click a reading to see its supporting and opposing sources, gaps and limits. Show on scene highlights supporting anchors in teal and contrary anchors in orange. A two-color anchor has records on both sides. Unplaced records remain available through their citations. No scenario is generated without a competing sourced observation. No ranking represents guilt or probability.

## Five-minute walkthrough

1. Open CG-0248, Meridian Loft. Select the yellow tent beside the laptop. Check its source, collection fields and connections. The photo strip also works without WebGL.
2. Switch to Orbit and drag to rotate. Use the wheel or the zoom buttons. Walk uses WASD or the on-screen arrows and drag to look. Plan provides an overhead view. The circular arrow restores the camera. Tags toggles labels. Use the note icon to anchor a location observation to an existing marker.
3. Open Review and compare EV-003 with EV-006. The dates, locations and drive colors differ. Check a task after reviewing it. This does not verify either source. Edit missing metadata from the evidence drawer.
4. Open Graph. Select a node to isolate neighbors, inspect the source IDs and reasons below the diagram, approve or reject a suggestion, or add a manual link. One decision is stored per unordered pair. A new link on the same pair replaces the previous decision and leaves a history entry.
5. Ask the assistant “What color was the drive?” and compare the returned passages. Use Timeline to isolate statements and undated records.
6. Register a fictional document in Evidence. Enter a source and attach a UTF-8 text file. Ask about a distinctive term in the file. Compare the original and a modified copy using the file input on that evidence record. A mismatch concerns file bytes only.
7. Use Reports to export the PDF. Open Cases to switch to the independent gallery exercise or create a new case. The header avatar opens case status, locations and session controls.

## Components

| Area | Implementation |
| --- | --- |
| Web | React, TypeScript, Vite, Tailwind utilities, Framer Motion, Lucide icons. The 3D bundle loads on demand. |
| Scene | src/Scene.tsx and src/Room.tsx. React Three Fiber, Three.js, procedural textures, projected HTML markers, orbit and walking cameras, and a photo fallback. |
| Graph | src/Graph.tsx. Interactive SVG with accessible nodes, status filters and paired evidence references. No Cytoscape dependency. |
| Service | backend/app.py. FastAPI, Pydantic, SQLite by default, optional PostgreSQL. The single-process write lock serializes case updates. Files use case-qualified keys and sealed SHA-256 digests. |
| Analysis | backend/analysis.py. Case-scoped extractive question answering, shared metadata, comparison rules and optional local models. |
| Reporting | backend/report.py. PyMuPDF draws the network, timeline, inventory, comparisons, tasks and audit trail. |
| Fixtures | backend/seed.py. Three invented cases. Survey thumbnails are illustrative crops of their room photo. |

## Retrieval and review

The default mode ranks sourced passages by keyword overlap and cosine similarity of pooled MiniLM word vectors and quotes the highest-ranked passage with supporting excerpts. This is template-based extractive retrieval, with no free-form language model. Unsourced passages are excluded. Unsupported questions can return no match. A basic question filter declines attribution requests. It is not a comprehensive content classifier.

The English extractor normalizes synonyms and identifies object mentions and reference codes such as M-47. It compares single-valued dates, counts, temperatures in Celsius, colors, locations and states, with limited negation handling. It avoids assigning attributes to ambiguous multi-object passages. Tags, entity overlap and matching metadata suggest graph edges. Reuse an explicit reference code in each passage for more precise comparisons. Source verification is a review status. It cannot make a claim true.

The default semantic vocabulary contains 152 tokens encoded with all-MiniLM-L6-v2 and rounded to integers. Regenerate it with python -m tools.embeddings in the ML environment. Unknown words contribute to lexical search only. The portable JS implementation mirrors a subset of the Python rules. Full sentence embeddings, spaCy and NLI require the API configuration below. Hypotheses are generated by conditional templates over extracted values. They are not LLM predictions. All suggestions require human review. Similar wording, different observation times and unrelated objects can produce false positives. A missing flag proves nothing.

To enable MiniLM only, install sentence-transformers and set SEMANTIC=1. To enable the full optional pipeline in an activated environment, run the following commands and set NEURAL=1 before restarting the API.

```sh
pip install -r requirements-ml.txt
python -m spacy download en_core_web_sm
```

The full mode loads en_core_web_sm, sentence-transformers/all-MiniLM-L6-v2 and cross-encoder/nli-deberta-v3-small. NLI examines candidate pairs with up to 512 tokens, flagging a contradiction label at score 0.75 or above. It can miss details in longer passages. MiniLM ranks passages using normalized vectors and a cosine cutoff of 0.38. PostgreSQL mode computes similarity in a temporary case-only pgvector table per question. Local mode uses an in-memory dot product. Model weights require a network connection on first load unless already cached. Enabled model failures are not silently converted into rule-based results.

## Docker Compose deployment for private training

Copy .env.example to .env. Supply four distinct, long, random alphanumeric values. Keep the file private. PG_PASSWORD must be URL-safe. Leave NEURAL=0 for a lighter build or set it to 1 before building for the model stack. Allow additional disk space and startup time for downloads.

```sh
docker compose config --quiet
docker compose up --build -d
docker compose logs -f web
docker compose down
```

Open port 8000 on localhost. Use the investigator or viewer password to sign in. The web container serves the production frontend build and API from one origin. PostgreSQL with pgvector stores case JSON and files. Neo4j mirrors the current relationships on case expansion and reads back the case-filtered edges. The SQL case is authoritative. The two stores do not have a distributed transaction. The named volumes survive docker compose down. Changing existing database passwords requires changing the credentials inside the databases as well.

Keep one web worker. Sessions, throttling and locks are process-local. For a private HTTPS test server, configure a TLS reverse proxy, set HTTPS=1 on web, constrain request sizes at the proxy, restrict network access and disable any anonymous mode. Do not expose this demo as a public evidence service.

## REST API

The case prefix below is /api/cases/{cid}. Evidence IDs are local to each case. Include X-Training: 1 on authenticated mutations. Login sets a one-hour HttpOnly SameSite=Strict cookie. Both roles can read and ask questions. Only investigators may mutate evidence or cases.

| Method and path | Request or output |
| --- | --- |
| POST /api/login, POST /api/logout | JSON password on login, then cookie session |
| GET /api/cases, POST /api/cases | List cases or create with title, category, summary and room (loft, gallery, lab) |
| GET case prefix | Case, records, computed edges, issues, tasks, notes and history |
| PATCH case prefix | action and value for details (label is title, why is category and value is summary), status, task, note, verify or link. Verify requires a. Link requires a, b, label and why. |
| PUT /markers/{eid} under case | x and y in percent, wx from -4 to 4, height from 0 to 3, z from -3.5 to 3.5. Allocate or move a shared marker. |
| POST /evidence under case | title, kind, text, source, place, collector, tags, optional ISO date and spot |
| PUT /evidence/{eid} under case | Evidence payload. Updates source, location, date, collector and tags. Changes reopen verification. |
| POST /{eid}/file, GET /{eid}/file under case | Register a multipart file once, then download with a stored-byte hash check |
| POST /{eid}/check under case | Multipart file comparison returns a Boolean |
| POST /ask under case | JSON q returns an extractive answer and supporting sources |
| GET /report under case | Download the PDF case review |

Supported files are JPEG and PNG up to 12 megapixels, UTF-8 TXT and readable PDF up to 20 pages. Limit 4 MB per file and 15,000 extracted characters. No OCR or malware scanning. The evidence row is created before uploading. If validation fails, retry from that row. Records have one sealed attachment. Create another record for additional files.

## Verification

After building the frontend, use the same Python environment as the service.

```sh
python -m playwright install chromium
python -m tools.portable
python -m pytest -q
npm test
```

For full MiniLM retrieval, run python -m tools.evaluate after installing the optional ML dependencies. It checks the top result against three paraphrases in evaluation/retrieval.json using in-memory embeddings.

The eight evaluation fixtures in evaluation/cases.json specify expected zero-based relationship pairs and attribute conflicts, including negative controls. These small examples test behavior and do not establish real-world accuracy. The portable workflow test runs directly against the generated file. The other browser tests route Chromium requests to FastAPI TestClient with temporary databases. They check desktop and narrow viewport workflows, including PDF bytes. Run a separate live server smoke test for network, cookie, proxy and container behavior. Tests assume the default model settings.

## Limits

- The photo is the high-detail overview. The 3D room is stylized, has no furniture collision physics and is not metrically calibrated. Cases without a survey use the room only as an unmarked reference. Scene editing covers markers and records. It does not change the room geometry.
- Shared role passwords are for training. There are no per-user identities, per-case membership lists, tamper-proof custody logs, immutable backups or encrypted evidence vault. Both roles can read every training case. Case separation scopes queries, attachments, graph results and retrieval.
- Small cases only. Graph density and pair comparisons grow quadratically, document extraction runs in process, and original files are base64 encoded in SQL. The report uses built-in Latin fonts. It can crowd large graphs and omit unsupported glyphs.
- Independent validation, access control review, evidence-handling procedures and legal review are required before considering any real-world use.
