# Subsequent Report Workflow

Status: implemented. Subsequent reports are cycles on the parent project.

Subsequent reports stay inside the initial-report project. Each update is its own cycle (blank questionnaire, scorecard, PDFs, and timeline). The Projects list shows only that parent, with the active cycle’s status. The next cycle can be ordered only after the previous one is Released, and it unlocks when that update is purchased.

## Rules

- The initial scorecard creates one project. Update 1, Update 2, and Update 3 do not create another project. They are cycles inside that parent.
- Each cycle has its own blank questionnaire, scorecard, PDFs, status, and 5-step timeline. Switching back to Initial still shows the original answers. Nothing is copied forward.
- The Projects list shows that one parent row. Its status is the active cycle (Intake while Update 1 is being filled, Published when the latest cycle is Released).
- The chain is strictly sequential. Only one cycle is active at a time.
- The next update can be ordered only after the previous cycle is Released (`PUBLISHED`, timeline step 5).
- Purchase unlocks the cycle. The cycle and its blank questionnaire are created when the first installment of that update order is recorded. An unpaid order request does not open intake.
- Cap stays 3 updates per initial report (`MAX_UPDATES_PER_INITIAL`).
- Orders stay separate invoices, linked by `Orders.parentProjectId` and `updateNumber`. Payment of an update no longer creates a project.

## Flow

```mermaid
flowchart TD
  parent[One parent project]
  released0{Initial cycle Released}
  buy1[Client orders Update 1]
  pay1[First installment recorded]
  u1[Update 1 cycle blank questionnaire]
  released1{Update 1 Released}
  buy2[Client orders Update 2]
  pay2[First installment recorded]
  u2[Update 2 cycle blank questionnaire]
  released2{Update 2 Released}
  buy3[Client orders Update 3]
  done[Family complete]

  parent --> released0
  released0 -->|yes| buy1
  buy1 --> pay1
  pay1 --> u1
  u1 --> released1
  released1 -->|yes| buy2
  buy2 --> pay2
  pay2 --> u2
  u2 --> released2
  released2 -->|yes| buy3
  buy3 --> done
```

1. Client buys the initial scorecard. That order creates the parent project and its Initial cycle. Client completes the full workflow. Admin releases it.
2. “Order Update 1” appears on that project.
3. Client places the subscription order. Admin records the first installment. The system adds an Update 1 cycle on the same project: status `INTAKE_PENDING`, blank questionnaire. The parent’s list status becomes Intake.
4. Inside the project, admin and client run Update 1 through the same tabs (Client Intake, Executive Scorecard, and Calibration for admin). While it is not Released, Update 2 cannot be ordered.
5. When Update 1 is Released, “Order Update 2” appears. Purchase plus first payment adds Update 2 on the same project.
6. Repeat for Update 3.

Today an update can be ordered as soon as the initial order is entitled. That gate changes: the next update number is offered only when the previous cycle is Released and fewer than 3 updates exist.

## Database

A new `ProjectCycles` table on the parent project:

- `projectId` — the one parent project
- `sequence` — 0 Initial, 1, 2, 3
- `status` — same steps as a project today
- `orderId` — the order that unlocked this cycle
- Report PDF fields for that cycle (initial and detailed)

Existing per-project data moves onto the cycle: questionnaire submission, data records, and scorecard rollup gain a `cycleId`. Current projects are backfilled as sequence 0 so today’s initial reports stay intact.

`Projects.status` is kept equal to the active cycle’s status so the Projects list badge stays one field. `Orders.parentProjectId` and `Orders.updateNumber` stay as they are.

## UI

- Projects list — one row per parent. Status is the active cycle. Update cycles are not separate list rows.
- Project page — under the title, above Client Intake / Executive Scorecard, a strip lists Initial, Update 1, Update 2, and Update 3. Each row shows that cycle’s full 5-step timeline. Clicking an open cycle switches the tabs to that cycle’s questionnaire and scorecard without leaving the project. A future cycle stays locked until the previous one is Released and purchased. Admin and client see the same strip. Calibration stays admin-only.
- Orders table — one row per parent project. The Active Project Timeline column shows only the active cycle. Expanding the row lists the invoices in order: the initial scorecard order, then Update 1, Update 2, and Update 3. Those child rows are invoices, not another copy of the 5-step timeline. A project with no updates stays a single row. Top metrics still count every invoice.
- Client profile — one project. “Order update” shows only when the latest cycle is Released and an update remains.
- Checkout — same project checkout, labeled as Update N, only when that next cycle is allowed.

## Orders table and payment history

Each purchase stays its own invoice. The table draws one parent row for the initial project plus its updates.

- Parent row: client and parent project name. Contract value is the sum of the initial order and the update orders. Active Project Timeline is only the active cycle. Order status and payment date are that active order’s.
- Expand the parent to see the invoices in sequence: Initial report, Update 1, Update 2, Update 3. Each child shows its order number, package, amount, Paid or Pending, and date. It does not repeat the 5-step timeline.
- Payment history stays on the invoice. View Payment History on a child opens that order’s installments. View Payment History on the parent opens those same payments grouped by invoice (Initial, then each update). Mark paid and reminders act on the active order only.
- A project with no updates stays a single row. The cards at the top still count every invoice.

## Complete flow from scratch

Initial scorecard is the only project. Updates are cycles on that project. Scorecard Only is two installments (half on order, half on delivery). Each update is one invoice, paid in full before its cycle opens.

1. Client checks out Scorecard Only. Admin sees one pending order. No project yet. Timeline is Package & Pay.
2. Admin records installment 1. The system creates the parent project and the Initial cycle with a blank questionnaire. Projects list shows that one row as Intake. Orders shows one row; timeline moves to Intake. The detailed PDF stays held until installment 2.
3. Client confirms location, fills Client Intake, and submits. Admin runs ingestion, reviews the Executive Scorecard, calibrates, uploads the detailed PDF, and marks the cycle Released. Client can open Initial and download the initial PDF. Admin records installment 2. Client can then download the detailed PDF.
4. “Order Update 1” appears only because Initial is Released. Client checks out. Admin records that single payment. Update 1 is added on the same project with a blank questionnaire. The Projects list status becomes Intake. Inside the project, the strip shows Initial complete and Update 1 active. Update 2 stays locked.
5. Client and admin repeat intake, scorecard, and release on Update 1. Switching back to Initial still shows the original answers. Calibration stays admin-only.
6. After Update 1 is Released, the client orders Update 2, admin records payment, and Update 2 opens blank. Same for Update 3. After Update 3 is Released, no further update can be ordered.

Orders table throughout: one parent row, timeline of the active cycle only. Expand lists invoices in order (Initial, Update 1, Update 2, Update 3) with amount, Paid or Pending, date, and that invoice’s payment history. The parent payment history groups those same invoices. Mark paid and reminders apply to the active order.

## Left unchanged

- Invoice checkout and installments.
- Location stays on the parent project.
- Projects already created for earlier updates are left as they are. New update payments add a cycle on the parent instead of a project.

## Implementation checklist

- Add a cycle on the parent project for each report, and stop creating a new project when an update is paid.
- Block the next subscription order until the previous cycle is Released.
- Show one project in the list, and switch Initial / Update 1 / 2 / 3 inside that project.
- Group orders under the parent row and show the active cycle timeline, with invoices in the expand.
