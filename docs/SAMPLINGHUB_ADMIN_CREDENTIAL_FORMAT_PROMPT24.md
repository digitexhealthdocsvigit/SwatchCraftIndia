# SAMPLINGHUB — ADMIN CREDENTIAL FORMAT & SAFE LOCAL GENERATION (PROMPT 24)

- **Target Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
- **Target Branch:** `release/samplinghub-v2.0-unified`
- **Inspected Files:** `api/_lib/auth.ts`, `api/admin/login.ts`, `api/admin/session.ts`
- **Target Audience:** Business Owner / Administrator

---

## 1. Discrepancy Resolution: SHA-256 vs. scrypt

Earlier documentation notes referenced `scrypt` password hashing from a legacy pull request concept. An empirical inspection of the actual repository code on `release/samplinghub-v2.0-unified` definitively establishes the active cryptographic implementation:

### Verified Code Evidence from `api/_lib/auth.ts`:

```typescript
// 1. Password Hash Validation (Lines 27–30)
function getExpectedDigest(): string | undefined {
  const hash = process.env.ADMIN_PASSWORD_HASH;
  return hash && /^[a-fA-F0-9]{64}$/.test(hash) ? hash.toLowerCase() : undefined;
}

// 2. Credential Verification (Lines 61–72)
export function verifyCredentials(identifier: string, pass: string): boolean {
  const expected = getExpectedDigest();
  if (!expected) return false; // fail closed when not configured

  const normalized = `${identifier.trim().toLowerCase()}:${pass}`;
  const hash = crypto.createHash('sha256').update(normalized).digest('hex');

  const bufA = Buffer.from(hash, 'utf8');
  const bufB = Buffer.from(expected, 'utf8');

  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
```

### Key Technical Facts Established from Code:
1. **Algorithm:** **SHA-256** (Single iteration with timing-safe comparison). It is **not** scrypt.
2. **Normalized Input Format:**  
   `lowercase(email) + ":" + raw_password`  
   *(Example: if email is `admin@samplinghub.world` and password is `MySecretPassword123!`, the input string to hash is: `admin@samplinghub.world:MySecretPassword123!`)*.
3. **Email Inclusion:** **YES, the administrator email is an integral part of the hashed string.** Hashing just the password alone will result in authentication failure.
4. **Digest Format:** Exactly **64 hexadecimal characters**, lowercase. The server explicitly checks `/^[a-fA-F0-9]{64}$/`. If the variable contains spaces, uppercase characters, or invalid lengths, authentication fails closed.
5. **Constant-Time Comparison:** The server uses `crypto.timingSafeEqual` between the stored hash buffer and the computed hash buffer, preventing timing attacks.

---

## 2. Session Secret Requirements (`ADMIN_SESSION_SECRET`)

From `api/_lib/auth.ts` lines 21–25 and 74–82:
- Used to cryptographically sign HMAC-SHA256 session cookies (`samplinghub_admin_token`).
- **Length Constraint:** Must be **at least 32 characters long**. The code explicitly rejects secrets shorter than 32 characters as unconfigured.
- **Recommended Format:** A 64-character random hexadecimal string.

---

## 3. Safe Local Generation Instructions (Zero Leakage)

> [!CAUTION]
> **CRITICAL SECURITY RULE: NEVER PASTE PASSWORDS ONLINE!**
> - **NEVER** paste your raw admin password or admin email into ChatGPT, Antigravity chat prompts, GitHub issues, or online hash generators.
> - **NEVER** use public websites like `md5hashgenerator.com` or `sha256calc.com` (such websites log passwords in server databases).
> - Generate your values **strictly on your own local computer** in an offline terminal.

Below are simple copy-pasteable commands you can run directly in your own terminal to generate both required values safely without printing your password on screen.

---

### Option A: Using Windows PowerShell (On Your Windows Computer)

1. Open PowerShell on your computer (Press `Windows Key`, type `powershell`, and press `Enter`).
2. Run the following command to generate your random **`ADMIN_SESSION_SECRET`**:
   ```powershell
   -join ((1..64) | ForEach-Object { '{0:x}' -f (Get-Random -Max 16) })
   ```
   *Copy the 64-character output string and save it as `ADMIN_SESSION_SECRET`.*

3. Run the following interactive script to compute your **`ADMIN_PASSWORD_HASH`**:
   ```powershell
   $email = (Read-Host "Enter your Admin Email (e.g. admin@samplinghub.world)").Trim().ToLower()
   $pass = Read-Host "Enter your Admin Password" -AsSecureString
   $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($pass)
   $plainPass = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
   [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
   $normalized = "$email:$plainPass"
   $bytes = [System.Text.Encoding]::UTF8.GetBytes($normalized)
   $sha = [System.Security.Cryptography.SHA256]::Create()
   $hashBytes = $sha.ComputeHash($bytes)
   $hash = -join ($hashBytes | ForEach-Object { '{0:x2}' -f $_ })
   Write-Host "`nYOUR ADMIN_PASSWORD_HASH IS:`n$hash`n" -ForegroundColor Green
   ```
   - When prompted, type your email (e.g., `admin@samplinghub.world` or `digitex.studio@gmail.com`).
   - When prompted, type your desired admin password (characters are hidden as asterisks for privacy).
   - The script outputs the 64-character SHA-256 hash in green text.
   - Copy this 64-character hash and save it as `ADMIN_PASSWORD_HASH`.

---

### Option B: Using Node.js (Windows, Mac, or Linux)

If you have Node.js installed on your computer:
1. Open your terminal or command prompt.
2. Run this command:
   ```bash
   node -e "
     const crypto = require('crypto');
     const readline = require('readline').createInterface({ input: process.stdin, output: process.stdout });
     const sessionSecret = crypto.randomBytes(32).toString('hex');
     console.log('\n--- 1. ADMIN_SESSION_SECRET ---');
     console.log(sessionSecret);
     readline.question('\nEnter Admin Email: ', (email) => {
       readline.question('Enter Admin Password: ', (pass) => {
         const normalized = email.trim().toLowerCase() + ':' + pass;
         const hash = crypto.createHash('sha256').update(normalized).digest('hex');
         console.log('\n--- 2. ADMIN_PASSWORD_HASH ---');
         console.log(hash);
         readline.close();
       });
     });
   "
   ```
3. Copy the two generated values:
   - `ADMIN_SESSION_SECRET`
   - `ADMIN_PASSWORD_HASH`

---

## 4. Verification Before Adding to Vercel

Before pasting your hash into Vercel, verify:
- [x] Does the `ADMIN_SESSION_SECRET` have at least 32 characters? (Yes, 64 hex chars).
- [x] Does the `ADMIN_PASSWORD_HASH` have exactly 64 characters?
- [x] Are all characters in the hash numbers (`0-9`) or lowercase letters (`a-f`)?
- [x] Did you write down the exact email and password you used, so you can log into `/admin` on the website?
