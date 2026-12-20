/**
 * Platform Intelligence Layer
 * Classifies submissions, routes notifications, and enriches data automatically.
 */

export type SubmissionKind =
  | "marketplace_order"   // product purchase from marketplace
  | "car_rental"          // vehicle rental booking
  | "car_sale_inquiry"    // car purchase inquiry
  | "property_rental"     // property rent inquiry
  | "property_sale"       // property purchase inquiry
  | "service_booking"     // any service appointment (salon, tech, etc.)
  | "travel_booking"      // trip/travel package booking
  | "event_booking"       // catering/event booking
  | "logistics_shipment"  // domestic/international shipment
  | "construction_quote"  // building/renovation quote request
  | "graphic_design"      // design service request
  | "feedback"            // customer feedback/review
  | "inquiry";            // general inquiry

export type SubmissionPriority = "low" | "normal" | "high" | "urgent";

export interface ClassificationResult {
  kind: SubmissionKind;
  priority: SubmissionPriority;
  requiresPayment: boolean;
  requiresScheduling: boolean;
  estimatedResponseHours: number;
  assignedTeam: string;
  autoActions: string[];
  tags: string[];
}

/**
 * Classify a submission based on type, payload, and amount.
 * Returns routing metadata for the admin dashboard and notification system.
 */
export function classifySubmission(
  type: string,
  payload: Record<string, unknown>,
  total?: number
): ClassificationResult {
  // ── Marketplace order ──────────────────────────────────────────────────
  if (type === "marketplace") {
    return {
      kind: "marketplace_order",
      priority: total && total > 10000 ? "high" : "normal",
      requiresPayment: true,
      requiresScheduling: false,
      estimatedResponseHours: 2,
      assignedTeam: "Marketplace",
      autoActions: ["send_order_confirmation", "reduce_stock", "notify_admin"],
      tags: ["order", "marketplace", total ? `GH₵${total}` : ""],
    };
  }

  // ── Car rental ────────────────────────────────────────────────────────
  if (type === "car-rental") {
    const kind = payload?.kind === "car-sale" ? "car_sale_inquiry" : "car_rental";
    return {
      kind,
      priority: kind === "car_sale_inquiry" ? "high" : "normal",
      requiresPayment: kind === "car_rental",
      requiresScheduling: kind === "car_rental",
      estimatedResponseHours: kind === "car_sale_inquiry" ? 4 : 1,
      assignedTeam: "Car Services",
      autoActions: ["send_booking_confirmation", "check_availability", "notify_admin"],
      tags: ["car", kind === "car_rental" ? "rental" : "sale"],
    };
  }

  // ── Property ──────────────────────────────────────────────────────────
  if (type === "construction") {
    const subtype = payload?.requestType as string;
    if (subtype === "property-rental") {
      return {
        kind: "property_rental",
        priority: "high",
        requiresPayment: false,
        requiresScheduling: true,
        estimatedResponseHours: 2,
        assignedTeam: "Real Estate",
        autoActions: ["send_viewing_confirmation", "notify_admin"],
        tags: ["property", "rental", "real-estate"],
      };
    }
    if (subtype === "property-sale") {
      return {
        kind: "property_sale",
        priority: "urgent",
        requiresPayment: false,
        requiresScheduling: true,
        estimatedResponseHours: 1,
        assignedTeam: "Real Estate",
        autoActions: ["send_inquiry_confirmation", "notify_admin", "assign_agent"],
        tags: ["property", "sale", "real-estate"],
      };
    }
    return {
      kind: "construction_quote",
      priority: total && total > 500000 ? "urgent" : "high",
      requiresPayment: false,
      requiresScheduling: true,
      estimatedResponseHours: 24,
      assignedTeam: "Construction",
      autoActions: ["send_quote_acknowledgment", "schedule_site_visit", "notify_admin"],
      tags: ["construction", "quote", payload?.projectType as string ?? ""],
    };
  }

  // ── Travel ────────────────────────────────────────────────────────────
  if (type === "travel") {
    return {
      kind: "travel_booking",
      priority: "high",
      requiresPayment: true,
      requiresScheduling: true,
      estimatedResponseHours: 4,
      assignedTeam: "Travel",
      autoActions: ["send_booking_confirmation", "reserve_slot", "send_itinerary", "notify_admin"],
      tags: ["travel", "trip", payload?.tripName as string ?? ""],
    };
  }

  // ── Events & Catering ─────────────────────────────────────────────────
  if (type === "event") {
    const guestCount = parseInt(payload?.numberOfGuests as string ?? "0");
    return {
      kind: "event_booking",
      priority: guestCount > 200 ? "urgent" : guestCount > 50 ? "high" : "normal",
      requiresPayment: true,
      requiresScheduling: true,
      estimatedResponseHours: 4,
      assignedTeam: "Events & Catering",
      autoActions: ["send_event_confirmation", "check_date_availability", "notify_admin"],
      tags: ["event", payload?.eventType as string ?? "catering", `${guestCount} guests`],
    };
  }

  // ── Logistics ─────────────────────────────────────────────────────────
  if (type === "logistics") {
    const tab = payload?.tab as string;
    const isInternational = tab === "international" || tab === "airfreight" || tab === "seafreight";
    return {
      kind: "logistics_shipment",
      priority: isInternational ? "high" : "normal",
      requiresPayment: true,
      requiresScheduling: false,
      estimatedResponseHours: isInternational ? 4 : 1,
      assignedTeam: "Logistics",
      autoActions: ["send_shipment_confirmation", "generate_tracking_number", "notify_admin"],
      tags: ["logistics", tab ?? "delivery", isInternational ? "international" : "domestic"],
    };
  }

  // ── Salon & Beauty ───────────────────────────────────────────────────
  if (type === "salon") {
    return {
      kind: "service_booking",
      priority: "normal",
      requiresPayment: false,
      requiresScheduling: true,
      estimatedResponseHours: 2,
      assignedTeam: "Salon & Beauty",
      autoActions: ["send_appointment_confirmation", "notify_admin"],
      tags: ["salon", "appointment", payload?.service as string ?? ""],
    };
  }

  // ── Tech Repairs ─────────────────────────────────────────────────────
  if (type === "tech-repair") {
    return {
      kind: "service_booking",
      priority: payload?.urgency === "urgent" ? "urgent" : "normal",
      requiresPayment: false,
      requiresScheduling: true,
      estimatedResponseHours: 2,
      assignedTeam: "Tech Repairs",
      autoActions: ["send_repair_confirmation", "notify_admin"],
      tags: ["tech", "repair", payload?.deviceType as string ?? ""],
    };
  }

  // ── Graphic Design ───────────────────────────────────────────────────
  if (type === "graphic-design") {
    return {
      kind: "graphic_design",
      priority: payload?.urgency === "rush" ? "urgent" : "normal",
      requiresPayment: true,
      requiresScheduling: false,
      estimatedResponseHours: 6,
      assignedTeam: "Design Studio",
      autoActions: ["send_design_brief_confirmation", "notify_admin"],
      tags: ["design", payload?.designType as string ?? "", payload?.urgency as string ?? "normal"],
    };
  }

  // ── Default / Inquiry ────────────────────────────────────────────────
  return {
    kind: "inquiry",
    priority: "normal",
    requiresPayment: false,
    requiresScheduling: false,
    estimatedResponseHours: 24,
    assignedTeam: "General",
    autoActions: ["send_inquiry_acknowledgment", "notify_admin"],
    tags: ["inquiry", type],
  };
}

