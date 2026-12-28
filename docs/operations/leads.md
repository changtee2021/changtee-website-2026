# Lead operations / การดูแล lead

## Flow / ขั้นตอน

1. A visitor submits the quote, estimate, contact, or FAB form. The try-on page (`/try-on`) is built and posts to the same lead API, including the room photo when one was chosen. The page and try-on posts stay closed until `TRY_ON_ENABLED=true`. It never shows prices. Try-on leads stay in website admin until a later ERP handoff is opened.
2. The browser sends a validated request to `POST /api/leads`.
3. The server stores the lead in `changtee_web.leads` and records its initial event.
4. When configured, the server sends email or LINE notifications.
5. Admin users view and update lead status through the guarded admin APIs.

## Quote requests in the ERP CRM / ใบขอใบเสนอราคาเข้า CRM

When `ENTERPRISE_WEBHOOK_URL` and `ENTERPRISE_WEBHOOK_SECRET` are set, every new quote (and estimate) lead is also sent to the wp-enterprise endpoint `POST /api/changtee/web-lead`. The ERP creates one unassigned CTM lead and deal with an SO number, tagged "จากเว็บ". A sales manager assigns it to a salesperson in the Changtee CRM.
(เมื่อตั้งค่า 2 ตัวนี้ ใบขอใบเสนอราคาใหม่จะขึ้นเป็นลีดใหม่ใน CRM ช่างตี๋ทันที แล้วหัวหน้ามอบให้เซลจัดการต่อ)

- The LINE card shows the SO number in the "เลขที่" row instead of the Q number ("รอเลข SO" when the ERP did not answer in time). The name buttons stay for visibility; for quote leads a tap does not claim the lead and the bot replies "ลีดนี้อยู่ใน CRM ช่างตี๋แล้ว จัดการต่อใน CRM". Contact, FAB and try-on leads still claim on LINE.
- Site photos and clips follow the lead. Each private upload becomes one `outbound_jobs` row (`payload.kind = crm_media`) and is sent to the sibling endpoint `POST /api/changtee/web-lead-media` after the customer already got the answer. The website signs a fresh 10-minute link per send; the ERP downloads the file, checks the real file type, removes GPS from JPG photos and keeps its own copy in the private bucket `crm-site-media`. Sales see the files under "รูปหน้างาน" on the lead and in the CRM deal card.
  (รูปและคลิปหน้างานส่งตามเข้า CRM ในเบื้องหลัง ลูกค้าไม่ต้องรอ)
- The customer never waits on the ERP. A failed send is kept in `changtee_web.outbound_jobs` (`channel = webhook`, `status = failed`); a job left `pending` for more than 2 minutes counts the same. Both are resent on the next quote submission and by the daily cron `/api/cron/crm-handoff`, up to 5 attempts. The ERP ignores repeats of the same lead and of the same file slot, so resending never creates a second deal or a second copy. Files the ERP rejects (wrong type, too large) are not retried.
- A successful send writes a `lead_events` note `ส่งเข้า CRM แล้ว SO…`.
- Leave both variables empty to switch the handoff off. Quote leads then claim on LINE as before.
- Older open leads are not moved automatically; they will be imported as a separate batch.

## Fallback / ระบบสำรอง

`.data/leads.json` is a local-development fallback only. Production must persist to Supabase; failures return a temporary-unavailable response instead of silently writing to local disk.

Check Supabase credentials, database availability, and notification credentials when lead intake fails. Do not enable local fallback on Vercel as a general fix.
