# REST API contract
Base URL `/api`. Protected endpoints: `Authorization: Bearer <JWT>`. Successful response `{success: true, data: {...}}` (health returns database status); failures `{success:false,message,errors?}`. Status 400 input, 401 authentication, 403 permission, 404 missing, 409 business conflict, 429 rate limit, 503 service not configured. ID: MongoDB ObjectId (24 hex). Dates ISO 8601 with offset. Amount integer VND.

| Method & path | Roles | Request / response data |
|---|---|---|
| GET /health | Public | database readiness |
| POST /auth/register | Public | fullName,email,password,phone? → user,token; Customer only |
| POST /auth/login | Public | email,password → user,token |
| GET /auth/me | All authenticated | user |
| PATCH /auth/me | All | fullName?,phone? → user |
| POST /auth/logout | All | loggedOut; revoke all account JWTs |
| GET /restaurants | Public | active restaurants, rating from visible reviews |
| GET /restaurants/:id | Public | restaurant |
| POST /restaurants | Admin | name,address,phone,openingTime,closingTime,category?,description?,images?,price?,bookingFee?,depositAmount?,paymentMode? |
| PATCH /restaurants/:id | Admin | any create field or isActive |
| DELETE /restaurants/:id | Admin | soft delete |
| GET /tables | Public | restaurant?,startAt?,guestCount? (date availability), tables |
| GET /tables/:id | Public | active table |
| POST /tables | Admin | restaurant,tableNumber,capacity,location?,description?,status? |
| PATCH /tables/:id | Admin | tableNumber?,capacity?,location?,description?,status?,isActive? |
| DELETE /tables/:id | Admin | soft delete |
| POST /reservations | Customer | restaurant,table,startAt,guestCount,note? → reservation (pending) |
| GET /reservations/my-reservations | Customer | own reservations |
| GET /reservations/my-reservations/:id | Customer | own reservation |
| GET /reservations | Staff/Admin | page,limit,date=YYYY-MM-DD,status?,restaurant?,search? → reservations,total |
| GET /reservations/:id | Staff/Admin | reservation |
| PATCH /reservations/:id/status | Customer (own cancel only), Staff/Admin | status: confirmed/rejected/cancelled/completed; reason? |
| POST /reservations/:id/check-in | Staff/Admin | reservation |
| GET /menu | Public | restaurant?,category?,search?,available=true/false,page,limit → menus,total |
| GET /menu/:id | Public | menu |
| POST /menu | Admin | restaurant,name,category,price,description?,image?,isAvailable? |
| PATCH /menu/:id | Admin | editable properties except restaurant |
| DELETE /menu/:id | Admin | soft delete |
| PUT /orders/preorder | Customer | reservation,items:[{menu,quantity,note?}] → order (replace items, price snapshots) |
| GET /orders | All | customer scoped to own; reservation?,status?,page,limit → orders,total |
| GET /orders/:id | All | scoped order |
| PATCH /orders/:id/status | Staff/Admin | status: pending/confirmed/preparing/ready/completed/cancelled; transition rules apply |
| POST /invoices | Customer | reservation → idempotent invoice |
| GET /invoices | All | own for customer; reservation?,status?,page,limit → invoices,total |
| GET /invoices/:id | All | scoped invoice |
| POST /invoices/:id/refund-request | Customer | own paid cancelled/rejected booking; idempotent |
| POST /payments/checkout | Customer | invoice → payment,checkoutUrl (reuse unresolved active attempt) |
| GET /payments | All | own for customer; invoice?,status?,page,limit → payments,total |
| GET /payments/:id | All | scoped payment |
| POST /payments/:id/query | All | Customer own only; signed VNPAY QueryDr, payment,resolved; 30s cooldown; unknown remains processing |
| GET /payments/vnpay/return | Public | informational only |
| GET /payments/vnpay/ipn | VNPAY signed request | VNPAY params → RspCode,Message |
| POST /payments/:id/refund | Admin | actual VNPAY Sandbox signed API; 200 verified or 202 needs reconciliation |
| GET /reviews | Public | restaurant,page,limit → visible reviews |
| POST /reviews | Customer | reservation,stars:1..5,comment? (one completed booking once) |
| GET /reviews/manage | Admin | page,limit → reviews incl hidden |
| PATCH /reviews/:id | Admin | visible:boolean |
| GET /notifications | All | page,limit → notifications,isRead,unread |
| PATCH /notifications/:id/read | All | recipient only |
| POST /chat | Customer | message,restaurant?,history?: up to 4 {question,reply} pairs → reply |
| GET /admin/users | Admin | role?,search?,active?,page,limit → users,total |
| PATCH /admin/users/:id | Admin | role customer/staff, isActive?; protected admin accounts |
| GET /admin/restaurants | Admin | all incl inactive |
| GET /admin/tables | Admin | restaurant?; all incl inactive |
| GET /admin/overview | Admin | from?,to? (ISO inclusive/exclusive), overview; date basis booking start / payment paidAt / refund refundedAt |

## Data relationships
User 1:N Reservation; Restaurant 1:N Table/Menu/Reservation; Table 1:N Reservation; Reservation 1:0..1 Order, Invoice, Review; Order 1:N embedded item snapshots (references Menu); Invoice 1:N Payment attempts; Notification targets User or Staff/Admin role. Unique indexes for user email, active table number per restaurant, reservation/order/invoice/review and VNPAY transaction number, one processing payment per invoice.

## Concurrency
Reservation creation writes Restaurant and Table version counters inside a transaction before checking pending/confirmed overlap. Administrative table/restaurant edits write the same counters before changing capacity, status or hours; future active bookings must be resolved first. Booking-related operations increment Reservation.version before mutation; all order, invoice, payment, cancellation, notification writes in the same transaction when applicable. MongoDB driver transaction retries and unique indexes prevent duplicate commits. Only backend talks directly to payment gateway. External refund claims stored before sending network request; uncertain result needs reconciliation.

## State diagrams
- Reservation: pending → confirmed/rejected/cancelled; confirmed → completed/cancelled; completed, rejected, cancelled terminal. Confirm requires validated payment. Check-in is a timestamp, not a separate status.
- Order: pending → confirmed/cancelled; confirmed → preparing/cancelled; preparing → ready → completed. Once invoiced cancellation via booking cancellation only.
- Payment: processing → paid/failed after verified gateway result; paid → refunded after verified refund. Invoice: unpaid → processing → paid/failed; failed may start new attempt. Voided/restored flags separate from payment.
- Review: visible or hidden by Admin.
