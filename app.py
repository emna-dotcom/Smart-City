"""Smart City backend (Flask + sqlite3) – 3 rôles : citoyen, partie concernée, admin.
Installation : python app.py init   |   Lancement : python app.py
"""
import os, secrets, sqlite3, sys
from datetime import datetime
from functools import wraps
from flask import Flask, g, jsonify, request, session, send_from_directory
from werkzeug.security import check_password_hash, generate_password_hash

BASE = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(BASE, "smart_city.db")
app = Flask(__name__, static_folder="static", static_url_path="")
app.secret_key = os.environ.get("SECRET_KEY", "dev-only-change-me")
app.config.update(SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Lax")


# ---------- helpers ----------
def db():
    if "db" not in g:
        g.db = sqlite3.connect(DB); g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys = ON")
    return g.db

@app.teardown_appcontext
def close_db(_):
    c = g.pop("db", None)
    if c: c.close()

def rows(sql, a=()): return [dict(r) for r in db().execute(sql, a).fetchall()]
def row(sql, a=()):
    r = db().execute(sql, a).fetchone(); return dict(r) if r else None
def run(sql, a=()):
    cur = db().execute(sql, a); db().commit(); return cur
def body(): return request.get_json(silent=True) or {}
def err(msg, code=400): return jsonify(error=msg), code
def notify(uid, title, msg): run("INSERT INTO notifications (user_id,title,message) VALUES (?,?,?)", (uid, title, msg))

def need(*roles):
    """Connexion requise ; si des rôles sont donnés, l'utilisateur doit en avoir un."""
    def deco(f):
        @wraps(f)
        def w(*a, **k):
            u = row("SELECT * FROM users WHERE id=?", (session.get("uid"),)) if "uid" in session else None
            if not u: return err("Connexion requise", 401)
            if roles and u["role"] not in roles: return err("Action non autorisée pour votre rôle", 403)
            return f(u, *a, **k)
        return w
    return deco

KEYS = ("id", "full_name", "email", "phone", "cin_last4", "birth_date", "establishment", "address", "matricule",
        "agent_name", "role", "is_verified", "sms_alerts", "email_notifications", "push_notifications",
        "preferred_zone", "language")
def public(u): return {k: u[k] for k in KEYS}

@app.get("/")
def index(): return send_from_directory(app.static_folder, "index.html")


# ---------- authentification (citoyen / partie concernée) + code SMS ----------
@app.post("/api/register")
def register():
    d = body(); role = d.get("role", "citoyen")
    g_ = lambda k: (d.get(k) or "").strip()
    if role not in ("citoyen", "partie"): return err("Rôle invalide")
    if len(d.get("password") or "") < 8: return err("Mot de passe : 8 caractères minimum")
    if not g_("phone"): return err("Téléphone requis pour recevoir le code")
    if role == "citoyen":
        cin = g_("cin")
        if not g_("full_name") or "@" not in g_("email") or not g_("birth_date"): return err("Nom, e-mail et date de naissance requis")
        if not (cin.isdigit() and len(cin) == 8): return err("Le CIN doit contenir 8 chiffres")
        vals = (g_("full_name"), g_("email").lower(), cin[-4:], generate_password_hash(cin), g_("birth_date"), None, None, None, None)
    else:
        if not all(g_(k) for k in ("establishment", "address", "matricule", "agent_name")):
            return err("Établissement, adresse, matricule et agent responsable requis")
        vals = (g_("establishment"), g_("email").lower() or None, None, None, None, g_("establishment"), g_("address"), g_("matricule"), g_("agent_name"))
    try:
        cur = run("INSERT INTO users (full_name,email,cin_last4,cin_hash,birth_date,establishment,address,matricule,agent_name,"
                  "phone,password_hash,role,sms_alerts) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)",
                  vals + (g_("phone"), generate_password_hash(d["password"]), role))
    except sqlite3.IntegrityError:
        return err("E-mail ou matricule déjà utilisé", 409)
    code = f"{secrets.randbelow(10**6):06d}"
    run("INSERT INTO otp_codes (user_id,code_hash,expires_at) VALUES (?,?,datetime('now','+10 minutes'))",
        (cur.lastrowid, generate_password_hash(code)))
    print(f"\n[SMS simulé] Code de vérification pour {g_('phone')} : {code}\n")
    return jsonify(user_id=cur.lastrowid)

@app.post("/api/verify-otp")
def verify_otp():
    d = body()
    otp = row("SELECT * FROM otp_codes WHERE user_id=? AND is_used=0 AND expires_at > datetime('now') ORDER BY id DESC LIMIT 1", (d.get("user_id"),))
    if not otp or not check_password_hash(otp["code_hash"], str(d.get("code", ""))): return err("Code invalide ou expiré")
    run("UPDATE otp_codes SET is_used=1 WHERE id=?", (otp["id"],))
    run("UPDATE users SET is_verified=1 WHERE id=?", (otp["user_id"],))
    session["uid"] = otp["user_id"]
    return jsonify(ok=True)

@app.post("/api/login")
def login():
    d = body(); ident = (d.get("email") or "").strip()
    u = row("SELECT * FROM users WHERE email=? OR matricule=?", (ident.lower(), ident))
    if not u or not u["password_hash"] or not check_password_hash(u["password_hash"], d.get("password") or ""):
        return err("Identifiant ou mot de passe incorrect", 401)
    if not u["is_verified"]: return err("Compte non vérifié", 403)
    session["uid"] = u["id"]
    return jsonify(user=public(u))

@app.post("/api/logout")
def logout(): session.clear(); return jsonify(ok=True)

@app.get("/api/me")
@need()
def get_me(u):
    return jsonify(user=public(u), unread=row("SELECT COUNT(*) n FROM notifications WHERE user_id=? AND is_read=0", (u["id"],))["n"])

@app.get("/api/parties")
@need()
def parties(u): return jsonify(rows("SELECT id, full_name FROM users WHERE role='partie' ORDER BY full_name"))


# ---------- déclarations : problèmes urbains + réclamations ----------
RSQL = ("SELECT r.id rid, r.report_code, r.title, r.description, r.place, r.urgency, r.gravity, r.kind, r.status, r.created_at, "
        "r.latitude, r.longitude, r.user_id, r.receiver_id, c.name AS category, u.full_name AS user, rc.full_name AS receiver "
        "FROM reports r JOIN report_categories c ON c.id=r.category_id JOIN users u ON u.id=r.user_id "
        "LEFT JOIN users rc ON rc.id=r.receiver_id ")

@app.get("/api/reports")
@need()
def list_reports(u):
    if u["role"] == "admin": return jsonify(rows(RSQL + "ORDER BY r.created_at DESC"))
    return jsonify(rows(RSQL + "WHERE r.user_id=? OR r.receiver_id=? ORDER BY r.created_at DESC", (u["id"], u["id"])))

@app.get("/api/reports/<code>")
@need()
def get_report(u, code):
    r = row(RSQL + "WHERE r.report_code=?", (code,))
    if not r or u["role"] != "admin" and u["id"] not in (r["user_id"], r["receiver_id"]): return err("Déclaration introuvable", 404)
    r["updates"] = rows("SELECT step,message,created_at FROM report_updates WHERE report_id=? ORDER BY created_at,id", (r["rid"],))
    r["can_manage"] = u["role"] == "admin" or r["receiver_id"] == u["id"]
    return jsonify(r)

@app.post("/api/reports")
@need("citoyen", "partie")
def create_report(u):
    d = body(); title, place = (d.get("title") or "").strip(), (d.get("place") or "").strip()
    if not title or not place: return err("Titre et adresse obligatoires")
    kind = "reclamation" if d.get("kind") == "reclamation" else "probleme"
    rid = None
    if kind == "reclamation":
        rec = row("SELECT id FROM users WHERE id=? AND role='partie'", (d.get("receiver_id") or 0,))
        if not rec: return err("Choisissez le récepteur de la réclamation")
        rid = rec["id"]
    if rid == u["id"]: return err("Vous ne pouvez pas vous adresser une réclamation")
    pick = lambda v, ok, dft: v if v in ok else dft
    cat = row("SELECT id FROM report_categories WHERE name=?", (d.get("category"),)) or row("SELECT id FROM report_categories WHERE name='Autre'")
    num = lambda x: float(x) if x not in (None, "") else None
    n = row("SELECT COALESCE(MAX(id),0)+1 n FROM reports")["n"]; code = f"DEC-{datetime.now().year}-{n:04d}"
    cur = run("INSERT INTO reports (report_code,user_id,category_id,title,description,place,latitude,longitude,urgency,gravity,kind,receiver_id) "
              "VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
              (code, u["id"], cat["id"], title, d.get("description"), place, num(d.get("latitude")), num(d.get("longitude")),
               pick(d.get("urgency"), ("Faible", "Normal", "Urgent"), "Normal"), pick(d.get("gravity"), ("Faible", "Moyenne", "Grave"), "Moyenne"), kind, rid))
    run("INSERT INTO report_updates (report_id,step,message) VALUES (?,?,?)", (cur.lastrowid, "Déclaration reçue", "Votre demande a été enregistrée."))
    if rid: notify(rid, "Nouvelle réclamation", f"{u['full_name']} vous a adressé la réclamation {code} : {title}")
    return jsonify(report_code=code), 201

STEPS = {"En attente": ("Remise en attente", "Votre déclaration est en attente de traitement."),
         "En cours": ("Prise en charge", "L'équipe concernée a été informée."),
         "Résolue": ("Résolution", "Votre signalement a été résolu.")}

@app.patch("/api/reports/<code>")
@need("admin", "partie")
def update_report(u, code):
    status = body().get("status"); r = row("SELECT id,user_id,receiver_id FROM reports WHERE report_code=?", (code,))
    if status not in STEPS or not r: return err("Statut ou déclaration invalide")
    if u["role"] == "partie" and r["receiver_id"] != u["id"]: return err("Cette réclamation ne vous est pas adressée", 403)
    run("UPDATE reports SET status=? WHERE id=?", (status, r["id"]))
    run("INSERT INTO report_updates (report_id,step,message) VALUES (?,?,?)", (r["id"], *STEPS[status]))
    notify(r["user_id"], f"Déclaration : {status}", f"Votre déclaration {code} est maintenant « {status} ».")
    return jsonify(ok=True)

@app.get("/api/map")
@need()
def map_data(u):
    kinds = {"Accident": "accident", "Travaux": "travaux", "Crime": "crime"}
    pts = [dict(type=kinds.get(r["category"], "emergency"), title=r["title"], place=r["place"], status=r["status"], lat=r["latitude"], lng=r["longitude"])
           for r in rows(RSQL + "WHERE r.latitude IS NOT NULL")]
    pts += rows("SELECT event_type type, title, location_name place, status, latitude lat, longitude lng FROM map_events WHERE latitude IS NOT NULL")
    return jsonify(pts)


# ---------- actualités : proposées par les parties, validées par l'admin ----------
CATS = ("Services publics", "Urgences", "Travaux", "Événements")

@app.get("/api/news")
@need()
def list_news(u):
    st = request.args.get("status"); base = "SELECT n.id,n.title,n.category,n.excerpt,n.image_url,n.status,n.published_at,n.reading_time_min,a.full_name author FROM news n LEFT JOIN users a ON a.id=n.author_id "
    if u["role"] == "admin" and st in ("en attente", "refusé", "brouillon"): return jsonify(rows(base + "WHERE n.status=? ORDER BY n.id DESC", (st,)))
    if request.args.get("mine") and u["role"] == "partie": return jsonify(rows(base + "WHERE n.author_id=? ORDER BY n.id DESC", (u["id"],)))
    return jsonify(rows(base + "WHERE n.status='publié' ORDER BY n.published_at DESC, n.id DESC"))

@app.get("/api/news/<int:nid>")
@need()
def get_news(u, nid):
    n = row("SELECT * FROM news WHERE id=?", (nid,))
    if not n or n["status"] != "publié" and u["role"] != "admin" and n["author_id"] != u["id"]: return err("Article introuvable", 404)
    return jsonify(n)

@app.post("/api/news")
@need("partie", "admin")
def create_news(u):
    d = body()
    if not (d.get("title") or "").strip() or d.get("category") not in CATS: return err("Titre et catégorie valides requis")
    content = d.get("content") or ""; status = "publié" if u["role"] == "admin" else "en attente"
    cur = run("INSERT INTO news (title,category,excerpt,content,status,author_id,published_at) VALUES (?,?,?,?,?,?,date('now'))",
              (d["title"].strip(), d["category"], content[:160], content, status, u["id"]))
    return jsonify(id=cur.lastrowid, status=status), 201

@app.patch("/api/news/<int:nid>")
@need("admin")
def review_news(u, nid):
    act = body().get("action"); n = row("SELECT * FROM news WHERE id=?", (nid,))
    if not n or act not in ("accept", "refuse"): return err("Requête invalide")
    st = "publié" if act == "accept" else "refusé"
    run("UPDATE news SET status=?, published_at=date('now') WHERE id=?", (st, nid))
    if n["author_id"]: notify(n["author_id"], f"Actualité {st}", f"Votre actualité « {n['title']} » a été {'acceptée et publiée' if act == 'accept' else 'refusée'}.")
    return jsonify(ok=True)


# ---------- annonces d'urgence : validation, diffusion (SMS / site), transfert ----------
@app.get("/api/zones")
@need()
def zones(u): return jsonify(rows("SELECT * FROM zones"))

@app.get("/api/alerts")
@need()
def list_alerts(u):
    sql = ("SELECT a.id,a.alert_type,a.severity,a.message,a.sms_sent,a.created_at,a.status,a.via_sms,a.on_site,a.party_id,z.name AS zone,"
           "s.full_name AS sender,p.full_name AS party FROM alerts a JOIN zones z ON z.id=a.zone_id LEFT JOIN users s ON s.id=a.sent_by "
           "LEFT JOIN users p ON p.id=a.party_id ")
    where = "" if u["role"] == "admin" else "WHERE a.status='validée' OR a.sent_by=%d " % u["id"]
    return jsonify(rows(sql + where + "ORDER BY a.created_at DESC, a.id DESC"))

def distribute(aid, via_sms, on_site):
    a = row("SELECT * FROM alerts WHERE id=?", (aid,)); sms = 0
    if via_sms:
        sms = row("SELECT COUNT(*) n FROM users WHERE sms_alerts=1 AND phone IS NOT NULL")["n"]
        print(f"[SMS simulé] Alerte {a['alert_type']} envoyée à {sms} numéros")   # brancher un vrai fournisseur SMS ici
    if on_site:
        for x in rows("SELECT id FROM users"): notify(x["id"], f"Alerte {a['alert_type']}", a["message"])
    run("UPDATE alerts SET status='validée', via_sms=?, on_site=?, sms_sent=? WHERE id=?", (int(bool(via_sms)), int(bool(on_site)), sms, aid))

@app.post("/api/alerts")
@need("partie", "admin")
def create_alert(u):
    d = body()
    if d.get("severity") not in ("Moyen", "Élevé", "Critique") or not d.get("alert_type") or not row("SELECT id FROM zones WHERE id=?", (d.get("zone_id"),)):
        return err("Type, gravité et zone valides requis")
    cur = run("INSERT INTO alerts (alert_type,severity,zone_id,message,sent_by,status,via_sms,on_site) VALUES (?,?,?,?,?,'en attente',0,0)",
              (d["alert_type"], d["severity"], d["zone_id"], d.get("message"), u["id"]))
    if u["role"] == "admin": distribute(cur.lastrowid, d.get("via_sms", True), d.get("on_site", True))
    else:
        for a in rows("SELECT id FROM users WHERE role='admin'"): notify(a["id"], "Annonce d'urgence à valider", f"{u['full_name']} : {d['alert_type']}")
    return jsonify(id=cur.lastrowid), 201

@app.patch("/api/alerts/<int:aid>")
@need("admin")
def review_alert(u, aid):
    d = body(); a = row("SELECT * FROM alerts WHERE id=?", (aid,))
    if not a or d.get("action") not in ("accept", "refuse"): return err("Requête invalide")
    if d["action"] == "refuse": run("UPDATE alerts SET status='refusée' WHERE id=?", (aid,))
    else: distribute(aid, d.get("via_sms"), d.get("on_site"))
    if a["sent_by"]: notify(a["sent_by"], "Annonce d'urgence", f"Votre annonce « {a['alert_type']} » a été {'validée' if d['action'] == 'accept' else 'refusée'}.")
    return jsonify(ok=True)

def transfer(table, rid, pid):
    p = row("SELECT id FROM users WHERE id=? AND role='partie'", (pid,))
    if not p or not row(f"SELECT id FROM {table} WHERE id=?", (rid,)): return err("Partie ou urgence introuvable")
    run(f"UPDATE {table} SET party_id=? WHERE id=?", (p["id"], rid))
    notify(p["id"], "Urgence transférée", f"Une urgence vous a été transférée par l'administration ({table} #{rid}).")
    return jsonify(ok=True)

@app.post("/api/alerts/<int:aid>/transfer")
@need("admin")
def transfer_alert(u, aid): return transfer("alerts", aid, body().get("party_id"))

@app.post("/api/emergency")
@need("citoyen")
def emergency(u):
    d = body(); ch = d.get("channel") if d.get("channel") in ("site", "tactile") else "site"
    run("INSERT INTO emergency_calls (user_id,channel,latitude,longitude) VALUES (?,?,?,?)", (u["id"], ch, d.get("lat"), d.get("lng")))
    for a in rows("SELECT id FROM users WHERE role='admin'"): notify(a["id"], "APPEL D'URGENCE", f"{u['full_name']} ({u['phone']}) a émis un appel d'urgence.")
    return jsonify(ok=True), 201

@app.get("/api/emergency")
@need("admin", "partie")
def list_calls(u):
    sql = "SELECT e.id,e.channel,e.latitude,e.longitude,e.created_at,e.party_id,c.full_name citizen,c.phone,p.full_name party FROM emergency_calls e JOIN users c ON c.id=e.user_id LEFT JOIN users p ON p.id=e.party_id "
    return jsonify(rows(sql + ("" if u["role"] == "admin" else "WHERE e.party_id=%d " % u["id"]) + "ORDER BY e.id DESC"))

@app.post("/api/emergency/<int:eid>/transfer")
@need("admin")
def transfer_call(u, eid): return transfer("emergency_calls", eid, body().get("party_id"))


# ---------- avis, notifications, stats ----------
@app.post("/api/feedback")
@need("citoyen", "partie")
def add_feedback(u):
    d = body()
    if not (d.get("content") or "").strip(): return err("Écrivez votre avis")
    run("INSERT INTO feedback (user_id,content) VALUES (?,?)", (None if d.get("anonymous") else u["id"], d["content"].strip()))
    return jsonify(ok=True), 201

@app.get("/api/feedback")
@need("admin")
def list_feedback(u):
    return jsonify(rows("SELECT f.id,f.content,f.created_at,COALESCE(u.full_name,'Anonyme') author FROM feedback f LEFT JOIN users u ON u.id=f.user_id ORDER BY f.id DESC"))

@app.get("/api/notifications")
@need()
def notifications(u):
    return jsonify(rows("SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC, id DESC", (u["id"],)))

@app.get("/api/stats")
@need("admin")
def stats(u):
    s = row("SELECT COUNT(*) total, COALESCE(SUM(status='Résolue'),0) resolved, COALESCE(SUM(status='En cours'),0) in_progress, COALESCE(SUM(status='En attente'),0) pending FROM reports")
    s["alerts"] = row("SELECT COUNT(*) n FROM alerts WHERE status='validée'")["n"]
    s["news_pending"] = row("SELECT COUNT(*) n FROM news WHERE status='en attente'")["n"]
    s["alerts_pending"] = row("SELECT COUNT(*) n FROM alerts WHERE status='en attente'")["n"]
    s["calls"] = row("SELECT COUNT(*) n FROM emergency_calls")["n"]
    return jsonify(s)


def init_db():
    c = sqlite3.connect(DB)
    c.executescript(open(os.path.join(BASE, "smart_city.sql"), encoding="utf-8").read())
    c.execute("UPDATE users SET password_hash=? WHERE password_hash IS NULL", (generate_password_hash("demo1234"),))
    c.commit(); c.close()
    print("Base créée. Mot de passe de démo : demo1234\n  citoyen : sarra.benali@email.tn | partie : pc@exemple.tn (ou matricule PC-001) | admin : mohamed.khalil@exemple.tn")

if __name__ == "__main__":
    init_db() if "init" in sys.argv else app.run(debug=True)
