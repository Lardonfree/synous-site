# -*- coding: utf-8 -*-
"""
Générateur du site Synoûs (pages statiques, 3 langues).

    python _src/build.py

- Les textes sont dans _src/textes/*.py : t("clé", "FR", "NL", "EN").
- Les pages sont dans _src/pages/*.html. Un élément vide qui porte
  data-i18n="clé" reçoit le texte français à la génération ; le JS
  bascule ensuite en NL / EN (fichier assets/js/i18n.js généré ici).
- En-tête et pied de page communs : _src/partials/.
Chaque page générée est écrite à son adresse (ex. /creation-site-web/index.html).
"""
import glob, html, importlib.util, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "_src")
SITE = "https://synous.be"

# ── Textes ──────────────────────────────────────────────────────────
T = {"fr": {}, "nl": {}, "en": {}}
def _clean(v):
    # « < 48h » et « & » isolés : échappés pour un HTML valide
    v = re.sub(r"<(?=[\s\d])", "&lt;", v)
    return re.sub(r"&(?![a-zA-Z]+;|#\d+;)", "&amp;", v)

def t(key, fr, nl, en):
    if key in T["fr"]:
        sys.exit("Clé en double : " + key)
    T["fr"][key], T["nl"][key], T["en"][key] = _clean(fr), _clean(nl), _clean(en)

for f in sorted(glob.glob(os.path.join(SRC, "textes", "*.py"))):
    spec = importlib.util.spec_from_file_location(os.path.basename(f)[:-3], f)
    mod = importlib.util.module_from_spec(spec)
    mod.t = t
    spec.loader.exec_module(mod)

# ── Pages ───────────────────────────────────────────────────────────
PAGES = [
    # id, source, chemin publié, bouton actif dans le menu
    # (works.html : ancienne page Réalisations, mise de côté le 26/11 ; son contenu est sur la page Site web)
    ("home",    "home.html",    "/",                   "home"),
    ("sites",   "sites.html",   "/creation-site-web/", "site"),
    ("ia",      "ia.html",      "/automatisation-ia/", "services"),
    ("cloud",   "cloud.html",   "/cloud/",             "services"),
    ("about",   "about.html",   "/a-propos/",          "about"),
    ("contact", "contact.html", "/contact/",           "contact"),
]

# Accueil : l'intro (assemblage du logo) ne se joue qu'une fois par visite ; ensuite, entrée courte.
INTRO_JS = ("var r=matchMedia('(prefers-reduced-motion: reduce)').matches,s=null;"
            "try{s=sessionStorage.getItem('sy-intro')}catch(e){}"
            "if(!r){h.classList.add(s?'sy-quick':'sy-intro');"
            "setTimeout(function(){h.classList.remove('sy-intro','sy-quick')},9000)}")
LOGO_PRELOAD = "".join('<link rel="preload" href="/assets/img/logo/%s.svg" as="image" type="image/svg+xml">\n' % n
                       for n in ("s1", "s2", "n", "txt", "slogan-fr"))
SECTIONS = ("home", "site", "services", "about", "contact")

CSP = ("default-src 'self'; "
       "script-src 'self' 'unsafe-inline' https://js.hcaptcha.com https://*.hcaptcha.com; "
       "style-src 'self' 'unsafe-inline' https://*.hcaptcha.com; "
       "font-src 'self'; img-src 'self' data: https:; media-src 'self' https://synous-videos.netlify.app; "
       "connect-src 'self' https://hcaptcha.com https://*.hcaptcha.com; "
       "frame-src https://*.hcaptcha.com https://www.youtube-nocookie.com https://player.vimeo.com")

# ── Vidéos des sites pilotes (page Création de site web) ──────────
# Fichiers préparés par Videos-G-Fontaine-Solutions/studio/montage/versions_web.py :
# assets/video/<id>-<16x9|9x16>-<fr|nl|en>.mp4 + image d'affiche .webp. Un pilote n'apparaît que si sa version
# française existe dans les deux formats ; data-langs liste les langues complètes (sinon le lecteur reste en français).
PILOTES = [  # id, métier (clés pil.<métier>), nom affiché
    ("latre-noir", "resto", "L’Âtre Noir"),
    ("comptoir-rempart", "commerce", "Le Comptoir du Rempart"),
    ("bois-dormant", "artisan", "Le Bois Dormant"),
]
ICONES_METIER = {"resto": "utensils", "commerce": "store", "artisan": "hammer"}
VIDEO_DIR = os.path.join(ROOT, "assets", "video")   # copie locale, hors dépôt Git (.gitignore)
# Les vidéos sont servies par un site Netlify à part (synous-videos), mis en ligne avec :
#   netlify deploy --prod --dir assets/video --site synous-videos
# Test local avec les fichiers locaux : SYNOUS_VIDEO_BASE=/assets/video/ python _src/build.py
VIDEO_BASE = os.environ.get("SYNOUS_VIDEO_BASE", "https://synous-videos.netlify.app/")

