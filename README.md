# Smart City – setup guide

## Structure
```
smart_city/
├── app.py            Flask backend (API + serves the frontend)
├── smart_city.sql    Database schema + demo data
├── smart_city.db     Created by `python app.py init`
├── requirements.txt
└── static/           index.html, style.css, script.js
```

## Steps
1. Install Python 3.10+ (check with `python --version`).
2. Open a terminal in the `smart_city` folder.
3. (Recommended) Create a virtual environment:
   - Windows: `python -m venv venv` then `venv\Scripts\activate`
   - Mac/Linux: `python3 -m venv venv` then `source venv/bin/activate`
4. Install Flask: `pip install -r requirements.txt`
5. Create the database: `python app.py init`
6. Start the server: `python app.py`
7. Open http://127.0.0.1:5000 in your browser.

## Demo accounts (password `demo1234`)
- Citizen: `sarra.benali@email.tn`
- Admin: `mohamed.khalil@exemple.tn` (can change report status and send alerts)

## Test checklist
1. Log in as Sarra: you see her report, the news and the alert banner.
2. Create a declaration (2 steps): it gets a code like DEC-2026-0004.
3. Log out, log in as admin, open "Espace gouvernement": change a report status.
4. Log back in as Sarra: the bell shows a new notification.
5. As admin, send an alert from the Alertes page: the banner updates and the history grows.
6. Sign up a new account: the 6-digit code is printed in the Flask terminal (SMS is simulated).

## Before going public
- Set a real secret: `set SECRET_KEY=...` (Windows) / `export SECRET_KEY=...` (Mac/Linux).
- Plug a real SMS provider into `register` and `send_alert` in app.py.
- Add rate limiting on login and OTP, and serve over HTTPS.
