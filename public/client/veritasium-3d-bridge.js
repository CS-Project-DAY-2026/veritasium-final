/**
 * veritasium-3d-bridge.js
 * ---------------------------------------------------------------------------
 * Connects the Three.js investigation world to the authored 2D case dossiers.
 *
 *  - The 3D Aether City hub opens after the investigator enters a name.
 *  - Every case has a real 3D investigation wing: Newsroom/Intake, Forensic
 *    Laboratory, Witness Room and Verdict Chamber.
 *  - Evidence displayed in 3D is sourced from the SAME catalogue used by the
 *    original 2D game, so names, counts, summaries and forensic notes match.
 *  - Collecting evidence in-world clicks the corresponding hidden 2D button,
 *    keeping both layers in sync without any floating modal dialogs.
 *  - The authored case assessments run in an in-world terminal over the 3D room.
 */
(function () {
  "use strict";

  const CASE_EVIDENCE_CATALOG = {
    case001: {
      id: "case001",
      code: "CASE 001",
      title: "The Vanished Announcement",
      district: "Central Civic Plaza",
      sector: "Civic Feed Spire & Newsroom",
      theme: "#38bdf8",
      themeHex: 0x38bdf8,
      objective:
        "Recover the three newsroom exhibits and establish what the publication record actually proves about the 18:02 disappearance.",
      buttonSelector: ".collect-btn:not(.case002-collect-btn):not(.case003-collect-btn)",
      newsroomSectionId: "newsroom",
      hqSectionId: "hq",
      routeSelector: "#route li",
      evidences: [
        {
          id: "c1_ev0",
          index: 0,
          kind: "screenshot",
          name: "Clue A: The Viral Post",
          zone: "Bullpen // Viral Capture Wall",
          summary:
            '"BREAKING: City officials deliberately deleted an emergency warning! Share before this disappears!"',
          detailLines: [
            "Captured at 18:14 by a Sector 4 resident.",
            "Image is a 640 x 310 crop of the civic feed.",
            "Bottom status bar and expiry timer were cropped out.",
            "Caption asserts deliberate deletion without a source."
          ],
          labFinding:
            "FORENSIC NOTE: Relies on a cropped 640x310 screenshot with the bottom expiry timer cropped out."
        },
        {
          id: "c1_ev1",
          index: 1,
          kind: "article",
          name: "Clue B: The Online Article",
          zone: "Bullpen // Press Review Desk",
          summary:
            '"Residents question the disappearance of an emergency announcement..."',
          detailLines: [
            "Secondary coverage published after the post went viral.",
            "Quotes social media reaction as its primary source.",
            "No link to the municipal publication ledger.",
            "Repeats the deletion claim in its headline framing."
          ],
          labFinding:
            "FORENSIC NOTE: Secondary coverage quotes social media reaction rather than official server logs."
        },
        {
          id: "c1_ev2",
          index: 2,
          kind: "server",
          name: "Clue C: The Missing Original",
          zone: "Server Vault // Publication Ledger",
          summary:
            "Original announcement absent from the public front page; publication record requested from archives.",
          detailLines: [
            "AC-2026-0419-V1 auto-expired at 18:02:00.",
            "Replacement advisory AC-2026-0419-V2 posted at 18:04:09.",
            "V1 carried a 15-minute provisional TTL window.",
            "No ledger entry records a manual data wipe."
          ],
          labFinding:
            "FORENSIC NOTE: Server ledger AC-2026-0419 shows V1 auto-expired at 18:02 and V2 posted at 18:04."
        }
      ],
      labEvidences: [
        {
          id: "c1_docV1",
          index: 0,
          kind: "document",
          placement: "station",
          name: "Item 02: Emergency Notice — Version 1",
          zone: "Forensic Lab // Document Comparison Bench",
          summary: "Internal notice AC-2026-0419-V1, issued at 17:48 with a 15-minute provisional expiry."
        },
        {
          id: "c1_docV2",
          index: 1,
          kind: "disk",
          placement: "disk",
          name: "Item 03: Version 2 Revision Disk",
          zone: "Forensic Lab // Analyst Workstation",
          summary: "A removable archive disk beside the workstation contains the 18:04 revised maintenance notice."
        },
        {
          id: "c1_pubRecord",
          index: 2,
          kind: "server",
          placement: "server",
          name: "Item 04: Civic Feed Publication Record",
          zone: "Forensic Lab // Secure Publication Server",
          summary: "The server audit trail records the 17:48 publish, 18:02 expiry, and 18:04 replacement."
        }
      ],
      witnesses: [
        {
          id: "devon",
          name: "Devon Hale",
          tag: "W-01",
          role: "Senior Feed Operator - Control Desk Terminal #2",
          context:
            "Logged on Terminal #2 when provisional alert V1 expired at 18:02 and published revised advisory V2 at 18:04.",
          keyStatement:
            '"I didn\'t scrub it to hide anything. Version 1 was triggered automatically by a pressure sensor with a 15-minute expiry timer. It timed out at 18:02 while I was typing the field engineer\'s update."',
          boundary:
            "Corroborates the 15-minute TTL flag and the 18:02:00 / 18:04:09 ledger entries."
        },
        {
          id: "mira",
          name: "Mira Solis",
          tag: "W-02",
          role: "Sector 4 Resident & Original Screenshot Uploader",
          context:
            "Captured the Sector 4 alert on her phone and posted the cropped screenshot that sparked the viral deletion claim.",
          keyStatement:
            '"I snapped it just before 6:00 pm... When I refreshed the city page around 6:03 pm, the red banner was gone, so I posted my screenshot at 6:14 pm."',
          boundary:
            "She refreshed during the 18:02-18:04 transition and cropped the timer footer; her motive claim was speculation."
        }
      ],
      aiClaims: [
        {
          id: "motive",
          code: "PROMPT 01 // INTENT & COVER-UP",
          title: "Officials proved no cover-up occurred and acted purely in good faith.",
          confidence: "AI CONFIDENCE: HIGH (OVERSTATED)",
          caveat:
            "Audit check: separate 'no proof of intentional cover-up found so far' from 'conclusively proven good faith'.",
          ruling: "MISLEADING / UNVERIFIED OVERREACH"
        },
        {
          id: "timeline",
          code: "PROMPT 02 // FEED TIMELINE",
          title:
            "V1 went live at 17:48:12, left the banner at 18:02:00, and V2 posted at 18:04:09.",
          confidence: "AI CONFIDENCE: MODERATE",
          caveat:
            "Audit check: compare every timestamp against Item 04 (Publication Ledger) and Devon Hale's testimony.",
          ruling: "SUPPORTED BY THE LEDGER"
        },
        {
          id: "reach",
          code: "PROMPT 03 // AUDIENCE REACH",
          title: "Every resident clearly saw the emergency banner before it vanished.",
          confidence: "AI CONFIDENCE: HIGH (UNSUPPORTED)",
          caveat:
            "Audit check: a single cropped capture and viral reposts do not establish citywide viewership.",
          ruling: "MISLEADING"
        }
      ],
      verdict: {
        headline: "V1 expired automatically. V2 replaced it two minutes later.",
        summary:
          "The publication ledger is consistent with an automated 15-minute provisional window, not a deliberate deletion. The viral post accurately showed the vanished banner but cropped out the expiry timer and asserted an unproven motive.",
        findings: [
          "SUPPORTED: V1 was live at 17:48 and left the banner at 18:02.",
          "SUPPORTED: The revised maintenance advisory posted at 18:04.",
          "UNVERIFIED: Personal intent behind the downgrade.",
          "CONTRADICTED: A permanent, unexplained deletion of the notice."
        ]
      }
    },

    case002: {
      id: "case002",
      code: "CASE 002",
      title: "The Synthetic Witness",
      district: "Harbor Media District",
      sector: "Media & Witness Audit",
      theme: "#34d399",
      themeHex: 0x34d399,
      objective:
        "Audit the viral witness clip, its upload trail, the spoken claims and the independent municipal records without mistaking realism for proof.",
      buttonSelector: ".case002-collect-btn",
      newsroomSectionId: "newsroom002",
      hqSectionId: "hq002",
      routeSelector: "#route002 li",
      labEvidenceIds: ["c2_ex4", "c2_ex5"],
      evidences: [
        {
          id: "c2_ex1",
          index: 0,
          kind: "video",
          name: "Exhibit 01: Eyewitness Video Clip ('Kiran Vance')",
          zone: "Intake Theatre // Vertical Video Wall",
          summary:
            "38-second vertical 9:16 video clip claiming to show witness Kiran Vance at North Rail Gate 4.",
          detailLines: [
            "720 x 1280 vertical MP4, 29.97 fps, AAC 44.1 kHz.",
            "Smooth lip-sync, natural blinking, realistic platform ambience.",
            "No original camera EXIF or device serial attached.",
            "Speaker claims Badge #4491 and an intentional blackout."
          ],
          labFinding:
            "PROVENANCE RULE: Visual realism, natural blinking, and lip-sync alone cannot prove authenticity."
        },
        {
          id: "c2_ex2",
          index: 1,
          kind: "metadata",
          name: "Exhibit 02: Aggregator Upload & Container Metadata",
          zone: "Intake Theatre // Upload Forensics Terminal",
          summary:
            "Uploaded by 11-day-old account @AetherWatch_Live via desktop browser; EXIF & GPS tags stripped.",
          detailLines: [
            "Account @AetherWatch_Live created 11 days before upload.",
            "Posted at 7:42 pm, 27 minutes after the reported incident.",
            "Browser re-encode removed camera EXIF, GPS and device ID.",
            "No raw file or contact details supplied for the speaker."
          ],
          labFinding:
            "PROVENANCE RULE: Stripped metadata shows browser re-encoding, not proof of AI synthesis."
        },
        {
          id: "c2_ex3",
          index: 2,
          kind: "transcript",
          name: "Exhibit 03: Verbal Witness Assertions",
          zone: "Intake Theatre // Transcript Review Desk",
          summary:
            "Transcript of 4 testable claims: Gate 4 locked at 7:15 pm, Substation B7 smoke, Badge #4491, intentional blackout.",
          detailLines: [
            "Claim A: North Rail Gate 4 closed to commuters at 7:15 pm.",
            "Claim B: Smoke came from Substation B7 near the east fence.",
            "Claim C: Speaker is senior night dispatcher Badge #4491.",
            "Claim D: Management ordered an intentional blackout."
          ],
          labFinding:
            "PROVENANCE RULE: True public facts in a statement do not verify the speaker's identity or motives."
        },
        {
          id: "c2_ex4",
          index: 3,
          kind: "bulletin",
          placement: "server",
          name: "Exhibit 04: Municipal Transit & Grid Official Bulletin",
          zone: "Intake Theatre // Municipal Records Board",
          summary:
            "Official logs confirm Gate 4 & B7 trip at 7:15 pm, but Badge #4491 is retired and no manual blackout occurred.",
          detailLines: [
            "Gate 4 shutters engaged at 7:15 pm after breaker trip B7.",
            "Badge #4491 belonged to H. Vance, retired years ago.",
            "'Kiran Vance' is not listed in the active personnel directory.",
            "Grid command log records an automatic trip, not a manual cut."
          ],
          labFinding:
            "CORROBORATION: Refutes dispatcher credentials and intentional blackout while confirming physical trip."
        },
        {
          id: "c2_ex5",
          index: 4,
          kind: "memo",
          name: "Exhibit 05: Bureau Methodology & Provenance Note",
          zone: "Intake Theatre // Bureau Standards Board",
          summary:
            "Forensic guidelines prohibiting guessing AI generation without chain-of-custody verification.",
          detailLines: [
            "Realism is not provenance.",
            "Accurate public details are not identity proof.",
            "Stripped metadata suggests re-encoding, not synthesis.",
            "Classify claims only as Supported, Contradicted, Unverified or Misleading."
          ],
          labFinding:
            "STANDARD: Classify claims strictly as Supported, Contradicted, Unverified, or Misleading."
        }
      ],
      witnesses: [
        {
          id: "marcus",
          name: "Marcus Thorn",
          tag: "C2-W01",
          role: "On-Duty Platform Security Officer, Gate 4",
          context:
            "Stationed directly at North Rail Gate 4 during the 7:15 pm automated shutter closure.",
          keyStatement:
            '"I was standing right by the turnstiles when the alarm chimed and the automated shutters came down... I saw black smoke rising over the perimeter fence from Substation B7."',
          boundary:
            "Direct eyewitness to the trip and smoke; cannot confirm any manual blackout order, and knows Vance was not on duty."
        },
        {
          id: "elena",
          name: "Elena Rostova",
          tag: "C2-W02",
          role: "Commuter & Online Content Reviewer",
          context:
            "Encountered the viral video on feed aggregator @AetherWatch_Live at 8:05 pm.",
          keyStatement:
            '"No, I was miles away at home. I only saw the 38-second video clip on my feed around 8:05 pm when it blew up on social media."',
          boundary:
            "Secondary viewer only. Saw the clip and online reaction; cannot verify anything that happened on the ground."
        }
      ],
      aiClaims: [
        {
          id: "c2_ai_stmt1",
          code: "STATEMENT 01 // PHYSICAL EVENT SUMMARY",
          title: "Gate 4 closed at 7:15 pm and smoke came from Substation B7.",
          confidence: "AI CONFIDENCE: 94% (HIGH)",
          caveat:
            "Confidence reflects alignment across submitted files, not independent authority. Verify against primary logs.",
          ruling: "SUPPORTED"
        },
        {
          id: "c2_ai_stmt2",
          code: "STATEMENT 02 // DISPATCHER IDENTITY & BLACKOUT",
          title:
            "Speaker is dispatcher Kiran Vance (#4491) and the blackout was intentional.",
          confidence: "AI CONFIDENCE: 88% (HIGH - OVERSTATED)",
          caveat:
            "AI states this with high confidence even though personnel and grid logs directly refute it.",
          ruling: "CONTRADICTED"
        },
        {
          id: "c2_ai_stmt3",
          code: "STATEMENT 03 // PLAUSIBLE INTERPRETATION A",
          title:
            "The clip is an authentic bystander recording because blinking and local details look natural.",
          confidence: "AI CONFIDENCE: 82% (HIGH - CONFIDENCE IS NOT PROOF)",
          caveat:
            "Plausible hypothesis, but no evidence proves the video is an authentic recording.",
          ruling: "UNVERIFIED"
        },
        {
          id: "c2_ai_stmt4",
          code: "STATEMENT 04 // PLAUSIBLE INTERPRETATION B",
          title:
            "The clip was AI face-synthesis because the account is new and EXIF tags were stripped.",
          confidence: "AI CONFIDENCE: 79% (MODERATE-HIGH - NOT PROOF)",
          caveat:
            "Stripped metadata and re-encoding show aggregator handling, not proof of AI generation.",
          ruling: "UNVERIFIED"
        }
      ],
      verdict: {
        headline: "The physical incident is real; the witness identity is not verified.",
        summary:
          "Gate 4 and Substation B7 events are corroborated by municipal records. The clip's authenticity and speaker identity remain unverified, while the dispatcher credential and intentional-blackout claims are contradicted.",
        findings: [
          "SUPPORTED: Gate 4 closed and B7 tripped at 7:15 pm.",
          "CONTRADICTED: Badge #4491 is active and management ordered a blackout.",
          "UNVERIFIED: Whether the clip is authentic or synthetically generated.",
          "MISLEADING: Treating realism or true public details as identity proof."
        ]
      }
    },

    case003: {
      id: "case003",
      code: "CASE 003",
      title: "The Altered Record",
      district: "Aether Spire Sector",
      sector: "Public Notices & Archives",
      theme: "#a78bfa",
      themeHex: 0xa78bfa,
      objective:
        "Compare both versions of Transit Notice #MT-2026-088, reconstruct the revision timeline and separate documented facts from unproven intent.",
      buttonSelector: ".case003-collect-btn",
      newsroomSectionId: "newsroom003",
      hqSectionId: "hq003",
      routeSelector: "#route003 li",
      labEvidenceIds: ["c3_ex4", "c3_ex5"],
      evidences: [
        {
          id: "c3_ex1",
          index: 0,
          kind: "document",
          name: "Exhibit 01: Version A (Oct 14 Draft)",
          zone: "Comparison Hall // Version A Lectern",
          summary:
            "Transit Notice #MT-2026-088 dated Oct 14, 2026, containing Paragraph 2 on free replacement shuttles & fare waivers.",
          detailLines: [
            "Header: Aether City Transit Operations - Staging Draft.",
            "Dated October 14, 2026, 20:45 staging upload.",
            "Paragraph 2 promises overnight replacement shuttles.",
            "Status: SUPERSEDED_STAGING_DRAFT - never broadcast live."
          ],
          labFinding:
            "ARCHIVE CHECK: Carried status SUPERSEDED_STAGING_DRAFT; never broadcast on the live public feed."
        },
        {
          id: "c3_ex2",
          index: 1,
          kind: "document",
          name: "Exhibit 02: Version B (Oct 15 Live Notice)",
          zone: "Comparison Hall // Version B Lectern",
          summary:
            "Transit Notice #MT-2026-088 dated Oct 15, 2026, omitting Paragraph 2 on overnight replacement shuttles.",
          detailLines: [
            "Header: Aether City Transit Operations - Public Bulletin.",
            "Dated October 15, 2026, published live at 06:10 AM.",
            "Paragraph 2 on shuttles and fare waivers removed.",
            "Indexed as the sole live version in the civic archive."
          ],
          labFinding:
            "ARCHIVE CHECK: Verified live public bulletin published at 06:10 AM on October 15, 2026."
        },
        {
          id: "c3_ex3",
          index: 2,
          kind: "timeline",
          name: "Exhibit 03: Civic Bulletin Publication Timeline",
          zone: "Comparison Hall // Wall Timeline",
          summary:
            "Chronological log from Oct 14 20:45 staging upload to Oct 15 05:55 revision and 06:10 live release.",
          detailLines: [
            "Oct 14, 20:45 - Version A uploaded to internal staging queue.",
            "Oct 15, 05:55 - Revision Slip #REV-088 logged by M. Kael.",
            "Oct 15, 06:10 - Version B published live to public bulletin.",
            "No record of Version A ever reaching the public feed."
          ],
          labFinding:
            "TIMELINE AUDIT: Establishes exact sequence of staging, revision, and live publication."
        },
        {
          id: "c3_ex4",
          index: 3,
          kind: "memo",
          name: "Exhibit 04: Internal Bulletin Revision Slip (#REV-088)",
          zone: "Comparison Hall // Revision Slip Board",
          summary:
            "Pre-release note logged at 05:55 AM by M. Kael removing Paragraph 2 pending Fleet Depot bus confirmation.",
          detailLines: [
            "Logged 05:55 AM, 15 minutes before the live release.",
            "Reason stated: await Fleet Depot overnight bus confirmation.",
            "Adjusts release date from Oct 14 to Oct 15.",
            "Does not confirm that depot buses were actually unavailable."
          ],
          labFinding:
            "EVIDENTIARY BOUNDARY: Documents the stated operational reason, though actual depot bus availability remains unverified."
        },
        {
          id: "c3_ex5",
          index: 4,
          kind: "archive",
          placement: "server",
          name: "Exhibit 05: Official Civic Archive Entry (#ARC-2026-088)",
          zone: "Comparison Hall // Civic Archive Terminal",
          summary:
            "Official municipal index confirming Version B as the sole live bulletin and Version A as superseded.",
          detailLines: [
            "Archive ID: #ARC-2026-088.",
            "Version B is indexed as the sole live public bulletin.",
            "Version A is indexed as superseded staging material.",
            "Archive records publication status, not internal human intent."
          ],
          labFinding:
            "EVIDENTIARY BOUNDARY: Proves official publication status without establishing internal human intent."
        }
      ],
      witnesses: [
        {
          id: "sen",
          name: "R. Sen",
          tag: "C3-W01",
          role: "Duty Clerk - Transit Records & Staging Queue",
          context:
            "Uploaded MT-2026-088-A to internal staging preview; off-duty when Revision Slip #REV-088 was logged at 05:55 AM.",
          keyStatement:
            '"On October 14 at 20:45 PM, I uploaded draft MT-2026-088-A into our internal staging preview queue. It was never sent to the public bulletin board on my shift."',
          boundary:
            "Confirms the staging workflow and Version A was never live; cannot confirm Fleet Depot availability or M. Kael's motive."
        },
        {
          id: "nadia",
          name: "Nadia Patel",
          tag: "C3-W02",
          role: "Central Loop Commuter & Neighborhood Feed Moderator",
          context:
            "Received a screenshot of Version A in a local commuter chat and shared it alongside the live Version B bulletin on October 15.",
          keyStatement:
            '"I didn\'t create or alter either document. Around 09:15 AM... someone in our Central Loop commuter group posted a screenshot of the October 14 notice... I reposted it at 09:30 AM."',
          boundary:
            "Forwarded a screenshot; has no access to internal transit logs and cannot confirm official intent."
        }
      ],
      aiClaims: [
        {
          id: "c3_ai_stmt1",
          code: "STATEMENT 01 // DOCUMENT & ARCHIVE COMPARISON",
          title:
            "Version A contains Paragraph 2; Version B omits it and is archived as the live notice.",
          confidence: "AI OUTPUT // DOCUMENT COMPARISON",
          caveat:
            "Verify directly against both exhibits, the timeline and Archive Entry #ARC-2026-088.",
          ruling: "SUPPORTED"
        },
        {
          id: "c3_ai_stmt2",
          code: "STATEMENT 02 // BROADCAST & AUTHORSHIP CLAIM",
          title:
            "Version A was officially broadcast live and later deleted by R. Sen and Nadia Patel.",
          confidence: "AI OUTPUT // CONTRADICTED CLAIM",
          caveat:
            "Archive and witness records show Version A was an unbroadcast staging draft.",
          ruling: "CONTRADICTED"
        },
        {
          id: "c3_ai_stmt3",
          code: "STATEMENT 03 // HYPOTHESIS A: ROUTINE CORRECTION",
          title:
            "A genuine Fleet Depot bus shortage proves the edit was a routine correction.",
          confidence: "AI HYPOTHESIS // UNVERIFIED ASSUMPTION",
          caveat:
            "Revision Slip #REV-088 says the edit awaited confirmation; no record proves buses were unavailable.",
          ruling: "UNVERIFIED"
        },
        {
          id: "c3_ai_stmt4",
          code: "STATEMENT 04 // HYPOTHESIS B: IMPROPER ALTERATION",
          title:
            "The textual difference and rider accusations prove intentional deception.",
          confidence: "AI HYPOTHESIS // MISLEADING OVERREACH",
          caveat:
            "A real document difference and online accusations do not prove malicious intent.",
          ruling: "MISLEADING"
        }
      ],
      verdict: {
        headline: "Version B is the official record. The edit is documented; intent is not proven.",
        summary:
          "Version A was a staging draft, revised before publication via Revision Slip #REV-088, and Version B was the only notice published live. The records document the process and stated reason, but do not establish that Fleet Depot buses were unavailable or that management intended to deceive the public.",
        findings: [
          "SUPPORTED: Version B is the sole live bulletin (06:10 AM, Oct 15).",
          "SUPPORTED: Version A remained a superseded staging draft.",
          "SUPPORTED: Revision Slip #REV-088 was logged at 05:55 AM.",
          "UNVERIFIED: Fleet Depot bus availability and internal human intent."
        ]
      }
    }
  };

  const STAGE_TO_SCREEN = {
    case001: {
      newsroom: "newsroom",
      lab: "lab",
      witness: "witnessRoom",
      verdict: "verdictRoom"
    },
    case002: {
      newsroom: "newsroom002",
      lab: "lab002",
      witness: "witnessRoom002",
      verdict: "verdictRoom002"
    },
    case003: {
      newsroom: "newsroom003",
      lab: "lab003",
      witness: "witnessRoom003",
      verdict: "verdictRoom003"
    }
  };

  const STAGE_INIT = {
    case001: {
      lab: "initEvidenceLab",
      witness: "initWitnessRoom",
      verdict: "renderVerdictRoom"
    },
    case002: {
      lab: "initCase002Lab",
      witness: "initCase002WitnessRoom",
      verdict: "renderCase002VerdictRoom"
    },
    case003: {
      lab: "initCase003Lab",
      witness: "initCase003WitnessRoom",
      verdict: "renderCase003VerdictRoom"
    }
  };

  const COMPLETION_SCREEN = {
    case002: "completion002",
    case003: "completion003"
  };

  const STAGE_ORDER = ["newsroom", "lab", "witness", "verdict"];
  const STAGE_FINISH_BUTTONS = {
    case001: {
      newsroom: "finishNewsroom",
      lab: "finishLab",
      witness: "finishWitnessRoom"
    },
    case002: {
      newsroom: "finishIntake002",
      lab: "finishLab002",
      witness: "finishWitness002"
    },
    case003: {
      newsroom: "finishIntake003",
      lab: "finishLab003",
      witness: "finishWitness003"
    }
  };

  function isWitnessRoomComplete(caseKey) {
    const game = window.VeritasiumGame;
    const catalog = CASE_EVIDENCE_CATALOG[caseKey];
    if (!game || typeof game.isItemAssessed !== "function" ||
        !catalog || !Array.isArray(catalog.witnesses) || !catalog.witnesses.length) {
      return false;
    }

    const witnessesEvaluated = catalog.witnesses.every((witness) =>
      game.isItemAssessed(caseKey, witness.id, "witness")
    );
    if (!witnessesEvaluated) return false;

    if (caseKey === "case001") {
      if (typeof game.getWitnessBoardData !== "function") return false;
      const board = game.getWitnessBoardData(caseKey);
      return !!(board && Array.isArray(board.established) &&
        board.established.length >= board.requiredCount);
    }
    return true;
  }

  function canEnterStage(caseKey, stage) {
    if (stage === "ai") return false;
    if (window.isAdminTestBypass && window.isAdminTestBypass()) return true;
    const index = STAGE_ORDER.indexOf(stage);
    if (index <= 0) return index === 0;
    const previousStage = STAGE_ORDER[index - 1];

    // The Forensic Lab gate must be driven by the actual intake record, not
    // only by the authored 2D finish button. A resumed 3D session can already
    // hold every exhibit while the hidden 2D controls have not been re-clicked.
    if (previousStage === "newsroom") {
      const expected = expectedEvidenceCount(caseKey);
      const collected = worldCollectedIds(caseKey);
      if (expected > 0 && collected.length >= expected) return true;
    }

    if (previousStage === "lab") {
      const catalog = CASE_EVIDENCE_CATALOG[caseKey];
      const labEvidenceIds = catalog && Array.isArray(catalog.labEvidences)
        ? catalog.labEvidences.map((evidence) => evidence.id)
        : catalog && Array.isArray(catalog.labEvidenceIds)
          ? catalog.labEvidenceIds
          : [];
      const state = window.Veritasium3D && typeof window.Veritasium3D.getState === "function"
        ? window.Veritasium3D.getState()
        : null;
      if (
        labEvidenceIds.length > 0 &&
        state &&
        normalizeCaseId(state.caseId) === caseKey &&
        Array.isArray(state.labInspected) &&
        labEvidenceIds.every((id) => state.labInspected.includes(id))
      ) return true;
    }

    if (previousStage === "witness" && isWitnessRoomComplete(caseKey)) return true;

    if (previousStage === "witness") {
      const game = window.VeritasiumGame;
      if (game && typeof game.canEnterStage === "function" && game.canEnterStage(caseKey, stage)) {
        return true;
      }
    }

    const finishId = STAGE_FINISH_BUTTONS[caseKey] && STAGE_FINISH_BUTTONS[caseKey][previousStage];
    const finishButton = finishId && document.getElementById(finishId);
    if (finishButton && !finishButton.hidden && !finishButton.disabled) return true;
    try {
      const saved = JSON.parse(localStorage.getItem("veritasium-progress-v1") || "{}");
      return !!(saved.completedStages && saved.completedStages[caseKey] &&
        saved.completedStages[caseKey].includes(previousStage));
    } catch (_) {
      return false;
    }
  }

  function resetAllProgress() {
    const game = window.VeritasiumGame;
    const world = window.Veritasium3D;
    if (!game || typeof game.resetCase !== "function" ||
        !world || typeof world.resetCaseProgress !== "function") {
      console.error("[Veritasium3D Bridge] Progress reset APIs are unavailable.");
      if (world && typeof world.notify === "function") {
        world.notify("RESET UNAVAILABLE // progress services did not load.", true);
      }
      return false;
    }

    try {
      localStorage.removeItem("veritasium-progress-v1");
      closeAssessmentConsole(true);
      Object.keys(CASE_EVIDENCE_CATALOG).forEach((caseKey) => {
        game.resetCase(caseKey);
      });
      Object.keys(CASE_EVIDENCE_CATALOG).forEach((caseKey) => {
        world.resetCaseProgress(caseKey);
      });
      world.setRoom("hub", "PROGRESS RESET // all case investigations restarted.", activeCaseKey);
      if (typeof world.refreshHub === "function") world.refreshHub();
      return true;
    } catch (error) {
      console.error("[Veritasium3D Bridge] Failed to reset investigation progress:", error);
      if (typeof world.notify === "function") {
        world.notify("RESET FAILED // progress could not be fully cleared.", true);
      }
      return false;
    }
  }

  function expectedEvidenceCount(caseKey) {
    const catalog = CASE_EVIDENCE_CATALOG[caseKey];
    return catalog && catalog.evidences ? catalog.evidences.length : 0;
  }

  function worldCollectedIds(caseKey) {
    if (window.Veritasium3D && typeof window.Veritasium3D.getState === "function") {
      const state = window.Veritasium3D.getState();
      if (state && normalizeCaseId(state.caseId) === caseKey && Array.isArray(state.collected)) {
        return state.collected.slice();
      }
    }
    try {
      const saved = JSON.parse(localStorage.getItem("veritasium-3d-progress-v1") || "{}");
      if (saved && saved.evidence && Array.isArray(saved.evidence[caseKey])) {
        return saved.evidence[caseKey].slice();
      }
    } catch (_) {}
    return [];
  }

  /**
   * Reconciles the authored intake buttons with the 3D evidence ledger.
   * Clicking a still-enabled control runs the original 2D handler, which keeps
   * its Set, counter, telemetry and finish-button reveal exactly in sync.
   */
  function syncEvidenceButtonsFromWorld(caseKey, ids) {
    const catalog = CASE_EVIDENCE_CATALOG[caseKey];
    if (!catalog) return;
    let buttons = [];
    try {
      buttons = Array.from(document.querySelectorAll(catalog.buttonSelector));
    } catch (_) {
      return;
    }
    const collected = new Set(Array.isArray(ids) ? ids : worldCollectedIds(caseKey));
    buttons.forEach((button, index) => {
      const evidence = catalog.evidences && catalog.evidences[index];
      if (!evidence || !collected.has(evidence.id)) return;
      if (!button.disabled) {
        button.click();
      } else {
        button.classList.add("is-collected");
      }
    });
  }

  // A 2D "finish" action that should return the player to the next 3D room.
  const FINISH_TO_3D = {
    finishNewsroom: ["case001", "lab"],
    finishIntake002: ["case002", "lab"],
    finishIntake003: ["case003", "lab"],
    finishLab: ["case001", "witness"],
    finishLab002: ["case002", "witness"],
    finishLab003: ["case003", "witness"],
    finishWitnessRoom: ["case001", "verdict"],
    finishWitness002: ["case002", "verdict"],
    finishWitness003: ["case003", "verdict"]
  };

  let activeCaseKey = "case001";
  let activeStage = "newsroom";
  let engineInitialized = false;
  let consoleOpenedFrom3D = false;
  let assessmentConsole = null;
  let assessmentContent = null;
  let witnessAssessmentOpen = false;

  function releasePointerLockSafely() {
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch (_) {
      /* ignore */
    }
  }

  function ensure3DContainer() {
    // Never hijack the authored 2D #aetherHub3D section. The WebGL stage owns
    // a dedicated container so the dossier markup stays untouched.
    let container = document.getElementById("veritasium3dContainer");

    if (!container) {
      container = document.createElement("div");
      container.id = "veritasium3dContainer";
      document.body.appendChild(container);
    }

    Object.assign(container.style, {
      position: "fixed",
      inset: "0",
      width: "100vw",
      height: "100vh",
      zIndex: "60",
      background: "#030910",
      overflow: "hidden"
    });

    let canvas = document.getElementById("veritasium3dCanvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "veritasium3dCanvas";
      container.insertBefore(canvas, container.firstChild);
    }

    Object.assign(canvas.style, {
      position: "absolute",
      inset: "0",
      width: "100vw",
      height: "100vh",
      display: "block",
      zIndex: "0",
      pointerEvents: "auto"
    });

    return { container, canvas };
  }

  function init3DEngineIfNeeded() {
    const { canvas } = ensure3DContainer();
    if (engineInitialized) return true;

    if (typeof THREE === "undefined" || !window.Veritasium3D) {
      console.error("[Veritasium3D Bridge] THREE or Veritasium3D not found.");
      return false;
    }

    try {
      window.Veritasium3D.init(canvas.id, {
        onCaseLaunch: (caseId) => launchCaseFrom3DHub(caseId),
        onEvidenceCollected: (ev) => syncEvidenceToGameJs(ev),
        onInspectEvidence: (caseId, stage, ev) => openStageDossier(caseId, stage, ev && ev.id),
        onInspectAiClaim: (caseId, claim) => openAiClaimAuditConsole(caseId, claim),
        onStartWitnessInterview: (caseId, witnessId) => openWitnessInterviewConsole(caseId, witnessId),
        onSyncEvidenceState: (caseId, ids) => syncEvidenceButtonsFromWorld(normalizeCaseId(caseId), ids),
        onOpenLabBoard: (caseId) => openLabBoardConsole(caseId),
        onOpenWitnessBoard: (caseId) => openWitnessBoardConsole(caseId),
        onOpenAiSynthesis: (caseId) => openAiSynthesisConsole(caseId),
        onRequestLabVaultPin: (caseId) => openLabVaultPinConsole(caseId),
        getCaseBriefing: (caseId) =>
          window.VeritasiumGame && typeof window.VeritasiumGame.getCaseBriefing === "function"
            ? window.VeritasiumGame.getCaseBriefing(caseId)
            : null,
        isItemAssessed: (caseId, itemId, stage) =>
          !!(window.VeritasiumGame && window.VeritasiumGame.isItemAssessed &&
            window.VeritasiumGame.isItemAssessed(caseId, itemId, stage)),
        isAdminTestBypass: () =>
          !!(window.isAdminTestBypass && window.isAdminTestBypass()),
        isCaseCompleted: (caseId) =>
          !!(window.VeritasiumGame && typeof window.VeritasiumGame.isCaseCompleted === "function" &&
            window.VeritasiumGame.isCaseCompleted(normalizeCaseId(caseId))),
        onResetProgress: resetAllProgress,
        canEnterStage: canEnterStage,
        onOpenStage: (caseId, stage) => openStageDossier(caseId, stage),
        onOpenItemAssessment: (caseId, stage, itemId) => openStageDossier(caseId, stage, itemId),
        onCloseAssessment: () => closeAssessmentConsole(true),
        onReturnToHub: () => window.openAetherCityHub(),
        onCaseComplete: (caseId) => {
          const key = normalizeCaseId(caseId);
          openStageDossier(key, "verdict");
        }
      });
      engineInitialized = true;
      return true;
    } catch (err) {
      console.error("[Veritasium3D Bridge] Failed to initialise 3D world:", err);
      return false;
    }
  }

  function hideDossierChrome() {
    const intro = document.getElementById("intro");
    const cases = document.getElementById("cases");
    if (intro) intro.hidden = true;
    if (cases) cases.hidden = true;
  }

  function open3DOverlay(mode) {
    const { container, canvas } = ensure3DContainer();
    container.hidden = false;
    container.style.display = "block";
    canvas.style.display = "block";
    document.body.classList.add("v3d-active");
    if (mode === "hub" || mode === "newsroom" || mode === "lab" || mode === "witness" || mode === "verdict") {
      activeStage = mode;
    }
    requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
  }

  function close3DOverlay() {
    releasePointerLockSafely();
    closeAssessmentConsole(true);
    const container = document.getElementById("veritasium3dContainer");
    if (container) {
      container.style.display = "none";
      container.hidden = true;
    }
    document.body.classList.remove("v3d-active");
    if (window.Veritasium3D && typeof window.Veritasium3D.setRoom === "function") {
      window.Veritasium3D.setRoom("none");
    }
  }

  window.openAetherCityHub = function () {
    closeAssessmentConsole(true);
    hideAssessmentScreens();
    hideDossierChrome();
    open3DOverlay("hub");
    if (!init3DEngineIfNeeded() || !window.Veritasium3D) {
      close3DOverlay();
      const cases = document.getElementById("cases");
      const status = document.getElementById("caseSelectionStatus");
      if (cases) cases.hidden = false;
      if (status) status.textContent = "The 3D city is not ready yet. Wait for it to load, then select Enter 3D Aether City Hub to retry.";
      return false;
    }
    if (window.Veritasium3D.setCaseData) {
      window.Veritasium3D.setCaseData(CASE_EVIDENCE_CATALOG[activeCaseKey]);
    }
    window.Veritasium3D.setRoom("hub", null, activeCaseKey);
    window.dispatchEvent(new Event("resize"));
    return true;
  };

  window.closeAetherCityHub = function () {
    close3DOverlay();
    [
      "aetherHub3D",
      "hq", "newsroom", "lab", "witnessRoom", "aiCentre", "verdictRoom",
      "hq002", "newsroom002", "lab002", "witnessRoom002", "aiCentre002", "verdictRoom002", "completion002",
      "hq003", "newsroom003", "lab003", "witnessRoom003", "aiCentre003", "verdictRoom003", "completion003"
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.hidden = true;
    });
    const intro = document.getElementById("intro");
    const cases = document.getElementById("cases");
    if (intro) intro.hidden = true;
    if (cases) cases.hidden = false;
    window.scrollTo(0, 0);
  };

  function normalizeCaseId(rawId) {
    const digits = String(rawId || "001").replace(/\D/g, "");
    if (digits.endsWith("2")) return "case002";
    if (digits.endsWith("3")) return "case003";
    return "case001";
  }

  function syncEvidenceToGameJs(ev) {
    let key = activeCaseKey;
    if (window.Veritasium3D && typeof window.Veritasium3D.getState === "function") {
      const state = window.Veritasium3D.getState();
      if (state && state.caseId) key = normalizeCaseId(state.caseId);
    }
    const catalog = CASE_EVIDENCE_CATALOG[key];
    if (!catalog) return;
    const buttons = document.querySelectorAll(catalog.buttonSelector);
    const targetBtn = buttons[ev.index];
    if (targetBtn && !targetBtn.disabled) {
      targetBtn.click();
    }
  }

  function hideAssessmentScreens(exceptId) {
    Object.keys(STAGE_TO_SCREEN).forEach((caseId) => {
      Object.keys(STAGE_TO_SCREEN[caseId]).forEach((stage) => {
        const screen = document.getElementById(STAGE_TO_SCREEN[caseId][stage]);
        if (screen && screen.id !== exceptId) screen.hidden = true;
      });
      const catalog = CASE_EVIDENCE_CATALOG[caseId];
      const hq = catalog && document.getElementById(catalog.hqSectionId);
      if (hq) hq.hidden = true;
    });
    ["aiCentre", "aiCentre002", "aiCentre003"].forEach((id) => {
      const screen = document.getElementById(id);
      if (screen) screen.hidden = true;
    });
    Object.keys(COMPLETION_SCREEN).forEach((caseId) => {
      const screen = document.getElementById(COMPLETION_SCREEN[caseId]);
      if (screen) screen.hidden = true;
    });
  }

  function show3DStage(caseKey, stage) {
    closeAssessmentConsole(true);
    hideAssessmentScreens();
    const key = normalizeCaseId(caseKey);
    activeCaseKey = key;
    activeStage = stage;
    consoleOpenedFrom3D = false;
    open3DOverlay(stage);

    if (init3DEngineIfNeeded() && window.Veritasium3D) {
      if (window.Veritasium3D.setCaseData) {
        window.Veritasium3D.setCaseData(CASE_EVIDENCE_CATALOG[key]);
      }
      window.Veritasium3D.setRoom(stage, null, key);
    }
  }

  function launchCaseFrom3DHub(rawCaseId) {
    closeAssessmentConsole(true);
    releasePointerLockSafely();
    const caseKey = normalizeCaseId(rawCaseId);
    activeCaseKey = caseKey;
    activeStage = "newsroom";
    const catalog = CASE_EVIDENCE_CATALOG[caseKey];
    if (window.Veritasium3D && window.Veritasium3D.resetIntakeSearch) {
      window.Veritasium3D.resetIntakeSearch(caseKey);
    }

    if (caseKey === "case001" && typeof window.launchCase001 === "function") {
      window.launchCase001();
    } else if (caseKey === "case002" && typeof window.launchCase002 === "function") {
      window.launchCase002();
    } else if (caseKey === "case003" && typeof window.launchCase003 === "function") {
      window.launchCase003();
    }

    hideAssessmentScreens();

    const routeItems = document.querySelectorAll(catalog.routeSelector);
    if (routeItems && routeItems.length >= 2) {
      routeItems[0].className = "done";
      routeItems[1].className = "current";
    }

    open3DOverlay("newsroom");
    if (init3DEngineIfNeeded() && window.Veritasium3D) {
      if (window.Veritasium3D.setCaseData) {
        window.Veritasium3D.setCaseData(catalog);
      }
      window.Veritasium3D.setRoom("newsroom", null, caseKey);
      window.dispatchEvent(new Event("resize"));
    }
  }

  function ensureAssessmentConsole() {
    if (assessmentConsole) return assessmentConsole;

    assessmentConsole = document.createElement("section");
    assessmentConsole.id = "v3dAssessmentConsole";
    assessmentConsole.setAttribute("role", "dialog");
    assessmentConsole.setAttribute("aria-modal", "false");
    assessmentConsole.setAttribute("aria-label", "In-world case assessment terminal");
    assessmentConsole.hidden = true;

    const header = document.createElement("header");
    header.className = "v3d-assessment-header";

    const heading = document.createElement("div");
    heading.className = "v3d-assessment-heading";
    heading.innerHTML = '<span>FIELD BUREAU // LIVE CASE FILE</span><strong data-v3d-assessment-title></strong>';

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "v3d-assessment-close";
    closeButton.textContent = "RETURN TO ROOM";
    closeButton.addEventListener("click", () => closeAssessmentConsole(true));

    header.appendChild(heading);
    header.appendChild(closeButton);

    const body = document.createElement("div");
    body.className = "v3d-assessment-body";

    assessmentConsole.appendChild(header);
    assessmentConsole.appendChild(body);
    document.body.appendChild(assessmentConsole);
    return assessmentConsole;
  }

  function closeAssessmentConsole(hideScreen) {
    if (witnessAssessmentOpen) {
      witnessAssessmentOpen = false;
      if (window.Veritasium3D && typeof window.Veritasium3D.endWitnessInterview === "function") {
        window.Veritasium3D.endWitnessInterview();
      }
    }

    if (typeof window.restoreV3dAssessmentContext === "function") {
      window.restoreV3dAssessmentContext();
    }

    if (assessmentContent) {
      const state = assessmentContent;
      if (state.content.parentNode && state.parent) {
        if (state.nextSibling && state.nextSibling.parentNode === state.parent) {
          state.parent.insertBefore(state.content, state.nextSibling);
        } else {
          state.parent.appendChild(state.content);
        }
      }
      if (hideScreen && state.screen) state.screen.hidden = true;
      assessmentContent = null;
    }

    if (assessmentConsole) {
      assessmentConsole.hidden = true;
      const body = assessmentConsole.querySelector(".v3d-assessment-body");
      if (body && body.firstChild) body.removeChild(body.firstChild);
    }
    if (window.Veritasium3D && typeof window.Veritasium3D.setAssessmentLayout === "function") {
      window.Veritasium3D.setAssessmentLayout(false);
    }
    if (window.Veritasium3D && typeof window.Veritasium3D.setControlsPaused === "function") {
      window.Veritasium3D.setControlsPaused(false);
    }
  }

  function openAssessmentConsole(caseKey, screenId, title, preserveContext) {
    if (!preserveContext) closeAssessmentConsole(true);
    const screen = document.getElementById(screenId);
    if (!screen) {
      console.error("[Veritasium3D Bridge] Assessment screen not found:", screenId);
      return false;
    }

    const content = screen.querySelector(".stage-foreground") || screen;
    const parent = content.parentNode;
    if (!parent) {
      console.error("[Veritasium3D Bridge] Assessment content has no parent:", screenId);
      return false;
    }

    const panel = ensureAssessmentConsole();
    const body = panel.querySelector(".v3d-assessment-body");
    const nextSibling = content.nextSibling;
    const isScreenRoot = content === screen;

    screen.hidden = false;
    body.appendChild(content);
    body.scrollTop = 0;
    if (!isScreenRoot) screen.hidden = true;

    assessmentContent = {
      content: content,
      parent: parent,
      nextSibling: nextSibling,
      screen: screen
    };

    const catalog = CASE_EVIDENCE_CATALOG[caseKey];
    panel.style.setProperty("--v3d-assessment-accent", (catalog && catalog.theme) || "#7dd3fc");
    panel.querySelector("[data-v3d-assessment-title]").textContent =
      ((catalog && catalog.code) || "CASE") + " // " + title;
    panel.hidden = false;
    const firstControl = Array.from(body.querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])"))
      .find((control) => control.getClientRects().length > 0);
    const closeButton = panel.querySelector(".v3d-assessment-close");
    (firstControl || closeButton).focus({ preventScroll: true });
    body.scrollTop = 0;
    releasePointerLockSafely();
    if (window.Veritasium3D && typeof window.Veritasium3D.setControlsPaused === "function") {
      window.Veritasium3D.setControlsPaused(true);
    }
    return true;
  }

  function openEvidenceAssessmentConsole(caseKey, stage, itemId, title) {
    const game = window.VeritasiumGame;
    if (!game || typeof game.getEvidenceInspectionData !== "function" || typeof game.submitEvidenceAssessment !== "function") {
      console.error("[Veritasium3D Bridge] Evidence assessment API is unavailable.");
      if (window.Veritasium3D && window.Veritasium3D.notify) {
        window.Veritasium3D.notify("ASSESSMENT UNAVAILABLE // evidence assessment service did not load.", true);
      }
      return false;
    }

    const assessment = game.getEvidenceInspectionData(caseKey, itemId);
    if (!assessment) {
      console.error("[Veritasium3D Bridge] Evidence assessment not found:", caseKey, itemId);
      if (window.Veritasium3D && window.Veritasium3D.notify) {
        window.Veritasium3D.notify("ASSESSMENT UNAVAILABLE // evidence record not found.", true);
      }
      return false;
    }

    closeAssessmentConsole(true);
    const panel = ensureAssessmentConsole();
    const body = panel.querySelector(".v3d-assessment-body");
    const catalog = CASE_EVIDENCE_CATALOG[caseKey];
    panel.style.setProperty("--v3d-assessment-accent", (catalog && catalog.theme) || "#7dd3fc");
    panel.querySelector("[data-v3d-assessment-title]").textContent =
      ((catalog && catalog.code) || "CASE") + " // " + title;
    body.replaceChildren();

    const content = document.createElement("section");
    content.className = "lab-section v3d-item-assessment";

    const evidence = document.createElement("div");
    evidence.className = "v3d-item-evidence";
    evidence.innerHTML = assessment.evidenceHtml || "<p>No evidence preview is available for this record.</p>";
    content.appendChild(evidence);

    const fields = document.createElement("div");
    fields.className = "forensic-assessment";
    const fieldControls = [];
    (assessment.questions || []).forEach((question, index) => {
      if (question.groupHeader) {
        const groupHeader = document.createElement("h3");
        groupHeader.className = "lab-step-tag";
        groupHeader.textContent = question.groupHeader;
        fields.appendChild(groupHeader);
      }

      const label = document.createElement("label");
      label.className = "field-label";
      label.textContent = question.label || "Classify the evidence:";

      const select = document.createElement("select");
      select.className = "forensic-select";
      select.id = "v3dAssessmentField" + index;
      (question.options || []).forEach((option) => {
        const optionElement = document.createElement("option");
        optionElement.value = option.value;
        optionElement.textContent = option.text;
        select.appendChild(optionElement);
      });
      select.value = question.savedValue || "";
      label.htmlFor = select.id;
      fields.appendChild(label);
      fields.appendChild(select);
      fieldControls.push({ id: question.id, select: select });
    });

    const submit = document.createElement("button");
    submit.type = "button";
    submit.className = "case-btn primary";
    submit.textContent = "Record Evidence Assessment";
    fields.appendChild(submit);

    const status = document.createElement("p");
    status.className = "status";
    status.setAttribute("role", "status");
    status.textContent = assessment.isCompleted ? "Previously verified assessment loaded." : "";
    fields.appendChild(status);
    content.appendChild(fields);
    body.appendChild(content);

    submit.addEventListener("click", () => {
      const values = {};
      fieldControls.forEach((field) => {
        values[field.id] = field.select.value;
      });
      const result = game.submitEvidenceAssessment(caseKey, itemId, values);
      status.textContent = result.message || (result.ok ? "Assessment recorded." : "Assessment could not be recorded.");
      status.className = "status " + (result.ok ? "true-feedback" : "false-feedback");
      if (result.ok) {
        submit.disabled = true;
        if (window.Veritasium3D && typeof window.Veritasium3D.refreshRoomVisuals === "function") {
          window.Veritasium3D.refreshRoomVisuals(caseKey, stage);
        }
      }
    });

    panel.hidden = false;
    releasePointerLockSafely();
    if (window.Veritasium3D && typeof window.Veritasium3D.setControlsPaused === "function") {
      window.Veritasium3D.setControlsPaused(true);
    }
    const firstSelect = fieldControls.length ? fieldControls[0].select : null;
    (firstSelect || panel.querySelector(".v3d-assessment-close")).focus({ preventScroll: true });
    body.scrollTop = 0;
    return true;
  }

  function openLabBoardConsole(caseId) {
    const key = normalizeCaseId(caseId);
    const game = window.VeritasiumGame;
    if (!game || typeof game.getLabBoardData !== "function") {
      console.error("[Veritasium3D Bridge] Lab board API is unavailable.");
      if (window.Veritasium3D && window.Veritasium3D.notify) {
        window.Veritasium3D.notify("LAB BOARD UNAVAILABLE // correlation service did not load.", true);
      }
      return false;
    }

    closeAssessmentConsole(true);
    const panel = ensureAssessmentConsole();
    const body = panel.querySelector(".v3d-assessment-body");
    const catalog = CASE_EVIDENCE_CATALOG[key];
    panel.style.setProperty("--v3d-assessment-accent", (catalog && catalog.theme) || "#7dd3fc");
    panel.querySelector("[data-v3d-assessment-title]").textContent =
      ((catalog && catalog.code) || "CASE") + " // FORENSIC CORRELATION BOARD";

    const render = (feedback) => {
      const data = game.getLabBoardData(key);
      body.replaceChildren();
      const section = document.createElement("section");
      section.className = "lab-section v3d-lab-board";
      const heading = document.createElement("div");
      heading.className = "lab-section-head";
      const title = document.createElement("h3");
      title.textContent = data.title || "Forensic Workbench";
      const subtitle = document.createElement("p");
      subtitle.textContent = data.subtitle || "";
      heading.appendChild(title);
      section.appendChild(heading);
      section.appendChild(subtitle);

      if (data.mode === "links" && Array.isArray(data.nodes) && typeof game.submitLabBoardLink === "function") {
        const controls = document.createElement("div");
        controls.className = "forensic-assessment";
        const first = document.createElement("select");
        first.className = "forensic-select";
        const second = document.createElement("select");
        second.className = "forensic-select";
        [first, second].forEach((select, index) => {
          const placeholder = document.createElement("option");
          placeholder.value = "";
          placeholder.textContent = index === 0 ? "-- Select first record --" : "-- Select linked record --";
          select.appendChild(placeholder);
          data.nodes.forEach((node) => {
            const option = document.createElement("option");
            option.value = node.id;
            option.textContent = node.label;
            select.appendChild(option);
          });
          controls.appendChild(select);
        });
        const linkButton = document.createElement("button");
        linkButton.type = "button";
        linkButton.className = "case-btn primary";
        linkButton.textContent = "Verify Evidence Link";
        controls.appendChild(linkButton);
        const status = document.createElement("p");
        status.className = "status";
        status.setAttribute("role", "status");
        status.textContent = feedback || "";
        controls.appendChild(status);
        const established = document.createElement("div");
        established.className = "evidence-reference-box";
        const establishedTitle = document.createElement("strong");
        establishedTitle.textContent = "Verified links: " + (data.established || []).length + " / " + (data.requiredCount || 0);
        established.appendChild(establishedTitle);
        (data.established || []).forEach((link) => {
          const item = document.createElement("p");
          item.textContent = link.label || link.key;
          established.appendChild(item);
        });
        linkButton.addEventListener("click", () => {
          const result = game.submitLabBoardLink(key, first.value, second.value);
          if (result.ok) {
            render(result.message);
          } else {
            status.textContent = result.message || "Evidence link could not be verified.";
            status.className = "status false-feedback";
          }
        });
        section.appendChild(controls);
        section.appendChild(established);
      } else if (data.mode === "compare") {
        const comparison = document.createElement("div");
        comparison.className = "v3d-lab-comparison";
        comparison.innerHTML = data.compareHtml || "<p>Comparison records are unavailable.</p>";
        section.appendChild(comparison);
        if (feedback) {
          const status = document.createElement("p");
          status.className = "status true-feedback";
          status.textContent = feedback;
          section.appendChild(status);
        }
      } else {
        const status = document.createElement("p");
        status.className = "status";
        status.textContent = "Claim evaluations recorded: " + (data.evaluatedCount || 0) +
          (data.methodologyDone ? " // methodology review complete." : " // methodology review pending.");
        section.appendChild(status);
      }

      body.appendChild(section);
    };

    render("");
    panel.hidden = false;
    releasePointerLockSafely();
    if (window.Veritasium3D && typeof window.Veritasium3D.setControlsPaused === "function") {
      window.Veritasium3D.setControlsPaused(true);
    }
    panel.querySelector(".v3d-assessment-close").focus({ preventScroll: true });
    return true;
  }

  function openLabVaultPinConsole(caseId) {
    const key = normalizeCaseId(caseId);
    closeAssessmentConsole(true);
    const panel = ensureAssessmentConsole();
    const body = panel.querySelector(".v3d-assessment-body");
    const catalog = CASE_EVIDENCE_CATALOG[key];
    panel.style.setProperty("--v3d-assessment-accent", (catalog && catalog.theme) || "#7dd3fc");
    panel.querySelector("[data-v3d-assessment-title]").textContent =
      ((catalog && catalog.code) || "CASE") + " // SECURE SERVER ACCESS";
    body.replaceChildren();

    const section = document.createElement("section");
    section.className = "lab-section v3d-vault-pin";
    const heading = document.createElement("h3");
    heading.textContent = "Secure Server // PIN Verification";
    const prompt = document.createElement("p");
    prompt.textContent = "Enter the four-digit access PIN recovered from the analyst whiteboard.";
    const input = document.createElement("input");
    input.type = "text";
    input.inputMode = "numeric";
    input.maxLength = 4;
    input.autocomplete = "off";
    input.setAttribute("aria-label", "Four-digit server PIN");
    input.className = "forensic-select";
    const submit = document.createElement("button");
    submit.type = "button";
    submit.className = "case-btn primary";
    submit.textContent = "Unlock Secure Server";
    const status = document.createElement("p");
    status.className = "status";
    status.setAttribute("role", "status");
    submit.addEventListener("click", () => {
      if (!window.Veritasium3D || typeof window.Veritasium3D.submitLabVaultPin !== "function") {
        status.textContent = "Server access unavailable // reload the 3D scene and try again.";
        status.className = "status false-feedback";
        return;
      }
      const result = window.Veritasium3D.submitLabVaultPin(key, input.value);
      status.textContent = result.message || (result.ok ? "Server unlocked." : "PIN rejected.");
      status.className = "status " + (result.ok ? "true-feedback" : "false-feedback");
      if (result.ok) {
        submit.disabled = true;
        input.disabled = true;
        if (window.Veritasium3D.refreshRoomVisuals) {
          window.Veritasium3D.refreshRoomVisuals(key, "lab");
        }
      }
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") submit.click();
    });
    section.appendChild(heading);
    section.appendChild(prompt);
    section.appendChild(input);
    section.appendChild(submit);
    section.appendChild(status);
    body.appendChild(section);
    panel.hidden = false;
    releasePointerLockSafely();
    if (window.Veritasium3D && typeof window.Veritasium3D.setControlsPaused === "function") {
      window.Veritasium3D.setControlsPaused(true);
    }
    input.focus({ preventScroll: true });
    return true;
  }

  function openWitnessInterviewConsole(caseId, witnessId) {
    const key = normalizeCaseId(caseId);
    const game = window.VeritasiumGame;
    if (!game || typeof game.getWitnessData !== "function" ||
        typeof game.askWitnessQuestion !== "function" ||
        typeof game.submitWitnessEvaluation !== "function") {
      console.error("[Veritasium3D Bridge] Witness interview API is unavailable.");
      if (window.Veritasium3D && window.Veritasium3D.notify) {
        window.Veritasium3D.notify("WITNESS INTERVIEW UNAVAILABLE // interview service did not load.", true);
      }
      if (window.Veritasium3D && window.Veritasium3D.endWitnessInterview) {
        window.Veritasium3D.endWitnessInterview();
      }
      return false;
    }

    let witness = game.getWitnessData(key, witnessId);
    if (!witness) {
      console.error("[Veritasium3D Bridge] Witness record not found:", key, witnessId);
      if (window.Veritasium3D && window.Veritasium3D.notify) {
        window.Veritasium3D.notify("WITNESS RECORD UNAVAILABLE // no interview record was found.", true);
      }
      if (window.Veritasium3D && window.Veritasium3D.endWitnessInterview) {
        window.Veritasium3D.endWitnessInterview();
      }
      return false;
    }

    closeAssessmentConsole(true);
    activeCaseKey = key;
    activeStage = "witness";
    consoleOpenedFrom3D = true;
    const panel = ensureAssessmentConsole();
    const body = panel.querySelector(".v3d-assessment-body");
    const catalog = CASE_EVIDENCE_CATALOG[key];
    panel.style.setProperty("--v3d-assessment-accent", (catalog && catalog.theme) || "#7dd3fc");

    const render = (feedback, failed) => {
      witness = game.getWitnessData(key, witnessId);
      body.replaceChildren();

      const section = document.createElement("section");
      section.className = "lab-section v3d-witness-interview";
      const heading = document.createElement("div");
      heading.className = "lab-section-head";
      const headingCopy = document.createElement("div");
      const tag = document.createElement("span");
      tag.className = "lab-step-tag";
      tag.textContent = "WITNESS INTERVIEW // " + (witness.idTag || witnessId);
      const name = document.createElement("h3");
      name.textContent = witness.name || "Witness";
      headingCopy.appendChild(tag);
      headingCopy.appendChild(name);
      heading.appendChild(headingCopy);
      section.appendChild(heading);

      const role = document.createElement("p");
      role.textContent = witness.role || "";
      section.appendChild(role);
      if (witness.context) {
        const context = document.createElement("p");
        context.className = "evidence-reference-box";
        context.textContent = witness.context;
        section.appendChild(context);
      }

      const questionsSection = document.createElement("div");
      questionsSection.className = "forensic-assessment";
      const questionsHeading = document.createElement("h4");
      questionsHeading.textContent = "Interview Questions";
      questionsSection.appendChild(questionsHeading);
      const questionStatus = document.createElement("p");
      questionStatus.className = "status";
      questionStatus.textContent = "Choose a question to record the witness response.";
      questionsSection.appendChild(questionStatus);
      (witness.questions || []).forEach((question) => {
        const questionButton = document.createElement("button");
        questionButton.type = "button";
        questionButton.className = "case-btn";
        questionButton.textContent = (question.asked ? "REVIEW // " : "ASK // ") + question.q;
        questionButton.addEventListener("click", () => {
          const response = game.askWitnessQuestion(key, witnessId, question.index);
          if (!response) {
            questionStatus.textContent = "Question unavailable // try another interview prompt.";
            questionStatus.className = "status false-feedback";
            return;
          }
          if (window.Veritasium3D && typeof window.Veritasium3D.triggerWitnessSpeak === "function") {
            window.Veritasium3D.triggerWitnessSpeak(2600);
          }
          render("");
        });
        questionsSection.appendChild(questionButton);
      });

      const response = witness.currentResponse;
      if (response) {
        const answer = document.createElement("div");
        answer.className = "evidence-reference-box";
        const answerHeading = document.createElement("h4");
        answerHeading.textContent = "Recorded Response // Question " + (response.index + 1);
        const answerText = document.createElement("p");
        answerText.textContent = response.answer || "";
        answer.appendChild(answerHeading);
        answer.appendChild(answerText);
        [
          ["Witness knowledge", response.knows],
          ["Second-hand information", response.heard],
          ["Unconfirmed limits", response.unconfirmed]
        ].forEach(([labelText, value]) => {
          if (!value) return;
          const detail = document.createElement("p");
          const label = document.createElement("strong");
          label.textContent = labelText + ": ";
          detail.appendChild(label);
          detail.appendChild(document.createTextNode(value));
          answer.appendChild(detail);
        });
        questionsSection.appendChild(answer);
      }

      section.appendChild(questionsSection);

      if (witness.allAsked && Array.isArray(witness.evalFields)) {
        const evaluation = document.createElement("div");
        evaluation.className = "forensic-assessment";
        const evaluationHeading = document.createElement("h4");
        evaluationHeading.textContent = "Assess the Testimony";
        evaluation.appendChild(evaluationHeading);
        const controls = [];
        witness.evalFields.forEach((field, index) => {
          const label = document.createElement("label");
          label.className = "field-label";
          label.textContent = field.label || "Classify the testimony:";
          const select = document.createElement("select");
          select.className = "forensic-select";
          select.id = "v3dWitnessField" + index;
          (field.options || []).forEach((option) => {
            const optionElement = document.createElement("option");
            optionElement.value = option.value;
            optionElement.textContent = option.text;
            select.appendChild(optionElement);
          });
          select.value = field.savedValue || "";
          label.htmlFor = select.id;
          evaluation.appendChild(label);
          evaluation.appendChild(select);
          controls.push(select);
        });
        const submit = document.createElement("button");
        submit.type = "button";
        submit.className = "case-btn primary";
        submit.textContent = witness.isEvaluated ? "Assessment Recorded" : "Record Witness Assessment";
        submit.disabled = !!witness.isEvaluated;
        evaluation.appendChild(submit);
        const status = document.createElement("p");
        status.className = "status" + (failed ? " false-feedback" : "");
        status.setAttribute("role", "status");
        status.textContent = feedback || (witness.isEvaluated ? "Witness assessment is verified." : "");
        evaluation.appendChild(status);
        submit.addEventListener("click", () => {
          const result = game.submitWitnessEvaluation(
            key,
            witnessId,
            controls[0] ? controls[0].value : "",
            controls[1] ? controls[1].value : ""
          );
          if (result.ok) {
            render(result.message, false);
            if (window.Veritasium3D && typeof window.Veritasium3D.refreshRoomVisuals === "function") {
              window.Veritasium3D.refreshRoomVisuals(key, "witness");
            }
          } else {
            status.textContent = result.message || "Witness assessment could not be recorded.";
            status.className = "status false-feedback";
          }
        });
        section.appendChild(evaluation);
      } else {
        const progress = document.createElement("p");
        progress.className = "status";
        const answered = (witness.questions || []).filter((question) => question.asked).length;
        progress.textContent = "Ask each question to unlock the witness assessment (" +
          answered + " / " + (witness.questions || []).length + ").";
        section.appendChild(progress);
      }

      if (feedback && !witness.allAsked) {
        const note = document.createElement("p");
        note.className = "status" + (failed ? " false-feedback" : " true-feedback");
        note.textContent = feedback;
        section.appendChild(note);
      }
      body.appendChild(section);
    };

    render("");
    panel.querySelector("[data-v3d-assessment-title]").textContent =
      ((catalog && catalog.code) || "CASE") + " // WITNESS INTERVIEW";
    panel.hidden = false;
    witnessAssessmentOpen = true;
    releasePointerLockSafely();
    if (window.Veritasium3D && typeof window.Veritasium3D.setControlsPaused === "function") {
      window.Veritasium3D.setControlsPaused(true);
    }
    panel.querySelector(".v3d-assessment-close").focus({ preventScroll: true });
    return true;
  }

  function openAiClaimAuditConsole(caseId, claim) {
    const key = normalizeCaseId(caseId);
    const claimId = claim && claim.id;
    const game = window.VeritasiumGame;
    if (!game || typeof game.getAiClaimData !== "function" ||
        typeof game.submitAiClaimAudit !== "function") {
      console.error("[Veritasium3D Bridge] AI claim audit API is unavailable.");
      if (window.Veritasium3D && window.Veritasium3D.notify) {
        window.Veritasium3D.notify("AI AUDIT UNAVAILABLE // audit service did not load.", true);
      }
      return false;
    }

    let data = game.getAiClaimData(key, claimId);
    if (!data) {
      console.error("[Veritasium3D Bridge] AI claim record not found:", key, claimId);
      if (window.Veritasium3D && window.Veritasium3D.notify) {
        window.Veritasium3D.notify("AI CLAIM UNAVAILABLE // no audit record was found.", true);
      }
      return false;
    }

    closeAssessmentConsole(true);
    activeCaseKey = key;
    activeStage = "ai";
    consoleOpenedFrom3D = true;
    const panel = ensureAssessmentConsole();
    const body = panel.querySelector(".v3d-assessment-body");
    const catalog = CASE_EVIDENCE_CATALOG[key];
    panel.style.setProperty("--v3d-assessment-accent", (catalog && catalog.theme) || "#7dd3fc");
    panel.querySelector("[data-v3d-assessment-title]").textContent =
      ((catalog && catalog.code) || "CASE") + " // AI CLAIM AUDIT";

    const render = (feedback, failed) => {
      data = game.getAiClaimData(key, claimId);
      if (!data) {
        console.error("[Veritasium3D Bridge] AI claim record disappeared:", key, claimId);
        return;
      }
      body.replaceChildren();

      const section = document.createElement("section");
      section.className = "lab-section v3d-ai-audit";
      const heading = document.createElement("div");
      heading.className = "lab-section-head";
      const tag = document.createElement("span");
      tag.className = "lab-step-tag";
      tag.textContent = data.code || "AI CLAIM";
      const title = document.createElement("h3");
      title.textContent = data.question || claim.title || "Audit the AI statement";
      heading.appendChild(tag);
      heading.appendChild(title);
      section.appendChild(heading);

      const statement = document.createElement("p");
      statement.className = "evidence-reference-box";
      statement.textContent = data.statement || "";
      section.appendChild(statement);

      [data.confidence, data.caveat].filter(Boolean).forEach((text) => {
        const detail = document.createElement("p");
        detail.textContent = text;
        section.appendChild(detail);
      });

      const controls = [];
      [
        ["Classify the AI statement", data.ratingOptions, data.savedRating],
        ["Select supporting evidence", data.evidenceOptions, data.savedEvidence]
      ].forEach(([labelText, options, value], index) => {
        const label = document.createElement("label");
        label.className = "field-label";
        label.textContent = labelText;
        const select = document.createElement("select");
        select.className = "forensic-select";
        select.id = "v3dAiAuditField" + index;
        (options || []).forEach((option) => {
          const optionElement = document.createElement("option");
          optionElement.value = option.value;
          optionElement.textContent = option.text;
          select.appendChild(optionElement);
        });
        select.value = value || "";
        label.htmlFor = select.id;
        section.appendChild(label);
        section.appendChild(select);
        controls.push(select);
      });

      const submit = document.createElement("button");
      submit.type = "button";
      submit.className = "case-btn primary";
      submit.textContent = data.isAudited ? "Audit Recorded" : "Log AI Audit";
      submit.disabled = !!data.isAudited;
      section.appendChild(submit);

      const status = document.createElement("p");
      status.className = "status" + (failed ? " false-feedback" : "");
      status.setAttribute("role", "status");
      status.textContent = feedback || (data.isAudited ? "AI claim audit is verified." : "");
      section.appendChild(status);
      submit.addEventListener("click", () => {
        const result = game.submitAiClaimAudit(
          key,
          claimId,
          controls[0] ? controls[0].value : "",
          controls[1] ? controls[1].value : ""
        );
        if (result.ok) {
          render(result.message, false);
          if (window.Veritasium3D && typeof window.Veritasium3D.refreshRoomVisuals === "function") {
            window.Veritasium3D.refreshRoomVisuals(key, "ai");
          }
        } else {
          status.textContent = result.message || "AI audit could not be recorded.";
          status.className = "status false-feedback";
        }
      });
      body.appendChild(section);
    };

    render("");
    panel.hidden = false;
    releasePointerLockSafely();
    if (window.Veritasium3D && typeof window.Veritasium3D.setControlsPaused === "function") {
      window.Veritasium3D.setControlsPaused(true);
    }
    panel.querySelector(".v3d-assessment-close").focus({ preventScroll: true });
    return true;
  }

  function openAiSynthesisConsole(caseId) {
    const key = normalizeCaseId(caseId);
    const game = window.VeritasiumGame;
    if (!game || typeof game.getAiSynthesisData !== "function") {
      console.error("[Veritasium3D Bridge] AI synthesis API is unavailable.");
      if (window.Veritasium3D && window.Veritasium3D.notify) {
        window.Veritasium3D.notify("AI SYNTHESIS UNAVAILABLE // audit service did not load.", true);
      }
      return false;
    }

    closeAssessmentConsole(true);
    activeCaseKey = key;
    activeStage = "ai";
    consoleOpenedFrom3D = true;
    const panel = ensureAssessmentConsole();
    const body = panel.querySelector(".v3d-assessment-body");
    const catalog = CASE_EVIDENCE_CATALOG[key];
    panel.style.setProperty("--v3d-assessment-accent", (catalog && catalog.theme) || "#7dd3fc");
    panel.querySelector("[data-v3d-assessment-title]").textContent =
      ((catalog && catalog.code) || "CASE") + " // AI SYNTHESIS";

    const render = (feedback) => {
      const data = game.getAiSynthesisData(key);
      body.replaceChildren();
      const section = document.createElement("section");
      section.className = "lab-section v3d-ai-synthesis";
      const heading = document.createElement("div");
      heading.className = "lab-section-head";
      const title = document.createElement("h3");
      title.textContent = data.title || "AI Synthesis Audit";
      heading.appendChild(title);
      section.appendChild(heading);
      const subtitle = document.createElement("p");
      subtitle.textContent = data.subtitle || "";
      section.appendChild(subtitle);

      if (data.mode === "links" && Array.isArray(data.nodes) &&
          typeof game.submitAiBoardLink === "function") {
        const controls = document.createElement("div");
        controls.className = "forensic-assessment";
        const selects = [];
        [0, 1].forEach((index) => {
          const select = document.createElement("select");
          select.className = "forensic-select";
          const placeholder = document.createElement("option");
          placeholder.value = "";
          placeholder.textContent = index === 0 ? "-- Select an AI claim --" : "-- Select its evidence --";
          select.appendChild(placeholder);
          data.nodes.forEach((node) => {
            const option = document.createElement("option");
            option.value = node.id;
            option.textContent = node.label;
            select.appendChild(option);
          });
          selects.push(select);
          controls.appendChild(select);
        });
        const submit = document.createElement("button");
        submit.type = "button";
        submit.className = "case-btn primary";
        submit.textContent = "Verify AI Evidence Link";
        controls.appendChild(submit);
        const status = document.createElement("p");
        status.className = "status";
        status.setAttribute("role", "status");
        status.textContent = feedback || "";
        controls.appendChild(status);

        const established = document.createElement("div");
        established.className = "evidence-reference-box";
        const establishedTitle = document.createElement("strong");
        establishedTitle.textContent = "Verified links: " + (data.established || []).length +
          " / " + (data.requiredCount || 0);
        established.appendChild(establishedTitle);
        (data.established || []).forEach((link) => {
          const item = document.createElement("p");
          item.textContent = link.label || link.key;
          established.appendChild(item);
        });

        submit.addEventListener("click", () => {
          const result = game.submitAiBoardLink(key, selects[0].value, selects[1].value);
          if (result.ok) {
            render(result.message);
            if (window.Veritasium3D && typeof window.Veritasium3D.refreshRoomVisuals === "function") {
              window.Veritasium3D.refreshRoomVisuals(key, "ai");
            }
          } else {
            status.textContent = result.message || "AI evidence link could not be verified.";
            status.className = "status false-feedback";
          }
        });
        section.appendChild(controls);
        section.appendChild(established);
      } else {
        (data.cards || []).forEach((card) => {
          const item = document.createElement("div");
          item.className = "evidence-reference-box";
          const label = document.createElement("strong");
          label.textContent = card.code || "AI SUMMARY";
          const text = document.createElement("p");
          text.textContent = card.text || "";
          item.appendChild(label);
          item.appendChild(text);
          section.appendChild(item);
        });
        const acknowledge = document.createElement("button");
        acknowledge.type = "button";
        acknowledge.className = "case-btn primary";
        acknowledge.textContent = data.reviewed ? "AI Synthesis Reviewed" : "Acknowledge AI Synthesis";
        acknowledge.disabled = !!data.reviewed;
        section.appendChild(acknowledge);
        const status = document.createElement("p");
        status.className = "status";
        status.setAttribute("role", "status");
        status.textContent = feedback || (data.reviewed ? "AI synthesis acknowledged." : "");
        section.appendChild(status);
        acknowledge.addEventListener("click", () => {
          const result = game.acknowledgeAiSynthesis(key);
          if (result.ok) {
            render(result.message);
            if (window.Veritasium3D && typeof window.Veritasium3D.refreshRoomVisuals === "function") {
              window.Veritasium3D.refreshRoomVisuals(key, "ai");
            }
          } else {
            status.textContent = result.message || "AI synthesis could not be acknowledged.";
            status.className = "status false-feedback";
          }
        });
      }
      body.appendChild(section);
    };

    render("");
    panel.hidden = false;
    releasePointerLockSafely();
    if (window.Veritasium3D && typeof window.Veritasium3D.setControlsPaused === "function") {
      window.Veritasium3D.setControlsPaused(true);
    }
    panel.querySelector(".v3d-assessment-close").focus({ preventScroll: true });
    return true;
  }

  function openWitnessBoardConsole(caseId) {
    const key = normalizeCaseId(caseId);
    const game = window.VeritasiumGame;
    if (!game || typeof game.getWitnessBoardData !== "function") {
      console.error("[Veritasium3D Bridge] Witness board API is unavailable.");
      if (window.Veritasium3D && window.Veritasium3D.notify) {
        window.Veritasium3D.notify("WITNESS BOARD UNAVAILABLE // synthesis service did not load.", true);
      }
      return false;
    }

    closeAssessmentConsole(true);
    activeCaseKey = key;
    activeStage = "witness";
    consoleOpenedFrom3D = true;
    const panel = ensureAssessmentConsole();
    const body = panel.querySelector(".v3d-assessment-body");
    const catalog = CASE_EVIDENCE_CATALOG[key];
    panel.style.setProperty("--v3d-assessment-accent", (catalog && catalog.theme) || "#7dd3fc");
    panel.querySelector("[data-v3d-assessment-title]").textContent =
      ((catalog && catalog.code) || "CASE") + " // WITNESS SYNTHESIS BOARD";

    const render = (feedback) => {
      const data = game.getWitnessBoardData(key);
      body.replaceChildren();
      const section = document.createElement("section");
      section.className = "lab-section v3d-witness-board";
      const heading = document.createElement("div");
      heading.className = "lab-section-head";
      const title = document.createElement("h3");
      title.textContent = data.title || "Witness Synthesis";
      heading.appendChild(title);
      section.appendChild(heading);
      const subtitle = document.createElement("p");
      subtitle.textContent = data.subtitle || "";
      section.appendChild(subtitle);

      if (data.mode === "links" && Array.isArray(data.nodes) &&
          typeof game.submitWitnessBoardLink === "function") {
        const controls = document.createElement("div");
        controls.className = "forensic-assessment";
        const selects = [];
        [0, 1].forEach((index) => {
          const select = document.createElement("select");
          select.className = "forensic-select";
          const placeholder = document.createElement("option");
          placeholder.value = "";
          placeholder.textContent = index === 0 ? "-- Select first item --" : "-- Select linked item --";
          select.appendChild(placeholder);
          data.nodes.forEach((node) => {
            const option = document.createElement("option");
            option.value = node.id;
            option.textContent = node.label;
            select.appendChild(option);
          });
          selects.push(select);
          controls.appendChild(select);
        });
        const submit = document.createElement("button");
        submit.type = "button";
        submit.className = "case-btn primary";
        submit.textContent = "Verify Testimony Link";
        controls.appendChild(submit);
        const status = document.createElement("p");
        status.className = "status";
        status.setAttribute("role", "status");
        status.textContent = feedback || "";
        controls.appendChild(status);
        const established = document.createElement("div");
        established.className = "evidence-reference-box";
        const establishedTitle = document.createElement("strong");
        establishedTitle.textContent = "Verified links: " + (data.established || []).length +
          " / " + (data.requiredCount || 0);
        established.appendChild(establishedTitle);
        (data.established || []).forEach((link) => {
          const item = document.createElement("p");
          item.textContent = link.label || link.key;
          established.appendChild(item);
        });
        submit.addEventListener("click", () => {
          const result = game.submitWitnessBoardLink(key, selects[0].value, selects[1].value);
          if (result.ok) {
            render(result.message);
            if (window.Veritasium3D && typeof window.Veritasium3D.refreshRoomVisuals === "function") {
              window.Veritasium3D.refreshRoomVisuals(key, "witness");
            }
          } else {
            status.textContent = result.message || "Testimony link could not be verified.";
            status.className = "status false-feedback";
          }
        });
        section.appendChild(controls);
        section.appendChild(established);
      } else {
        const facts = Array.isArray(data.facts) ? data.facts : [];
        if (facts.length) {
          const list = document.createElement("ul");
          facts.forEach((fact) => {
            const item = document.createElement("li");
            item.textContent = fact;
            list.appendChild(item);
          });
          section.appendChild(list);
        } else {
          const empty = document.createElement("p");
          empty.className = "status";
          empty.textContent = "No witness answers have been logged yet. Interview a witness to populate this board.";
          section.appendChild(empty);
        }
      }
      body.appendChild(section);
    };

    render("");
    panel.hidden = false;
    releasePointerLockSafely();
    if (window.Veritasium3D && typeof window.Veritasium3D.setControlsPaused === "function") {
      window.Veritasium3D.setControlsPaused(true);
    }
    panel.querySelector(".v3d-assessment-close").focus({ preventScroll: true });
    return true;
  }

  /**
   * Mounts the authored assessment controls in a diegetic side terminal while
   * leaving the 3D room visible and the original scoring logic intact.
   */
  function openStageDossier(caseKey, stage, itemId) {
    const key = normalizeCaseId(caseKey);
    const stageKey = stage === "intake" ? "newsroom" : stage;
    if (!canEnterStage(key, stageKey)) {
      if (window.Veritasium3D && window.Veritasium3D.notify) {
        window.Veritasium3D.notify("STAGE LOCKED // complete the previous room's assessment first.", true);
      }
      return;
    }
    if (stageKey === "newsroom" && !itemId && !(window.isAdminTestBypass && window.isAdminTestBypass())) {
      const expected = expectedEvidenceCount(key);
      if (worldCollectedIds(key).length < expected) {
        if (window.Veritasium3D && window.Veritasium3D.notify) {
          window.Veritasium3D.notify("SEARCH THE NEWSROOM AND LOG EVERY HIDDEN EXHIBIT BEFORE OPENING THE INTAKE ASSESSMENT.", true);
        }
        return;
      }
    }
    activeCaseKey = key;
    activeStage = stageKey;
    consoleOpenedFrom3D = true;

    const screenId = STAGE_TO_SCREEN[key] && STAGE_TO_SCREEN[key][stageKey];
    const screen = screenId ? document.getElementById(screenId) : null;
    if (!screen) {
      console.error("[Veritasium3D Bridge] Assessment stage not found:", key, stageKey);
      return;
    }

    hideAssessmentScreens(screenId);

    const initName = STAGE_INIT[key] && STAGE_INIT[key][stageKey];
    if (initName && typeof window[initName] === "function") {
      try {
        window[initName]();
      } catch (err) {
        console.warn("[Veritasium3D Bridge] Stage init failed:", initName, err);
      }
    }

    // Make sure the dossier route highlights the stage the player chose.
    const catalog = CASE_EVIDENCE_CATALOG[key];
    const routeItems = catalog ? document.querySelectorAll(catalog.routeSelector) : [];
    const routeIndex = { newsroom: 1, lab: 2, witness: 3, verdict: 4 }[stageKey];
    if (routeItems && routeIndex && routeItems[routeIndex]) {
      routeItems.forEach((li, idx) => {
        li.className = idx < routeIndex ? "done" : idx === routeIndex ? "current" : "";
      });
    }

    const title = {
      newsroom: "INTAKE // EXHIBIT REVIEW",
      lab: "FORENSIC LAB // EVIDENCE ASSESSMENT",
      witness: "WITNESS ROOM // INTERVIEW ASSESSMENT",
      verdict: "VERDICT CHAMBER // FINAL RULING"
    }[stageKey] || "CASE ASSESSMENT";

    if ((stageKey === "lab" || stageKey === "newsroom") && itemId) {
      openEvidenceAssessmentConsole(key, stageKey, itemId, title);
      return;
    }

    if (stageKey === "lab" && !itemId) {
      openAssessmentConsole(key, screenId, title);
      return;
    }

    if (stageKey === "witness" && itemId) {
      openWitnessInterviewConsole(key, itemId);
      return;
    }

    if (["witness", "ai"].indexOf(stageKey) !== -1) {
      if (!itemId) {
        closeAssessmentConsole(true);
        return;
      }
      closeAssessmentConsole(true);
      const context = typeof window.prepareV3dAssessment === "function"
        ? window.prepareV3dAssessment(key, stageKey, itemId)
        : null;
      if (!context || !context.showConsole) {
        if (context && context.reader && window.Veritasium3D && typeof window.Veritasium3D.updateReader === "function") {
          window.Veritasium3D.updateReader(context.reader);
        }
        if (typeof window.restoreV3dAssessmentContext === "function") {
          window.restoreV3dAssessmentContext();
        }
        return;
      }
      if (!openAssessmentConsole(key, screenId, title, true)) return;
      if (window.Veritasium3D && typeof window.Veritasium3D.setAssessmentLayout === "function") {
        window.Veritasium3D.setAssessmentLayout(true);
      }
      if (context.reader && window.Veritasium3D && typeof window.Veritasium3D.updateReader === "function") {
        window.Veritasium3D.updateReader(context.reader);
      }
      return;
    }

    openAssessmentConsole(key, screenId, title);
  }

  function setupDelegatedHandlers() {
    document.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest("button, a");
        if (!btn) return;
        const label = (btn.textContent || "").trim().toUpperCase();

        // Old 2D hub entry points now open the real 3D hub.
        if (
          label.includes("ENTER 3D AETHER CITY") ||
          label.includes("AETHER CITY HUB") ||
          btn.id === "enterAetherHubBtn" ||
          btn.id === "openAetherHubBtn" ||
          btn.hasAttribute("data-open-hub")
        ) {
          e.preventDefault();
          e.stopPropagation();
          window.openAetherCityHub();
          return;
        }

        if (label.includes("BACK TO CASE SELECTION")) {
          e.preventDefault();
          close3DOverlay();
          const casesEl = document.getElementById("cases");
          const introEl = document.getElementById("intro");
          if (casesEl) casesEl.hidden = false;
          if (introEl) introEl.hidden = true;
          return;
        }

        if (btn.id === "returnToCasesBtn" || label.includes("RETURN TO CASE DOSSIERS")) {
          e.preventDefault();
          close3DOverlay();
          const casesEl = document.getElementById("cases");
          const introEl = document.getElementById("intro");
          if (casesEl) casesEl.hidden = false;
          if (introEl) introEl.hidden = true;
          return;
        }

        if (label.indexOf("REPLAY CASE") === 0 || label.indexOf("RESTART CASE") === 0) {
          if (window.Veritasium3D && typeof window.Veritasium3D.resetCaseProgress === "function") {
            window.Veritasium3D.resetCaseProgress(activeCaseKey);
          }
          close3DOverlay();
        }

        const insideHub = btn.closest("#veritasium3dContainer");
        if (insideHub && label.includes("LAUNCH CASE")) {
          e.preventDefault();
          e.stopPropagation();
          const match = label.match(/00[1-3]/);
          launchCaseFrom3DHub(match ? `case${match[0]}` : "case001");
          return;
        }
      },
      true
    );

    // If the player came here from a 3D room, finishing a dossier stage should
    // hand them back to the next immersive room instead of dumping them into
    // the next 2D page.
    document.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest("button");
        if (!btn) return;
        const next = FINISH_TO_3D[btn.id];
        if (!next || !consoleOpenedFrom3D) return;
        const [caseKey, stage] = next;
        // Let the dossier's own click handler update its state first.
        setTimeout(() => {
          if (activeCaseKey !== caseKey) return;
          const previousStage = STAGE_ORDER[Math.max(0, STAGE_ORDER.indexOf(stage) - 1)];
          try {
            const key = "veritasium-progress-v1";
            const saved = JSON.parse(localStorage.getItem(key) || "{}");
            saved.completedStages = saved.completedStages || {};
            saved.completedStages[caseKey] = saved.completedStages[caseKey] || [];
            if (!saved.completedStages[caseKey].includes(previousStage)) {
              saved.completedStages[caseKey].push(previousStage);
            }
            localStorage.setItem(key, JSON.stringify(saved));
          } catch (_) {}
          show3DStage(caseKey, stage);
        }, 180);
      },
      false
    );

    document.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest("button");
        if (!btn || !consoleOpenedFrom3D) return;
        const caseKey = {
          c2SubmitVerdictBtn: "case002",
          c2OpenCompletionBtn: "case002",
          c3SubmitVerdictBtn: "case003",
          c3OpenCompletionBtn: "case003"
        }[btn.id];
        if (!caseKey) return;

        setTimeout(() => {
          const screenId = COMPLETION_SCREEN[caseKey];
          const screen = document.getElementById(screenId);
          if (!screen || screen.hidden || activeCaseKey !== caseKey) return;
          openAssessmentConsole(caseKey, screenId, "AIR SCORE // CASE COMPLETION");
        }, 140);
      },
      false
    );

    document.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest("button");
        if (!btn) return;
        const caseKey = {
          submitFinalVerdictAnswer: "case001",
          c2SubmitVerdictBtn: "case002",
          c3SubmitVerdictBtn: "case003"
        }[btn.id];
        if (!caseKey) return;

        setTimeout(() => {
          const game = window.VeritasiumGame;
          if (game && typeof game.isCaseCompleted === "function" &&
              game.isCaseCompleted(caseKey) &&
              window.Veritasium3D && typeof window.Veritasium3D.stopBackgroundMusic === "function") {
            window.Veritasium3D.stopBackgroundMusic();
          }
        }, 0);
      },
      false
    );

    document.addEventListener("keydown", (e) => {
      if (e.key.toLowerCase() !== "e") return;
      const hub = document.getElementById("veritasium3dContainer");
      if (!hub || hub.hidden || hub.style.display === "none") return;
      if (window.Veritasium3D && window.Veritasium3D.isReaderOpen && window.Veritasium3D.isReaderOpen()) {
        return; // the 3D reader consumes E itself
      }
      const text = hub.innerText || "";
      const rangeMatch = text.match(/\[CASE\s+(00[1-3])\s+IN\s+RANGE\]/i);
      if (rangeMatch) {
        e.preventDefault();
        launchCaseFrom3DHub(`case${rangeMatch[1]}`);
      }
    });
  }

  function bootBridge() {
    ensure3DContainer();
    close3DOverlay();
    setupDelegatedHandlers();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootBridge);
  } else {
    bootBridge();
  }
})();
