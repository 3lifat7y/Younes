# QZ Tray Certificate Trust & Digital Signing Audit Report

**Target System:** Younes Perfumes & Cosmetics POS System (Younes POS)  
**Component:** Thermal Receipt & Barcode Label Silent Printing Integration  
**Date of Audit:** 2026-11-17  
**Auditor:** Senior Full Stack .NET & Angular Systems Engineer  
**Status:** Audit & Investigation Complete — Strict Read-Only Mode (No files modified)

---

## 1. Executive Summary

When attempting to print receipts (`الفاتوره`) or barcode labels (`Barcode`) via QZ Tray 2.3.0 from `http://localhost:4200`, cashiers encounter an `Action Required` security prompt displaying:
- **Organization:** `Younes Perfumes & Cosmetics`
- **Common Name:** `Younes POS Digital Signing`
- **Certificate Status:** `Valid`
- **Validity:** `Valid` (Digital signature verified)
- **Trusted:** `Untrusted website`
- **Behavior:** The `Allow` button is active for one-time printing, but if the cashier checks **`Remember this decision`**, the `Allow` button immediately becomes **disabled / greyed out**.

### Root Cause Summary
1. **The "Untrusted website" Status:**  
   QZ Tray maintains an internal Java certificate trust store (`qz.auth.Certificate.rootCAs`) containing only the official QZ Industries Root CA. The POS certificate is a **self-signed X.509 certificate** generated dynamically by the .NET backend. Because no enterprise override root (`override.crt` or `authcert.override`) is configured in `C:\Program Files\QZ Tray`, QZ Tray cannot build a certificate chain to a trusted root anchor (`[WARN] Problem building certificate chain`). Consequently, QZ Tray marks the certificate `isTrusted() = false` and assigns the label `Untrusted website` to the trust status field.
2. **The Disabled "Allow" Button:**  
   In QZ Tray's source code (`qz.ui.GatewayDialog.java`, line 129), the checkbox change listener enforces:
   ```java
   rememberCheckbox.addActionListener(e -> 
       allowButton.setEnabled(!rememberCheckbox.isSelected() || request.isVerified())
   );
   ```
   Because `request.isVerified()` requires `certificate.isTrusted() && validity == Validity.TRUSTED`, it evaluates to `false`. When `rememberCheckbox` is checked (`true`), the condition evaluates to `!true || false` $\rightarrow$ `false`.  
   **QZ Tray's security model intentionally prevents users from permanently whitelisting (`allowed.dat`) any certificate that does not chain to a trusted root authority.**
3. **Volatile Certificate Persistence:**  
   The .NET backend currently writes `qz-signing.pfx` into `AppContext.BaseDirectory` (`bin\Debug\net10.0\certs\qz-signing.pfx`). A `dotnet clean` or rebuild wipes this file, causing the backend to generate a brand new certificate and RSA keypair on the next startup, invalidating any client-side trust established previously.

---

## 2. Current Architecture

### 2.1 Component Interaction Overview

```mermaid
sequenceDiagram
    autonumber
    participant Browser as Angular 19 Client (localhost:4200)
    participant Backend as ASP.NET Core (.NET 10)
    participant QZTray as QZ Tray 2.3.0 Desktop Daemon
    participant Printer as Thermal / Barcode Hardware

    Note over Browser,Backend: Step 1: Security Initialization
    Browser->>Backend: GET /api/v1/printing/certificate (AllowAnonymous)
    Backend-->>Browser: Public X.509 Certificate (PEM)
    Browser->>QZTray: ws://localhost:8182 (Handshake + certificate)
    Note over QZTray: Validates Cert against Root CAs<br/>Result: Fails chain -> Untrusted

    Note over Browser,Backend: Step 2: Print Job Dispatch
    Browser->>Browser: qz.print(config, data)
    Browser->>QZTray: Send print request payload
    QZTray-->>Browser: Request signature for payload (toSign)
    Browser->>Backend: POST /api/v1/printing/sign (Bearer JWT, { toSign })
    Note over Backend: Signs SHA-512 with RSA Private Key
    Backend-->>Browser: { signature: "base64..." }
    Browser->>QZTray: Return signature

    Note over QZTray: Evaluates GatewayDialog<br/>Signature: Valid<br/>Trust: Untrusted website<br/>Remember checked? -> Allow DISABLED!
    QZTray-->>Printer: Only prints if Allow clicked with Remember UNCHECKED
```

