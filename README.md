# Banking Work Assistant — PWA prototype

## Included
- ATM inspection, loan inspection, EDD and pension letter templates
- Required-field checks and completion indicator
- Save/reopen drafts in this browser using localStorage
- Questionnaire PDF and professional report/letter output through the browser print dialog
- PWA manifest and service worker for Home Screen installation and offline app shell

## Important limitations
- This is a personal prototype using local browser storage. It is not bank-approved software.
- Use dummy data only until your bank approves the app, hosting, security and data handling.
- Drafts are stored in the browser on this device and are not encrypted by this prototype.
- PDF output uses the browser print dialog. On iPhone, use Share > Save to Files or share the generated PDF.
- The service worker requires HTTPS hosting (or localhost). Opening index.html directly from Files will not enable PWA installation/offline caching.

## Publish without a Mac
1. Upload the contents of this folder (not the containing folder) to an HTTPS static hosting service you trust and are permitted to use.
2. Open the resulting HTTPS URL in Safari on iPhone.
3. Tap Share > Add to Home Screen > Add.
4. Launch the icon from the Home Screen. Open it once while online so the app shell is cached.
5. Test using dummy data only.

No cloud database or analytics are configured. Do not add real bank/customer data or upload confidential documents to public hosting.
