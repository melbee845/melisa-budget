# Melisa's Expenditure and Savings

A personal expense and savings tracker in Ugandan shillings (UGX), starting 1 December 2026.
Melisa adds and edits everything; Mom (and anyone else Melisa adds) can see it all and leave comments.

- **Hosting:** Netlify (static site, no build step)
- **Login + database:** Firebase (Google sign-in or email/password, Firestore)
- **Works offline:** entries are saved on the phone and sync when back online
- **Installable:** "Add to Home Screen" on a phone opens it like an app

## Files

| File | What it is |
|---|---|
| `index.html` | The page and its styles |
| `app.js` | Everything the app does |
| `fb.js` | Firebase connection (config, login, database) |
| `firestore.rules` | Who may read and write what. Paste into Firebase. |
| `manifest.webmanifest`, `sw.js`, `icons/` | Phone install and offline support |
| `netlify.toml` | Netlify settings |

## One-time setup

### 1. Firestore security rules
Firebase console → **Firestore Database → Rules** → replace everything with the contents of
`firestore.rules` → **Publish**.

### 2. Make Melisa the owner
Firebase console → **Firestore Database → Data** → **Start collection**:
- Collection ID: `roles`
- Document ID: Melisa's sign-in email, **all lowercase** (e.g. `melisa@gmail.com`)
- Field: `role` · type `string` · value `owner`

This is the only document typed by hand. Everyone else is added from the app:
**Set up → People with access**.

### 3. Netlify
Netlify → **Add new site → Import an existing project → GitHub → melisa-budget**.
Leave the build command empty; publish directory is `.` (already set in `netlify.toml`). Deploy.

### 4. Allow the Netlify address to sign in
Firebase console → **Authentication → Settings → Authorized domains → Add domain** →
the Netlify address, e.g. `melisa-budget.netlify.app` (no `https://`).

## Data (Firestore collections)

`expenses`, `income`, `transfers`, `months` (budgets per month), `settings` (opening balances),
`goals`, `savings`, `recurring`, `skips` (skipped recurring items), `comments`, `roles` (access list).
