# PortLens V3

A training simulator for port managers and equipment teams. All ships, operational events, rates and savings in the default shift are illustrative. Do not enter sensitive cargo information. This build must not be used for real port decisions.

## Run locally

Open this repository in VS Code. Use Node.js 22.13 or a later compatible version with npm. No Python server is required.

Run the following commands from the repository root. Execute the database creation step once on a fresh local database.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_closed_slayback.sql
npm run dev
```

Open the local address printed in the terminal. Keep development mode on your own machine. It uses one local preview identity. Run the simulation engine tests with `node --test tests/shift.test.mjs`.

## Try a shift

1. In Overview, review Kaveri at Berth A, confirm the plan and start unloading.
2. Advance the simulated clock. Report a crane fault in Cranes & berths, inspect the hold, mark the crane ready and resume the job as manager.
3. Use Trucks & gate to assign a truck and check its revised pickup window. Try switching between the gate and driver roles.
4. Compare a delay with the current forecast in Simulate. A preview changes nothing until applied.
5. Release the completed vessel after turnover. Check Visit history and Analytics for baseline comparisons. Avoided cost is a projection. Profit requires entered revenue and expenses.
6. Select a ship in Vessels and open 360° view. Drag to rotate. The orbit view uses WebGL when available and a simplified software renderer otherwise.

## Architecture and boundaries

- The managed private deployment supplies a trusted signed-in user identity, a worker and a D1 binding named DB. The app scopes shift data and event history by account. A generic static hosting service alone cannot run the API.
- The role dropdown simulates staff duties within one account. Separate staff authentication, authority-managed keys, external vessel positioning, equipment telemetry and a validated production optimizer are outside this demo.
- Operational records are stored in the shift database. Only private notes in the browser vault use the user's passphrase. Losing local browser data or the passphrase can make notes unrecoverable.
- The scheduler in `core/sim.js` evaluates candidate berth, crane and gate allocations with resource and timing constraints. It uses rules and search. The command box supports a short set of typed shortcuts.
- The manager panorama is illustrative. The orbit view uses geometric models, and the unloading view illustrates simulated operations. The site does not stream cameras from a live port.
- Do not commit local runtime state, environment files or access credentials.

## Demo profiles and 3D controls

Select **Demo login** or open `/?demo=1` on the same host. The hosted site still requires the authorized ChatGPT account. The displayed four-digit codes are public simulation examples. Selecting a tile fills both fields. Choose **Enter demo shift** to start and **Switch demo login** to change roles. Training profiles share a separate practice shift for this account and cannot access the notes vault in the demo UI.

Use **Port view** for the harbor or **Vessels → Aruna → 360° view** to focus a ship. Drag, rotate with the arrow buttons, zoom, hide labels or switch cameras. The 3D scene uses procedurally modeled vessels, lights, cranes and terminal structures with an illustrative skyline. Both rendering paths use the same geometry.

Run `node --test tests/shift.test.mjs tests/portview.test.mjs` for the workflow and rendering checks.
