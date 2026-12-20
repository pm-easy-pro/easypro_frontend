export interface LocationAlias {
  id: number;
  name: string;
}

export interface Location {
  id: number;
  district: string;
  district_display: string;
  official_address: string;
  description?: string;
  latitude?: string;
  longitude?: string;
  aliases: LocationAlias[];
}

export type ListingOwnerType = "owner" | "agent" | "company";

export interface OrganizationBrief {
  id: number;
  company_name: string;
  display_label: string;
  phone?: string;
  email?: string;
  address?: string;
  bio?: string;
  slug?: string;
  is_verified?: boolean;
  avatar_url?: string | null;
}

export interface CompanyAdmin {
  id: number;
  username: string;
  email: string;
  phone: string;
}

export interface Agent {
  id: number;
  agent_type: "individual" | "organization";
  display_name: string;
  company_name: string;
  title?: string;
  display_label: string;
  organization_name?: string | null;
  organization?: number | null;
  organization_detail?: OrganizationBrief | null;
  phone: string;
  contact_phones?: string[];
  email: string;
  address?: string;
  slug: string;
  is_verified: boolean;
  is_active?: boolean;
  membership_status?: "pending" | "approved" | "denied";
  membership_status_display?: string;
  bio?: string;
  avatar_url?: string | null;
  member_agents?: Agent[];
  member_count?: number;
  property_count?: number;
  admin?: CompanyAdmin | null;
  invite_code?: string | null;
  username?: string | null;
  reviewed_at?: string | null;
  reviewed_by_username?: string | null;
  has_pin?: boolean;
  pin_set_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AgentCompanyPayload {
  company_name: string;
  slug?: string;
  phone?: string;
  email?: string;
  address?: string;
  bio?: string;
  is_verified?: boolean;
  is_active?: boolean;
  clear_avatar?: boolean;
  admin_username?: string;
  admin_password?: string;
  admin_email?: string;
  admin_phone?: string;
}

export interface InviteCode {
  id: number;
  organization: number;
  organization_name: string;
  code: string;
  max_uses: number | null;
  uses_count: number;
  expires_at: string | null;
  note: string;
  is_active: boolean;
  is_redeemable: boolean;
  created_by?: number | null;
  created_by_username?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface InvitePreview {
  code: string;
  organization_id: number | null;
  organization_name: string | null;
  is_valid: boolean;
  message: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  display_name?: string;
  avatar_url?: string | null;
  is_staff?: boolean;
  is_company_admin?: boolean;
  profile_completed?: boolean;
  agent_profile?: Agent | null;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface Property {
  id: number;
  /** Random public id used in URLs (never the numeric id). */
  public_id?: string;
  /** URL segment: transliterated title + public_id, e.g. 3-oroo-bair-k7qx2m9a */
  slug?: string;
  title: string;
  description?: string;
  listing_owner_type?: ListingOwnerType;
  listing_owner_display?: string;
  agent?: number | null;
  agent_detail?: Agent | null;
  posted_by?: number | null;
  posted_by_detail?: User | null;
  related_properties?: Property[];
  listing_type: string;
  listing_type_display: string;
  property_type: string;
  property_type_display: string;
  condition: string;
  condition_display: string;
  district: string;
  official_address: string;
  unofficial_addresses: string[];
  location: number | null;
  location_detail?: Location;
  price: string;
  price_negotiable?: boolean;
  area_m2: string;
  room_count: number;
  floor?: number | null;
  total_floor?: number | null;
  has_elevator: boolean;
  window_count?: number | null;
  bathroom_count?: number | null;
  view_directions?: string[];
  view_directions_display?: string;
  garage: boolean;
  balcony: boolean;
  furnished: boolean;
  payment_terms?: string[];
  year_built?: number | null;
  latitude?: string;
  longitude?: string;
  is_verified: boolean;
  is_vip: boolean;
  /** Онцгой (ангиллын дээд хэсэг) идэвхтэй эсэх */
  is_featured?: boolean;
  /** «Яаралтай» шошго идэвхтэй эсэх */
  is_urgent?: boolean;
  bumped_at?: string | null;
  urgent_until?: string | null;
  featured_until?: string | null;
  vip_until?: string | null;
  /** Зарын хугацаа дуусах огноо (багцаас хамаарна) */
  expires_at?: string | null;
  views_count: number;
  status: string;
  status_display?: string;
  is_active?: boolean;
  thumbnail_url?: string | null;
  images: string[];
  videos?: string[];
  building_type?: string;
  parcel_number?: string;
  land_right_type?: string;
  land_right_type_display?: string;
  land_contract_start?: string | null;
  land_contract_end?: string | null;
  land_use_type?: string;
  land_use_type_display?: string;
  has_object?: boolean;
  object_area_m2?: string | number | null;
  object_year_built?: number | null;
  object_construction?: string;
  object_construction_display?: string;
  object_floors?: number | null;
  object_electricity?: string[];
  object_electricity_display?: string;
  object_water?: string[];
  object_water_display?: string;
  object_heating?: string[];
  object_heating_display?: string;
  /** Ангиллын нэмэлт мэдээлэл (src/lib/category-specs.ts) */
  specs?: Record<string, unknown>;
  contact_phone?: string;
  /** public | company | network */
  visibility_scopes?: string[];
  created_at: string;
  updated_at?: string;
}

export type VisibilityScope = "public" | "company" | "network";

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterOptions {
  listing_types: FilterOption[];
  listing_owner_types?: FilterOption[];
  property_types: FilterOption[];
  real_estate_types?: FilterOption[];
  land_types?: FilterOption[];
  conditions: FilterOption[];
  view_directions?: FilterOption[];
  districts: FilterOption[];
  district_choices: FilterOption[];
  payment_terms: FilterOption[];
  ordering: FilterOption[];
  locations: Location[];
}

export interface PropertyFilters {
  search?: string;
  listing_type?: string;
  district?: string;
  payment_terms?: string;
  locations?: string;
  property_type?: string;
  condition?: string;
  room_count?: string;
  price_min?: string;
  price_max?: string;
  area_min?: string;
  area_max?: string;
  ordering?: string;
  page?: number;
  agent?: string;
  posted_by?: string;
  mine?: boolean;
  exclude_property_type?: string;
  has_object?: string;
  /** Ангиллын шүүлтүүр: spec_*, year_built_min, floor_min, building_type_in ... */
  [key: string]: string | number | boolean | undefined;
}

export interface SubscriptionPackage {
  id: number;
  name: string;
  slug: string;
  description: string;
  target_type: "individual" | "organization";
  target_type_display: string;
  price: string;
  price_yearly: string | null;
  billing_period: "monthly" | "yearly";
  billing_period_display: string;
  max_listings: number;
  max_vip_listings: number;
  listing_duration_days: number;
  max_images: number;
  allow_video: boolean;
  bump_credits: number;
  featured_credits: number;
  vip_credits: number;
  verification_credits: number;
  seats: number;
  profile_level: "basic" | "verified" | "brand";
  crm_level: "none" | "views" | "leads" | "market";
  xml_import: boolean;
  features: string[];
  is_popular: boolean;
  sort_order: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type PromotionKind = "bump" | "urgent" | "featured" | "vip";

export interface PromotionProduct {
  id: number;
  code: string;
  name: string;
  description: string;
  kind: PromotionKind;
  kind_display: string;
  price: string;
  duration_days: number;
  quantity: number;
  is_active: boolean;
  sort_order: number;
}

export interface PlanCredit {
  monthly: number;
  used: number;
  plan_remaining: number;
  purchased: number;
}

export interface PlanUsage {
  plan_name: string;
  plan_slug: string;
  is_paid: boolean;
  active_listings: number;
  max_listings: number;
  listings_remaining: number;
  listing_duration_days: number;
  max_images: number;
  allow_video: boolean;
  seats: number;
  seats_used: number;
  profile_level: string;
  crm_level: string;
  credits: Record<"bump" | "featured" | "vip", PlanCredit>;
  limits_enforced: boolean;
}

export interface BillingOrder {
  id: number;
  reference: string;
  order_type: "subscription" | "promotion";
  order_type_display: string;
  package: number | null;
  package_name: string | null;
  billing_period: string;
  product: number | null;
  product_name: string | null;
  property: number | null;
  property_title: string | null;
  description: string;
  amount: string;
  status: "pending" | "paid" | "cancelled";
  status_display: string;
  payment_method: string;
  payment_method_display: string;
  paid_at: string | null;
  staff_note: string;
  user_name: string | null;
  user_phone: string;
  agent_name: string | null;
  created_at: string;
}

export interface PaymentInstructions {
  bank_name: string;
  account_number: string;
  account_holder: string;
  note: string;
}

export interface OrderResult {
  message?: string;
  applied?: boolean;
  order: BillingOrder | null;
  payment?: PaymentInstructions;
  usage?: PlanUsage;
}

export interface Subscription {
  id: number;
  package: SubscriptionPackage;
  status: "active" | "cancelled" | "expired" | "trial";
  status_display: string;
  started_at: string;
  expires_at: string;
  auto_renew: boolean;
  billing_period?: "monthly" | "yearly";
  cancelled_at: string | null;
  days_remaining: number;
}

export interface SubscriptionUsage {
  listings_count: number;
  vip_listings_count: number;
  max_listings: number;
  max_vip_listings: number;
  listings_remaining: number;
  vip_listings_remaining: number;
}

export interface SubscriptionPackagePayload {
  name: string;
  slug?: string;
  description?: string;
  target_type: "individual" | "organization";
  price: number;
  price_yearly?: number | null;
  billing_period: "monthly" | "yearly";
  max_listings: number;
  max_vip_listings: number;
  listing_duration_days?: number;
  max_images?: number;
  allow_video?: boolean;
  bump_credits?: number;
  featured_credits?: number;
  vip_credits?: number;
  verification_credits?: number;
  seats?: number;
  profile_level?: string;
  crm_level?: string;
  xml_import?: boolean;
  features: string[];
  is_popular?: boolean;
  sort_order?: number;
  is_active?: boolean;
}

export interface DashboardStats {
  has_agent_profile: boolean;
  agent_type: "individual" | "organization" | null;
  subscription: Subscription | null;
  usage: SubscriptionUsage;
  packages_target: "individual" | "organization" | null;
  stats: {
    total_listings: number;
    total_views: number;
    vip_listings: number;
    active_subscription: boolean;
  };
}

export interface PropertyViewRecordResponse {
  recorded: boolean;
  viewer_key: string;
  views_count: number;
}

export interface PropertyViewerRow {
  viewer_key: string;
  is_anonymous: boolean;
  display_name: string;
  phone: string;
  user_id: number | null;
  view_count: number;
  first_viewed_at: string;
  last_viewed_at: string;
  views_last_7_days: number;
}

export interface PropertyViewersAnalytics {
  summary: {
    total_views: number;
    unique_viewers: number;
    authenticated_viewers: number;
    anonymous_viewers: number;
    views_last_7_days: number;
    views_last_30_days: number;
    property_views_count: number;
  };
  viewers: PropertyViewerRow[];
  daily: { date: string; count: number }[];
}
