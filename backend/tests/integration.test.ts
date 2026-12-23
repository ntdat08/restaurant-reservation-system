import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import type { AddressInfo } from "node:net";
import { app } from "../src/app.js";
import User from "../src/models/User.js";
import Reservation from "../src/models/Reservation.js";
import { canonical, mac, dateCode, fieldString, queryResponseFields } from "../src/lib/vnpay.js";
const uri = process.env.TEST_MONGODB_URI;
test(
  "Full booking lifecycle, ownership, race, price snapshots, signed IPN and review",
  { skip: !uri, timeout: 180000 },
  async () => {
    process.env.JWT_SECRET = "synthetic-integration-test-secret-not-production";
    process.env.VNPAY_TMN_CODE = "TEST0001";
    process.env.VNPAY_HASH_SECRET = "integration-test-key";
    process.env.VNPAY_RETURN_URL = "https://example.test/return";
    process.env.VNPAY_SERVER_IP = "127.0.0.1";
    const dbName = "restaurant_test_" + randomUUID().replace(/-/g, "");
    await mongoose.connect(uri!, { dbName });
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((r) => server.once("listening", r));
    const base =
      "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/api";
    const call = async (
      method: string,
      path: string,
      body?: unknown,
      token?: string,
      status = 200,
    ) => {
      const response = await fetch(base + path, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      const data = await response.json();
      assert.equal(
        response.status,
        status,
        method + " " + path + " " + JSON.stringify(data),
      );
      return data.data ?? data;
    };
    try {
      const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
      assert.ok(
        hello.setName || hello.msg === "isdbgrid",
        "Replica set required",
      );
      await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
      const pw = "Fixture12345";
      await User.create({
        fullName: "Test Admin",
        email: "admin@example.test",
        password: await bcrypt.hash(pw, 12),
        role: "admin",
      });
      const admin = (
        await call("POST", "/auth/login", {
          email: "admin@example.test",
          password: pw,
        })
      ).token;
      const a = await call(
        "POST",
        "/auth/register",
        {
          fullName: "Customer A",
          email: "a@example.test",
          password: pw,
          role: "admin",
        },
        undefined,
        201,
      );
      assert.equal(a.user.role, "customer");
      const b = await call(
        "POST",
        "/auth/register",
        { fullName: "Customer B", email: "b@example.test", password: pw },
        undefined,
        201,
      );
      const s = await call(
        "POST",
        "/auth/register",
        { fullName: "Staff", email: "s@example.test", password: pw },
        undefined,
        201,
      );
      await call(
        "PATCH",
        "/admin/users/" + s.user.id,
        { role: "staff" },
        admin,
      );
      await call("GET", "/auth/me", undefined, s.token, 401);
      const staff = (
        await call("POST", "/auth/login", {
          email: "s@example.test",
          password: pw,
        })
      ).token;
      await call("GET", "/admin/users", undefined, a.token, 403);
      const r = (
        await call(
          "POST",
          "/restaurants",
          {
            name: "Fixture Restaurant",
            address: "Test address",
            phone: "0900000000",
            openingTime: "08:00",
            closingTime: "22:00",
            paymentMode: "full",
            bookingFee: 50000,
          },
          admin,
          201,
        )
      ).restaurant;
      const table = (
        await call(
          "POST",
          "/tables",
          { restaurant: r._id, tableNumber: "T01", capacity: 4 },
          admin,
          201,
        )
      ).table;
      await call(
        "POST",
        "/tables",
        { restaurant: r._id, tableNumber: "T02", capacity: 2 },
        staff,
        403,
      );
      const localTomorrow = new Date(Date.now() + 7 * 3600000 + 86400000)
        .toISOString()
        .slice(0, 10);
      const startAt = new Date(localTomorrow + "T10:00:00+07:00").toISOString(),
        input = { restaurant: r._id, table: table._id, startAt, guestCount: 2 };
      await call(
        "POST",
        "/reservations",
        { ...input, guestCount: 5 },
        a.token,
        400,
      );
      const results = await Promise.all(
        Array.from({ length: 6 }, () =>
          fetch(base + "/reservations", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + a.token,
            },
            body: JSON.stringify(input),
          }),
        ),
      );
      assert.equal(results.filter((x) => x.status === 201).length, 1);
      assert.equal(results.filter((x) => x.status === 409).length, 5);
      const booking = (await results.find((x) => x.status === 201)!.json()).data
        .reservation;
      await call(
        "GET",
        "/reservations/my-reservations/" + booking._id,
        undefined,
        b.token,
        404,
      );
      await call(
        "PATCH",
        "/reservations/" + booking._id + "/status",
        { status: "confirmed" },
        a.token,
        403,
      );
      await call(
        "PATCH",
        "/reservations/" + booking._id + "/status",
        { status: "confirmed" },
        staff,
        409,
      );
      await call(
        "PATCH",
        "/tables/" + table._id,
        { status: "maintenance" },
        admin,
        409,
      );
      const menu = (
        await call(
          "POST",
          "/menu",
          {
            restaurant: r._id,
            name: "Fixture Dish",
            category: "Main",
            price: 70000,
          },
          admin,
          201,
        )
      ).menu;
      const order = (
        await call(
          "PUT",
          "/orders/preorder",
          {
            reservation: booking._id,
            items: [{ menu: menu._id, quantity: 2, note: "No onions" }],
          },
          a.token,
        )
      ).order;
      assert.equal(order.total, 140000);
      const invoice = (
        await call("POST", "/invoices", { reservation: booking._id }, a.token)
      ).invoice;
      assert.equal(invoice.amountDue, 190000);
      const repeat = (
        await call("POST", "/invoices", { reservation: booking._id }, a.token)
      ).invoice;
      assert.equal(repeat._id, invoice._id);
      await call(
        "PUT",
        "/orders/preorder",
        { reservation: booking._id, items: [{ menu: menu._id, quantity: 1 }] },
        a.token,
        409,
      );
      const checks = await Promise.all([
        call("POST", "/payments/checkout", { invoice: invoice._id }, a.token),
        call("POST", "/payments/checkout", { invoice: invoice._id }, a.token),
      ]);
      assert.equal(checks[0].payment._id, checks[1].payment._id);
      const p = checks[0].payment;
      // Only the owner or Staff/Admin may request reconciliation. Mock provider I/O exclusively.
      await call("POST", "/payments/" + p._id + "/query", {}, b.token, 404);
      const originalFetch = globalThis.fetch;
      globalThis.fetch = async (url, init) => {
        if (String(url) !== "https://sandbox.vnpayment.vn/merchant_webapi/api/transaction")
          return originalFetch(url, init);
        const request = JSON.parse(String(init?.body));
        assert.equal(request.vnp_Command, "querydr");
        assert.equal(request.vnp_TxnRef, p._id);
        const fixture = {
          vnp_ResponseId: "TESTQ", vnp_Command: "querydr", vnp_ResponseCode: "00",
          vnp_TmnCode: "TEST0001", vnp_TxnRef: p._id, vnp_Amount: String(p.amount * 100),
          vnp_TransactionType: "01", vnp_TransactionStatus: "01", vnp_Message: "Pending",
        };
        return Response.json({ ...fixture, vnp_SecureHash: mac(fieldString(queryResponseFields, fixture), process.env.VNPAY_HASH_SECRET!) });
      };
      try {
        const query = await call("POST", "/payments/" + p._id + "/query", {}, a.token);
        assert.equal(query.resolved, false);
        assert.equal(query.payment.status, "processing");
        await call("POST", "/payments/" + p._id + "/query", {}, staff, 429);
      } finally { globalThis.fetch = originalFetch; }
      const payload = {
        vnp_TmnCode: "TEST0001",
        vnp_TxnRef: p._id,
        vnp_Amount: String(p.amount * 100),
        vnp_ResponseCode: "00",
        vnp_TransactionStatus: "00",
        vnp_TransactionNo: "123456789",
        vnp_PayDate: dateCode(new Date()),
      };
      const ipn = async (
        values: Record<string, string>,
        signature = mac(canonical(values), process.env.VNPAY_HASH_SECRET!),
      ) =>
        (
          await (
            await fetch(
              base +
                "/payments/vnpay/ipn?" +
                canonical(values) +
                "&vnp_SecureHash=" +
                signature,
            )
          ).json()
        ).RspCode;
      assert.equal(await ipn(payload, "0".repeat(128)), "97");
      assert.equal(await ipn({ ...payload, vnp_Amount: "1" }), "04");
      const replay = await Promise.all([ipn(payload), ipn(payload)]);
      assert.deepEqual(replay.sort(), ["00", "02"]);
      assert.equal((await call("POST", "/payments/" + p._id + "/query", {}, a.token)).payment.status, "paid");
      assert.equal(
        (await call("GET", "/invoices/" + invoice._id, undefined, a.token))
          .invoice.status,
        "paid",
      );
      await call(
        "PATCH",
        "/reservations/" + booking._id + "/status",
        { status: "confirmed" },
        staff,
      );
      await call(
        "POST",
        "/reviews",
        { reservation: booking._id, stars: 5 },
        a.token,
        409,
      );
      // Isolated test DB: move the fixture into its check-in window.
      await Reservation.updateOne(
        { _id: booking._id },
        {
          $set: {
            startAt: new Date(Date.now() + 60000),
            endAt: new Date(Date.now() + 7260000),
          },
        },
      );
      await call(
        "POST",
        "/reservations/" + booking._id + "/check-in",
        {},
        staff,
      );
      for (const status of ["confirmed", "preparing", "ready", "completed"])
        await call(
          "PATCH",
          "/orders/" + order._id + "/status",
          { status },
          staff,
        );
      await call(
        "PATCH",
        "/reservations/" + booking._id + "/status",
        { status: "completed" },
        staff,
      );
      await call(
        "POST",
        "/reviews",
        { reservation: booking._id, stars: 5, comment: "Fixture review" },
        a.token,
        201,
      );
      await call(
        "POST",
        "/reviews",
        { reservation: booking._id, stars: 5 },
        a.token,
        409,
      );
      assert.ok(
        (await call("GET", "/notifications", undefined, a.token)).notifications
          .length > 0,
      );
      assert.equal(
        (await call("GET", "/admin/overview", undefined, admin)).overview
          .totalRevenue,
        190000,
      );
      await call("POST", "/auth/logout", {}, a.token);
      await call("GET", "/auth/me", undefined, a.token, 401);
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((e) => (e ? reject(e) : resolve())),
      );
      if (
        mongoose.connection.name === dbName &&
        dbName.startsWith("restaurant_test_")
      )
        await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  },
);
