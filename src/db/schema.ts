import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  numeric,
  jsonb,
  uuid,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ─────────────────────────────────────────────
// USERS
// ─────────────────────────────────────────────
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash"),
    firstName: text("first_name"),
    lastName: text("last_name"),
    phone: text("phone"),
    role: text("role").notNull().default("customer"), // "customer" | "staff" | "admin"
    sessionVersion: integer("session_version").notNull().default(0),
    emailVerified: boolean("email_verified").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("users_email_idx").on(t.email),
    index("users_role_idx").on(t.role),
  ]
);

// ─────────────────────────────────────────────
// PENDING REGISTRATIONS  (staged sign-up before OTP verify)
// ─────────────────────────────────────────────
export const pendingRegistrations = pgTable(
  "pending_registrations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    phone: text("phone"),
    otpCode: text("otp_code").notNull(),
    attempts: integer("attempts").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("pending_reg_email_idx").on(t.email)]
);

// ─────────────────────────────────────────────
// OTP CODES
// ─────────────────────────────────────────────
export const otpCodes = pgTable(
  "otp_codes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    code: text("code").notNull(),
    type: text("type").notNull(), // "email_verification" | "password_reset" | "login"
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    attempts: integer("attempts").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("otp_email_type_idx").on(t.email, t.type),
    index("otp_user_idx").on(t.userId),
  ]
);

// ─────────────────────────────────────────────
// PRODUCTS  (marketplace inventory)
// ─────────────────────────────────────────────
export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    description: text("description"),
    price: numeric("price", { precision: 12, scale: 2 }).notNull().default("0"),
    stock: integer("stock").notNull().default(0),
    category: text("category"),
    imageUrl: text("image_url"),
    isActive: boolean("is_active").notNull().default(true),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("products_category_idx").on(t.category),
    index("products_active_idx").on(t.isActive),
  ]
);

// ─────────────────────────────────────────────
// SERVICES  (bookable service offerings)
// ─────────────────────────────────────────────
export const services = pgTable(
  "services",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    description: text("description"),
    price: numeric("price", { precision: 12, scale: 2 }).notNull().default("0"),
    maxSlots: integer("max_slots").notNull().default(10),
    availableSlots: integer("available_slots").notNull().default(10),
    category: text("category"),
    imageUrl: text("image_url"),
    isActive: boolean("is_active").notNull().default(true),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("services_category_idx").on(t.category)]
);

// ─────────────────────────────────────────────
// SUBMISSIONS  (bookings & orders from public forms)
// ─────────────────────────────────────────────
export const submissions = pgTable(
  "submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: text("type").notNull(), // "marketplace" | "construction" | "event" | etc.
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    status: text("status").notNull().default("pending"), // "pending" | "reviewed" | "accepted" | "completed" | "rejected"
    total: numeric("total", { precision: 12, scale: 2 }),
    currency: text("currency").notNull().default("GHS"),
    // customer snapshot (denormalised so we keep it even if user deletes their account)
    firstName: text("first_name"),
    lastName: text("last_name"),
    email: text("email"),
    phone: text("phone"),
    summary: text("summary"),
    payload: jsonb("payload"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("submissions_type_idx").on(t.type),
    index("submissions_user_idx").on(t.userId),
    index("submissions_status_idx").on(t.status),
    index("submissions_email_idx").on(t.email),
    index("submissions_created_idx").on(t.createdAt),
  ]
);

// ─────────────────────────────────────────────
// ORDERS  (processed marketplace orders)
// ─────────────────────────────────────────────
export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderNumber: text("order_number").notNull().unique(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    status: text("status").notNull().default("pending"), // "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled"
    total: numeric("total", { precision: 12, scale: 2 }).notNull(),
    currency: text("currency").notNull().default("GHS"),
    submissionId: uuid("submission_id").references(() => submissions.id, { onDelete: "set null" }),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("orders_user_idx").on(t.userId),
    index("orders_status_idx").on(t.status),
    uniqueIndex("orders_number_idx").on(t.orderNumber),
  ]
);

// ─────────────────────────────────────────────
// ORDER ITEMS
// ─────────────────────────────────────────────
export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    quantity: integer("quantity").notNull().default(1),
    unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)]
);

