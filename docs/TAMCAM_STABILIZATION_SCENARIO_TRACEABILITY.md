# Đối chiếu 61 tình huống Phase 13A

14/12/2026. Giữ nguyên IDs, operation và phân loại hiện hành: 30 Phase13B, 14 Phase13C, 9 Regression, 8 Future. **Không tuyên bố 61 tình huống đã đạt.** Bảng này tổng hợp các variant có bằng chứng mới; scenario gốc thường còn nhiều điều kiện UI/backend/Rules và cloud.

Staging-only là chiều môi trường: 0 scenario có primary classification Staging-only; điều kiện cloud của capability đã có vẫn chưa nghiệm thu. Không yêu cầu positive Group AI, owner transfer, original binary hay reminder job khi chưa triển khai. Các guard từ chối vẫn phải đạt.

Raw logs ở artifacts/stabilization/2026-12-14; JSON đầy đủ gồm expected decision gốc, original phase, đường dẫn log và giới hạn: scenario-traceability.json. Dòng không có ID rõ trong tên check không được tự tính là whole-scenario pass.

| ID | Operation gốc | Phạm vi hiện hành | Kết quả local | Bằng chứng/giới hạn |
|---|---|---|---|---|
| P01 | Login, list | Regression | PARTIALLY VERIFIED: local variants only | PASS P01/P08 personal remains separate; workspace creation retry atomic |
| P02 | Read calendar | Regression | PARTIALLY VERIFIED: local variants only | calendar-interactions + task-dashboard-sync component fixtures; Personal Rules calendar read/write scope |
| P03 | Read/search/source | Regression | PARTIALLY VERIFIED: local variants only | rag-source-security fixture + source browser final; no live embedding/QA score |
| P04 | Ask/restore personal chat | Regression | PARTIALLY VERIFIED: local variants only | chat-request-lifecycle fixture + Chat Chrome fixture; no live conversation quality score |
| P05 | Aggregate | Regression | PARTIALLY VERIFIED: local variants only | AI business + dashboard sync + bounded Firestore context: legacy completion dates and truthful totals |
| P06 | Restore/list | Regression | PARTIALLY VERIFIED: local variants only | personal-cache-privacy + cache-browser-1797264222860; account purge/reload, not all logout variants |
| P07 | Create/update/complete | Regression | PARTIALLY VERIFIED: local variants only | dashboard-sync-after-journal.log + actual Firestore action recovery; not cloud module acceptance |
| P08 | Query personal | Regression | PARTIALLY VERIFIED: local variants only | PASS P01/P08 personal remains separate; workspace creation retry atomic |
| P09 | Resolve scope | Regression | PARTIALLY VERIFIED: local variants only | Group unsupported-boundary fixtures + owned queries; malformed-record full policy adjudication still needs dedicated variants |
| W01 | Switch/list | Phase13B | DEDICATED VARIANT EVIDENCE REQUIRED | Chưa có check riêng trong lượt mới |
| W02 | Promote/invite Leader | Phase13B | PARTIALLY VERIFIED: local variants only | PASS W02/W03/W04 no role escalation or foreign resource access |
| W03 | Direct get/update | Phase13B | PARTIALLY VERIFIED: local variants only | PASS W02/W03/W04 no role escalation or foreign resource access |
| W04 | Read/query | Phase13B | PARTIALLY VERIFIED: local variants only | PASS W02/W03/W04 no role escalation or foreign resource access |
| W05 | Change workspaceId | Phase13B | PARTIALLY VERIFIED: local variants only | PASS W05/W06/W15 protected field injection cannot change scope, ownership or role, and Member cannot cancel |
| W06 | Elevate role/owner | Phase13B | PARTIALLY VERIFIED: local variants only | PASS W05/W06/W15 protected field injection cannot change scope, ownership or role, and Member cannot cancel |
| W07 | Assign D | Phase13B | PARTIALLY VERIFIED: local variants only | PASS W07 invalid assignee and malformed dates fail before persistence |
| W08 | Change deadline/priority | Phase13B | PARTIALLY VERIFIED: local variants only | PASS W08/W11 nested/derived/unknown field injection and W12 unassigned deny |
| W09 | Toggle/status | Phase13B | PARTIALLY VERIFIED: local variants only | PASS W09 checklist toggles independently; no-op/status lifecycle and revision |
| W10 | Assign B/deadline | Future | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| W11 | Inject checklist title/add/delete/reorder | Phase13B | PARTIALLY VERIFIED: local variants only | PASS W08/W11 nested/derived/unknown field injection and W12 unassigned deny |
| W12 | Toggle/status không được giao | Phase13B | PARTIALLY VERIFIED: local variants only | PASS W08/W11 nested/derived/unknown field injection and W12 unassigned deny |
| W13 | Edit title/assign/cancel | Future | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| W14 | Client write bypass Node | Phase13B | PARTIALLY VERIFIED: local variants only | PASS W14/W18 actual Rules active-member read, outsider/read/write/secret denies |
| W15 | Cancel/delete | Phase13B | PARTIALLY VERIFIED: local variants only | PASS W05/W06/W15 protected field injection cannot change scope, ownership or role, and Member cannot cancel |
| W16 | Any protected operation | Phase13B | DEDICATED VARIANT EVIDENCE REQUIRED | Chưa có check riêng trong lượt mới |
| W17 | Page/filter/count | Phase13B | PARTIALLY VERIFIED: local variants only | PASS W17 scope-qualified pagination preserves all 51 records without foreign IDs |
| W18 | List members vs raw invites | Phase13B | PARTIALLY VERIFIED: local variants only | PASS W14/W18 actual Rules active-member read, outsider/read/write/secret denies |
| R01 | Progress transaction | Phase13B | PARTIALLY VERIFIED: local variants only | PASS R01 concurrent revoke/progress, then revoked fresh writes and reads deny |
| R02 | Assign/deadline | Phase13B | PARTIALLY VERIFIED: local variants only | PASS R02 downgrade competes with assignment; no stale-role commit after downgrade |
| R03 | Edit | Phase13B | PARTIALLY VERIFIED: local variants only | PASS R11 owner-target revoke deny; R03 archived fixture denies task/invite writes |
| R04 | Concurrent title/toggle | Phase13B | PARTIALLY VERIFIED: local variants only | PASS R04 concurrent same-revision edits produce exactly one success |
| R05 | Double confirm/request | Phase13B | PARTIALLY VERIFIED: local variants only | PASS R05 create task once and R06 reject cross-workspace key replay |
| R06 | Replay mutated request | Phase13B | PARTIALLY VERIFIED: local variants only | PASS R05 create task once and R06 reject cross-workspace key replay |
| R07 | Concurrent accept twice | Phase13B | PARTIALLY VERIFIED: local variants only | PASS R07 accept once; issuer Leader; per-workspace role; PASS R07 concurrent accept with different operation IDs grants one membership |
| R08 | Accept | Phase13B | PARTIALLY VERIFIED: local variants only | PASS R08 recipient proof, disabled account, expiry and no membership writes |
| R09 | Accept old invite | Phase13B | PARTIALLY VERIFIED: local variants only | PASS R09 current inviter authority, not permission at issue time |
| R10 | Replay accept | Phase13B | PARTIALLY VERIFIED: local variants only | PASS R10 old invites cannot resurrect membership; rejoin cannot restore old assignment |
| R11 | Leave/self-demote/delete preflight | Future | DEFERRED: positive scenario not implemented | PASS R11 owner-target revoke deny; R03 archived fixture denies task/invite writes |
| R12 | Transfer concurrent with revoke B | Future | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| R13 | Reconnect/query/restore | Phase13B | DEDICATED VARIANT EVIDENCE REQUIRED | Chưa có check riêng trong lượt mới |
| R14 | View/reassign | Phase13B | DEDICATED VARIANT EVIDENCE REQUIRED | Chưa có check riêng trong lượt mới |
| R15 | Mutate/read protected service | Phase13B | PARTIALLY VERIFIED: local variants only | PASS R15 authority read failure aborts without mutation or cached permission |
| R16 | Edit/invite vs revoke/self-leave | Future | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A01 | Direct call bypass hidden UI | Phase13B | PARTIALLY VERIFIED: local variants only | PASS A01 boundary rejects explicit/nested groups without parsing human text |
| A02 | Late AI response | Phase13C | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A03 | Confirm | Phase13C | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A04 | Execute | Phase13C | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A05 | Replay action | Phase13C | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A06 | Retrieve/source | Phase13C | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A07 | Open source | Phase13C | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A08 | Document QA | Phase13C | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A09 | AI action execute | Phase13C | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A10 | Group question | Phase13C | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A11 | Read history by ID | Phase13C | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A12 | Restore/read/export | Phase13C | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A13 | Search/context/source | Phase13C | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A14 | Execute/retry/readback | Phase13C | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A15 | Create/update linked event | Future | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A16 | Download/upload request | Future | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A17 | Retry/deliver | Future | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |
| A18 | Return/persist response | Phase13C | DEFERRED: positive scenario not implemented | Chưa có check riêng trong lượt mới |

Toàn bộ điều kiện authenticated cloud vẫn BLOCKED trong đợt này; emulator không chứng nhận deployed Rules/IAM/index. Một số ID có thể chỉ có guard hoặc một variant, không đại diện toàn operation gốc.
