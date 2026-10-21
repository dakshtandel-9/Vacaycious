import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const products = sqliteTable("products", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull(),
  description: text("description").notNull(),
  region: text("region").notNull(),
  imageKey: text("image_key").notNull(),
  pdfKey: text("pdf_key").notNull(),
  sample: integer("sample").notNull().default(0),
  active: integer("active").notNull().default(1),
  createdAt: integer("created_at").notNull(),
});

export const orders = sqliteTable("orders", {
  id: text("id").primaryKey(),
  razorpayOrderId: text("razorpay_order_id").unique(),
  razorpayPaymentId: text("razorpay_payment_id").unique(),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  amountPaise: integer("amount_paise").notNull(),
  currency: text("currency").notNull().default("INR"),
  status: text("status").notNull().default("pending"),
  emailStatus: text("email_status").notNull().default("pending"),
  createdAt: integer("created_at").notNull(),
  paidAt: integer("paid_at"),
});

export const orderItems = sqliteTable(
  "order_items",
  {
    orderId: text("order_id").notNull().references(() => orders.id),
    productId: text("product_id").notNull().references(() => products.id),
    title: text("title").notNull(),
    pdfKey: text("pdf_key").notNull(),
    pricePaise: integer("price_paise").notNull(),
  },
  (table) => [primaryKey({ columns: [table.orderId, table.productId] })],
);

export const adminLoginAttempts = sqliteTable("admin_login_attempts", {
  ipHash: text("ip_hash").primaryKey(),
  attempts: integer("attempts").notNull().default(0),
  firstAttemptAt: integer("first_attempt_at").notNull(),
  lockedUntil: integer("locked_until").notNull().default(0),
});
