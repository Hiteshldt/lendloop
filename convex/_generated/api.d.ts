/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as automationRuns from "../automationRuns.js";
import type * as crons from "../crons.js";
import type * as deliveries from "../deliveries.js";
import type * as http from "../http.js";
import type * as lib_activity from "../lib/activity.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_config from "../lib/config.js";
import type * as lib_dates from "../lib/dates.js";
import type * as lib_domain from "../lib/domain.js";
import type * as lib_errors from "../lib/errors.js";
import type * as lib_format from "../lib/format.js";
import type * as lib_functions from "../lib/functions.js";
import type * as lib_lifecycle from "../lib/lifecycle.js";
import type * as lib_loanOps from "../lib/loanOps.js";
import type * as lib_location from "../lib/location.js";
import type * as lib_sanitize from "../lib/sanitize.js";
import type * as lib_settings from "../lib/settings.js";
import type * as lib_signing from "../lib/signing.js";
import type * as lib_validators from "../lib/validators.js";
import type * as loans from "../loans.js";
import type * as outbox from "../outbox.js";
import type * as photos from "../photos.js";
import type * as seed from "../seed.js";
import type * as tools from "../tools.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  automationRuns: typeof automationRuns;
  crons: typeof crons;
  deliveries: typeof deliveries;
  http: typeof http;
  "lib/activity": typeof lib_activity;
  "lib/auth": typeof lib_auth;
  "lib/config": typeof lib_config;
  "lib/dates": typeof lib_dates;
  "lib/domain": typeof lib_domain;
  "lib/errors": typeof lib_errors;
  "lib/format": typeof lib_format;
  "lib/functions": typeof lib_functions;
  "lib/lifecycle": typeof lib_lifecycle;
  "lib/loanOps": typeof lib_loanOps;
  "lib/location": typeof lib_location;
  "lib/sanitize": typeof lib_sanitize;
  "lib/settings": typeof lib_settings;
  "lib/signing": typeof lib_signing;
  "lib/validators": typeof lib_validators;
  loans: typeof loans;
  outbox: typeof outbox;
  photos: typeof photos;
  seed: typeof seed;
  tools: typeof tools;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
