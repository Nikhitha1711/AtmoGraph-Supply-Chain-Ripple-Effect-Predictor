# AtmoGraph — Supply Chain Ripple Effect Predictor

## Current milestone — Week 2

You can also explore SEC-disclosed company relationships using the optional [SAMPOQ dataset mode](docs/sec-dataset.md).

The dashboard monitors English disruption news, matches named facilities and shows downstream exposure. The original eight-node fixture and the Week 1 API remain available. The monitoring graph adds Rotterdam and a synthetic demonstration lane. The current source, exact startup commands, review script, measured performance, test results and file inventory are in the [Week 2 progress report](docs/week-2.md).

The setup below records the Week 1 baseline. For Week 2, seed with a schema-capable account and run the monitoring backend with a write-capable application account. The dashboard now reads `/api/graph`. Default sample mode persists news under ignored `backend/.local/`.

## Week 1 baseline

AtmoGraph’s Week 1 milestone is a supply chain you can trace from a supplier to a market. The sample describes eight fictional electronics facilities across six countries, with nine directed shipping lanes. Each lane has a fixed baseline transit time in days. Later milestones can use these relationships to investigate how a disruption might travel downstream.

## 1. Run the local baseline

Start in the repository root in PowerShell. The initial development machine has Python 3.13.5, Node 22.17.0, npm 10.9.2 and Git 2.55.0. Team members can use Python 3.13 and Node 22.12 or newer on the Node 22 line to reproduce this setup.

**Once per checkout**, run these commands. The virtual environment and frontend dependencies are already installed in the original workspace.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.lock
npm.cmd --prefix frontend ci
```

`venv` creates a project-specific Python installation. Calling its interpreter directly also works when PowerShell script activation is restricted. The Python lockfile pins the installed packages. `npm ci` installs the frontend versions in `frontend/package-lock.json`. Direct Python dependency ranges are listed in `backend/requirements.txt`.

**Terminal A** starts the backend from the root.

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload
```