### 2.2 Component Roles & File Locations

| Component | Physical Path | Primary Responsibility |
|---|---|---|
| **`QzTraySigningService.cs`** | `Backend\src\PosSystem.Infrastructure\Services\QzTraySigningService.cs` | Manages RSA-2048 keypair, loads/generates self-signed X.509 certificate, issues SHA-512 PKCS#1 signatures. Registered as Singleton. |
| **`IQzTraySigningService.cs`** | `Backend\src\PosSystem.Application\Common\Interfaces\IQzTraySigningService.cs` | Application interface for public cert retrieval and data signing. |
| **`PrintingController.cs`** | `Backend\src\PosSystem.Api\Controllers\PrintingController.cs` | REST endpoints: `GET certificate` (public PEM) and `POST sign` (authorized payload signing). |
| **`appsettings.json`** | `Backend\src\PosSystem.Api\appsettings.json` | Specifies `Printing:CertificatePath` (`certs/qz-signing.pfx`) and password. |
| **`QzTrayService.ts`** | `Frontend\src\app\core\services\qz-tray.service.ts` | Manages WebSocket connection to `ws://localhost:8182`, registers `setCertificatePromise` and `setSignaturePromise`. |
| **`SilentPrintingService.ts`** | `Frontend\src\app\core\services\silent-printing.service.ts` | Formats pixel HTML payloads (80mm receipts & 38x25mm labels), dispatches jobs to `qz.print()`. |
| **`PrintingConfigurationService.ts`** | `Frontend\src\app\core\services\printing-configuration.service.ts` | Stores printer mappings in `localStorage` (`الفاتوره` for receipts, `Barcode` for stickers). |

---

## 3. Certificate Inspection

Direct inspection of the active certificate stored in `Backend\src\PosSystem.Api\bin\Debug\net10.0\certs\qz-signing.pfx` revealed the following cryptographic metadata:

