# SAMPLINGHUB — RFQ BACKEND IMPLEMENTATION REPORT & API CONTRACTS

**Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`  
**Dedicated Branch:** `fix/samplinghub-rfq-persistence`  
**Base Commit:** `ceaa316` (Prompt 20 Security Containment Verified)  
**Date:** November 9, 2026  
**Status:** **API SPECIFICATION COMPLETE — PROVIDER-INDEPENDENT IMPLEMENTATION VERIFIED**

---

## 1. Executive Summary

This report defines the complete API contracts, payload schemas, security policies, and error models for the SamplingHub persistent backend infrastructure. 

Prior to this implementation:
- RFQs were stored ephemerally in `/tmp` JSON files on serverless instances.
- Binary media attachments (photos and videos) captured in the frontend were discarded before transmission.
- Email notifications were delegated to an unauthenticated client-side FormSubmit AJAX service.
- Admins could not view, download, or stream buyer-uploaded fabric photos or video references.

The new architecture provides:
1. **Durable Persistence:** Unified database adapter pattern abstracting Supabase PostgreSQL and local storage.
2. **Binary Media Handling:** Dedicated `POST /api/rfq/upload` endpoint with MIME validation, 25 MB size limits, and secure UUID-keyed object references.
3. **Decoupled Server-Side Alerts:** Transactional lead notification system with complete failure isolation.
4. **Authorized Admin Streaming:** Authenticated endpoint `GET /api/admin/attachments` allowing staff to inspect high-resolution fabric samples and stream videos securely.

---

## 2. API Endpoint Contracts

### 2.1 Endpoint: `POST /api/rfq/submit`
Ingests new B2B quotation inquiries from website forms, video RFQ tools, and catalog download requests.

- **URL:** `/api/rfq/submit`
- **Method:** `POST`
- **Authentication:** None (Public endpoint with input sanitization and rate limiting)
- **Content-Type:** `application/json`

#### Request Headers
| Header | Required | Value |
| :--- | :--- | :--- |
| `Content-Type` | Yes | `application/json` |

#### Request Payload Schema
```json
{
  "fullName": "Marco Moretti",
  "companyName": "Moretti Tessuti Milano",
  "email": "m.moretti@morettitessuti.it",
  "phone": "+39 02 8945 2201",
  "productType": "Hardbound Wallpaper Catalogs",
  "quantity": "120 Units (45x45 cm)",
  "exportMarket": "European Union (Italy)",
  "specifications": "Heavy 420 GSM embossed vinyl sheets with room-scene visualizer separator sheets.",
  "source": "Website RFQ Form",
  "attachments": [
    {
      "id": "att-1731142800000-abcde",
      "name": "swatch_pattern_macro.jpg",
      "type": "image",
      "mimeType": "image/jpeg",
      "sizeBytes": 2450120,
      "sizeFormatted": "2.3 MB",
      "storagePath": "attachments/att-1731142800000-abcde.jpg"
    }
  ]
}
```

#### Field Validation Rules
| Field | Type | Mandatory | Validation Rules |
| :--- | :--- | :--- | :--- |
| `fullName` | String | Yes | 1–255 characters, HTML stripped. |
| `companyName` | String | No | 1–255 characters. Defaults to `fullName` if blank. |
| `email` | String | Yes | Must conform to standard email regex `^[^\s@]+@[^\s@]+\.[^\s@]+$`. Case-folded to lowercase. |
| `phone` | String | No | E.164 or formatted phone string. Max 64 chars. |
| `productType` | String | Yes | 1–128 characters. |
| `quantity` | String | Yes | 1–128 characters. |
| `exportMarket` | String | No | Defaults to `'International Export'`. Max 128 chars. |
| `specifications` | String | No | Max 4,000 characters. |
| `source` | String | No | Max 64 chars. Defaults to `'Website RFQ Form'`. |
| `attachments` | Array | No | Max 5 items. Each item must contain valid attachment metadata. |

#### Response Codes
- `201 Created`: RFQ stored successfully and notification queued.
  ```json
  {
    "success": true,
    "message": "RFQ received and logged with export engineering team.",
    "rfq": {
      "id": "RFQ-2026-9482",
      "fullName": "Marco Moretti",
      "companyName": "Moretti Tessuti Milano",
      "email": "m.moretti@morettitessuti.it",
      "phone": "+39 02 8945 2201",
      "productType": "Hardbound Wallpaper Catalogs",
      "quantity": "120 Units (45x45 cm)",
      "exportMarket": "European Union (Italy)",
      "specifications": "Heavy 420 GSM embossed vinyl sheets...",
      "attachments": [ ... ],
      "submittedAt": "2026-11-09T10:00:00.000Z",
      "status": "New"
    }
  }
  ```
- `400 Bad Request`: Missing mandatory fields or malformed email address.
  ```json
  {
    "error": "Missing mandatory fields: fullName, email, productType, and quantity are required."
  }
  ```
- `405 Method Not Allowed`: HTTP method is not POST or OPTIONS.

---

### 2.2 Endpoint: `POST /api/rfq/upload`
Accepts binary media files (video recordings or photos of fabric swatches) before or alongside RFQ submission.

- **URL:** `/api/rfq/upload`
- **Method:** `POST`
- **Authentication:** None (Public upload with strict size, rate, and MIME type enforcement)
- **Content-Type:** `application/json` (Base64 payload) or `multipart/form-data`

#### Request Payload (JSON Base64 Format)
```json
{
  "fileName": "swatch_texture_macro.jpg",
  "mimeType": "image/jpeg",
  "dataBase64": "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP..."
}
```

#### Upload Validation Constraints
1. **Allowed MIME Types:**
   - Images: `image/jpeg`, `image/png`, `image/webp`
   - Videos: `video/mp4`, `video/webm`, `video/quicktime`
2. **File Size Limit:**
   - Hard upper limit: **25 MB** (`26,214,400` bytes).
3. **Disallowed File Extensions:**
   - Files matching `.exe`, `.sh`, `.php`, `.svg`, `.bat`, `.cmd`, `.js`, `.py`, `.html`, or `.htm` are rejected immediately with HTTP 400.
4. **File Name Sanitization:**
   - Strips non-alphanumeric characters (except `.` and `-`) and prefixes a collision-resistant timestamp/UUID.

#### Response Codes
- `200 OK`: File processed and registered in storage.
  ```json
  {
    "success": true,
    "attachment": {
      "id": "att-1731142800000-a7b2c",
      "name": "swatch_texture_macro.jpg",
      "type": "image",
      "mimeType": "image/jpeg",
      "sizeBytes": 2048500,
      "sizeFormatted": "2.0 MB",
      "storagePath": "attachments/att-1731142800000-a7b2c.jpg"
    }
  }
  ```
- `400 Bad Request`: Invalid MIME type, dangerous file extension, or payload exceeding 25 MB.
  ```json
  {
    "error": "File size exceeds 25 MB limit."
  }
  ```

---

### 2.3 Endpoint: `GET /api/admin/rfqs`
Retrieves all persisted RFQ submissions for the authenticated administrator console.

- **URL:** `/api/admin/rfqs`
- **Method:** `GET`, `PATCH`, `DELETE`
- **Authentication:** **Required** (`samplinghub_admin_token` cookie or `Authorization: Bearer <token>`)

#### Request Headers
| Header | Required | Value |
| :--- | :--- | :--- |
| `Authorization` | Optional* | `Bearer <HMAC_SESSION_TOKEN>` |
| `Cookie` | Optional* | `samplinghub_admin_token=<HMAC_SESSION_TOKEN>` |
*\*At least one valid authentication mechanism must be present.*

#### Response Codes
- `200 OK`:
  ```json
  {
    "success": true,
    "count": 3,
    "rfqs": [
      {
        "id": "RFQ-2026-9041",
        "fullName": "Marco Moretti",
        "companyName": "Moretti Tessuti Milano",
        "email": "m.moretti@morettitessuti.it",
        "phone": "+39 02 8945 2201",
        "productType": "Hardbound Wallpaper Catalogs",
        "quantity": "120 Units (45x45 cm)",
        "exportMarket": "European Union (Italy)",
        "specifications": "Heavy 420 GSM embossed vinyl sheets...",
        "attachments": [
          {
            "id": "att-1731142800000-a7b2c",
            "name": "swatch_texture_macro.jpg",
            "type": "image",
            "sizeFormatted": "2.0 MB",
            "downloadUrl": "/api/admin/attachments?id=att-1731142800000-a7b2c"
          }
        ],
        "submittedAt": "2026-11-09T08:35:00.000Z",
        "status": "Under Review",
        "estimatedValueUsd": 14500,
        "internalNotes": ["Sample rolls arriving from Como next week."],
        "partnerAssigned": "Unit A - Precision Bookbinding"
      }
    ]
  }
  ```
- `401 Unauthorized`: Missing or invalid session token.
  ```json
  {
    "error": "Unauthorized: Admin session required"
  }
  ```

---

### 2.4 Endpoint: `GET /api/admin/attachments`
Streams or downloads binary attachment files (images/videos) associated with customer RFQs.

- **URL:** `/api/admin/attachments?id=<ATTACHMENT_ID>`
- **Method:** `GET`
- **Authentication:** **Required** (HMAC session token via Cookie or Bearer header)

#### Query Parameters
| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | String | Yes | Unique attachment identifier (`att-...`) |
| `download` | Boolean | No | If `'true'`, forces `Content-Disposition: attachment; filename=...` |

#### Response Codes
- `200 OK`: Binary stream with accurate `Content-Type` (`image/jpeg`, `video/mp4`, etc.) and `Cache-Control: private, max-age=3600`.
- `401 Unauthorized`: Request rejected if admin authentication token is missing or forged.
- `404 Not Found`: Attachment ID not found in database or storage.

---

## 3. Server-Side Email Notification Design

Lead alerts are processed by `api/_lib/notifications.ts` during RFQ ingestion.

### Key Architectural Safeguards:
1. **Decoupled Failure Boundary:**
   - If the transactional email dispatch fails (e.g. network timeout or invalid API key), the error is caught and logged.
   - The RFQ creation **still succeeds** (HTTP 201), and the inquiry is permanently recorded in database storage.
2. **Standard Notification Format:**
   - Subject: `[SamplingHub RFQ {reference_id}] {companyName} — {productType} ({quantity})`
   - Content: Structured plain-text and HTML summary including buyer contact info, requirements, and secure admin direct-access links.
3. **Dispatch Logging:**
   - Every dispatch attempt is recorded in `notification_logs` with provider HTTP status and response payload.