def _video_ok(vid, lang):
    return all(os.path.exists(os.path.join(VIDEO_DIR, "%s-%s-%s.%s" % (vid, f, lang, ext)))
               for f in ("16x9", "9x16") for ext in ("mp4", "webp"))

def _duree(fichier):
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", fichier],
                             capture_output=True, text=True).stdout
        s = round(float(out))
        return "%d:%02d" % (s // 60, s % 60)
    except Exception:
        return ""

def pilotes_html():
    dispo = [p for p in PILOTES if _video_ok(p[0], "fr")]
    if not dispo:
        return ""
    tabs, lecteurs = [], []
    for i, (vid, metier, nom) in enumerate(dispo):
        on = i == 0
        langs = ",".join(l for l in ("fr", "nl", "en") if _video_ok(vid, l))
        duree = _duree(os.path.join(VIDEO_DIR, "%s-16x9-fr.mp4" % vid))
        tabs.append('<button class="vtab%s" type="button" role="tab" aria-selected="%s" aria-controls="v-%s" data-v="%s">'
                    '<i data-lucide="%s"></i><span data-i18n="pil.%s"></span></button>'
                    % (" active" if on else "", "true" if on else "false", vid, vid, ICONES_METIER[metier], metier))
        lecteurs.append('<div class="vplayer" id="v-%s" role="tabpanel" data-v="%s" data-base="%s" data-langs="%s"%s>\n'
                        '    <div class="vframe"><video playsinline preload="none"></video>'
                        '<button class="vplay" type="button" data-i18n-aria="pil.play"><span class="vplay-ico">'
                        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg></span>%s</button></div>\n'
                        '    <p class="vcap"><b>%s</b><span data-i18n="pil.%s.cap"></span></p>\n  </div>'
                        % (vid, vid, VIDEO_BASE, langs, "" if on else " hidden",
                           ('<span class="vdur">%s</span>' % duree) if duree else "", nom, metier))
    return ('<div class="vtabs" role="tablist" data-i18n-aria="pil.tabs">%s</div>\n  %s'
            % ("".join(tabs), "\n  ".join(lecteurs)))

def read(*p):
    with open(os.path.join(SRC, *p), encoding="utf-8") as fh:
        return fh.read()

missing = set()
def fill(markup):
    """Insère le texte FR dans les éléments vides marqués data-i18n."""
    def rep(m):
        key = m.group(1)
        if key not in T["fr"]:
            missing.add(key); return m.group(0)
        return 'data-i18n="%s"%s>%s</' % (key, m.group(2), T["fr"][key])
    markup = re.sub(r'data-i18n="([^"]+)"([^>]*)></', rep, markup)
    def ph(m):
        key = m.group(1)
        if key not in T["fr"]:
            missing.add(key); return m.group(0)
        return 'data-i18n-ph="%s" placeholder="%s"' % (key, html.escape(T["fr"][key], quote=True))
    markup = re.sub(r'data-i18n-ph="([^"]+)"', ph, markup)
    def aria(m):
        key = m.group(1)
        if key not in T["fr"]:
            missing.add(key); return m.group(0)
        return 'data-i18n-aria="%s" aria-label="%s"' % (key, html.escape(T["fr"][key], quote=True))
    markup = re.sub(r'data-i18n-aria="([^"]+)"', aria, markup)
    # Clés utilisées à l'intérieur des pages : {{clé}} (texte FR brut, ex. attributs alt)
    def raw(m):
        key = m.group(1)
        if key not in T["fr"]:
            missing.add(key); return m.group(0)
        return html.escape(re.sub(r"<[^>]+>", "", T["fr"][key]), quote=True)
    return re.sub(r"\{\{([a-z0-9_.-]+)\}\}", raw, markup)

head_tpl, header_tpl, footer_tpl = read("partials", "head.html"), read("partials", "header.html"), read("partials", "footer.html")
# Numéro de version ajouté aux fichiers CSS/JS : le navigateur recharge après chaque mise à jour
import time
VERSION = time.strftime("%Y%m%d%H%M")
for asset in ("/assets/css/site.css", "/assets/js/icons.js", "/assets/js/i18n.js", "/assets/js/site.js"):
    head_tpl = head_tpl.replace(asset + '"', asset + '?v=' + VERSION + '"')

sitemap = []
for pid, src, path, section in PAGES:
    body = read("pages", src)
    title = re.sub(r"<[^>]+>", "", T["fr"]["meta.%s.title" % pid])
    desc = re.sub(r"<[^>]+>", "", T["fr"]["meta.%s.desc" % pid])
    url = SITE + path
    head = (head_tpl.replace("@@TITLE@@", html.escape(title))
                    .replace("@@DESC@@", html.escape(desc, quote=True))
                    .replace("@@URL@@", url)
                    .replace("@@CSP@@", CSP)
                    .replace("@@HCAPTCHA@@", '<script src="https://js.hcaptcha.com/1/api.js" async defer></script>' if pid == "contact" else "")
                    .replace("@@PRELOAD@@", LOGO_PRELOAD if pid == "home" else "")
                    .replace("@@HEADJS@@", INTRO_JS if pid == "home" else ""))
    header = header_tpl
    for sec in SECTIONS:
        header = header.replace("@@ACTIVE_%s@@" % sec.upper(), " active" if sec == section else "")
    for p in ("ia", "cloud"):
        header = header.replace("@@CUR_%s@@" % p.upper(), " active" if p == pid else "")
    # Lien « Voir la démo en ligne » seulement si la démo est publiée dans /demos/
    def demo(m):
        slug = m.group(1)
        if os.path.exists(os.path.join(ROOT, "demos", slug, "index.html")):
            return ('<a class="btn-s" href="/demos/%s/" target="_blank" rel="noopener"><i data-lucide="external-link"></i>'
                    '<span data-i18n="works.demo"></span></a>' % slug)
        return ""
    body = re.sub(r"<!--DEMO:([a-z0-9-]+)-->", demo, body)
    if "<!--PILOTES-->" in body:
        pil = pilotes_html()
        if pil:
            body = body.replace("<!--PILOTES-->", pil)
        else:  # aucune vidéo prête : pas de section vide
            body = re.sub(r'<!-- EN VIDÉO.*?</section>\s*', "", body, flags=re.S)
    page = head + '<body data-page="%s">\n' % pid + header + body + footer_tpl + "</body>\n</html>\n"
    page = fill(page)
    out = os.path.join(ROOT, path.strip("/"), "index.html") if path != "/" else os.path.join(ROOT, "index.html")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(page)
    sitemap.append(url)
    print("OK", path, "(%d Ko)" % (len(page.encode("utf-8")) // 1024))

# Mentions légales : le contenu (3 langues) est dans pages/legal-body.html, avec l'en-tête et le pied de page communs.
legal_path = os.path.join(ROOT, "mentions-legales.html")
legal_tpl = os.path.join(SRC, "pages", "legal-body.html")
if os.path.exists(legal_tpl):
    body = read("pages", "legal-body.html")
    head = (head_tpl.replace("@@TITLE@@", html.escape(re.sub(r"<[^>]+>", "", T["fr"]["meta.legal.title"])))
                    .replace("@@DESC@@", html.escape(T["fr"]["meta.legal.desc"], quote=True))
                    .replace("@@URL@@", SITE + "/mentions-legales.html")
                    .replace("@@CSP@@", CSP).replace("@@HCAPTCHA@@", "")
                    .replace("@@PRELOAD@@", "").replace("@@HEADJS@@", ""))
    header = re.sub(r"@@(ACTIVE|CUR)_[A-Z]+@@", "", header_tpl)
    page = fill(head + '<body data-page="legal">\n' + header + body + footer_tpl + "</body>\n</html>\n")
    with open(legal_path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(page)
    sitemap.append(SITE + "/mentions-legales.html")
    print("OK /mentions-legales.html")

if missing:
    sys.exit("Textes manquants : " + ", ".join(sorted(missing)))

# Toutes les langues doivent être complètes
for lang in ("nl", "en"):
    empty = [k for k, v in T[lang].items() if not v and T["fr"][k]]
    if empty:
        sys.exit("Traductions %s vides : %s" % (lang, ", ".join(empty)))

with open(os.path.join(ROOT, "assets", "js", "i18n.js"), "w", encoding="utf-8", newline="\n") as fh:
    fh.write("/* Généré par _src/build.py — ne pas modifier à la main */\nwindow.T=")
    fh.write(json.dumps(T, ensure_ascii=False, separators=(",", ":")))
    fh.write(";\n")

with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8", newline="\n") as fh:
    fh.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    for u in sitemap:
        fh.write("  <url><loc>%s</loc></url>\n" % u)
    fh.write("</urlset>\n")

print("%d textes × 3 langues, i18n.js et sitemap.xml écrits." % len(T["fr"]))
