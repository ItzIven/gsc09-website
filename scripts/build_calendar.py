"""Baut aus data.js die Kalender-Abos (clicktt/kalender/*.ics). Kein Netzzugriff.
Die Dateinamen nicht ändern: sie stecken in den Kalendern der Abonnenten."""
import json, os, re, hashlib
from datetime import datetime, timedelta

FILES = {"I": "1-mannschaft", "II": "2-mannschaft", "III": "3-mannschaft", "IV": "4-mannschaft", "V": "5-mannschaft", "U19": "nachwuchs-u19"}
HOURS = {"I": 4, "II": 3, "III": 3, "IV": 3, "V": 3, "U19": 2}   # übliche Spieldauer laut Spielberichten
HALL = "Schule am Inselsee, Werner-Seelenbinder-Straße 1, 18273 Güstrow"
TZ = """BEGIN:VTIMEZONE
TZID:Europe/Berlin
BEGIN:DAYLIGHT
TZOFFSETFROM:+0100
TZOFFSETTO:+0200
TZNAME:CEST
DTSTART:19700329T020000
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU
END:DAYLIGHT
BEGIN:STANDARD
TZOFFSETFROM:+0200
TZOFFSETTO:+0100
TZNAME:CET
DTSTART:19701025T030000
RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU
END:STANDARD
END:VTIMEZONE""".split("\n")

clean = lambda s: re.sub(r"\s+", " ", s or "").strip()
esc = lambda s: s.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")

def fold(line):  # Zeilen höchstens 75 Byte lang (RFC 5545)
    out, cur = [], ""
    for ch in line:
        if len((cur + ch).encode()) > 73: out.append(cur); cur = " "
        cur += ch
    return out + [cur]

def event(f, data, stamp):
    teams = {t["id"]: t for t in data["teams"]}
    home, away = clean(f["homeName"]), clean(f["awayName"])
    start = datetime.fromisoformat(f"{f['date']}T{f['time']}")
    fmt = "%Y%m%dT%H%M%S"
    who = " / ".join(teams[t]["title"] for t in f["teams"])
    desc = [f"{who} · {teams[f['teams'][0]]['league']}"]
    if f["score"]: desc.append(f"Ergebnis {f['score']} (Heim:Gast)")
    if f["note"]: desc.append(f["note"])
    desc.append("https://www.gsc09tischtennis.de/")
    # Kennung ohne Datum: ein verlegtes Spiel wandert im Kalender mit
    uid = hashlib.sha1(f"{data['season']}|{f['leagueCode']}|{home}|{away}".encode()).hexdigest()[:20]
    ev = ["BEGIN:VEVENT", f"UID:{uid}@gsc09tischtennis.de", f"DTSTAMP:{stamp}",
          f"DTSTART;TZID=Europe/Berlin:{start.strftime(fmt)}",
          f"DTEND;TZID=Europe/Berlin:{(start + timedelta(hours=max(HOURS[t] for t in f['teams']))).strftime(fmt)}",
          "SUMMARY:" + esc(f"{home} – {away}" + (f" {f['score']}" if f["score"] else "")),
          "DESCRIPTION:" + esc("\n".join(desc))]
    if f["home"]: ev.append("LOCATION:" + esc(HALL))
    return ev + ["END:VEVENT"]

def main():
    js = open("data.js", encoding="utf-8").read()
    data = json.loads(js[js.index("{"):js.index("};") + 1])
    stamp = data["updatedAt"].replace("-", "") + "T000000Z"
    games = sorted((f for f in data["fixtures"] if f["date"] and f["time"] and not re.search("entfällt|unbestimmten Termin", f["note"] or "")
                    or f["score"] and f["date"] and f["time"]), key=lambda f: (f["date"], f["time"], f["homeName"]))
    os.makedirs("clicktt/kalender", exist_ok=True)
    titles = {t["id"]: t["title"] for t in data["teams"]}
    for tid, name in [(None, "alle"), *FILES.items()]:
        title = "GSC 09 Tischtennis" + (f" · {titles[tid]}" if tid else "")
        lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//GSC 09 Tischtennis//Spielplan//DE", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
                 "X-WR-CALNAME:" + esc(title), "X-WR-TIMEZONE:Europe/Berlin", "REFRESH-INTERVAL;VALUE=DURATION:PT12H", "X-PUBLISHED-TTL:PT12H", *TZ]
        for f in games:
            if tid is None or tid in f["teams"]: lines += event(f, data, stamp)
        lines.append("END:VCALENDAR")
        with open(f"clicktt/kalender/{name}.ics", "w", encoding="utf-8", newline="") as fh:
            fh.write("\r\n".join(x for l in lines for x in fold(l)) + "\r\n")
    print(f"Kalender: {len(games)} Termine")

if __name__ == "__main__":
    main()
