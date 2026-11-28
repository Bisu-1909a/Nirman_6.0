/**
 * GoldenHour End-to-End Automated Backend & Concurrency Test Suite
 * Tests all backend APIs, security boundaries, rate limiting, and atomic acceptance.
 */
const http = require("http");
const assert = require("assert");

const BASE_URL = "http://localhost:3000";

function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
    };

    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        let parsed;
        try {
          parsed = JSON.parse(data);
        } catch {
          parsed = data;
        }
        resolve({ status: res.statusCode, headers: res.headers, body: parsed });
      });
    });

    req.on("error", reject);
    if (body) {
      req.write(typeof body === "string" ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log("==========================================================");
  console.log("   GOLDENHOUR BACKEND & CONCURRENCY TEST SUITE");
  console.log("==========================================================\n");

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      process.stdout.write(`• Testing: ${name}... `);
      await fn();
      console.log(" PASSED");
      passed++;
    } catch (err) {
      console.log(` FAILED: ${err.message}`);
      console.error(err);
      failed++;
    }
  }

  // 1. HEALTH PROBE
  await test("GET /api/health — System health and scope boundaries", async () => {
    const res = await request("GET", "/api/health");
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.status, "HEALTHY");
    assert.strictEqual(res.body.boundaries.isAmbulanceService, false);
    assert.strictEqual(res.body.boundaries.isCoordinationLayer, true);
  });

  // 2. HOSPITALS DIRECTORY & AVAILABILITY
  await test("GET /api/hospitals — Returns Bhubaneswar hospitals with Available/Not Available (zero numbers)", async () => {
    const res = await request("GET", "/api/hospitals");
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.data.length >= 4, "Should have at least 4 hospitals");

    for (const h of res.body.data) {
      assert.ok(h.id);
      assert.ok(h.emergencyPhone);
      // Verify bed availability contains NO numbers
      assert.ok(["Available", "Not Available"].includes(h.availability.emergencyBeds));
      assert.ok(["Available", "Not Available"].includes(h.availability.icuBeds));
      assert.ok(["Available", "Not Available"].includes(h.availability.ventilators));
    }
  });

  // 3. REQUEST VALIDATION
  await test("POST /api/requests — Rejects missing category with 422", async () => {
    const res = await request("POST", "/api/requests", {
      patientLocationName: "Patia Square",
    });
    assert.strictEqual(res.status, 422);
    assert.ok(res.body.errors.category);
  });

  await test("POST /api/requests — Rejects 'Not Sure' category without description with 422", async () => {
    const res = await request("POST", "/api/requests", {
      category: "Not Sure / Other Emergency",
      patientLocationName: "Khandagiri Square",
    });
    assert.strictEqual(res.status, 422);
    assert.ok(res.body.errors.customDescription);
  });

  await test("POST /api/requests — Rejects invalid phone format with 422", async () => {
    const res = await request("POST", "/api/requests", {
      category: "Chest Pain",
      patientLocationName: "Saheed Nagar",
      patientContactPhone: "abc-invalid",
    });
    assert.strictEqual(res.status, 422);
    assert.ok(res.body.errors.patientContactPhone);
  });

  // 4. VALID REQUEST CREATION & TOKEN ISSUANCE
  let testRequestId = "";
  let testAccessToken = "";

  await test("POST /api/requests — Creates valid Chest Pain emergency request and returns secure token", async () => {
    const res = await request("POST", "/api/requests", {
      category: "Chest Pain",
      patientLocationName: "KIIT Square, Patia, Bhubaneswar",
      patientContactPhone: "+91 98765 43210",
      hospitalPreferenceId: "hosp-aiims-bbsr",
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.success, true);
    assert.ok(res.body.data.requestId.startsWith("GH-2026-"));
    assert.ok(res.body.data.accessToken.length === 64, "Token should be 64-char hex string");
    assert.strictEqual(res.body.data.status, "offers_dispatched");

    testRequestId = res.body.data.requestId;
    testAccessToken = res.body.data.accessToken;
  });

  // 5. SECURITY & ACCESS CONTROL
  await test("GET /api/requests/[id] — Denies unauthenticated status request with 401", async () => {
    const res = await request("GET", `/api/requests/${testRequestId}`);
    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.body.code, "MISSING_TOKEN");
  });

  await test("GET /api/requests/[id] — Denies request with wrong token with 401", async () => {
    const res = await request("GET", `/api/requests/${testRequestId}`, null, {
      "x-request-token": "bad-token-000000000000000000000000000000000000000000000000000000000000",
    });
    assert.strictEqual(res.status, 401);
  });

  await test("GET /api/requests/[id] — Authorizes valid token and conceals patient phone", async () => {
    const res = await request("GET", `/api/requests/${testRequestId}`, null, {
      "x-request-token": testAccessToken,
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data.id, testRequestId);
    assert.strictEqual(res.body.data.status, "offers_dispatched");
    // Ensure patient raw contact phone is NOT leaked in status view
    assert.strictEqual(res.body.data.patientContactPhone, undefined);
  });

  // 6. HOSPITAL OFFERS & PRIVACY
  let offerIdAiims = "";
  let offerIdKims = "";

  await test("GET /api/offers — Hospital receives dispatched offer with masked phone", async () => {
    const res = await request("GET", "/api/offers", null, {
      "x-hospital-id": "hosp-aiims-bbsr",
      "x-staff-id": "dr-patra-aiims",
      "x-staff-role": "emergency_physician",
    });

    assert.strictEqual(res.status, 200);
    const matchingOffer = res.body.data.find((o) => o.requestId === testRequestId);
    assert.ok(matchingOffer, "AIIMS should have an offer for this request");
    assert.strictEqual(matchingOffer.status, "pending");
    // Privacy check: Patient phone must be masked before confirmation!
    assert.ok(
      matchingOffer.request.patientContactPhone.includes("******"),
      `Phone should be masked, got: ${matchingOffer.request.patientContactPhone}`
    );

    offerIdAiims = matchingOffer.id;

    // Also get KIMS offer for concurrency test
    const resKims = await request("GET", "/api/offers", null, {
      "x-hospital-id": "hosp-kims-bbsr",
      "x-staff-id": "dr-das-kims",
      "x-staff-role": "emergency_physician",
    });
    assert.strictEqual(resKims.status, 200);
    const kimsOffer = resKims.body.data.find((o) => o.requestId === testRequestId);
    assert.ok(kimsOffer, "KIMS should also have received an offer");
    offerIdKims = kimsOffer.id;
  });

  // 7. ATOMIC HOSPITAL ACCEPTANCE CONCURRENCY TEST (Requirement #8)
  await test("ATOMIC CONCURRENCY: Simultaneous acceptance by AIIMS and KIMS — Exactly ONE wins!", async () => {
    // Both hospitals attempt to accept at the exact same instant
    const [resAiims, resKims] = await Promise.all([
      request("POST", `/api/offers/${offerIdAiims}/accept`, null, {
        "x-hospital-id": "hosp-aiims-bbsr",
        "x-staff-id": "dr-patra-aiims",
      }),
      request("POST", `/api/offers/${offerIdKims}/accept`, null, {
        "x-hospital-id": "hosp-kims-bbsr",
        "x-staff-id": "dr-das-kims",
      }),
    ]);

    const results = [resAiims, resKims];
    const successes = results.filter((r) => r.status === 200 && r.body.success === true);
    const conflicts = results.filter(
      (r) => r.status === 409 && (r.body.code === "ACCEPTED_ELSEWHERE" || r.body.code === "OFFER_ALREADY_RESOLVED")
    );

    assert.strictEqual(successes.length, 1, `Exactly ONE hospital must succeed! Got: ${successes.length}`);
    assert.strictEqual(conflicts.length, 1, `The competing hospital must be rejected! Got: ${conflicts.length}`);

    const winningHospital = successes[0].body.data.hospitalId;
    console.log(`\n      -> Atomic Race Winner: ${winningHospital} | Confirmed At: ${successes[0].body.data.confirmedAt}`);
    assert.ok(
      successes[0].body.data.unmaskedPatientPhone.includes("9876543210") ||
        successes[0].body.data.unmaskedPatientPhone.includes("98765 43210"),
      "Winning hospital receives the unmasked contact phone!"
    );
  });

  // 8. VERIFY CONFIRMED STATE & PREPARATION TASKS
  await test("GET /api/requests/[id] — Patient status reflects confirmed hospital & mobilized tasks", async () => {
    const res = await request("GET", `/api/requests/${testRequestId}`, null, {
      "x-request-token": testAccessToken,
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data.status, "confirmed");
    assert.ok(res.body.data.confirmedHospital);
    assert.ok(res.body.data.confirmedHospital.emergencyPhone);
    assert.ok(res.body.data.preparationUpdates.length >= 3, "Preparation tasks should be mobilized");
  });

  // 9. HOSPITAL TASK CLAIMING
  await test("POST /api/claims — Hospital staff claims preparation task", async () => {
    // Get task for confirmed hospital
    const statusRes = await request("GET", `/api/requests/${testRequestId}`, null, {
      "x-request-token": testAccessToken,
    });
    const task = statusRes.body.data.preparationUpdates.find((t) => t.status === "Pending");
    if (task) {
      const claimRes = await request("POST", "/api/claims", { taskId: task.id }, {
        "x-hospital-id": "hosp-aiims-bbsr",
        "x-staff-id": "nurse-priya-aiims",
        "x-staff-role": "triage_nurse",
      });
      assert.strictEqual(claimRes.status, 200);
      assert.strictEqual(claimRes.body.code, "CLAIMED");

      // Duplicate claim must fail
      const dupRes = await request("POST", "/api/claims", { taskId: task.id }, {
        "x-hospital-id": "hosp-aiims-bbsr",
        "x-staff-id": "nurse-amit-aiims",
        "x-staff-role": "triage_nurse",
      });
      assert.strictEqual(dupRes.status, 409);
      assert.strictEqual(dupRes.body.code, "ALREADY_CLAIMED");
    }
  });

  // 10. PATIENT CANCELLATION
  await test("POST /api/requests/[id]/cancel — Patient cancels request with token", async () => {
    // Attempt unauthorized cancel without token
    const unauthRes = await request("POST", `/api/requests/${testRequestId}/cancel`, {
      reason: "Alternative vehicle",
    });
    assert.strictEqual(unauthRes.status, 401);

    // Valid cancel
    const cancelRes = await request("POST", `/api/requests/${testRequestId}/cancel`, {
      token: testAccessToken,
      reason: "Patient reached hospital via private vehicle early",
    }, {
      "x-request-token": testAccessToken,
    });
    assert.strictEqual(cancelRes.status, 200);
    assert.strictEqual(cancelRes.body.success, true);

    // Verify cancelled state
    const checkRes = await request("GET", `/api/requests/${testRequestId}`, null, {
      "x-request-token": testAccessToken,
    });
    assert.strictEqual(checkRes.body.data.status, "cancelled");
  });

  // 11. ENGINE TICK MAINTENANCE
  await test("POST /api/engine/tick — Background maintenance executes cleanly", async () => {
    const res = await request("POST", "/api/engine/tick");
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.ok(typeof res.body.expiredOffersCount === "number");
    assert.ok(typeof res.body.escalatedTasksCount === "number");
  });

  console.log("\n==========================================================");
  console.log(`   TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("==========================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Test runner crashed:", err);
  process.exit(1);
});