| Attribute | Inspected Value | Conformance Evaluation |
|---|---|---|
| **Subject** | `CN=Younes POS Digital Signing, O=Younes Perfumes & Cosmetics, C=EG` | Valid X.500 Distinguished Name |
| **Issuer** | `CN=Younes POS Digital Signing, O=Younes Perfumes & Cosmetics, C=EG` | Self-signed (Subject == Issuer) |
| **Not Before (Valid From)** | `2026-11-16 00:16:06 UTC` | Active and in effect |
| **Not After (Valid To)** | `2036-11-17 00:16:06 UTC` | 10-year validity window |
| **SHA-1 Thumbprint** | `883683036174D61BFFFC1609FB32AD0DB779320A` | Stable until rebuild |
| **Public Key Algorithm** | `RSA` (`1.2.840.113549.1.1.1`) | Fully supported by QZ Tray |
| **Key Size** | `2048 bits` | Standard enterprise security |
| **Signature Algorithm** | `sha512RSA` (`1.2.840.113549.1.1.13`) | Matches QZ Tray SHA-512 configuration |
| **Basic Constraints** | `Subject Type=End Entity, Path Length=None` | Critical: False (Configured as leaf) |
| **Key Usage** | `Digital Signature (80)` | Critical: True |
| **Extended Key Usage (EKU)** | *None configured* | Not required by QZ Tray |
| **Subject Alternative Name** | *None configured* | Not required for code signing certs |
| **Private Key Stored** | `True` (PKCS#12 exportable) | Kept on server backend |

---

## 4. Cryptographic Verification

A cryptographic test was performed against `qz-signing.pfx` without altering file state:
1. **Key Match Verification:** The private key extracted via `cert.GetRSAPrivateKey()` was used to sign a test byte sequence with `HashAlgorithmName.SHA512` and `RSASignaturePadding.Pkcs1`.
2. **Public Key Verification:** The corresponding public key extracted via `cert.GetRSAPublicKey()` was used to verify the generated signature.
3. **Result:**  
   $$\text{Signature Verification Result} = \mathbf{TRUE}$$  
   $$\text{Base64 Signature Length} = 344\text{ chars (256 bytes)}$$
4. **Backend/Frontend Protocol Match:**
   - Frontend registers `qz.security.setSignatureAlgorithm('SHA512')`.
   - Backend signs using `RSASignaturePadding.Pkcs1` with `HashAlgorithmName.SHA512`.
   - QZ Tray verifies incoming signatures with Java's `Signature.getInstance("SHA512withRSA")`.
   - The digital signature is **100% mathematically valid and compatible with QZ Tray**.

---

## 5. QZ Tray Trust Investigation

### 5.1 The Distinction Between Certificate Validity and Website Trust

QZ Tray separates cryptographic verification into three distinct layers:

| Layer | Criteria | Current POS Status | QZ Tray Assessment |
|---|---|---|---|
| **1. Cryptographic Format** | Is the X.509 certificate well-formed? Are dates current? | Valid X.509 v3, dates 2026 to 2036. | `Certificate: Valid` |
| **2. Message Integrity** | Does the RSA signature match the requested message? | SHA-512 PKCS#1 signature verified by public key. | `Validity: Valid` |
| **3. Identity Trust (CA)** | Does the certificate chain to a recognized Root CA? | Self-signed. No trust anchor found in QZ `rootCAs`. | `Trusted: Untrusted website` |

### 5.2 Decompiled QZ Tray Source Code Evidence

Inspection of `C:\Program Files\QZ Tray\qz-tray.jar` (and official QZ Tray repository source files) confirms the exact mechanics:

#### A. Why the Dialog Displays "Untrusted website"
In `qz.ui.component.table.CertificateField.java`:
```java
public String calculateValue(Certificate cert) {
    if (cert.isThirdParty())    return Constants.THIRD_PARTY_CERT; // "Third-party issued"
    if (cert.isSponsored())     return Constants.SPONSORED_CERT;   // "Sponsored organization"
    if (cert.isTrustBuiltIn()) return Constants.STRICT_MODE_CERT; // "Strictly permitted"
    return Constants.UNTRUSTED_CERT;                              // "Untrusted website"
}
```
Because the self-signed certificate is not in QZ Tray's CA trust store, `isTrusted()` returns `false`, causing the table to render `Untrusted website`. This label refers to the **certificate identity**, not the HTTP/HTTPS scheme of `http://localhost:4200`.

#### B. Why the "Allow" Button Is Disabled
In `qz.ui.GatewayDialog.java` (lines 127–130):
```java
rememberCheckbox = new JCheckBox(CHECKBOX_REMEMBER, false);
rememberCheckbox.setMnemonic(KeyEvent.VK_R);
rememberCheckbox.addActionListener(e -> 
    allowButton.setEnabled(!rememberCheckbox.isSelected() || request.isVerified())
);
```
In `qz.auth.Request.java` (lines 108–110):
```java
public boolean isVerified() {
    return certificate.isTrusted() && validity == Validity.TRUSTED;
}
```
Truth Table for `allowButton.isEnabled()`:

| `certificate.isTrusted()` | `rememberCheckbox.isSelected()` | Expression Evaluation | `Allow` Button State |
|---|---|---|---|
| `false` (Current state) | `false` (Unchecked) | `!false \|\| false` $\rightarrow$ `true \|\| false` $\mathbf{= \text{true}}$ | **ENABLED** (One-time allow) |
| `false` (Current state) | `true` (Checked by user) | `!true \|\| false` $\rightarrow$ `false \|\| false` $\mathbf{= \text{false}}$ | **DISABLED / GREYED OUT** |
| `true` (With `override.crt`) | `false` (Unchecked) | `!false \|\| true` $\rightarrow$ `true \|\| true` $\mathbf{= \text{true}}$ | **ENABLED** |
| `true` (With `override.crt`) | `true` (Checked by user) | `!true \|\| true` $\rightarrow$ `false \|\| true` $\mathbf{= \text{true}}$ | **ENABLED** (Saved to `allowed.dat`) |

#### C. Runtime Log Confirmation
Analysis of `C:\Users\5g\AppData\Roaming\qz\debug.log` revealed:
```text
2026-11-17T15:10:56,153 [WARN] Problem building certificate chain (normal if multiple CAs are in use)
2026-11-17T15:10:56,153 [DEBUG] Received new certificate from connection through 52944
2026-11-17T15:11:03,447 [INFO] Allowed Younes POS Digital Signing to connect to QZ Tray
2026-11-17T15:11:03,636 [INFO] Allowed Younes POS Digital Signing to access connected printers
2026-11-17T14:55:28,198 [INFO] Allowed Younes POS Digital Signing to print to الفاتوره
```
Every connection attempts to validate the certificate chain against `rootCAs` and logs `Problem building certificate chain`. When the user leaves `Remember this decision` unchecked and clicks `Allow`, the print succeeds (e.g. at 14:55:28). But because the decision cannot be saved without root trust, every subsequent operation triggers a new dialog.

---

## 6. Root Cause

The issue is caused by the combination of three factors:

1. **Missing Root Trust Anchor in QZ Tray:**  
   QZ Tray 2.3 only trusts certificates signed by QZ Industries unless a custom root certificate is provided via `C:\Program Files\QZ Tray\override.crt` or `authcert.override` in `qz-tray.properties`. Neither exists on the workstation.
2. **Intentional QZ Tray UI Lockout:**  
   QZ Tray's security policy explicitly forbids saving permanent authorization (`allowed.dat`) for untrusted/self-signed certificates. Checking `Remember this decision` causes `allowButton.setEnabled(...)` to evaluate to `false`.
3. **Misconception About Windows Certificate Store:**  
   Installing self-signed certificates into Windows `Cert:\LocalMachine\Root` has zero effect on QZ Tray. QZ Tray is a Java application running its own internal PKI validator; it never queries the Windows CryptoAPI certificate stores for client signing certificates.

---

## 7. Comparison: Invoice Printing vs Barcode Printing

| Dimension | Invoice Printing (`الفاتوره`) | Barcode Printing (`Barcode`) |
|---|---|---|
| **Trigger Method** | `SilentPrintingService.printThermalReceipt()` | `SilentPrintingService.printBarcodeLabels()` |
| **QZ Tray Service Instance** | Singleton `QzTrayService` | Singleton `QzTrayService` |
| **Public Certificate Endpoint** | `GET /api/v1/printing/certificate` | `GET /api/v1/printing/certificate` |
| **Signing Endpoint** | `POST /api/v1/printing/sign` | `POST /api/v1/printing/sign` |
| **Signing Algorithm** | SHA-512 PKCS#1 | SHA-512 PKCS#1 |
| **WebSocket Connection** | `ws://localhost:8182` | `ws://localhost:8182` |
| **Print Mode** | Direct Pixel HTML (`72mm` printable width) | Direct Pixel HTML (`38x25mm` sticker dimensions) |
| **Reason for Security Prompt** | Triggered on every job because trust cannot be saved | Triggered on every job because trust cannot be saved |

**Conclusion:** Both workflows share identical cryptographic identities and security configurations. The prompt appears for both operations because QZ Tray cannot remember permissions across jobs for unanchored certificates.

---

## 8. Security Findings

| Finding ID | Severity | Description | Impact |
|---|---|---|---|
| **SEC-01** | **Medium** | **Volatile Certificate Storage Path:** `QzTraySigningService` resolves `certs/qz-signing.pfx` relative to `AppContext.BaseDirectory` (`bin\Debug\net10.0\`). | Running `dotnet clean` or rebuilding deletes the certificate. Startup regenerates a new keypair with a new thumbprint, breaking client-side trust. |
| **SEC-02** | **Medium** | **Hardcoded Fallback Certificate Password:** `"YounesPosQzSecret2026!"` is hardcoded in `QzTraySigningService.cs` line 26 and in `appsettings.json`. | Anyone with repository access can extract private keys if a `.pfx` file is copied. |
| **SEC-03** | **Low** | **Blind Signing Oracle:** `PrintingController.SignMessage` accepts any arbitrary string in `toSign` and signs it with the server's private RSA key without validating JSON structure or call type. | An authenticated user could submit arbitrary data to be signed by the POS identity. |
| **SEC-04** | **Low** | **Git Ignore Incompleteness:** Root `.gitignore` ignores `[Bb]in/` but does not include `*.pfx` or `*.p12`. | If a developer creates `certs/qz-signing.pfx` under `src/PosSystem.Api/certs/`, it could be accidentally committed to Git. |

---

## 9. Recommended Solution

### Option A: Install Enterprise `override.crt` in QZ Tray (Recommended)
This is QZ Tray's official, documented architecture for self-hosted and private enterprise deployments:

1. **Step 1: Stabilize Certificate Persistence on Backend:**
   - Configure a persistent, non-volatile storage directory for `qz-signing.pfx` (e.g. `C:\ProgramData\YounesPos\certs\qz-signing.pfx` or a dedicated app data folder).
   - Ensure the certificate and RSA-2048 keypair are generated once and never regenerated during clean builds.
2. **Step 2: Export Public Certificate to `override.crt`:**
   - Export the public X.509 certificate in PEM format (`-----BEGIN CERTIFICATE----- ... -----END CERTIFICATE-----`).
   - Copy this file to `C:\Program Files\QZ Tray\override.crt`.
3. **Step 3: Restart QZ Tray:**
   - Restart the QZ Tray desktop process so `scanAdditionalCAs()` loads `override.crt` into `rootCAs`.
4. **Step 4: Verify:**
   - Upon connection, QZ Tray automatically matches the incoming certificate with `override.crt`.
   - `cert.isTrusted()` becomes `true`.
   - The security dialog is permanently suppressed, and silent printing executes with zero user prompts.

### Option B: Official QZ Industries Commercial Certificate
If the business chooses to purchase a commercial certificate from QZ Industries (`https://qz.io/pricing`):
- QZ Industries issues a certificate signed by `CN=QZ Industries, LLC`.
- Standard QZ Tray installations trust it out-of-the-box without copying any `override.crt` file.
- Recommended if the POS is distributed across dozens of client machines where local file copying is undesirable.

---

## 10. Files to Modify (Upon Approval)

*No modifications have been made during this audit.* If Option A is approved, the following files will be updated:

1. `Backend\src\PosSystem.Api\appsettings.json`  
   - Update `Printing:CertificatePath` to a stable, persistent location outside `bin\`.
2. `Backend\src\PosSystem.Infrastructure\Services\QzTraySigningService.cs`  
   - Ensure directory creation and certificate persistence point to the configured persistent path.
   - Read password strictly from configuration/environment variables without exposing secrets.
3. `.gitignore`  
   - Add `*.pfx`, `*.p12`, `*.key` to prevent accidental credential commits.
4. Workstation Filesystem:  
   - Deploy `override.crt` to `C:\Program Files\QZ Tray\override.crt`.

---

## 11. Testing Plan (Post-Implementation)

| Test ID | Objective | Procedure | Expected Outcome |
|---|---|---|---|
| **TEST-01** | Certificate Chain Trust | Restart QZ Tray and check `debug.log` | Log shows `Adding CA certificate: CN=Younes POS Digital Signing...` with no chain warning |
| **TEST-02** | Gateway Dialog Suppression | Trigger `SilentPrintingService.printThermalReceipt` | QZ Tray does NOT display `Action Required` dialog; job spools silently |
| **TEST-03** | Barcode Dialog Suppression | Trigger `SilentPrintingService.printBarcodeLabels` | QZ Tray does NOT display `Action Required` dialog; job spools silently |
| **TEST-04** | Backend Clean Rebuild | Run `dotnet clean` and restart Backend API | Thumbprint remains identical; QZ Tray trust is preserved across restarts |
| **TEST-05** | Signing Oracle Validation | Submit non-JSON or invalid payload to `/api/v1/printing/sign` | Backend rejects invalid signing request |

---

## 12. Remaining Unknowns

1. **Physical Hardware Output:** As physical thermal printers are not currently connected, validation has been performed at the WebSocket, cryptographic, and spooling levels. Final alignment and cutter commands must be verified once hardware is plugged in.
2. **Workstation User Permissions:** Copying files into `C:\Program Files\QZ Tray\override.crt` requires Administrator privileges on Windows. If the cashier user account is a standard user, the file must be placed by an Administrator or configured via `qz-tray.properties` in a user-accessible path.