// ─────────────────────────────────────────────
// BOOKINGS  (processed service bookings)
// ─────────────────────────────────────────────
export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingNumber: text("booking_number").notNull().unique(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    serviceId: uuid("service_id").references(() => services.id, { onDelete: "set null" }),
    status: text("status").notNull().default("pending"), // "pending" | "confirmed" | "scheduled" | "in_progress" | "completed" | "cancelled"
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    submissionId: uuid("submission_id").references(() => submissions.id, { onDelete: "set null" }),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("bookings_user_idx").on(t.userId),
    index("bookings_service_idx").on(t.serviceId),
    index("bookings_status_idx").on(t.status),
    uniqueIndex("bookings_number_idx").on(t.bookingNumber),
  ]
);

// ─────────────────────────────────────────────
// RECEIPTS  (POS receipts / estimates / tickets)
// ─────────────────────────────────────────────
export const receipts = pgTable(
  "receipts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    receiptNumber: text("receipt_number").notNull().unique(),
    type: text("type").notNull().default("service_receipt"), // "construction_estimate" | "trip_ticket" | "event_receipt" | "service_receipt" | "order_receipt"
    status: text("status").notNull().default("draft"), // "draft" | "sent" | "paid" | "void"
    customerName: text("customer_name"),
    customerEmail: text("customer_email"),
    customerPhone: text("customer_phone"),
    customerAddress: text("customer_address"),
    title: text("title"),
    description: text("description"),
    notes: text("notes"),
    terms: text("terms"),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    items: jsonb("items"), // Array of { name, qty, unitPrice, total }
    subtotal: numeric("subtotal", { precision: 12, scale: 2 }),
    laborCost: numeric("labor_cost", { precision: 12, scale: 2 }),
    tax: numeric("tax", { precision: 12, scale: 2 }),
    discount: numeric("discount", { precision: 12, scale: 2 }),
    total: numeric("total", { precision: 12, scale: 2 }).notNull(),
    amountPaid: numeric("amount_paid", { precision: 12, scale: 2 }),
    currency: text("currency").notNull().default("GHS"),
    tripDetails: jsonb("trip_details"),
    metadata: jsonb("metadata"),
    submissionId: uuid("submission_id").references(() => submissions.id, { onDelete: "set null" }),
    bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "set null" }),
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("receipts_status_idx").on(t.status),
    index("receipts_customer_email_idx").on(t.customerEmail),
    uniqueIndex("receipts_number_idx").on(t.receiptNumber),
  ]
);

// ─────────────────────────────────────────────
// CMS CONTENT  (branding, settings, pages)
// ─────────────────────────────────────────────
export const cmsContent = pgTable(
  "cms_content",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title"),
    content: jsonb("content"),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("cms_slug_idx").on(t.slug)]
);

// ─────────────────────────────────────────────
// INBOX MESSAGES  (direct user notifications)
// ─────────────────────────────────────────────
export const inboxMessages = pgTable(
  "inbox_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    message: text("message").notNull(),
    type: text("type").notNull().default("system"), // "order_update" | "booking_update" | "promotion" | "announcement" | "system" | "welcome" | etc.
    priority: text("priority").notNull().default("normal"), // "low" | "normal" | "high" | "urgent"
    relatedType: text("related_type"), // "order" | "booking" | "product" | "service"
    relatedId: uuid("related_id"),
    trackingNumber: text("tracking_number"),
    metadata: jsonb("metadata"),
    isRead: boolean("is_read").notNull().default(false),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("inbox_user_idx").on(t.userId),
    index("inbox_read_idx").on(t.userId, t.isRead),
  ]
);

// ─────────────────────────────────────────────
// BROADCAST MESSAGES  (admin → all/role)
// ─────────────────────────────────────────────
export const broadcastMessages = pgTable(
  "broadcast_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    message: text("message").notNull(),
    type: text("type").notNull().default("announcement"), // "promotion" | "announcement" | "system" | "maintenance"
    priority: text("priority").notNull().default("normal"),
    targetRole: text("target_role"), // null = all; "customer" | "staff"
    serviceLine: text("service_line"),
    isActive: boolean("is_active").notNull().default(true),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("broadcast_active_idx").on(t.isActive)]
);

// ─────────────────────────────────────────────
// BROADCAST READS  (track per-user read state)
// ─────────────────────────────────────────────
export const broadcastReads = pgTable(
  "broadcast_reads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    broadcastId: uuid("broadcast_id")
      .notNull()
      .references(() => broadcastMessages.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    readAt: timestamp("read_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("broadcast_reads_user_idx").on(t.userId),
    uniqueIndex("broadcast_reads_unique_idx").on(t.broadcastId, t.userId),
  ]
);


// ─────────────────────────────────────────────
// PAYMENTS  (separate from order/booking status)
// One submission can have multiple payment attempts.
// ─────────────────────────────────────────────
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    submissionId: uuid("submission_id").references(() => submissions.id, { onDelete: "cascade" }),
    reference: text("reference").notNull().unique(),
    provider: text("provider").notNull().default("paystack"),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    currency: text("currency").notNull().default("GHS"),
    status: text("status").notNull().default("pending"),
    gatewayResponse: jsonb("gateway_response"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("payments_submission_idx").on(t.submissionId),
    index("payments_status_idx").on(t.status),
    uniqueIndex("payments_reference_idx").on(t.reference),
  ]
);