Uvicorn serves the FastAPI object called `app` in `backend/main.py`. The reload flag restarts the development server when Python code changes. With the default configuration, the backend reads the checked-in JSON fixture. Open the interactive API docs, expand `GET /api/network`, choose **Try it out**, then **Execute**. Find the entry with ID `SUP-02`. [Local API docs](http://127.0.0.1:8000/docs)

**Terminal B** starts the frontend from the same root.

```powershell
npm.cmd --prefix frontend run dev
```

Vite serves React and forwards requests starting with `/api` to FastAPI on port 8000. Open the dashboard, select **Formosa Circuits** and look for two outbound lanes. The database credentials stay in the backend process. Stop each server with Ctrl+C in its terminal. [Local dashboard](http://127.0.0.1:5173)

## 2. Follow one shipment through the code

| Open | What to look for |
| --- | --- |
| [Synthetic dataset](backend/data/network.json) | `SUP-02` is Formosa Circuits. The edge with source `SUP-02` and target `MFG-01` represents a one-day shipment to Meridian Works. Another edge connects the same supplier to Lotus Assembly in three days. |
| [Graph models](backend/network.py) | A facility has a stable ID, role, location and activity. A lane has a source ID, target ID and positive transit time. Validation rejects duplicate facility IDs, duplicate directed lanes and missing endpoints. |
| [FastAPI entry point](backend/main.py) | `GET /api/network` returns the source, nodes and edges. `GET /api/health` reports API liveness and the configured source. A successful network read exercises the selected data source. |
| [Database access](backend/database.py) | In Aura mode, one driver is shared across requests. A short-lived session reads the facilities and lanes and returns the same graph contract as the fixture. |
| [React dashboard](frontend/src/main.jsx) | React fetches the network, computes the overview metrics, and holds the selected facility ID. The details card and connected-lanes table use that same ID. |
| [Network diagram](frontend/src/NetworkMap.jsx) | React Flow places suppliers, factories, hubs and markets in four columns. Its arrows use the source and target IDs directly. Selecting a node highlights its connected lanes. |

**Try explaining the direction.** Formosa Circuits supplies Meridian Works, which ships to Lion City Hub. Following the arrows identifies downstream dependencies. To measure how long disruption would delay a shipment, the project will need additional observations and a prediction method in later weeks.

**Check the numbers.** The nine lanes total 35 baseline transit days. The dashboard displays an unweighted mean of 35 ÷ 9, rounded to **3.9 days per lane**. This figure describes the synthetic dataset. An end-to-end route has a different travel time.

## 3. Connect your development AuraDB

1. Use your team’s development instance, or create an AuraDB Free instance if your team approves a new one. Select an empty development database for the first seed. Save the generated credentials privately and wait for the instance to be running. [Create an instance](https://neo4j.com/docs/aura/getting-started/create-instance/) · [Connect to Aura](https://neo4j.com/docs/aura/getting-started/connect-instance/)
2. The original workspace sits in OneDrive. Keep credentials outside the synced project. Run the following in the PowerShell terminal you will use for seeding and running FastAPI.

```powershell
$privateFolder = Join-Path $env:LOCALAPPDATA 'AtmoGraph'
New-Item -ItemType Directory -Path $privateFolder -Force | Out-Null
$env:ATMOGRAPH_ENV_FILE = Join-Path $privateFolder 'aura.env'
if (!(Test-Path -LiteralPath $env:ATMOGRAPH_ENV_FILE)) {
    Copy-Item backend/.env.example $env:ATMOGRAPH_ENV_FILE
}
notepad $env:ATMOGRAPH_ENV_FILE
```

3. In the private file set `GRAPH_SOURCE=neo4j`. Enter the exact `NEO4J_URI`, `NEO4J_USERNAME`, `NEO4J_PASSWORD` and `NEO4J_DATABASE` from your instance. The driver expects Aura’s certificate-validated `neo4j+s://` URI. Keep credentials out of frontend files, Git, screenshots and chat. The template in Git contains placeholders. [Python driver connection guide](https://neo4j.com/docs/python-manual/current/connect/)
4. Stop Terminal A’s running API with Ctrl+C. In the terminal with the private file path set, run the seed command, then restart the API.

```powershell
.\.venv\Scripts\python.exe -m backend.seed
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload
```

The seed account needs permission to create the uniqueness constraint and write the dataset. The API only reads the graph, so a team-provided read-only user can be used after seeding. The schema constrains `AtmoGraphFacility.id` to be unique. The seed script passes rows as query parameters and uses `MERGE` to match or create facilities and lanes. Rerunning it updates matching sample records. The facility and lane writes share one transaction. [Seed implementation](backend/seed.py)

5. Connect the Aura **Query** tool to the same database. Run this Cypher query and inspect the two paths. The `->` follows outgoing shipments.

```cypher
MATCH path = (:AtmoGraphFacility {id: 'SUP-02'})-[:SHIPS_TO]->(factory)
RETURN path
```

6. Refresh the dashboard and verify the source reads **AuraDB · Synthetic data**. In a fresh development database, expect the same eight facilities and nine lanes. For a later PowerShell session, set `$env:ATMOGRAPH_ENV_FILE` to the same private path before starting the API. To return to the default sample setup, stop the API, clear that variable with `Remove-Item Env:ATMOGRAPH_ENV_FILE`, then restart.

## 4. Rehearse the review

| Day | Checkpoint | Demonstrate it |
| --- | --- | --- |
| 1 | Local setup and architecture | Start both services and show the JSON response in FastAPI’s docs. |
| 2 | Synthetic graph model | Explain facility IDs, lane direction and the units of transit time using one shipment. |
| 3 | Persistent graph | Seed Aura twice, rerun the Cypher query and confirm the counts are stable. |
| 4 | Static dashboard | Follow Formosa Circuits to both factories. Switch facilities and explain how the connected-lanes table changes. |
| 5 | Team handoff | Have a teammate reproduce the sample from a clean checkout and review the evidence in a pull request. |

The later roadmap puts news ingestion and NLP-linked graph updates in Week 2, GraphSAGE delay predictions in Week 3, and WebSockets, the 30/60/90-day timeline, testing and deployment in Week 4. Keep risk analytics and the disruption simulator on the project backlog until their data and behavior are defined.

## 5. Collaborate through GitHub

The initial project uses the `main` branch. For an empty team-approved GitHub repository, copy its HTTPS or SSH URL, replace the placeholder below and run these commands from the root. If your team already has commits on its remote, clone that repository and bring the foundation in on a feature branch for review. Use Git Credential Manager or SSH for authentication.

```powershell
git remote add origin <team-repository-url>
git push -u origin main
```

For each follow-up change, agree on a GitHub issue with a small acceptance check, update local `main`, then create a feature branch. For example, a teammate could add a second market and its inbound lane.

```powershell
git switch main
git pull --ff-only
git switch -c feat/second-market
# Edit the dataset, then run the checks below.
git add backend/data/network.json
git diff --staged
git commit -m "Add a second synthetic market and inbound lane"
git push -u origin feat/second-market
```

Open a pull request into `main`, link the issue, explain the graph change, include expected counts and ask a teammate to review it. Commit dependency lockfiles with dependency updates. Each teammate keeps their local environment file private. [GitHub review workflow](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/requesting-a-pull-request-review)

## 6. Run the Week 1 checks

With the two services running, open another PowerShell terminal in the repository root.

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/health
$network = Invoke-RestMethod http://127.0.0.1:5173/api/network
$network.source
$network.nodes.Count
$network.edges.Count
$network.edges | Where-Object source -eq 'SUP-02'
.\.venv\Scripts\python.exe -m pip check
npm.cmd --prefix frontend run build
git status --short
```

The first request checks that the API responds. The second passes through Vite’s proxy and reads graph data. Compare the returned counts with the dataset, then select Formosa Circuits in the browser and compare the lane table with the filtered API output. The build produces a local frontend bundle under `frontend/dist`.

| Symptom | Next check |
| --- | --- |
| Dashboard shows “Could not load the network” | Open the API docs on port 8000, execute the network endpoint and check Terminal A. Vite and FastAPI need to run together. |
| Aura read or seed fails | Confirm instance status, database name, connection URI, account permissions and the private file path in the API terminal. Check whether your company network allows the Aura connection. |
| Dashboard says “Local” after seeding | Restart FastAPI in the terminal that has `ATMOGRAPH_ENV_FILE` set. Existing process environment variables take precedence over file values. |
| A port is occupied | Check whether the existing server already serves AtmoGraph. Use its terminal to stop it before starting another copy. |