/**
 * Generate a human-readable summary from submission payload.
 * Used in admin dashboard and notifications.
 */
export function generateSummary(type: string, payload: Record<string, unknown>, total?: number): string {
  const sym = "GH₵";
  switch (type) {
    case "marketplace":
      return `Marketplace order${total ? ` · ${sym}${total.toLocaleString()}` : ""}`;
    case "car-rental": {
      const car = payload?.car as string;
      const days = payload?.days as number;
      const kind = payload?.kind as string;
      if (kind === "car-sale") return `Car sale inquiry · ${car || "Vehicle"}`;
      return car ? `${car} · ${days || 1} day${days > 1 ? "s" : ""} rental` : "Car rental booking";
    }
    case "construction": {
      const pt = payload?.projectType as string;
      const subtype = payload?.requestType as string;
      if (subtype === "property-rental") return `Property rental enquiry · ${payload?.propertyName || "Property"}`;
      if (subtype === "property-sale") return `Property purchase enquiry · ${payload?.propertyName || "Property"}`;
      return `${pt?.replace(/-/g, " ") || "Construction"} request${total ? ` · est. ${sym}${total.toLocaleString()}` : ""}`;
    }
    case "travel":
      return `${payload?.tripName || "Trip"} booking · ${payload?.passengers || 1} passenger(s)${total ? ` · ${sym}${total.toLocaleString()}` : ""}`;
    case "event":
      return `${payload?.eventType || "Event"} · ${payload?.numberOfGuests || "?"} guests${total ? ` · ${sym}${total.toLocaleString()}` : ""}`;
    case "logistics":
      return `${(payload?.tab as string)?.replace(/-/g, " ") || "Logistics"} shipment${total ? ` · ${sym}${total.toLocaleString()}` : ""}`;
    case "salon":
      return `${payload?.service || "Salon"} appointment · ${payload?.appointmentDate || "TBD"}`;
    case "tech-repair":
      return `${payload?.deviceType || "Device"} repair · ${payload?.issue || "repair needed"}`;
    case "graphic-design":
      return `${payload?.designType || "Design"} project · ${payload?.urgency || "standard"} turnaround`;
    default:
      return `${type} request${total ? ` · ${sym}${total.toLocaleString()}` : ""}`;
  }
}