// ─────────────────────────────────────────────
// QUOTATIONS  (quotes for project inquiries, services)
// ─────────────────────────────────────────────
export const quotations = pgTable(
  "quotations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull().unique(),
    inquiryId: uuid("inquiry_id"),
    submissionId: uuid("submission_id").references(() => submissions.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    description: text("description"),
    items: jsonb("items"),
    subtotal: numeric("subtotal", { precision: 12, scale: 2 }),
    laborCost: numeric("labor_cost", { precision: 12, scale: 2 }),
    tax: numeric("tax", { precision: 12, scale: 2 }),
    discount: numeric("discount", { precision: 12, scale: 2 }),
    total: numeric("total", { precision: 12, scale: 2 }).notNull(),
    currency: text("currency").notNull().default("GHS"),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    status: text("status").notNull().default("draft"),
    terms: text("terms"),
    notes: text("notes"),
    customerEmail: text("customer_email"),
    customerName: text("customer_name"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("quotations_inquiry_idx").on(t.inquiryId),
    index("quotations_status_idx").on(t.status),
    uniqueIndex("quotations_reference_idx").on(t.reference),
  ]
);

// ─────────────────────────────────────────────
// PROJECT INQUIRIES  (custom projects: software, construction, events, design, IT)
// Separate from marketplace orders and service bookings.
// ─────────────────────────────────────────────
export const projectInquiries = pgTable(
  "project_inquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull().unique(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    category: text("category").notNull(),
    title: text("title"),
    description: text("description").notNull(),
    requirements: jsonb("requirements"),
    deliverables: text("deliverables"),
    budgetMin: numeric("budget_min", { precision: 12, scale: 2 }),
    budgetMax: numeric("budget_max", { precision: 12, scale: 2 }),
    currency: text("currency").notNull().default("GHS"),
    expectedTimeline: text("expected_timeline"),
    status: text("status").notNull().default("new"),
    assignedTo: text("assigned_to"),
    priority: text("priority").notNull().default("normal"),
    notes: text("notes"),
    quotationId: uuid("quotation_id"),
    firstName: text("first_name"),
    lastName: text("last_name"),
    email: text("email"),
    phone: text("phone"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("project_inquiries_category_idx").on(t.category),
    index("project_inquiries_status_idx").on(t.status),
    index("project_inquiries_email_idx").on(t.email),
    uniqueIndex("project_inquiries_reference_idx").on(t.reference),
  ]
);

// ─────────────────────────────────────────────
// VEHICLES  (car sales + rental listings)
// ─────────────────────────────────────────────
export const vehicles = pgTable(
  "vehicles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: text("type").notNull().default("sale"),
    make: text("make").notNull(),
    model: text("model").notNull(),
    year: integer("year"),
    trim: text("trim"),
    condition: text("condition"),
    mileage: integer("mileage"),
    fuelType: text("fuel_type"),
    transmission: text("transmission"),
    engineCapacity: text("engine_capacity"),
    color: text("color"),
    vin: text("vin"),
    location: text("location"),
    price: numeric("price", { precision: 12, scale: 2 }).notNull(),
    description: text("description"),
    specifications: jsonb("specifications"),
    images: jsonb("images"),
    features: jsonb("features"),
    availability: text("availability").notNull().default("available"),
    isActive: boolean("is_active").notNull().default(true),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("vehicles_type_idx").on(t.type),
    index("vehicles_make_model_idx").on(t.make, t.model),
    index("vehicles_availability_idx").on(t.availability),
    index("vehicles_active_idx").on(t.isActive),
  ]
);

// ─────────────────────────────────────────────
// VEHICLE INQUIRIES  (test drives, inspections, purchase/rental inquiries)
// ─────────────────────────────────────────────
export const vehicleInquiries = pgTable(
  "vehicle_inquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    vehicleId: uuid("vehicle_id"),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    type: text("type").notNull().default("inquiry"),
    message: text("message"),
    preferredDate: timestamp("preferred_date", { withTimezone: true }),
    status: text("status").notNull().default("pending"),
    firstName: text("first_name"),
    lastName: text("last_name"),
    email: text("email"),
    phone: text("phone"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("vehicle_inquiries_vehicle_idx").on(t.vehicleId),
    index("vehicle_inquiries_status_idx").on(t.status),
  ]
);

// ─────────────────────────────────────────────
// SUPPORT CONVERSATIONS  (customer messaging — separate from orders/bookings)
// ─────────────────────────────────────────────
export const supportConversations = pgTable(
  "support_conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull().unique(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    subject: text("subject").notNull(),
    category: text("category").notNull().default("general"),
    priority: text("priority").notNull().default("normal"),
    status: text("status").notNull().default("new"),
    assignedTo: text("assigned_to"),
    firstName: text("first_name"),
    lastName: text("last_name"),
    email: text("email"),
    phone: text("phone"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("support_conv_user_idx").on(t.userId),
    index("support_conv_status_idx").on(t.status),
    index("support_conv_category_idx").on(t.category),
    uniqueIndex("support_conv_reference_idx").on(t.reference),
  ]
);

// ─────────────────────────────────────────────
// SUPPORT MESSAGES  (individual messages within a conversation)
// ─────────────────────────────────────────────
export const supportMessages = pgTable(
  "support_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => supportConversations.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id").references(() => users.id, { onDelete: "set null" }),
    senderRole: text("sender_role").notNull().default("customer"),
    message: text("message").notNull(),
    attachments: jsonb("attachments"),
    isInternal: boolean("is_internal").notNull().default(false),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("support_msg_conv_idx").on(t.conversationId)]
);

// ─────────────────────────────────────────────
// AUDIT LOGS  (admin action tracking)
// ─────────────────────────────────────────────
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    adminId: uuid("admin_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    details: jsonb("details"),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("audit_admin_idx").on(t.adminId),
    index("audit_entity_idx").on(t.entityType, t.entityId),
  ]
);


// ─────────────────────────────────────────────
// MARKETPLACE RESERVATIONS
// A server-created checkout intent that temporarily reserves CMS catalogue
// stock before Paystack is opened. This is the source of truth for payment
// reconciliation and exactly-once stock release.
// ─────────────────────────────────────────────
export const marketplaceReservations = pgTable(
  "marketplace_reservations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull().unique(),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    customerEmail: text("customer_email").notNull(),
    customerFirstName: text("customer_first_name"),
    customerLastName: text("customer_last_name"),
    customerPhone: text("customer_phone"),
    deliveryRegion: text("delivery_region").notNull(),
    deliveryAddress: text("delivery_address").notNull(),
    items: jsonb("items").notNull(),
    subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull(),
    shipping: numeric("shipping", { precision: 12, scale: 2 }).notNull(),
    total: numeric("total", { precision: 12, scale: 2 }).notNull(),
    currency: text("currency").notNull().default("GHS"),
    status: text("status").notNull().default("reserved"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    paymentVerifiedAt: timestamp("payment_verified_at", { withTimezone: true }),
    stockRestoredAt: timestamp("stock_restored_at", { withTimezone: true }),
    submissionId: uuid("submission_id").references(() => submissions.id, { onDelete: "set null" }),
    authorizationUrl: text("authorization_url"),
    accessCode: text("access_code"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("marketplace_reservations_status_expiry_idx").on(t.status, t.expiresAt),
    index("marketplace_reservations_user_idx").on(t.userId),
    uniqueIndex("marketplace_reservations_reference_idx").on(t.reference),
  ]
);

// ─────────────────────────────────────────────
// ORDER STATUS HISTORY
// Immutable audit trail for customer-visible order and admin status changes.
// ─────────────────────────────────────────────
export const orderStatusEvents = pgTable(
  "order_status_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    submissionId: uuid("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }),
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    note: text("note"),
    changedBy: uuid("changed_by").references(() => users.id, { onDelete: "set null" }),
    isCustomerVisible: boolean("is_customer_visible").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("order_status_events_submission_idx").on(t.submissionId, t.createdAt),
  ]
);

// ─────────────────────────────────────────────
// PERSISTENT RATE LIMIT BUCKETS
// Shared across serverless instances; keys are hashed by the rate-limit helper.
// ─────────────────────────────────────────────
export const rateLimitBuckets = pgTable(
  "rate_limit_buckets",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull().default(0),
    resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("rate_limit_buckets_reset_idx").on(t.resetAt)]
);
